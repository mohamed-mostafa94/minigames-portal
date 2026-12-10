#!/usr/bin/env python3
"""The games list must not hand a phone a tile it cannot play.

The home grid and the category grids already hide keyboard-only games on a narrow screen
(@media max-width:820px, .b2-c.kb{display:none}). The list pages are built from a different
template and never got that rule, so /ar/games/ at 390 showed 19 of its 60 tiles as unplayable.
This puts the same rule on the list pages, and nothing else.

Idempotent.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
CSS = ('<style data-fx="kblist">'
 '/* a phone gets no tile it cannot play: the list template was missing the rule the grids have */'
 '@media (max-width:820px){.b2-c.kb{display:none!important}}'
 '</style>')
PAGES = ("games/index.html", "ar/games/index.html", "fr/games/index.html")


def main() -> int:
    n = 0
    for rel in PAGES:
        p = ROOT / rel
        if not p.exists():
            continue
        s = p.read_text(encoding="utf-8")
        s = re.sub(r'<style data-fx="kblist">.*?</style>', "", s, count=1, flags=re.S)
        if "</head>" not in s:
            continue
        p.write_text(s.replace("</head>", CSS + "</head>", 1), encoding="utf-8")
        n += 1
    print("fix_kb_list: %d pages" % n)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
