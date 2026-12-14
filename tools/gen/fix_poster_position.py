#!/usr/bin/env python3
"""Pin the poster to its top on every breakpoint, not just on desktop.

The poster's art is taller than the box it sits in, so `object-fit:cover` always crops something.
Which edge it crops is decided by `object-position`, and the top is where the game's title and its
HUD row live. A phone rule that centred the crop (`object-position:50% 50%`) cut exactly that row
off: measured 14 Dec 2026 on `snake-2026` at a 390px viewport, the computed value was
`fit=cover pos=50% 50%` in a 388x485 box holding a 388x629 image - 144 px of overflow, 72 cut from
the top and 72 from the bottom. The desktop rule already said `50% 0`; the phone rule outranked it
(`body:not(.playing) .stage-port .poster-bg` is more specific than `.stage-port .poster-bg`).

So this pass does two things, on every game page:

  * the phone rule in fix_poster_tall.py is written as `50% 0`, so a fresh build stops reintroducing it;
  * a `posterpos` block is appended last in <head> that states `50% 0` for the poster at the same
    specificity as every rule that could outrank it, and at the breakpoints those rules use.

Last in the head wins a specificity tie, so the block settles the question on any page, whatever
pass wrote what before it. Idempotent: the block is replaced, not added twice.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
MARK = '<style data-fx="posterpos">'
BLOCK = (
    '<style data-fx="posterpos">'
    '/* 14 Dec 2026: the poster is pinned to its top on every breakpoint, phone included. */'
    '.stage-port .poster-bg{object-position:50% 0!important}'
    'body:not(.playing) .stage-port .poster-bg{object-position:50% 0!important}'
    '@media (max-width:759px){body:not(.playing) .stage-port .poster-bg{object-position:50% 0!important}}'
    '@media (max-width:820px){.poster-bg{object-position:50% 0!important}}'
    '</style>'
)
OLD = re.compile(r'<style data-fx="posterpos">.*?</style>', re.S)


def pages():
    for base in ("game", "ar/game", "fr/game"):
        for f in sorted((ROOT / base).glob("*/index.html")):
            yield f


def main() -> int:
    n = changed = 0
    for p in pages():
        s = p.read_text(encoding="utf-8")
        if 'class="stage-frame"' not in s and "class='stage-frame'" not in s:
            continue
        n += 1
        if MARK in s:
            new = OLD.sub(BLOCK, s, count=1)
        else:
            if "</head>" not in s:
                print("fix_poster_position: no </head> on %s" % p)
                continue
            new = s.replace("</head>", BLOCK + "</head>", 1)
        if new != s:
            p.write_text(new, encoding="utf-8")
            changed += 1
    print("poster position: %d game pages, %d rewritten" % (n, changed))
    return 0


if __name__ == "__main__":
    sys.exit(main())
