#!/usr/bin/env python3
"""The game lives inside the frame, and the frame never leaves the stage.

The owner reported games rendering outside the frame. Whatever paints inside the frame is clipped to it,
and in the player the stage carries the phone's safe-area padding, so the game box is the visible area
rather than the raw viewport: a game's own top bar no longer lands under the status bar or the notch.
The frame box is computed from the stage's client box in site.js, which excludes that padding.
"""
import pathlib

STYLE = ('<style data-fx="clip">'
 '/* nothing inside the frame paints outside it */'
 '.stage-frame{overflow:hidden!important;max-width:100%!important;max-height:100%!important}'
 '.stage-frame>iframe,.stage-frame>img,.stage-frame>canvas,.stage-frame>.bg-load{'
 'max-width:100%!important;max-height:100%!important}'
 '/* the player gives the game the safe area, not the raw viewport */'
 'body.playing .stage{padding:env(safe-area-inset-top) env(safe-area-inset-right) '
 'env(safe-area-inset-bottom) env(safe-area-inset-left)!important}'
 'body.playing .stage:fullscreen,body.playing.expanded .stage{padding:env(safe-area-inset-top) '
 'env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)!important}'
 '/* the next-up strip overflows its own box at four columns: the labels are nowrap and the grid items '
 'refused to shrink, so the whole page scrolled sideways. With zoom off that would be a hard pan. */'
 '.b2-nx{overflow:hidden!important}.b2-nx a{min-width:0!important}.b2-nx b{min-width:0}'
 '</style>')

def main():
    n = 0
    for p in sorted(pathlib.Path('.').rglob('*.html')):
        if p.parts[0] == 'dist':
            continue
        s = p.read_text(encoding='utf-8')
        if 'id="closeBtn"' not in s or 'data-fx="clip"' in s:
            continue
        s = s.replace('</head>', STYLE + '</head>', 1)
        p.write_text(s, encoding='utf-8')
        n += 1
    print('pages given the clip and safe-area rules:', n)

if __name__ == '__main__':
    main()
