#!/usr/bin/env python3
"""Zoom off, site-wide.

The owner asked for the page to stop growing and shrinking with the screen. Two mechanisms do that on a
phone: the viewport meta lets a pinch or a double tap scale the page, and the browser's text inflation
resizes type on its own. Both are switched off here, and every tap target gets touch-action:manipulation
so a double tap is a double tap and never a zoom.
"""
import pathlib

TARGET = ('name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, '
          'user-scalable=no, viewport-fit=cover"')
VARIANTS = [
 'name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover"',
 'name="viewport" content="width=device-width, user-scalable=no, initial-scale=1.0, viewport-fit=cover"',
 'name="viewport" content="width=device-width, initial-scale=1"',
 'name="viewport" content="width=device-width,initial-scale=1"',
]

STYLE = ('<style data-fx="zoom">'
 'html{-webkit-text-size-adjust:100%;text-size-adjust:100%}'
 'a,button,summary,label,input,select,textarea,[role="button"],.poster,.icard,.tile{'
 'touch-action:manipulation;-ms-touch-action:manipulation}'
 '</style>')

def main():
    n = 0
    for p in sorted(pathlib.Path('.').rglob('*.html')):
        if p.parts[0] == 'dist':
            continue
        s = p.read_text(encoding='utf-8')
        o = s
        for v in VARIANTS:
            if v in s:
                s = s.replace(v, TARGET)
        if 'data-fx="zoom"' not in s:
            s = s.replace('</head>', STYLE + '</head>', 1)
        if s != o:
            p.write_text(s, encoding='utf-8')
            n += 1
    print('pages with zoom locked:', n)

if __name__ == '__main__':
    main()
