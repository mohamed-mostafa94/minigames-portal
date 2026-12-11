#!/usr/bin/env python3
"""Write assets/data/live-slugs.txt: every game slug that already has a live page.

The triage lines fetch this before packing a game, so a game we have published does not
come back as a candidate. The list is read from sitemap-games.xml, which make_sitemaps.py
has just regenerated from the pages that exist, rather than from the working tree: a stale
directory left behind by a removed game (game/box-tower) is not a live page and must not
be in the list.
"""
import datetime
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "assets" / "data" / "live-slugs.txt"


def main():
    sm = ROOT / "sitemap-games.xml"
    slugs = sorted(set(re.findall(r"<loc>https://boxgames\.online/game/([^/<]+)/</loc>",
                                  sm.read_text(encoding="utf-8"))))
    if not slugs:
        raise SystemExit("sitemap-games.xml names no game pages; refusing to write an empty list")
    # No wall-clock stamp: this file is pipeline output, and a timestamp made every run differ
    # from the one before, so two identical builds never produced an identical tree.
    body = "\n".join([
        "# boxgames.online live game slugs",
        "# generated from sitemap-games.xml | %d games | page URL: https://boxgames.online/game/<slug>/" % len(slugs),
        "# one slug per line; anything here already has a page, do not pack it again",
    ] + slugs) + "\n"
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(body, encoding="utf-8")
    print("live-slugs.txt: %d slugs, %d bytes" % (len(slugs), len(body)))


if __name__ == "__main__":
    main()
