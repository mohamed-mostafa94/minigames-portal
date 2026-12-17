#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Drop search entries that lead nowhere or to a game the site does not show.

Main, 17 Dec 2026: the search index only ever grew. It held 667 entries against 659 live games:
four slugs with no page at all (chocolate-block, clockhead, crazy-chicken-jump, jumperbot), so a
search result opened a 404, and four rejected or removed games that every listing already refuses
to card. An index entry is a promise the page exists, so it is kept only when the page is on disk
and the registry does not say the game is withheld.

    python3 tools/gen/prune_search_index.py            # prune and report
    python3 tools/gen/prune_search_index.py --check    # exit 1 if anything would be pruned
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("en", "ar", "fr")


def statuses():
    reg = json.loads((ROOT / "registry.json").read_text(encoding="utf-8"))
    rows = reg.get("games", reg) if isinstance(reg, dict) else reg
    if isinstance(rows, dict):
        rows = list(rows.values())
    return {r["slug"]: r.get("status") for r in rows if isinstance(r, dict)}


def main(argv):
    check = "--check" in argv
    st = statuses()
    total = 0
    for lang in LANGS:
        p = ROOT / "assets" / "data" / ("search-%s.json" % lang)
        if not p.exists():
            continue
        data = json.loads(p.read_text(encoding="utf-8"))
        keep, drop = [], []
        for row in data:
            slug = row[0]
            has_page = (ROOT / "game" / slug / "index.html").exists()
            s = st.get(slug)
            if has_page and s in (None, "published"):
                keep.append(row)
            else:
                drop.append((slug, "no page" if not has_page else s))
        total += len(drop)
        print("%s: %d entries, %d kept, %d dropped" % (lang, len(data), len(keep), len(drop)))
        for slug, why in drop:
            print("   - %-38s %s" % (slug, why))
        if drop and not check:
            p.write_text(json.dumps(keep, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    if check and total:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
