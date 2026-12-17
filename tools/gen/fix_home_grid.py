#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Make sure the front page lists every game the catalogue has.

The home grid is built once from the catalogue and then left alone, so a game whose page was
added later can end up with a page, a catalogue entry, a sitemap row and a tile on /games/ but
no tile on the front page. Six were in that state on 13 Dec 2026. This script appends the
missing tiles to the end of the home grid and changes nothing else. Idempotent.

    python3 tools/gen/fix_home_grid.py [--check]
"""
import json
import pathlib
import re
import sys

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import b2

HREF = re.compile(r'href="(?:/(?:ar|fr))?/game/([a-z0-9-]+)/"')


def published():
    """Only a published game belongs on the front page.

    Main, 17 Dec 2026: run against the catalogue alone this script put four games back on the
    home grid that the listing had already dropped - three rejected and one removed - because a
    catalogue row is not a claim that the game is live. The registry's status is.
    """
    reg = json.loads((b2.ROOT / "registry.json").read_text(encoding="utf-8"))
    return {r["slug"] for r in reg["games"] if r.get("status") == "published"}
PAGES = (("", "en"), ("ar/", "ar"), ("fr/", "fr"))


def grid_close(s):
    m = re.search(r'<div class="b2-g" id="b2g">', s) or re.search(r'<div class="b2-g"[^>]*>', s)
    if not m:
        return None
    i = m.end() - 1
    depth = 0
    j = i
    while j < len(s):
        if s.startswith("<div", j):
            depth += 1
        elif s.startswith("</div>", j):
            depth -= 1
            if depth == 0:
                return j
        j += 1
    return None


def main(argv):
    check = "--check" in argv
    total = 0
    for pre, lang in PAGES:
        page = b2.ROOT / pre / "index.html"
        s = page.read_text(encoding="utf-8")
        have = set(HREF.findall(s))
        live = published()
        missing = [g["slug"] for g in b2.ORDER if g["slug"] not in have and g["slug"] in live]
        if not missing:
            print("%s: complete (%d games)" % (pre or "en", len(have)))
            continue
        total += len(missing)
        print("%s: %d missing -> %s" % (pre or "en", len(missing), ", ".join(missing[:8])))
        if check:
            continue
        close = grid_close(s)
        if close is None:
            raise SystemExit("no grid on %s" % page)
        cards = "".join(b2.card(b2.BY[x], lang, eager=False) for x in missing if x in b2.BY)
        page.write_text(s[:close] + cards + s[close:], encoding="utf-8")
    print("%d tile(s) %s" % (total, "missing" if check else "added"))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
