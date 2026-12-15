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
import pathlib
import sys
import time

ROOT = pathlib.Path(__file__).resolve().parents[2]
REG = ROOT / "games-registry.json"
CANDS = ROOT / "tools" / "gen" / "candidate_games.json"
CATS = ("puzzle", "arcade", "action", "sports", "shooting", "racing", "strategy", "two-player")
ASSIGN_HOURS = 6


def load(path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default


def _held(slug):
    try:
        import json as _j
        p = pathlib.Path(__file__).with_name("noindex_hold.json")
        return slug in (_j.loads(p.read_text(encoding="utf-8")).get("held") or {})
    except Exception:
        return False


def main():
    report_only = "--report" in sys.argv
    prior = {g["slug"]: g for g in (load(REG, {"games": []}).get("games") or [])}
    catalogue = load(ROOT / "tools" / "gen" / "catalogue.json", {"games": []})["games"]
    retired = load(ROOT / "tools" / "gen" / "retired_games.json", {})
    cands = load(CANDS, [])

    games = {}
    for g in catalogue:
        slug = g["slug"]
        old = prior.get(slug, {})
        games[slug] = {
            "slug": slug,
            "title": (g.get("name") or {}).get("en") if isinstance(g.get("name"), dict) else g.get("name"),
            "category": g.get("cat"),
            # "rejected" and a status a person set by hand (manual: true) both survive a rebuild;
            # everything else a catalogue game has is published by definition, its page exists.
            # A slug a person held back (noindex_hold.json) is never published by a rebuild: the
            # page stays noindex and the field has to say the same thing.
            "status": ("available" if _held(slug) else
                       old.get("status") if old.get("status") == "rejected"
                       or (old.get("manual") and old.get("status")) else "published"),
            "assigned_to": old.get("assigned_to"),
            "tested_at": old.get("tested_at"),
            "tested_by": old.get("tested_by"),
            "input": old.get("input"),
            "published_at": old.get("published_at"),
            "reason": old.get("reason") if old.get("status") == "rejected" else None,
            "note": old.get("note"),
            "source": old.get("source") or "gamemonetize",
        }
    for slug, rec in retired.items():
        old = prior.get(slug, {})
        games[slug] = {
            "slug": slug,
            "title": old.get("title"),
            "category": old.get("category"),
            "status": "rejected",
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
            "assigned_at": since if status == "assigned" else None,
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
        # the tester, the reviewer and any writer read it from the site, not from the repo
        (ROOT / "registry.json").write_text(REG.read_text(encoding="utf-8"), encoding="utf-8")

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
