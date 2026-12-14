#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""The home page's introduction, held as data and put back on the page.

The owner's note (14 Dec): the front page said almost nothing about what the site is. The text
lives in tools/gen/home_intro.json, one paragraph per language, and lands as the first child of
the home grid, where the grid's own rule (order:-3) puts it above the cards.

Idempotent: an existing <p class="b2-intro"> is replaced, never doubled.

    python3 tools/gen/apply_home_intro.py [--dry]
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
DATA = ROOT / "tools" / "gen" / "home_intro.json"
PAGES = {"en": "index.html", "ar": "ar/index.html", "fr": "fr/index.html"}
GRID = re.compile(r'<div class="b2-lead">.*?</div>')
INTRO = re.compile(r'<p class="b2-intro">.*?</p>\s*', re.S)


def main():
    dry = "--dry" in sys.argv
    data = json.loads(DATA.read_text(encoding="utf-8"))
    for lang, rel in PAGES.items():
        p = ROOT / rel
        if not p.exists():
            print("missing page:", rel)
            continue
        s = p.read_text(encoding="utf-8")
        s = INTRO.sub("", s, count=1)
        m = GRID.search(s)
        if not m:
            print("no lead line:", rel)
            continue
        text = data[lang].replace("\n\n", " ")
        new = s[:m.start()] + '<p class="b2-intro">%s</p>\n' % text + s[m.start():]
        if new != p.read_text(encoding="utf-8"):
            if not dry:
                p.write_text(new, encoding="utf-8")
            print("intro set:", rel, len(text.split()), "words")
        else:
            print("unchanged:", rel)
    return 0


if __name__ == "__main__":
    sys.exit(main())
