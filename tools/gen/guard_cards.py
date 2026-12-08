#!/usr/bin/env python3
"""Fail the build if the cards section, a card game page or a cards sitemap entry is back.

The owner ordered the cards category deleted outright - not renamed, not redirected to,
gone. It has come back twice, once through a rebuild from an older source and once as
stale entries in a sitemap, so the rule is enforced here rather than remembered.

    python3 tools/gen/guard_cards.py        # exit 1 and list the offenders
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SKIP = ("tools", "assets", "dist", ".git", "node_modules")
CARD_SLUGS = {
    "solitaire-master", "solitaire-golf", "pyramid-solitaire-classic",
    "solitaire-tripeaks-harvest", "solitaire-zero-21", "spider-solitaire",
    "card-sequence", "card-pyramid-solitaire-classic",
}


def main():
    bad = []
    for p in ROOT.rglob("*"):
        rel = p.relative_to(ROOT)
        if any(part in SKIP or part.startswith(".") for part in rel.parts):
            continue
        s = str(rel)
        if "category/cards" in s:
            bad.append("%s (a cards category path)" % s)
        m = re.search(r"(?:^|/)game/([a-z0-9-]+)(?:/|$)", s)
        if m and m.group(1) in CARD_SLUGS:
            bad.append("%s (a card game page)" % s)
    for name in ("sitemap.xml", "sitemap-games.xml", "sitemap-categories.xml",
                 "sitemap-pages.xml", "_redirects", "robots.txt"):
        f = ROOT / name
        if not f.exists():
            continue
        t = f.read_text(encoding="utf-8", errors="replace")
        if "/category/cards/" in t:
            bad.append("%s still points at /category/cards/" % name)
        for slug in CARD_SLUGS:
            if "/game/%s/" % slug in t:
                bad.append("%s still lists /game/%s/" % (name, slug))
    if bad:
        print("REFUSED: the cards section must not exist, and these put it back:")
        for b in sorted(set(bad)):
            print("  " + b)
        raise SystemExit(1)
    print("cards guard: clean")


if __name__ == "__main__":
    main()
