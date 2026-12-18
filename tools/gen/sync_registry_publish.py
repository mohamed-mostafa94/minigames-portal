#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Record the publish date in the registry, from the commit that put the page on main.

The registry was rebuilt from the catalogue and the candidate file, and the publish step never
wrote to it: on 16 Dec 2026 fifteen pages went live and not one row was recorded, seven of them
were absent from the registry entirely and eight sat at `available` or `written` while serving
200. Every audit that reads the registry was therefore reading a book that stopped at the last
manual edit.

This script closes that gap. For every game page on disk it makes sure the registry carries a
`published` row, and it takes `published_at` from the commit that ADDED the page (`git log
--diff-filter=A`), never from the clock and never from a guess:

  * a row that already has a date keeps it, byte for byte;
  * a row with no date gets the add-commit date when the history has one;
  * when the history has none (a page that predates the repository, a path rewritten wholesale)
    the date stays empty and the row carries `published_at_unknown`, so an audit can count the
    gap instead of reading a fabricated date;
  * a row whose game has no page keeps its status: this script only ever promotes to published,
    and never touches `rejected` or `removed`.

Run it after the push, not before it:

    python3 tools/gen/sync_registry_publish.py            # sync and report
    python3 tools/gen/sync_registry_publish.py --dry      # report only
"""
import json
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
REG = ROOT / "registry.json"
LANGS = ("", "ar/", "fr/")
# "redirect" is a decision like a hold: the page exists only as a 301 to another game, and this
# script only ever promotes, so without it here a push turned grass-cutting-puzzle back into
# "published" straight after the 18 Dec fix (published 651 -> 652 against a 1953-url sitemap).
NEVER_PROMOTE = {"rejected", "removed", "redirect"}
HOLD_FILE = ROOT / "tools" / "gen" / "noindex_hold.json"


def load(path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return default


def pages():
    """slug -> the page paths that are on main, in all three languages.

    Only tracked paths count: a page that exists on this working tree but has not been pushed is
    not published, and recording it as published would put a date on something nobody can open."""
    try:
        res = subprocess.run(["git", "ls-tree", "-r", "--name-only", "HEAD", "--",
                              "game", "ar/game", "fr/game"],
                             cwd=str(ROOT), capture_output=True, text=True, timeout=60)
        tracked = [ln.strip() for ln in res.stdout.splitlines() if ln.strip()]
    except Exception:
        tracked = []
    out = {}
    for rel in tracked:
        parts = rel.split("/")
        if "game" not in parts:
            continue
        i = parts.index("game")
        if i + 2 >= len(parts) or parts[i + 2] != "index.html":
            continue
        out.setdefault(parts[i + 1], []).append(rel)
    return out


def add_dates():
    """page path -> the ISO date of the oldest commit that added it.

    One `git log` pass for the whole repository: asking per file costs a process per page and a
    page has three paths, which took minutes on 16 Dec 2026. `--reverse` walks oldest first, so
    the first commit seen for a path is the one that put the page on main."""
    out = {}
    try:
        res = subprocess.run(
            ["git", "log", "--diff-filter=A", "--name-only", "--format=C%aI", "--reverse"],
            cwd=str(ROOT), capture_output=True, text=True, timeout=180,
        )
    except Exception:
        return out
    stamp = None
    for line in res.stdout.splitlines():
        if line.startswith("C"):
            stamp = line[1:].strip()
            continue
        rel = line.strip()
        if not rel or not rel.endswith("/index.html") or "/game/" not in "/" + rel:
            continue
        if stamp and rel not in out:
            out[rel] = stamp
    return out


def added_at(paths, dates):
    """The earliest add date among a slug's page paths, or None."""
    found = [dates[p] for p in paths if dates.get(p)]
    return min(found) if found else None


def describe(slug):
    """Title and category for a row the registry has never carried."""
    block = ROOT / "tools" / "gen" / "games" / (slug + ".json")
    if block.exists():
        try:
            b = json.loads(block.read_text(encoding="utf-8"))
            name = b.get("name") or slug.replace("-", " ").title()
            if isinstance(name, dict):
                name = name.get("en") or slug
            return name, (b.get("category") or "").strip().lower() or None, b.get("source")
        except Exception:
            pass
    cat = load(ROOT / "tools" / "gen" / "catalogue.json", {"games": []})
    for g in cat.get("games", []):
        if g.get("slug") == slug:
            nm = g.get("name")
            if isinstance(nm, dict):
                nm = nm.get("en")
            return nm or slug, (g.get("cat") or None), g.get("source")
    return slug.replace("-", " ").title(), None, None


def held_slugs():
    """The slugs a written decision keeps out of the index.

    Main, 18 Dec 2026: this script used to read the tree and nothing else, so "the page exists"
    became "the game is published". On the first push after 33 games were held (noindex_hold.json
    carried the decision for every one of them), the registry marked all 33 published, and the
    next build would have taken them out of noindex. A hold is a decision, not an inference: it
    lives in noindex_hold.json and this script has to read it before it writes anything.
    """
    doc = load(HOLD_FILE, {})
    out = set(doc.get("held") or {})
    out |= set(doc.get("content_holds") or {})
    return out


def sync(dry=False):
    data = load(REG, {"games": []})
    games = data.get("games") or []
    by_slug = {g["slug"]: g for g in games}
    on_disk = pages()
    dates = add_dates()
    created, dated, unknown, held = [], [], [], []
    held_set = held_slugs()
    for slug in sorted(on_disk):
        if slug in held_set:
            held.append(slug)
            continue
        date = added_at(on_disk[slug], dates)
        row = by_slug.get(slug)
        if row is None:
            title, cat, source = describe(slug)
            row = {
                "slug": slug, "title": title, "category": cat, "assigned_at": None,
                "backfilled": None, "status": "published", "assigned_to": None,
                "tested_at": None, "tested_by": None, "input": None,
                "published_at": date, "reason": None, "note": None, "source": source,
            }
            if not date:
                row["published_at_unknown"] = True
                unknown.append(slug)
            games.append(row)
            by_slug[slug] = row
            created.append(slug)
            continue
        if row.get("status") in NEVER_PROMOTE:
            continue
        if row.get("status") != "published":
            row["status"] = "published"
        if not row.get("published_at"):
            if date:
                row["published_at"] = date
                row.pop("published_at_unknown", None)
                dated.append(slug)
            else:
                row["published_at_unknown"] = True
                unknown.append(slug)
    data["games"] = games
    if not dry:
        REG.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return created, dated, unknown, len(games), held


def main(argv):
    dry = "--dry" in argv
    created, dated, unknown, total, held = sync(dry)
    print("rows created: %d %s" % (len(created), created[:10]))
    print("published_at filled from the add-commit: %d" % len(dated))
    print("still unknown (no add-commit in history): %d %s" % (len(unknown), unknown[:10]))
    print("held by decision, left alone: %d" % len(held))
    print("registry rows: %d" % total)
    if dry:
        print("dry run: registry.json not written")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
