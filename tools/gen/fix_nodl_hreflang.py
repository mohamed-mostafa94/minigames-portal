#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Point the three "games without download" pages at each other with hreflang.

The three are one page in three languages but not one slug: English and Arabic sit at
/games-without-download/, French at /fr/jeux-en-ligne-pc/. Without alternates Google treats
them as three unrelated pages. Idempotent: it strips its own links first, so running it after
any builder leaves exactly four alternate lines per page.

    python3 tools/gen/fix_nodl_hreflang.py
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]

PAGES = [
    ("en", "games-without-download/index.html"),
    ("ar", "ar/games-without-download/index.html"),
    ("fr", "fr/jeux-en-ligne-pc/index.html"),
]
LINKS = [
    ("en", "https://boxgames.online/games-without-download/"),
    ("ar", "https://boxgames.online/ar/games-without-download/"),
    ("fr", "https://boxgames.online/fr/jeux-en-ligne-pc/"),
    ("x-default", "https://boxgames.online/games-without-download/"),
]
OWN = {u for _, u in LINKS}
TAG = '<link rel="alternate" hreflang="%s" href="%s">'


def main():
    block = "\n".join(TAG % (c, u) for c, u in LINKS)
    for lang, rel in PAGES:
        p = ROOT / rel
        if not p.exists():
            print("skip (missing): %s" % rel)
            continue
        s = p.read_text(encoding="utf-8")
        # drop our own alternates, and only ours
        s = re.sub(r'<link rel="alternate" hreflang="[^"]*" href="([^"]*)">\n?',
                   lambda m: "" if m.group(1) in OWN else m.group(0), s)
        m = re.search(r'<link rel="canonical" href="[^"]*">', s)
        if not m:
            raise SystemExit("no canonical in %s" % rel)
        s = s[:m.end()] + "\n" + block + s[m.end():]
        p.write_text(s, encoding="utf-8")
        print("hreflang x4 -> %s" % rel)


if __name__ == "__main__":
    main()
