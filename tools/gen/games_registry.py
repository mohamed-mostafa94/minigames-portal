#!/usr/bin/env python3
"""One registry for every game: what exists, who has it, and what happened to it.

The registry is the only reference a writer consults before writing, and it answers
"no" for any game already in it. Status values:

  available   a candidate that has not been tested
  assigned    handed to a writer or tester; returns to available after ASSIGN_HOURS
  passed      the tester measured it and it passed, waiting for a writer
  written     a page exists, not published yet
  published   live
  rejected    tested and refused, with the reason

`note` carries a publisher observation about a published game that the tester still has to
confirm; it never changes the status by itself.

It is regenerated from the sources of truth (the catalogue for published pages, the
retired list for refusals, the candidate file for new games) and keeps every status a
person set by hand.

  python3 tools/gen/games_registry.py            # rebuild and report
  python3 tools/gen/games_registry.py --report   # report only
"""
import json
import sys

sys.path.insert(0, str(__import__('pathlib').Path(__file__).resolve().parent))
import page_body  # noqa: E402  (the page's own body, measured the same way every gate measures it)
import pathlib
import sys
import time

ROOT = pathlib.Path(__file__).resolve().parents[2]
REG = ROOT / "registry.json"
CANDS = ROOT / "tools" / "gen" / "candidate_games.json"
CATS = ("puzzle", "arcade", "action", "sports", "shooting", "racing", "strategy", "two-player")
ASSIGN_HOURS = 6


def load(path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def _blocked(slug):
    """(True, reason) when exclusions.py refuses this slug - held by name, or a refused theme.

    exclusions.py says it is read by the build, publish_ready and games_registry so no path can
    publish one. This used to test the by-name holds only, so a refused theme (a Christmas game)
    came out of a rebuild as published.
    """
    import exclusions
    return exclusions.blocked(slug)


def _held(slug):
    return _blocked(slug)[0]


def _prior():
    """The statuses a person set, read from the one registry file.

    registry.json is the only registry (Main, 15 Dec 2026 22:31). There used to be a second
    file, games-registry.json, generated here and copied over registry.json after every rebuild;
    it carried 649 rows against the live 714, so a rebuild silently deleted the 65 rows the
    reconcile had added. The copy is gone and this script reads and writes the one file.
    """
    prior = {g["slug"]: g for g in (load(REG, {"games": []}).get("games") or [])}
    for g in (load(ROOT / "registry.json", {"games": []}).get("games") or []):
        slug = g.get("slug")
        if not slug:
            continue
        # "redirect" belongs here: a page kept only as a 301 to another game is a decision, and a
        # rebuild from the tree alone turned grass-cutting-puzzle back into "published" right after
        # the 18 Dec push, which put it back in the published set the sitemap is measured against.
        keep = g.get("status") in ("rejected", "removed", "suspended", "redirect") or g.get("manual")
        if keep and (slug not in prior or not (prior[slug].get("manual"))):
            merged = dict(prior.get(slug) or {})
            merged.update({k: v for k, v in g.items() if v not in (None, "")})
            prior[slug] = merged
    return prior


PLAY_TESTS = ROOT / "tools" / "gen" / "play_tests.json"


def _page_words(slug):
    """Words in the page's own body, or 0 when the page carries none."""
    page = ROOT / "game" / slug / "index.html"
    if not page.exists():
        return 0
    return page_body.article_words(page.read_text(encoding="utf-8", errors="ignore"))


def _assigned_at(old, status):
    """The moment a row became available, carried across a rebuild.

    A rebuild used to drop the field for every catalogue row, so the assigned_at the reconcile
    wrote - and the age it measures - vanished on the next build (15 Dec 2026 23:00: the
    rebuild at 22:57 left 25 available rows without one). The field is carried from the row it
    replaces; a row that is available now and has none gets this moment, marked backfilled
    because the real one was never recorded.
    """
    if old.get("assigned_at"):
        return old["assigned_at"], old.get("backfilled")
    if status == "available":
        return int(time.time()), True
    return None, old.get("backfilled")


def _publish_gate(slug, old, status, plays):
    """A row may only become published with evidence that the game plays.

    A play-test record whose result is "plays" is that evidence, and so is a decision a person
    wrote on the row itself (manual + reason/note). Anything else stays "written": the page may
    exist, but it does not claim to be live.

    A row that is already published keeps its status. This is a gate on the transition, not a
    retroactive sweep: on 15 Dec 2026 a rebuild had published 63 pages that had no play-test
    record, and pulling 189 pages out of the index in one day was the bigger risk (Main, 15 Dec
    2026 21:52). Those rows are counted by the report line at the end of this script and are
    tested; one that fails its test comes out of the index then.

    A page with no body is never published, whatever the row says: /game/the-visitor/ served
    index,follow in three languages with no div.article at all - 0 words, no figure, no FAQ -
    and this gate had no opinion about it (Main, 15 Dec 2026 23:00). Zero words is a refusal,
    not a warning.
    """
    if _page_words(slug) < 1:
        return "written"
    if status != "published":
        return status
    if old.get("status") == "published":
        return "published"
    if old.get("manual") and (old.get("reason") or old.get("note")):
        return "published"
    if (plays.get(slug) or {}).get("result") == "plays":
        return "published"
    return "written"


def _published_at(old, status):
    """The moment the row became live, written on every path that makes it live.

    A row that was already published before this field was kept carries no date, and this does
    not invent one for it: an invented date would say it went live today. Every other row gets
    the timestamp of the rebuild that made it live, which is the only moment the file can know.
    """
    if status != "published":
        return old.get("published_at")
    if old.get("published_at"):
        return old.get("published_at")
    if old.get("status") == "published":
        return None
    return time.strftime("%Y-%m-%dT%H:%M:%S%z")


def main():
    report_only = "--report" in sys.argv
    prior = _prior()
    catalogue = load(ROOT / "tools" / "gen" / "catalogue.json", {"games": []})["games"]
    retired = load(ROOT / "tools" / "gen" / "retired_games.json", {})
    cands = load(CANDS, [])
    plays = load(PLAY_TESTS, {"tests": {}}).get("tests") or {}
    hold = load(ROOT / "tools" / "gen" / "noindex_hold.json", {}) or {}
    held = set(hold.get("held") or {}) | set(hold.get("content_holds") or {})

    games = {}
    for g in catalogue:
        slug = g["slug"]
        old = prior.get(slug, {})
        status = ("available" if _blocked(slug)[0] and old.get("status") not in ("held", "rejected", "removed", "suspended")
                  else old.get("status") if _blocked(slug)[0]
                  else old.get("status") if old.get("status") in ("rejected", "removed", "redirect")
                  or (old.get("manual") and old.get("status")) else "published")
        status = _publish_gate(slug, old, status, plays)
        # A hold outranks any status a rebuild derives from a page file (Main, 15 Dec 2026 23:00):
        # the-visitor was held, then raised back to published by a rebuild at 22:57 because the
        # generator never read noindex_hold.json. A held slug keeps the status it had, and never
        # leaves the hold by being rebuilt.
        if slug in held and status == "published":
            status = old.get("status") if old.get("status") not in (None, "published") else "available"
        assigned_at, backfilled = _assigned_at(old, status)
        games[slug] = {
            "slug": slug,
            "title": (g.get("name") or {}).get("en") if isinstance(g.get("name"), dict) else g.get("name"),
            "category": g.get("cat"),
            "assigned_at": assigned_at,
            "backfilled": backfilled,
            # "rejected" and a status a person set by hand (manual: true) both survive a rebuild;
            # everything else a catalogue game has is published by definition, its page exists.
            # A slug a person held back (noindex_hold.json) is never published by a rebuild: the
            # page stays noindex and the field has to say the same thing.
            # A slug exclusions.py refuses is never published by a rebuild, and a rebuild must not
            # raise it just because an HTML file exists: Main, 15 Dec 2026 10:51 - 33 titles went to
            # published in one rebuild, 20 of them noindex, and paintball-squad was raised out of its
            # hold. The approved status stays (available / held / rejected / removed / suspended) and
            # the reason is carried on the row.
            "status": status,
            "assigned_to": old.get("assigned_to"),
            "tested_at": old.get("tested_at"),
            "tested_by": old.get("tested_by"),
            "input": old.get("input"),
            "published_at": _published_at(old, status),
            "reason": (_blocked(slug)[1] if _blocked(slug)[0]
                       else old.get("reason") if old.get("status") in ("rejected", "removed") else None),
            "note": old.get("note"),
            "source": old.get("source") or "gamemonetize",
        }
    for slug, rec in retired.items():
        old = prior.get(slug, {})
        games[slug] = {
            "slug": slug,
            "title": old.get("title"),
            "category": old.get("category"),
            "status": "removed" if old.get("status") == "removed" else "rejected",
            "assigned_to": None,
            "tested_at": old.get("tested_at"),
            "tested_by": old.get("tested_by"),
            "input": old.get("input"),
            "published_at": old.get("published_at"),
            "reason": rec.get("reason"),
            "note": old.get("note"),
        }
    for c in cands:
        slug = c.get("slug") or c.get("id")
        if slug in games:
            continue          # already a page: the catalogue wins, never re-list it
        old = prior.get(slug, {})
        status = old.get("status") or "available"
        assigned = old.get("assigned_to")
        since = old.get("assigned_at")
        if status == "assigned" and since:
            try:
                age = (time.time() - float(since)) / 3600.0
                if age > ASSIGN_HOURS:
                    status, assigned = "available", None
            except Exception:
                pass
        games[slug] = {
            "slug": slug,
            "title": c.get("title"),
            "category": (c.get("site") or c.get("cat") or "").strip().lower(),
            "status": status,
            "assigned_to": assigned,
            "assigned_at": _assigned_at(old, status)[0],
            "tested_at": old.get("tested_at"),
            "tested_by": old.get("tested_by"),
            "input": old.get("input"),
            "published_at": old.get("published_at"),
            "reason": old.get("reason"),
            "note": old.get("note"),
            "provider_id": c.get("id"),
            "embed": c.get("url"),
            "source": c.get("source") or "gamemonetize",
        }

    # A row that is in the registry but in none of the sources above is kept as it stands.
    # A rebuild means "refresh from the source", not "delete what I do not know": a row leaves
    # the registry by a decision, with a reason written on it, never as a side effect (Main,
    # 15 Dec 2026 22:32). The row is marked orphan so the report can name it.
    orphans = 0
    for slug, old_row in prior.items():
        if slug in games:
            continue
        rec = dict(old_row)
        rec["orphan"] = True
        games[slug] = rec
        orphans += 1

    counts = {}
    by_cat = {}
    for g in games.values():
        counts[g["status"]] = counts.get(g["status"], 0) + 1
        if g["status"] in ("available", "assigned", "passed", "written"):
            by_cat.setdefault(g["category"] or "?", {})
            by_cat[g["category"] or "?"][g["status"]] = by_cat[g["category"] or "?"].get(g["status"], 0) + 1

    if not report_only:
        REG.write_text(json.dumps({
            "_note": ("The only reference before writing: any game already here is not written again. "
                      "assigned returns to available after ASSIGN_HOURS. passed means a tester played it: "
                      "the visitor can actually control the game within 120 seconds; a menu, a title screen "
                      "or an open popup is not play, and a game whose controls need a keyboard and ignore "
                      "mouse or tap is failed. One timeout is not evidence: it has to repeat on a clean lease, or the cause has to be visible in the game. Categories are the eight the site uses."),
            "categories": list(CATS),
            "counts": counts,
            "games": sorted(games.values(), key=lambda g: (g["status"], g["slug"])),
        }, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    live_no_record = sorted(s for s, g in games.items()
                            if g["status"] == "published" and (plays.get(s) or {}).get("result") != "plays")
    print("orphan rows kept (in the registry, in no source): %d" % orphans)
    print("published with no play-test record: %d" % len(live_no_record))
    print("registry: %d games | %s" % (len(games), counts))
    print("categories in use: %s" % ", ".join(CATS))
    print("open for writing by category:")
    for cat in CATS:
        row = by_cat.get(cat, {})
        if row:
            print("   %-12s %s" % (cat, row))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
