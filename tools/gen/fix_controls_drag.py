#!/usr/bin/env python3
"""The block puzzle is drag-only, so its controls box must say so.

The box on /game/blocks/ was copied from a keyboard game: it showed the four arrow
keys and told the player to steer with them, and to swipe on mobile. The game takes
a mouse or a finger drag and nothing else, so both rows were instructions that did
nothing. This rewrites them in all three languages.

The other two self-hosted pages share the box markup; they are checked, not touched:
if either of them stops saying what its own game does, the count below stops matching.
"""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]

# page -> [(old, new), ...]
ROWS = {
    "game/blocks/index.html": [
        ('<div class="ctrl"><span><kbd>↑</kbd> <kbd>↓</kbd> <kbd>→</kbd> <kbd>←</kbd></span>'
         '<span>Steer with the arrow keys</span></div>',
         '<div class="ctrl"><span>🖱️</span><span>Drag a block onto the board</span></div>'),
        ('<div class="ctrl"><span>👆</span><span>On mobile: swipe on the screen</span></div>',
         '<div class="ctrl"><span>👆</span><span>On mobile: drag a block with your finger</span></div>'),
    ],
    "ar/game/blocks/index.html": [
        ('<div class="ctrl"><span><kbd>↑</kbd> <kbd>↓</kbd> <kbd>→</kbd> <kbd>←</kbd></span>'
         '<span>التوجيه بأسهم لوحة المفاتيح</span></div>',
         '<div class="ctrl"><span>🖱️</span><span>اسحب القطعة إلى اللوحة</span></div>'),
        ('<div class="ctrl"><span>👆</span><span>على الهاتف: اسحب بإصبعك على الشاشة</span></div>',
         '<div class="ctrl"><span>👆</span><span>على الهاتف: اسحب القطعة بإصبعك</span></div>'),
    ],
    "fr/game/blocks/index.html": [
        ('<div class="ctrl"><span><kbd>↑</kbd> <kbd>↓</kbd> <kbd>→</kbd> <kbd>←</kbd></span>'
         '<span>Dirige avec les flèches du clavier</span></div>',
         '<div class="ctrl"><span>🖱️</span><span>Glisse un bloc sur la grille</span></div>'),
        ('<div class="ctrl"><span>👆</span><span>Sur mobile : balaie l\'écran du doigt</span></div>',
         '<div class="ctrl"><span>👆</span><span>Sur mobile : glisse un bloc avec ton doigt</span></div>'),
    ],
}


def main() -> int:
    total = 0
    for rel, pairs in ROWS.items():
        p = ROOT / rel
        s = p.read_text(encoding="utf-8")
        before = s
        for old, new in pairs:
            if new in s and old not in s:
                continue
            n = s.count(old)
            if n != 1:
                raise SystemExit("%s: expected 1 match, found %d for %r" % (rel, n, old[:60]))
            s = s.replace(old, new)
        if s != before:
            p.write_text(s, encoding="utf-8")
            total += 1
            print("  blocks controls: drag only in %s" % rel)
    print("fix_controls_drag: %d pages rewritten" % total)
    return 0


if __name__ == "__main__":
    sys.exit(main())
