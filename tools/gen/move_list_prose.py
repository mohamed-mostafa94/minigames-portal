#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""The list pages read top-down: two lines, the games, then the body.

The category and tag pages carried their prose paragraph between the count line and the grid, so
a reader on a phone met a wall of text before a single game. The owner's rule (14 Dec): two or
three lines above the grid at most, and the body under the games, same design, nothing deleted.

The paragraph is moved, not removed: it keeps its own class and its own words, and it lands in
the article block the game pages already use. Idempotent - once moved it is no longer above the
grid, so a second run finds nothing to do.

    python3 tools/gen/move_list_prose.py [--dry]
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
DIRS = ("category", "ar/category", "fr/category", "tag", "ar/tag", "fr/tag")
# list pages that are not on the category/tag template but follow the same rule
EXTRA = ("computer-games/index.html", "ar/computer-games/index.html", "fr/computer-games/index.html",
         "from-box-games/index.html", "ar/from-box-games/index.html", "fr/from-box-games/index.html")
PROSE = re.compile(r'<p class="b2-catprose">.*?</p>', re.S)
GRID = re.compile(r'<div class="b2-g"[^>]*>')
END = '<div class="homefoot">'


def pages():
    out = []
    for d in DIRS:
        out += sorted((ROOT / d).glob("*/index.html"))
    out += [ROOT / x for x in EXTRA if (ROOT / x).exists()]
    return out


def main():
    dry = "--dry" in sys.argv
    moved = skipped = 0
    for p in pages():
        s = p.read_text(encoding="utf-8")
        g = GRID.search(s)
        if not g:
            skipped += 1
            continue
        head, tail = s[:g.start()], s[g.start():]
        m = PROSE.search(head)
        if not m:
            skipped += 1
            continue
        block = m.group(0)
        head = head[:m.start()] + head[m.end():]
        cut = tail.find(END)
        if cut < 0:
            print("no footer anchor: %s" % p.relative_to(ROOT))
            skipped += 1
            continue
        wrapped = '<section class="b2-art"><div class="article">%s</div></section>' % block
        new = head + tail[:cut] + wrapped + tail[cut:]
        moved += 1
        if not dry:
            p.write_text(new, encoding="utf-8")
    print("%s: %d page(s) moved, %d skipped" % ("dry run" if dry else "moved", moved, skipped))


if __name__ == "__main__":
    main()
