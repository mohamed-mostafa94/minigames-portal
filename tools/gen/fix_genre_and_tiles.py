#!/usr/bin/env python3
"""Three leftovers from the audit, all driven by the category pages.

  * 74 pages: the VideoGame JSON-LD named a genre the catalogue does not give
    that game. The genre is set to the category the game's own page is in.
  * 60 pages: tiles in the "More in" rail were labelled with the block's
    category instead of the tile game's own - arrowmiz shown as "Two player"
    on a Two player page though the catalogue lists it under Puzzle. Each
    tile's label is set from the catalogue for the game it links to.
  * 3 pages: the /games/ listing's own chip said 475 games while the page lists
    476. The chip is set to the number of game pages that exist.

    python3 tools/gen/fix_genre_and_tiles.py            # report
    python3 tools/gen/fix_genre_and_tiles.py --write    # apply
"""
import argparse
import json
import pathlib
import re
import sys
from collections import defaultdict

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = {'en': ('game', ''), 'ar': ('ar/game', 'ar'), 'fr': ('fr/game', 'fr')}


def catalogue():
    listing = {'en': defaultdict(set), 'ar': defaultdict(set), 'fr': defaultdict(set)}
    names = {'en': {}, 'ar': {}, 'fr': {}}
    for lang, (tree, pfx) in LANGS.items():
        for p in (ROOT / pfx / 'category').glob('*/index.html'):
            h = p.read_text(encoding='utf-8')
            slug = '/category/%s/' % p.parent.name
            for m in re.finditer(r'href="[^"]*?/game/([^/"]+)/"', h):
                listing[lang][m.group(1)].add(slug)
            for m in re.finditer(r'<a class="b2-ch[^"]*" href="([^"]+)"><span>(.*?)</span><b>', h):
                s = re.sub(r'^/(ar|fr)/', '/', m.group(1))
                if s.startswith('/category/'):
                    names[lang][s] = re.sub(r'<[^>]+>', '', m.group(2)).strip()
    return listing, names


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--write', action='store_true')
    ap.add_argument('--genre', action='store_true', help='also rewrite the VideoGame genre (935 pages; needs a naming decision first)')
    args = ap.parse_args()
    listing, names = catalogue()
    counts = {'genre': 0, 'tile': 0, 'chip': 0}

    for lang, (tree, pfx) in LANGS.items():
        for p in sorted((ROOT / tree).glob('*/index.html')):
            slug = p.parent.name
            cats = listing[lang].get(slug) or set()
            if len(cats) != 1:
                continue
            name = names[lang].get(next(iter(cats)))
            if not name:
                continue
            html = p.read_text(encoding='utf-8')
            new = html

            # 1. the VideoGame genre (opt-in: short form vs full category name is a copy decision)
            def fix_ld(mm):
                if not args.genre:
                    return mm.group(0)
                try:
                    data = json.loads(mm.group(1))
                except Exception:
                    return mm.group(0)
                hit = False
                for node in data.get('@graph', [data]):
                    if node.get('@type') == 'VideoGame':
                        g = node.get('genre')
                        gl = [x.lower() for x in g] if isinstance(g, list) else (g or '').lower()
                        if (isinstance(g, list) and len(gl) == 1 and gl[0] == name.lower()):
                            continue
                        if not isinstance(g, list) and gl == name.lower():
                            continue
                        if True:
                            node['genre'] = name
                            hit = True
                if not hit:
                    return mm.group(0)
                counts['genre'] += 1
                return '<script type="application/ld+json">%s</script>' % json.dumps(data, ensure_ascii=False)
            new = re.sub(r'<script[^>]*type="application/ld\+json"[^>]*>(.*?)</script>', fix_ld, new, flags=re.S)

            # 2. tile labels
            m = re.search(r'<div class="b2-nx">(.*?)</div>', new, re.S)
            if m:
                rail = m.group(1)
                fixed = rail
                for t in re.finditer(r'<a href="([^"]*?/game/([^/"]+)/)">(.*?)</a>', rail, re.S):
                    tslug = t.group(2)
                    tc = listing[lang].get(tslug) or set()
                    if len(tc) != 1:
                        continue
                    tn = names[lang].get(next(iter(tc)))
                    if not tn:
                        continue
                    block = t.group(0)
                    nb = re.sub(r'<i>.*?</i>', '<i>%s</i>' % tn, block, count=1)
                    if nb != block:
                        fixed = fixed.replace(block, nb, 1)
                        counts['tile'] += 1
                if fixed != rail:
                    new = new.replace(rail, fixed, 1)

            if new != html:
                if args.write:
                    p.write_text(new, encoding='utf-8')

    # 3. the /games/ chip count
    for lang, pfx in (('en', ''), ('ar', 'ar'), ('fr', 'fr')):
        p = ROOT / (pfx + '/' if pfx else '') / 'games' / 'index.html'
        if not p.exists():
            continue
        html = p.read_text(encoding='utf-8')
        n = len(list((ROOT / ('game' if lang == 'en' else lang + '/game')).glob('*/index.html')))
        new = re.sub(r'(<a class="b2-ch[^"]*" href="[^"]*/games/"><span>[^<]*</span><b>)(\d+)(</b>)',
                     lambda mm: mm.group(1) + str(n) + mm.group(3), html, count=1)
        if new != html:
            counts['chip'] += 1
            if args.write:
                p.write_text(new, encoding='utf-8')

    print('genre fixed on %d page(s), tile labels fixed on %d page(s), chip count on %d page(s)'
          % (counts['genre'], counts['tile'], counts['chip']))
    return 0


if __name__ == '__main__':
    sys.exit(main())
