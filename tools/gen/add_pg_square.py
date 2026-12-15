#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Put the square Playgama unit inside the article body on game pages.

Main, 15 Dec 2026 22:09 (relayed from Mohamed): a square unit - 300x250 on a phone, 336x280 on
a desktop - inside the article text, centred, after about the first two paragraphs, between two
paragraphs and never inside one. Height reserved before the ad arrives, one unit per page, no
refresh from our side. banner_1 under the games rail stays exactly as it is: this is an addition,
not a replacement.

The slot is a sibling of the paragraphs, inserted after the second </p> inside <div class="article">
(and after the "Read more" button when one follows those paragraphs, so the ad is not wedged
between a paragraph and its own control). banner_3 is the placement: banner_1 and banner_2 are
already in use, and the SDK accepts banner_1..banner_4.

  python3 tools/gen/add_pg_square.py --dry
  python3 tools/gen/add_pg_square.py            # every language
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SLOT = ('<div class="pg-ad pg-ad-sq" data-ad="banner_3" aria-hidden="true">'
        '<div id="pgadsq"></div></div>')
KH_MORE = re.compile(r'\s*<button class="kh-more"[^>]*>.*?</button>', re.S)


def insert(s):
    if 'data-ad="banner_3"' in s:
        return s, 'already'
    a = s.find('<div class="article">')
    if a < 0:
        return s, 'no-article'
    pos = a
    for _ in range(2):
        i = s.find('<p', pos)
        if i < 0:
            return s, 'lt2p'
        j = s.find('</p>', i)
        if j < 0:
            return s, 'lt2p'
        pos = j + 4
    m = KH_MORE.match(s, pos)
    if m:
        pos = m.end()
    return s[:pos] + SLOT + s[pos:], 'ok'


def main(argv):
    dry = '--dry' in argv
    tally = {}
    for pre in ('', 'ar/', 'fr/'):
        base = ROOT / pre if pre else ROOT
        files = sorted((base / 'game').glob('*/index.html'))
        files += sorted((base / 'category').glob('*/index.html'))
        g = base / 'games' / 'index.html'
        if g.exists():
            files.append(g)
        for f in files:
            s = f.read_text(encoding='utf-8')
            out, why = insert(s)
            tally[why] = tally.get(why, 0) + 1
            if why == 'ok' and not dry:
                f.write_text(out, encoding='utf-8')
    print(tally, 'dry' if dry else 'written')


if __name__ == '__main__':
    main(sys.argv[1:])
