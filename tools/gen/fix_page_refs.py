#!/usr/bin/env python3
"""Three leftovers on single pages, fixed from the page's own data.

1. /game/arrowmiz/ loaded itself inside its own player: the frame's u parameter
   was https://boxgames.online/game/arrowmiz/, so the marketing page opened
   inside the 800x600 player. It now points at the build the standalone page
   uses, /from-box-games/arrowmiz/build/arrowmaze-<build>.
2. /from-box-games/arrowmiz/ told search engines it was /games/: all four
   hreflang entries and og:url pointed at the listing. They now point at the
   page itself, in each language.
3. Four games still carried the 2048 og:title ("2048 - Play 2048 Free in Your
   Browser"): curve-free-kick, neo-traffic-rider-championship, nitrovenant-2,
   roll-rush-ice-cream-tycoon, in all three languages. og:title now repeats the
   page's own <title>, which was already right.

    python3 tools/gen/fix_page_refs.py            # report
    python3 tools/gen/fix_page_refs.py --write    # apply
"""
import argparse
import pathlib
import re
import sys
from urllib.parse import quote

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = {'en': ('game', ''), 'ar': ('ar/game', 'ar'), 'fr': ('fr/game', 'fr')}
BASE = 'https://boxgames.online'
BUILD = '/from-box-games/arrowmiz/build/arrowmaze-9869707f8df7'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--write', action='store_true')
    args = ap.parse_args()
    changed = []

    # 1. the self-referencing player
    for lang, (tree, pfx) in LANGS.items():
        p = ROOT / tree / 'arrowmiz' / 'index.html'
        if not p.exists():
            continue
        html = p.read_text(encoding='utf-8')
        m = re.search(r'data-src="([^"]*play-ext/\?u=)([^&"]+)([^"]*)"', html)
        if not m:
            continue
        target = quote(BUILD, safe='')
        if m.group(2) == target:
            continue
        new = html.replace(m.group(0), 'data-src="%s%s%s"' % (m.group(1), target, m.group(3)), 1)
        changed.append(('player', lang, 'arrowmiz', m.group(2)[:40] + ' -> ' + BUILD))
        if args.write:
            p.write_text(new, encoding='utf-8')

    # 2. the standalone page's own canonical language set
    for lang, pfx in (('en', ''), ('ar', 'ar'), ('fr', 'fr')):
        p = ROOT / (pfx + '/' if pfx else '') / 'from-box-games' / 'arrowmiz' / 'index.html'
        if not p.exists():
            continue
        html = p.read_text(encoding='utf-8')
        new = html
        for l in ('en', 'ar', 'fr', 'x-default'):
            url = '%s/%sfrom-box-games/arrowmiz/' % (BASE, '' if l in ('en', 'x-default') else l + '/')
            new = re.sub(r'(hreflang="%s" href=")[^"]+(")' % l, lambda mm: mm.group(1) + url + mm.group(2), new)
        new = re.sub(r'(property="og:url" content=")[^"]+(")',
                     lambda mm: mm.group(1) + '%s/%sfrom-box-games/arrowmiz/' % (BASE, '' if pfx == '' else pfx + '/') + mm.group(2),
                     new)
        if new != html:
            changed.append(('canonical', lang, 'from-box-games/arrowmiz', 'hreflang/og:url -> the page itself'))
            if args.write:
                p.write_text(new, encoding='utf-8')

    # 3. og:title that names 2048 on another game
    for lang, (tree, pfx) in LANGS.items():
        for p in sorted((ROOT / tree).glob('*/index.html')):
            slug = p.parent.name
            if slug == '2048':
                continue
            html = p.read_text(encoding='utf-8')
            og = re.search(r'property="og:title" content="([^"]*)"', html)
            title = re.search(r'<title>(.*?)</title>', html, re.S)
            if not og or not title or '2048' not in og.group(1) or '2048' in slug:
                continue
            new_title = title.group(1).strip()
            new = html.replace(og.group(0), 'property="og:title" content="%s"' % new_title, 1)
            changed.append(('og:title', lang, slug, og.group(1)[:40] + ' -> ' + new_title[:40]))
            if args.write:
                p.write_text(new, encoding='utf-8')

    for c in changed:
        print('  %-10s %-3s %-30s %s' % c)
    print('\n%d change(s) %s' % (len(changed), 'applied' if args.write else 'pending'))
    return 0 if (args.write or not changed) else 1


if __name__ == '__main__':
    sys.exit(main())
