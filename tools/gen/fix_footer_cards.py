#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""The footer's "Cards" line pointed at /games/ - there is no cards shelf.

Owner's decision (14 Dec): no empty shelf for a name, and a link that lands on the same list as
"All games" is worse than no link. So the line comes out of every footer, in the three labels it
was written in (the Arabic footer carried both "Cards" and "ورق"). Idempotent: a second run finds
nothing to remove.

    python3 tools/gen/fix_footer_cards.py [--dry]
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LINE = re.compile(r'[ \t]*<a href="[^"]*games/">(?:Cards|Cartes|ورق)</a>\n?')


def main():
    dry = "--dry" in sys.argv
    changed = 0
    for p in sorted(ROOT.rglob("index.html")):
        if ".git" in p.parts or "tmpcopy" in p.parts:
            continue
        s = p.read_text(encoding="utf-8")
        new = LINE.sub("", s)
        if new != s:
            changed += 1
            if not dry:
                p.write_text(new, encoding="utf-8")
    print("footer cards link removed from %d page(s)" % changed)
    return 0


if __name__ == "__main__":
    sys.exit(main())
