#!/usr/bin/env python3
"""One intro paragraph per list page.

A list page printed its b2-catprose intro twice: once before the card grid and once again under
the section H2 inside the article body. Same paragraph, same words, two places - the repeat a
reader meets in Google results. Measured 14 Dec 2026: 30 pages, three languages.

Fix per page: drop the copy in the article body, and lift the H2 that sat above it to sit above
the intro that stays (so the heading keeps its paragraph and the page does not open with a card
grid and a naked heading).

  python3 tools/gen/dedupe_intro.py --check    # exit 1 if any page still repeats its intro
  python3 tools/gen/dedupe_intro.py
"""
import argparse
import html
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ROOTS = ["category", "tag", "games", "ar/category", "ar/tag", "ar/games", "fr/category", "fr/tag", "fr/games"]
PARA = re.compile(r'<p class="b2-catprose">(.*?)</p>', re.S)
H2 = re.compile(r'<h2[^>]*>.*?</h2>', re.S)


def plain(t):
    return " ".join(html.unescape(re.sub(r"<[^>]+>", " ", t)).split())


def fix(path):
    s = path.read_text(encoding="utf-8", errors="ignore")
    paras = list(PARA.finditer(s))
    if len(paras) < 2:
        return s, 0
    first = plain(paras[0].group(1))
    dups = [m for m in paras[1:] if plain(m.group(1)) == first]
    if not dups:
        return s, 0
    changed = 0
    for d in dups:
        block = d.group(0)
        before = s[: d.start()]
        h2 = None
        m = re.search(r'(<h2[^>]*>.*?</h2>)\s*$', before, re.S)
        if m:
            h2 = m.group(1)
        # remove the duplicate paragraph (and the heading that only introduced it)
        s = s[: d.start()] + s[d.end():]
        if h2:
            hs = s.rfind(h2)
            if hs >= 0 and hs < len(s):
                s = s[:hs] + s[hs + len(h2):]
            # put that heading above the intro that stays
            m0 = PARA.search(s)
            if m0:
                s = s[: m0.start()] + h2 + s[m0.start():]
        changed += 1
    return s, changed


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    pages = hit = 0
    for r in ROOTS:
        for p in sorted((ROOT / r).glob("*/index.html")):
            pages += 1
            new, n = fix(p)
            if n:
                hit += 1
                rel = p.relative_to(ROOT)
                if a.check:
                    print("DUP INTRO %s: %d" % (rel, n))
                else:
                    p.write_text(new, encoding="utf-8")
                    print("fixed %s: %d duplicate intro paragraph(s)" % (rel, n))
    print("catprose: %d page(s) checked, %d with a duplicate intro" % (pages, hit))
    return 1 if (a.check and hit) else 0


if __name__ == "__main__":
    sys.exit(main())
