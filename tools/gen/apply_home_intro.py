#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""The home page's introduction, held as data and put back on the page.

The owner's note (14 Dec, morning): the front page said almost nothing about what the site is.
The text lives in tools/gen/home_intro.json, one paragraph per language.

The owner's note (14 Dec, 14:18): the games come first on a phone, so the paragraph now lands
below the grid instead of above it. It is still the whole paragraph, never a truncated preview,
so the crawler reads every word. --lang keeps the change to one language when that is what the
owner asked for.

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
ANCHOR = '<div class="homefoot">'
INTRO = re.compile(r'<p class="b2-intro">.*?</p>\s*', re.S)


def main():
    dry = "--dry" in sys.argv
    only = sys.argv[sys.argv.index("--lang") + 1] if "--lang" in sys.argv else None
    data = json.loads(DATA.read_text(encoding="utf-8"))
    for lang, rel in PAGES.items():
        if only and lang != only:
            continue
        p = ROOT / rel
        if not p.exists():
            print("missing page:", rel)
            continue
        s = p.read_text(encoding="utf-8")
        s = INTRO.sub("", s, count=1)
        m = s.find(ANCHOR)
        if m < 0:
            print("no footer anchor:", rel)
            continue
        text = data[lang].replace("\n\n", " ")
        new = s[:m] + '<p class="b2-intro">%s</p>\n' % text + s[m:]
        if new != p.read_text(encoding="utf-8"):
            if not dry:
                p.write_text(new, encoding="utf-8")
            print("intro set:", rel, len(text.split()), "words")
        else:
            print("unchanged:", rel)
    return 0


if __name__ == "__main__":
    sys.exit(main())
