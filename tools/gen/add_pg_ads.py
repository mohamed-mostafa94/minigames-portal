#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Put the two Playgama banners on the pages, with the space reserved before the ad arrives.

Main, 15 Dec 2026 21:41: the space is the non-negotiable part - the container carries a
min-height (90px desktop / 250px mobile) so a late or missing ad never moves the page.

  banner_1  game pages      between the games rail and the article heading (before .b2-gh)
  banner_2  listing pages   at the end of the list, before the footer

Nothing is refreshed from our side: Playgama runs its own 45s cycle.

  python3 tools/gen/add_pg_ads.py            # EN pages
  python3 tools/gen/add_pg_ads.py --all      # every language
  python3 tools/gen/add_pg_ads.py --dry
"""
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
CLID = 'p_0c7475ba-8686-4b0c-b124-759cb9eedd57'
# 16 Dec 2026: the SDK is no longer written into the HTML - pg-ads.v2.js injects it when a slot
# approaches the viewport (it was 609 kB raw on every page, ad or no ad).
SDK = ''
LOCAL = '<script src="/assets/pg-ads.v2.js" defer></script>'
HEAD_ANCHOR = '<link rel="stylesheet" href="/assets/overrides.css">'

AD1 = ('<div class="pg-ad pg-ad-1" data-ad="banner_1" aria-hidden="true">'
       '<div id="pgad1"></div></div>')
AD2 = ('<div class="pg-ad pg-ad-2" data-ad="banner_2" aria-hidden="true">'
       '<div id="pgad2"></div></div>')


def insert_head(s):
    if 'playgama.com/ads/v0.3.js' in s:
        return s, False
    if HEAD_ANCHOR not in s:
        return s, False
    return s.replace(HEAD_ANCHOR, HEAD_ANCHOR + SDK + LOCAL, 1), True


def game_page(s):
    if 'data-ad="banner_1"' in s:
        return s, False
    i = s.find('<div class="b2-gh">')
    if i < 0:
        return s, False
    return s[:i] + AD1 + s[i:], True


def listing_page(s):
    if 'data-ad="banner_2"' in s:
        return s, False
    i = s.find('</main><footer')
    if i < 0:
        i = s.find('<footer')
    if i < 0:
        return s, False
    return s[:i] + AD2 + s[i:], True


def targets(all_langs):
    pre = [''] if all_langs else []
    pre = ['', 'ar/', 'fr/'] if all_langs else ['']
    for p in pre:
        base = ROOT / p if p else ROOT
        for f in sorted((base / 'game').glob('*/index.html')):
            yield f, 'game'
        for f in sorted((base / 'category').glob('*/index.html')):
            yield f, 'list'
        g = base / 'games' / 'index.html'
        if g.exists():
            yield g, 'list'
    for home in (ROOT / 'index.html', ROOT / 'ar' / 'index.html', ROOT / 'fr' / 'index.html'):
        if home.exists():
            yield home, 'list'


def main(argv):
    dry = '--dry' in argv
    changed = {'head': 0, 'game': 0, 'list': 0}
    for path, kind in targets('--all' in argv):
        s = path.read_text(encoding='utf-8')
        s2, h = insert_head(s)
        s3, body = game_page(s2) if kind == 'game' else listing_page(s2)
        if not (h or body):
            continue
        changed['head'] += 1 if h else 0
        changed['game' if kind == 'game' else 'list'] += 1 if body else 0
        if not dry:
            path.write_text(s3, encoding='utf-8')
    print('add_pg_ads: head %(head)d · banner_1 %(game)d · banner_2 %(list)d%s'
          % dict(changed, **{}) if False else
          'add_pg_ads: head %d · banner_1 %d · banner_2 %d%s'
          % (changed['head'], changed['game'], changed['list'], ' (dry)' if dry else ''))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
