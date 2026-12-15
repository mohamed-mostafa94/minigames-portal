#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Put the header Playgama unit under the nav bar, on every traffic page.

Main, 15 Dec 2026 22:11 (from Mohamed): a banner in the header. 728x90 on a desktop, a short
320x50 strip on a phone - deliberately not a square, because a square in the header eats a third
of the screen before the game is visible. Height reserved, one unit in the header, no refresh.

The slot goes immediately before <main>, which on every page type is right under the nav bar:
the game pages carry the bar as <div class="b2-gbar">, the listing and static pages as
<header class="b2-hd">. Placement name is banner_4 (banner_1..banner_3 are in use).

  python3 tools/gen/add_pg_header.py --dry
  python3 tools/gen/add_pg_header.py
"""
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SLOT = ('<div class="pg-ad pg-ad-hd" data-ad="banner_4" aria-hidden="true">'
        '<div id="pgadhd"></div></div>')


def insert(s):
    if 'data-ad="banner_4"' in s:
        return s, 'already'
    i = s.find('<main')
    if i < 0:
        return s, 'no-main'
    return s[:i] + SLOT + s[i:], 'ok'


def targets():
    for pre in ('', 'ar/', 'fr/'):
        base = ROOT / pre if pre else ROOT
        for f in sorted((base / 'game').glob('*/index.html')):
            yield f
        for f in sorted((base / 'category').glob('*/index.html')):
            yield f
        for f in (base / 'games' / 'index.html', base / 'index.html'):
            if f.exists():
                yield f


def main(argv):
    dry = '--dry' in argv
    tally = {}
    for f in targets():
        s = f.read_text(encoding='utf-8')
        out, why = insert(s)
        tally[why] = tally.get(why, 0) + 1
        if why == 'ok' and not dry:
            f.write_text(out, encoding='utf-8')
    print(tally, 'dry' if dry else 'written')


if __name__ == '__main__':
    main(sys.argv[1:])
