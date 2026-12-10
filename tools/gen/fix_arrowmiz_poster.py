#!/usr/bin/env python3
"""Arrow Maze's poster is the game's logo, composed at the stage's own 540x960.

The poster was the old gameplay screenshot. The art for this game is a square logo, so a plain
cover crop cut it; the image shipped here is that logo sharp at full width over a blurred,
darkened copy of itself, which fills a 540x960 stage with no bars. Only this game: a game whose
poster is a screenshot keeps its screenshot.

Idempotent.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
NEW = "arrowmiz-1-v2.jpg"
PAGES = (("game/arrowmiz/index.html", "../../assets/shots/"),
         ("ar/game/arrowmiz/index.html", "../../../assets/shots/"),
         ("fr/game/arrowmiz/index.html", "../../../assets/shots/"))


def main() -> int:
    n = 0
    for rel, pre in PAGES:
        p = ROOT / rel
        if not p.exists():
            continue
        s = p.read_text(encoding="utf-8")
        s2 = re.sub(r'(<img class="poster-bg" src=")([^"]*)(")',
                    lambda m: m.group(1) + pre + NEW + m.group(3), s, count=1)
        if s2 != s:
            p.write_text(s2, encoding="utf-8")
            n += 1
    print("fix_arrowmiz_poster: %d pages" % n)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
