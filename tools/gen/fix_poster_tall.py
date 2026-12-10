#!/usr/bin/env python3
"""On a phone the poster state gets real height.

The frame renders at the game's box while the poster shows, which on a 390 phone is a 219-293px
strip for a landscape game: a band, not a picture. This pass gives the poster state a 4:5 box on
phones so the art fills most of the first screen, and leaves everything else alone:

- object-fit:cover still fills the box, so the art is cropped rather than letterboxed. That is wanted.
- the playing state is untouched: b2.py already renders the game itself at --gpos, its true shape,
  so the game is never distorted.
- desktop is untouched: the frame keeps the game's own box there, where there is room for it.
- the rotation notice (body.rot-full) and the fullscreen/expand states are untouched.

Idempotent: the block is replaced if it is already there.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]

CSS = ('<style data-fx="postertall">'
 '/* phone, before play: the poster takes real height instead of a thin band */'
 '@media (max-width:759px){'
 'body:not(.playing):not(.expanded):not(.rot-full):not(.land-full) .stage-frame{'
 'aspect-ratio:4/5!important;height:auto!important}'
 '}'
 '</style>')

OLD = re.compile(r'<style data-fx="postertall">.*?</style>', re.S)


def pages():
    for base in ("game", "ar/game", "fr/game"):
        for f in sorted((ROOT / base).glob("*/index.html")):
            yield f


def main() -> int:
    n = 0
    for p in pages():
        s = p.read_text(encoding="utf-8")
        if 'class="stage-frame"' not in s and "class='stage-frame'" not in s:
            continue
        s = OLD.sub("", s)
        if "</head>" not in s:
            print("fix_poster_tall: no head on %s" % p)
            continue
        s = s.replace("</head>", CSS + "</head>", 1)
        p.write_text(s, encoding="utf-8")
        n += 1
    print("fix_poster_tall: %d pages" % n)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
