#!/usr/bin/env python3
"""Make the expand (fullscreen) control visible before play and on phones.

The player-controls pass moves Close and Expand into .stage-ctl, which it leaves
display:none until body.playing, and site.css hides .expand-btn under 820px and in
short landscape. That left no fullscreen control before a game started and none on
a phone. This pass appends one late style block that keeps the stage controls on
the page at all times (Close stays hidden until play, as the markup says) and keeps
Expand shown at every width. site.js already wires the real Fullscreen API on the
stage with a CSS fallback, so nothing else changes.

Idempotent: pages that already carry the block are left alone.
"""
import glob
import os

MARK = 'data-fx="expandvis"'
STYLE = (
    '<style data-fx="expandvis">\n'
    '.stage-ctl{display:flex!important}\n'
    '.stage-ctl #closeBtn[hidden]{display:none!important}\n'
    '@media (max-width:820px){html body .stage-ctl .expand-btn{display:inline-flex!important}}\n'
    '@media (orientation:landscape) and (max-height:520px){html body .stage-ctl .expand-btn{display:inline-flex!important}}\n'
    '/* the control is a 44px round button: one icon at a time, never the expand, collapse and back glyphs stacked */\n'
    '.stage-ctl .expand-btn .ic-expand,.stage-ctl .expand-btn .ic-collapse,.stage-ctl .expand-btn .ic-back{display:none!important}\n'
    '.stage-ctl .expand-btn[aria-pressed="false"] .ic-expand{display:block!important}\n'
    '.stage-ctl .expand-btn[aria-pressed="true"] .ic-back{display:block!important}\n'
    '</style>\n'
)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def pages():
    for pat in ('game/*/index.html', 'ar/game/*/index.html', 'fr/game/*/index.html'):
        for p in sorted(glob.glob(os.path.join(ROOT, pat))):
            yield p


def main():
    written = skipped = 0
    for p in pages():
        s = open(p, encoding='utf-8').read()
        if MARK in s:
            a = s.find('<style data-fx="expandvis">')
            b = s.find('</style>', a) + len('</style>\n')
            if s[a:b] == STYLE:
                skipped += 1
                continue
            s = s[:a] + STYLE + s[b:]
            open(p, 'w', encoding='utf-8').write(s)
            written += 1
            continue
        i = s.rfind('</head>')
        if i < 0:
            continue
        s = s[:i] + STYLE + s[i:]
        open(p, 'w', encoding='utf-8').write(s)
        written += 1
    print('expandvis: wrote %d pages, %d already had it' % (written, skipped))


if __name__ == '__main__':
    main()
