#!/usr/bin/env python3
"""The cards at the end of the home page belong in a grid, not in the footer's flex row.

14 Dec 2026: six game cards sat as direct children of <div class="ends">, the block that holds the
"random game" and "back to top" buttons. That block is display:flex, so each card took
max-width:calc(50% - 4px) of the row and looked twice the size of the cards in the grid above it.

The fix is in the container, never in .b2-c: the six cards go into a .b2-g grid of their own, and
two scoped rules give that grid the full row and lift the 50% cap for its own cards only.

Idempotent: a page whose .ends already holds a .b2-g is left alone.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAGES = ("index.html", "ar/index.html", "fr/index.html")
VOID = {'img', 'br', 'hr', 'meta', 'link', 'input', 'source', 'path', 'circle', 'rect',
        'line', 'polygon', 'polyline', 'stop', 'ellipse', 'use'}
RULE = ('/* 14 Dec 2026: the six cards inside .ends sat in a flex row and took half the width.\n'
        '   They are in a grid now, like every other card row; .b2-c itself is untouched. */\n'
        '.ends>.b2-g{flex:1 1 100%}.ends .b2-c{max-width:none}')


def ends_span(s):
    i = s.find('<div class="ends">')
    if i < 0:
        return None
    depth = 0
    for m in re.finditer(r'<div\b|</div>', s[i:]):
        depth += -1 if m.group(0) == "</div>" else 1
        if depth == 0:
            return i, i + m.end()
    return None


def main():
    check = "--check" in sys.argv
    for rel in PAGES:
        p = ROOT / rel
        if not p.exists():
            print("missing:", rel); continue
        s = p.read_text(encoding="utf-8")
        span = ends_span(s)
        if span is None:
            print("no .ends:", rel); continue
        a, b = span
        block = s[a:b]
        new = s
        if 'class="b2-g"' not in block:
            cards = [m for m in re.finditer(r'<a class="b2-c[^"]*"[^>]*>.*?</a>', block, re.S)]
            if not cards:
                print("no cards in .ends:", rel); continue
            x, y = a + cards[0].start(), a + cards[-1].end()
            new = s[:x] + '<div class="b2-g">' + s[x:y] + '</div>' + s[y:]
            print("wrapped %d card(s): %s" % (len(cards), rel))
        else:
            print("cards already in a grid:", rel)
        if '.ends>.b2-g' not in new:
            i = new.find('</style>')
            if i < 0:
                print("no </style>:", rel); continue
            new = new[:i] + '\n' + RULE + '\n' + new[i:]
        if new != s and not check:
            p.write_text(new, encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
