#!/usr/bin/env python3
"""A tag page opens with the paragraph its own first section wrote.

Main, 14 Dec 2026: /tag/box-games/ must open with "Four boxing games here, all playable in the
browser with no install and no account..." - the tag's own prose - not the parent category intro
and not a game blurb. The paragraph already exists in the page's first body section; this moves it
to the top and removes it from the body so it appears once.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LANGS = ("", "ar/", "fr/")
P = re.compile(r'<p class="b2-catprose">(.*?)</p>', re.S)
SEC = re.compile(r'<h2 class="sec">', re.S)
GRID = re.compile(r'<div class="b2-g"', re.S)


def main(argv):
    apply = "--apply" in argv
    moved = 0
    for lang in LANGS:
        for p in sorted((ROOT / lang / "tag").glob("*/index.html")):
            s = p.read_text(encoding="utf-8")
            sec = SEC.search(s)
            grid = GRID.search(s)
            if not sec or not grid:
                continue
            cand = P.search(s, sec.end())
            first = P.search(s)
            if not cand or not first or cand.start() == first.start():
                continue
            text = cand.group(1).strip()
            para = '<p class="b2-catprose">%s</p>' % text
            out = s[:first.start()] + s[first.end():]
            grid2 = GRID.search(out)
            out = out[:grid2.start()] + para + out[grid2.start():]
            m = P.search(out, out.find(para) + len(para))
            if m:
                out = out[:m.start()] + out[m.end():]
            moved += 1
            if apply:
                p.write_text(out, encoding="utf-8")
    print("%s: %d tag page(s) open with their own first-section paragraph"
          % ("APPLIED" if apply else "DRY", moved))


if __name__ == "__main__":
    main(sys.argv[1:])
