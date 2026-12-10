#!/usr/bin/env python3
"""Arrow Maze is a portrait game, and the page has to say so in the stage's geometry.

The page shipped with --gar:800/600 - the template's landscape default - while its poster and its
own class said portrait. The stage therefore believed the game was landscape: it letterboxed, it
dragged the page below it out of shape, and a phone that started the game saw it flip. The game
itself is 540x960. This pass writes that pair, and only that pair, into the three pages.

--gar / --garr / --garp describe the stage box; --gpos / --gposr describe the game. Both are the
game's real shape here.

Idempotent.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
GEOM = "--gar:540/960;--garr:1.77778;--garp:0.56250;--gpos:540/960;--gposr:0.56250"
PAGES = ("game/arrowmiz/index.html", "ar/game/arrowmiz/index.html", "fr/game/arrowmiz/index.html")
OLD = re.compile(r"--gar:\d+/\d+;--garr:[\d.]+;--garp:[\d.]+;--gpos:\d+/\d+;--gposr:[\d.]+")


def main() -> int:
    n = 0
    for rel in PAGES:
        p = ROOT / rel
        if not p.exists():
            continue
        s = p.read_text(encoding="utf-8")
        s2, k = OLD.subn(GEOM, s, count=1)
        if k and s2 != s:
            p.write_text(s2, encoding="utf-8")
            n += 1
    print("fix_arrowmiz_geom: %d pages" % n)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
