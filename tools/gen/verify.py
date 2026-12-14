#!/usr/bin/env python3
"""The final gate: every invariant we have had to fix once, measured on the built tree.

A deploy that fails this does not ship. Exit 0 = pass, 1 = at least one check failed.

  python3 tools/gen/verify.py                  # compare against the recorded baseline
  python3 tools/gen/verify.py --strict         # ignore the baseline: any violation fails
  python3 tools/gen/verify.py --write-baseline # record today's numbers as the baseline
  python3 tools/gen/verify.py --quiet          # only failures and the summary

The tree carries standing debt (see the numbers the baseline records), so the default gate
stops a REGRESSION: a count that grew, or a check that fails where the baseline had it clean.
That is what makes the gate usable today and still impossible to drift: the number can only
go down without a human editing the baseline on purpose.

Checks, in the order they bit us:
  1. listing pages repeat no paragraph
  2. every game page carries a Controls block (three pages are exempt by decision)
  3. no <img> points at a file that is not in the tree
  4. every page's robots meta matches its data block's `indexable`
  5. scheduled posts: the review line matches its slot (Khafqa only - skipped here)
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LANGS = ("", "ar/", "fr/")
CONTROLS_EXEMPT = {"crowd-enhance", "magic-circle-online", "sea-rush"}
QUIET = "--quiet" in sys.argv
STRICT = "--strict" in sys.argv
WRITE_BASELINE = "--write-baseline" in sys.argv
BASELINE = ROOT / "tools" / "gen" / "verify-baseline.json"

failures = []


def note(check, msg):
    failures.append((check, msg))


def html_pages():
    for p in sorted(ROOT.rglob("index.html")):
        rel = str(p.relative_to(ROOT))
        if rel.startswith(".git/") or rel.startswith("_deprecated/"):
            continue
        yield p, rel


def game_slug(rel):
    m = re.match(r"^(?:(?:ar|fr)/)?game/([^/]+)/index\.html$", rel)
    return m.group(1) if m else None


def is_listing(rel):
    return rel == "games/index.html" or bool(
        re.match(r"^(?:(?:ar|fr)/)?(?:category|tag)/[^/]+/index\.html$", rel))


def check_duplicate_paragraphs():
    bad = 0
    for p, rel in html_pages():
        if not is_listing(rel):
            continue
        s = p.read_text(encoding="utf-8")
        paras = [re.sub(r"<[^>]+>", "", t) for t in re.findall(r"<p[^>]*>(.*?)</p>", s, re.S)]
        paras = [re.sub(r"\s+", " ", t).strip() for t in paras]
        seen = {}
        for t in paras:
            if len(t) < 80:
                continue
            seen[t] = seen.get(t, 0) + 1
        dup = [t for t, n in seen.items() if n > 1]
        if dup:
            bad += 1
            note(1, "%s repeats %d paragraph(s): %s" % (rel, len(dup), dup[0][:90]))
    return bad


def check_controls():
    bad = 0
    total = 0
    for p, rel in html_pages():
        slug = game_slug(rel)
        if not slug:
            continue
        total += 1
        if slug in CONTROLS_EXEMPT:
            continue
        if 'class="b2-ctl"' not in p.read_text(encoding="utf-8"):
            bad += 1
            note(2, "%s has no Controls block and is not on the exempt list" % rel)
    return bad, total


def check_images():
    bad = 0
    for p, rel in html_pages():
        s = p.read_text(encoding="utf-8")
        refs = re.findall(r'<img[^>]+src="([^"]+)"', s)
        refs += re.findall(r'<source[^>]+srcset="([^"\s,]+)', s)
        refs += re.findall(r'<meta property="og:image" content="([^"]+)"', s)
        for r in refs:
            if r.startswith(("http://", "https://", "//", "data:")):
                continue
            r = r.split("#")[0].split("?")[0]
            target = (ROOT / r.lstrip("/")).resolve() if r.startswith("/") else (p.parent / r).resolve()
            if not target.exists():
                bad += 1
                note(3, "%s -> %s (missing)" % (rel, r))
                break
    return bad


def check_robots():
    bad = 0
    blocks = sorted((ROOT / "tools" / "gen" / "games").glob("*.json"))
    for bp in blocks:
        try:
            block = json.loads(bp.read_text(encoding="utf-8"))
        except Exception:
            note(4, "%s is not readable JSON" % bp.name)
            bad += 1
            continue
        slug = block.get("slug") or bp.stem
        want_noindex = not block.get("indexable", True)
        for lang in LANGS:
            p = ROOT / lang / "game" / slug / "index.html"
            if not p.exists():
                continue
            m = re.search(r'<meta name="robots" content="([^"]*)"', p.read_text(encoding="utf-8"))
            has_noindex = bool(m and "noindex" in m.group(1))
            if has_noindex != want_noindex:
                bad += 1
                note(4, "%s/%s: block says %s, page serves %s"
                     % (lang or "en", slug, "noindex" if want_noindex else "index",
                        "noindex" if has_noindex else "index"))
    return bad, len(blocks)


def check_art_prose():
    """A prose paragraph inside <section class="b2-art"> is a copy of the page's own intro.

    Main, 14 Dec 2026 10:42: the generator printed the intro once per section while looping
    the cards, so /tag/box-games/ carried the same paragraph ten times and /category/puzzle/
    nine. The prose belongs once, inside the b2-body section under its <h2>. This check does
    not need to understand the copy: the shape alone is the defect.
    """
    bad = 0
    for p, rel in html_pages():
        s = p.read_text(encoding="utf-8")
        for m in re.finditer(r'<section class="b2-art">(.*?)</section>', s, re.S):
            if 'b2-catprose' in m.group(1):
                bad += 1
                note(6, "%s: <p class=\"b2-catprose\"> inside <section class=\"b2-art\">" % rel)
                break
    return bad


def check_prose_count():
    """A listing page carries the category prose at most twice: the lead and the section intro.

    Main, 14 Dec 2026 10:43. The count is the whole defect: one build step appended a copy per
    run, so /tag/box-games/ reached ten. Counting is enough - the check needs no understanding
    of the words.
    """
    bad = 0
    for p, rel in html_pages():
        if not is_listing(rel):
            continue
        n = p.read_text(encoding="utf-8").count('<p class="b2-catprose">')
        if n > 2:
            bad += 1
            note(7, "%s carries %d b2-catprose paragraphs (limit 2)" % (rel, n))
    return bad


def counts():
    ctl_bad, ctl_total = check_controls()
    rob_bad, rob_blocks = check_robots()
    return {
        "duplicate_paragraphs": check_duplicate_paragraphs(),
        "controls_missing": ctl_bad,
        "controls_total": ctl_total,
        "dead_images": check_images(),
        "robots_out_of_line": rob_bad,
        "robots_blocks": rob_blocks,
        "art_prose": check_art_prose(),
        "prose_over_two": check_prose_count(),
    }


def main():
    if WRITE_BASELINE:
        c = counts()
        BASELINE.write_text(json.dumps(c, indent=2, sort_keys=True) + "\n", encoding="utf-8")
        print("verify: baseline written to %s" % BASELINE.relative_to(ROOT))
        for k in sorted(c):
            print("  %-24s %s" % (k, c[k]))
        return 0

    c = counts()
    base = None
    if BASELINE.exists() and not STRICT:
        try:
            base = json.loads(BASELINE.read_text(encoding="utf-8"))
        except Exception as e:
            print("verify: baseline unreadable (%s) - running strict" % e)

    rows = [
        ("1 duplicate paragraphs in listing pages", "duplicate_paragraphs", c["duplicate_paragraphs"]),
        ("2 Controls block on every game page", "controls_missing", c["controls_missing"]),
        ("3 no image points at a missing file", "dead_images", c["dead_images"]),
        ("4 robots meta matches the block", "robots_out_of_line", c["robots_out_of_line"]),
        ("6 no prose inside a b2-art section", "art_prose", c["art_prose"]),
        ("7 at most 2 catprose paragraphs per listing page", "prose_over_two", c["prose_over_two"]),
    ]

    results = []
    for name, key, cur in rows:
        if base is None:
            ok = cur == 0
            detail = "%d now (strict)" % cur
        else:
            was = int(base.get(key, 0))
            ok = cur <= was
            detail = "%d now, %d at baseline%s" % (
                cur, was, "" if cur == was else (" (down %d)" % (was - cur) if cur < was
                                                 else " (+%d REGRESSION)" % (cur - was)))
        results.append((name, ok, detail))
    results.append(("5 review line matches its slot", True,
                    "skipped: no scheduled posts in this repo (Khafqa-side check)"))

    for name, ok, detail in results:
        if ok:
            if not QUIET:
                print("PASS %-46s %s" % (name, detail))
        else:
            print("FAIL %-46s %s" % (name, detail))

    if failures:
        print("")
        print("what failed:")
        for check, msg in failures[:40]:
            print("  [%d] %s" % (check, msg))
        if len(failures) > 40:
            print("  ... and %d more" % (len(failures) - 40))

    failed = sum(1 for _, ok, _ in results if not ok)
    print("")
    print("verify: %d check(s) passed, %d failed%s"
          % (len(results) - failed, failed, "" if base is not None else " (strict mode)"))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
