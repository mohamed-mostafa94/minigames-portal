#!/usr/bin/env python3
"""No page changes its index state without evidence.

Two directions, one file.

  into noindex   A page is hidden for a reason the content gate cannot measure: the game does
                 not start, the publisher serves a different game, a decision is pending. Every
                 NEW entry under "held" in noindex_hold.json must be an object carrying a date
                 and evidence - the URL that was read, or the page read that showed it. Entries
                 that were already in the file when this gate was added are listed in
                 LEGACY_HELD below and keep their plain-string form.

  out of noindex A page leaves noindex only on a play-test record that says "plays", and the
                 record must carry the "preroll" field, which says whether an ad stood in front
                 of the game and what that ad was called. A screenshot of a splash is not
                 evidence of which game a page serves: on 15 Dec 2026 the Playgama pre-roll ad
                 for Mahjong Village on /game/crown-guard/ was read as "the page serves the
                 wrong game" and the page was held; after the ad was closed the game was Crown
                 Guard and the hold was reverted (345c22b1). The preroll field is what makes
                 that mistake visible in the record instead of in a screenshot.

  still hidden   A held page with no play-test record, or with one older than FRESH_DAYS, is
                 reported. It stays hidden - being held already hides it - the report is there
                 so the reason is read again instead of being inherited for ever.

    python3 tools/gen/noindex_evidence_gate.py            # exit 1 on a violation
    python3 tools/gen/noindex_evidence_gate.py --json     # machine-readable
    python3 tools/gen/noindex_evidence_gate.py --root DIR # run against another checkout
"""
import argparse
import datetime
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]
ROBOTS = re.compile(r'<meta name="robots" content="([^"]*)"')
LANGS = ("game", "ar/game", "fr/game")
FRESH_DAYS = 30

# Slugs that were already held when this gate was added (15 Dec 2026). They keep the plain
# string reason they were written with; anything added after this list is frozen must carry
# evidence. Never add to this list to silence the gate - write the evidence instead.
LEGACY_HELD = frozenset({
    "chicago-mayhem", "christmas-block-collapse", "classic-ludo-dice-game",
    "cold-iron-last-extraction", "dinosaurs-vs-asteroids", "doodle-halloween-momo-cat-academy",
    "emoji-solitaire", "fail-run-online", "fish-evolution1", "fractal-combat-x",
    "greedy-chicken-simulator", "hair-salon-3d", "help-me-brain-tricky-story", "hexa-stack-sort",
    "hidden-object-street-of-secrets", "idol-livestream-doll-dress-up", "midnight-house",
    "my-town-home-family-playhouse", "night-shift", "numicolor", "paintball-squad", "power-grid",
    "princess-rescue-fruit-connect", "rocket-balance", "rope-chef", "sky-color-online-game",
    "snowboard-game-party", "spin-unlock", "steal-a-bird", "sunleaf",
    "teleport-blade-ninja-strike", "the-visitor", "underwater", "valiant-knight-save-the-princess",
    "wiggly-whirl",
})


def load(path):
    p = pathlib.Path(path)
    if not p.exists():
        return {}
    return json.loads(p.read_text(encoding="utf-8"))


def page_state(root, slug):
    """'index', 'noindex' or 'missing' per language, read from the pages themselves."""
    out = {}
    for lang in LANGS:
        p = pathlib.Path(root) / lang / slug / "index.html"
        if not p.exists():
            out[lang] = "missing"
            continue
        m = ROBOTS.search(p.read_text(encoding="utf-8", errors="ignore"))
        if not m:
            out[lang] = "missing"
        else:
            out[lang] = "noindex" if "noindex" in m.group(1) else "index"
    return out


def newest_test(tests, slug):
    rec = tests.get(slug)
    if not isinstance(rec, dict):
        return None, None
    try:
        when = datetime.date.fromisoformat(str(rec.get("date", ""))[:10])
    except ValueError:
        when = None
    return rec, when


def check(root=ROOT):
    root = pathlib.Path(root)
    gen = root / "tools" / "gen"
    hold_doc = load(gen / "noindex_hold.json")
    held = hold_doc.get("held") or {}
    content = hold_doc.get("content_holds") or {}
    tests = (load(gen / "play_tests.json").get("tests") or {})
    today = datetime.date.today()
    errors, notes, checked = [], [], []

    # 1. A new hold needs a date and evidence.
    for slug, entry in sorted(held.items()):
        if slug in LEGACY_HELD:
            continue
        if isinstance(entry, dict):
            if not str(entry.get("date", "")).strip():
                errors.append("held %s: object entry has no date" % slug)
            if not str(entry.get("evidence", "")).strip():
                errors.append("held %s: object entry has no evidence (the URL that was read or the "
                              "page read that showed it)" % slug)
        else:
            errors.append("held %s: new hold written as a bare reason; it must be an object with "
                          "date and evidence" % slug)

    # 2. A page cannot leave noindex without a current play test that says it plays.
    for slug in sorted(set(held) | set(content)):
        states = page_state(root, slug)
        if "index" not in states.values():
            continue
        checked.append(slug)
        rec, when = newest_test(tests, slug)
        if rec is None:
            errors.append("%s: shown in index but has no play-test record" % slug)
            continue
        if str(rec.get("result")) != "plays":
            errors.append("%s: shown in index while its play-test record says %r"
                          % (slug, rec.get("result")))
        if "preroll" not in rec:
            errors.append("%s: play-test record has no 'preroll' field, so it does not say whether "
                          "an ad stood in front of the game" % slug)
        if when is None:
            errors.append("%s: play-test record has no readable date" % slug)
        elif (today - when).days > FRESH_DAYS:
            errors.append("%s: play-test record is %d days old (limit %d)"
                          % (slug, (today - when).days, FRESH_DAYS))

    # 3. The other direction: a page whose test says it does not play must not be index.
    for slug, rec in sorted(tests.items()):
        # A tooling limit is not evidence that the game does not play (Main, 15 Dec 2026):
        # unverified_retest_pending does not keep a page out of the index, and a re-test is owed.
        if not isinstance(rec, dict) or str(rec.get("result")) in ("plays", "unverified_retest_pending"):
            continue
        states = page_state(root, slug)
        if "index" in states.values():
            errors.append("%s: play-test record says %r but the page is index"
                          % (slug, rec.get("result")))

    # 5. Every noindex game page carries a reason a person can read: a held record, a content
    # hold, or a 301 in _redirects (Main, 17 Dec 2026: grass-cutting-puzzle is retired by a
    # redirect to lawn-mower-puzzle, so its noindex is right and its reason lives in _redirects).
    try:
        import sys as _sys
        _sys.path.insert(0, str(HERE))
        import exclusions as _ex
    except Exception:
        _ex = None
    for lang in LANGS:
        for page in sorted((root / lang).glob("*/index.html")):
            m = ROBOTS.search(page.read_text(encoding="utf-8", errors="ignore"))
            if not (m and "noindex" in m.group(1)):
                continue
            slug = page.parent.name
            if slug in held or slug in content:
                continue
            if _ex is not None and _ex.retired_by_redirect(slug):
                continue
            msg = ("%s: noindex with no recorded reason (no held record, no content hold, "
                   "no 301 in _redirects)" % slug)
            if msg not in errors:
                errors.append(msg)

    # 4. A held page nobody has tested lately: report it, it stays hidden.
    for slug in sorted(held):
        rec, when = newest_test(tests, slug)
        if rec is None:
            notes.append("%s: held with no play-test record at all - read the reason again"
                         % slug)
        elif when is None or (today - when).days > FRESH_DAYS:
            notes.append("%s: held, last play test %s - read the reason again"
                         % (slug, rec.get("date")))

    return {"checked": checked, "errors": errors, "notes": notes,
            "held_count": len(held), "content_hold_count": len(content)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--root", default=str(ROOT))
    a = ap.parse_args()
    out = check(a.root)
    if a.json:
        print(json.dumps(out, ensure_ascii=False, indent=1))
    else:
        print("noindex evidence gate: %d held, %d content holds, %d shown-but-held page(s) checked"
              % (out["held_count"], out["content_hold_count"], len(out["checked"])))
        for n in out["notes"][:10]:
            print("   note: %s" % n)
        if len(out["notes"]) > 10:
            print("   note: ... and %d more (use --json for the full list)"
                  % (len(out["notes"]) - 10))
        for e in out["errors"]:
            print("   FAIL: %s" % e)
        print("noindex evidence gate: %d violation(s)" % len(out["errors"]))
    return 1 if out["errors"] else 0


if __name__ == "__main__":
    sys.exit(main())
