#!/usr/bin/env python3
"""game_dark.py - give game pages the dark theme tokens + page background.
The theme block on these pages only carried [data-theme="light"], so the page
stayed white in dark mode. Idempotent."""
import os, sys

CSS = ('<style data-fx="gamedark">'
 '[data-theme="dark"]{--bg1:#0B1220;--bg2:#0E1730;--bg:#0B1220;--card:#141C31;'
 '--sf:#141C31;--line:#25304A;--txt:#E8ECF5;--dim:#93A0B8;--mut:#93A0B8;'
 '--acc:#C6F94D;--onacc:#0A0A0B;--teal:#2DD4BF;--glass:rgba(255,255,255,.06);'
 'color-scheme:dark}'
 'html{background:var(--bg1,#F4F5F7)}'
 'body{background:var(--bg1,#F4F5F7);color:var(--txt,#15181D)}'
 '</style>')

def run(root):
    n = 0
    for dp, dn, fn in os.walk(root):
        dn[:] = [d for d in dn if d not in ('.git','node_modules','dist','.next','from-box-games')]
        for f in fn:
            if not f.endswith('.html'):
                continue
            p = os.path.join(dp, f)
            h = open(p, encoding='utf-8').read()
            if 'data-fx="gamedark"' in h or '[data-theme="dark"]' in h or 'class="poster"' not in h:
                continue
            open(p, 'w', encoding='utf-8').write(h.replace('</head>', CSS + '</head>', 1))
            n += 1
    return n

if __name__ == '__main__':
    print('gamedark pages', run(sys.argv[1] if len(sys.argv) > 1 else '.'))
