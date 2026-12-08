#!/usr/bin/env python3
"""Take the dead Cards link out of the footer.

The cards section was deleted, the page never existed, and the footer still offered the link.
The page is a 301 to the games index now, so the link is pointless; a visitor who taps it
should land on the index from the index, not from a footer entry for a section that is gone.

    python3 tools/gen/fix_footer_cards.py
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
SKIP = {"tools", "assets", "dist", ".git", "node_modules"}


def main():
    changed = 0
    for p in ROOT.rglob("*.html"):
        rel = p.relative_to(ROOT)
        if any(part in SKIP or part.startswith(".") for part in rel.parts):
            continue
        t = p.read_text(encoding="utf-8", errors="replace")
        t2 = re.sub(r'\n[ \t]*<a href="[^"]*category/cards/">[^<]*</a>', "", t)
        if t2 != t:
            p.write_text(t2, encoding="utf-8")
            changed += 1
    print("footer cards link removed from %d pages" % changed)


if __name__ == "__main__":
    main()
