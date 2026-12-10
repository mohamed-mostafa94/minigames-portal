#!/usr/bin/env python3
"""Put the menu button on a game page's bar.

b2.py writes the game bar with a back arrow where the hamburger belongs, and add_drawer swaps it.
add_drawer skips any page that already carries the drawer, so a page that arrives at that step with
its drawer already on it keeps the arrow and ships with no way to open the menu. That is how Arrow
Maze and its download page went live on 10 Dec with the bar but no hamburger.

This runs late and does the swap on its own: a page with the drawer and still carrying the back
arrow gets the menu button, in that page's language. Idempotent: a page that already has the button
is left alone.
"""
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import add_drawer as ad  # noqa: E402  (the drawer pass already owns the button and its labels)

ROOT = pathlib.Path(__file__).resolve().parents[2]
ARROW = re.compile(r'<a class="b2-bk"[^>]*>[^<]*</a>')


def lang_of(p):
    rel = p.relative_to(ROOT).parts
    return rel[0] if rel and rel[0] in ("ar", "fr") else ""


def main() -> int:
    pages = fixed = 0
    for p in sorted(ROOT.rglob("index.html")):
        rel = str(p.relative_to(ROOT))
        if rel.startswith(("tools/", "tmpcopy/", "node_modules/")):
            continue
        s = p.read_text(encoding="utf-8", errors="ignore")
        if 'class="b2-gbar"' not in s or 'id="navDrawer"' not in s:
            continue
        pages += 1
        if 'id="menuBtn"' in s or not ARROW.search(s):
            continue
        lang = lang_of(p)
        btn = ad.MENU % ad.LANGS[lang][4]
        s = ARROW.sub(lambda _m: btn, s, count=1)
        p.write_text(s, encoding="utf-8")
        fixed += 1
    print("fix_gbar_menu: %d pages with a game bar and a drawer, %d given the menu button" % (pages, fixed))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
