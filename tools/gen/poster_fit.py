#!/usr/bin/env python3
"""poster_fit.py - on phones, make the game poster stack fit its box so the
logo and the small print are never clipped. Idempotent."""
import os, re, sys

CSS = ('<style data-fx="posterfit">'
       '@media(max-width:759px){'
       '.poster{gap:6px!important;padding:8px!important}'
       '.poster .poster-logo{width:clamp(96px,31%,112px)!important}'
       '.poster .play-circle{width:38px!important;height:38px!important}'
       '.poster .play-label{font-size:12.5px!important}'
       '.poster .play-sub{font-size:10px!important;line-height:1.25!important}'
       '.poster .play-hint{font-size:9.5px!important;line-height:1.2!important}'
       '}</style>')

def run(root):
    n = 0
    for dp, dn, fn in os.walk(root):
        dn[:] = [d for d in dn if d not in ('.git', 'node_modules', 'dist', '.next')]
        for f in fn:
            if not f.endswith('.html'):
                continue
            p = os.path.join(dp, f)
            h = open(p, encoding='utf-8').read()
            if 'data-fx="posterfit"' in h or 'class="poster"' not in h:
                continue
            open(p, 'w', encoding='utf-8').write(h.replace('</head>', CSS + '</head>', 1))
            n += 1
    return n

if __name__ == '__main__':
    print('game pages updated', run(sys.argv[1] if len(sys.argv) > 1 else '.'))
