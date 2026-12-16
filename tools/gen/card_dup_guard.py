#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""One card per game per grid.

A game linked twice inside the same grid is a visible duplicate to the reader and it inflates every
count taken from that page. This scans every page that carries game cards and fails on a slug that
appears more than once in the grid, naming the page and the slug.

    python3 tools/gen/card_dup_guard.py          # exit 1 on any duplicate card
    python3 tools/gen/card_dup_guard.py --fix    # drop the later copies, first occurrence wins
"""
import collections
import glob
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
CARD = re.compile(r'<a class="b2-c" href="[^"]*?/game/([a-z0-9-]+)/".*?</a>', re.S)


def pages():
    out = ["index.html", "ar/index.html", "fr/index.html", "games/index.html",
           "ar/games/index.html", "fr/games/index.html"]
    for pat in ("category/*/index.html", "ar/category/*/index.html", "fr/category/*/index.html",
                "tag/*/index.html", "games-like/*/index.html"):
        out += sorted(p.relative_to(ROOT).as_posix() for p in ROOT.glob(pat))
    return [p for p in dict.fromkeys(out) if (ROOT / p).exists()]


def main():
    fix = "--fix" in sys.argv
    bad = 0
    for rel in pages():
        p = ROOT / rel
        s = p.read_text(encoding="utf-8")
        blocks = list(CARD.finditer(s))
        slugs = [m.group(1) for m in blocks]
        dups = {k: v for k, v in collections.Counter(slugs).items() if v > 1}
        if not dups:
            continue
        if not fix:
            print("%-34s %d duplicate card(s): %s" % (rel, sum(v - 1 for v in dups.values()),
                                                      ", ".join(sorted(dups))))
            bad += 1
            continue
        seen, drop = set(), []
        for m in blocks:
            if m.group(1) in seen:
                drop.append(m)
            else:
                seen.add(m.group(1))
        for m in reversed(drop):
            s = s[:m.start()] + s[m.end():]
        p.write_text(s, encoding="utf-8")
        print("%-34s removed %d later card(s): %s" % (rel, len(drop), ", ".join(sorted(dups))))
    if not fix:
        print("card dup guard: %d page(s) with duplicate cards" % bad)
        return 1 if bad else 0
    return 0


if __name__ == "__main__":
    sys.exit(main())
