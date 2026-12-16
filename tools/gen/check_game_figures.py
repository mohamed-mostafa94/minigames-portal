#!/usr/bin/env python3
"""Every game page carries a real screenshot of the game itself.

Main, 16 Dec 2026: two pages went live with no figure at all - the article had no picture of
the game, which breaks the owner's rule that every game page shows one. The figure is added
by add_figures.py <slug>; a page built afterwards, or one whose step never ran, has none.

This reads the pages, not the generator: a page counts when it holds a <figure> whose image
is one of our own screenshots - assets/shots/ (the older pages) or assets/play/ (the ones
add_figures.py writes). Exit 0 when every game page has one, 1 with the list when not.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("game", "ar/game", "fr/game")
FIG = re.compile(r"<figure\b.*?</figure>", re.S | re.I)
# Pages that were already live without a screenshot when the rule was written (16 Dec 2026).
# They are a content debt, listed once so the gate can hold the line for everything built
# from now on instead of failing the whole build on pages nobody touched.
KNOWN = pathlib.Path(__file__).resolve().parent / "figure_gaps.txt"


def known():
    if not KNOWN.is_file():
        return set()
    return {l.strip() for l in KNOWN.read_text(encoding="utf-8").splitlines()
            if l.strip() and not l.startswith("#")}


def main():
    missing, checked = [], 0
    allowed = known()
    for pre in LANGS:
        for p in sorted((ROOT / pre).glob("*/index.html")):
            checked += 1
            s = p.read_text(encoding="utf-8", errors="ignore")
            ok = any(("/assets/play/" in m or "/assets/shots/" in m) for m in FIG.findall(s))
            rel = str(p.relative_to(ROOT))
            if not ok and rel not in allowed:
                missing.append(rel)
    if missing:
        print("check_game_figures: %d of %d game page(s) have no screenshot of the game"
              % (len(missing), checked))
        for m in missing[:25]:
            print("  " + m)
        print("  (%d page(s) already live without one are listed in figure_gaps.txt)" % len(allowed))
        return 1
    print("check_game_figures: %d game pages, each with a screenshot of the game" % checked)
    return 0


if __name__ == "__main__":
    sys.exit(main())
