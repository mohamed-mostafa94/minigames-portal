#!/usr/bin/env python3
"""Deprecated entry point - forwards to add_listing_cards.py, after a page check.

The icard-era code this file held stopped matching when the grids moved to the b2-c
card shape, and on today's pages it would have inserted a card after the first </a> on
the page instead of failing. It is kept so an existing call still does the right thing:

    python3 tools/gen/add_games.py              # sync every listing from the /games/ grid
    python3 tools/gen/add_games.py <slug> ...   # put these slugs on every listing

A named slug is refused unless its page exists at game/<slug>/index.html: a listing card
for a game with no page is a dead link, and add_listing_cards.py does not check that by
itself. Sitemaps are not written here any more - tools/gen/make_sitemaps.py builds them
from tools/gen/catalogue.json - so a new game is: catalogue record, page, this script,
then make_sitemaps.py.
"""
import pathlib, runpy, sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parents[1]

if __name__ == "__main__":
    slugs = [a for a in sys.argv[1:] if not a.startswith("-")]
    missing = [s for s in slugs if not (ROOT / "game" / s / "index.html").exists()]
    if missing:
        sys.exit("REFUSED: no page at game/<slug>/index.html for: %s" % ", ".join(missing))
    sys.argv = [str(HERE / "add_listing_cards.py")] + sys.argv[1:]
    runpy.run_path(str(HERE / "add_listing_cards.py"), run_name="__main__")
