#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""make_search_index.py - add every published game to the site search index.

Main, 20 Dec 2026 02:44: the search reads assets/bx-index-<lang>.json, and the file is written by
the v3 builder only when the builder runs. A game published afterwards (1-speed-click) never
reached it, so the search answered 650 games while the registry held 651. This script adds the
missing published games to the three files, taking the title from the page's own h1 and the
category from the registry, and leaves the entries already there untouched.
"""
import json, re, sys, os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LANGS = ('en', 'ar', 'fr')
PRE = {'en': '', 'ar': 'ar/', 'fr': 'fr/'}


def h1_of(path):
    try:
        h = open(path, encoding='utf-8').read()
    except OSError:
        return None
    m = re.search(r'<h1[^>]*>(.*?)</h1>', h, re.S)
    if not m:
        return None
    t = re.sub(r'<[^>]+>', '', m.group(1))
    return re.sub(r'\s+', ' ', t).strip()


def main():
    reg = json.load(open(os.path.join(ROOT, 'registry.json'), encoding='utf-8'))
    games = reg.get('games') or reg.get('items') or []
    pub = {g['slug']: g for g in games if g.get('status') == 'published'}
    total = 0
    for lang in LANGS:
        p = os.path.join(ROOT, 'assets', 'bx-index-%s.json' % lang)
        idx = json.load(open(p, encoding='utf-8'))
        have = {e[0] for e in idx}
        added = []
        for slug, g in pub.items():
            if slug in have:
                continue
            title = h1_of(os.path.join(ROOT, PRE[lang], 'game', slug, 'index.html'))
            if not title:
                print('MISSING PAGE %s [%s]' % (slug, lang))
                continue
            added.append([slug, title, '/assets/thumbs/v3/%s-i.webp' % slug, g.get('category') or '',
                          title, '/assets/thumbs/v3/%s.webp' % slug])
        if added:
            idx.extend(added)
            open(p, 'w', encoding='utf-8').write(json.dumps(idx, ensure_ascii=False, separators=(',', ':')))
        print('%-2s entries %d -> %d (+%d)' % (lang, len(have), len(idx), len(added)))
        total += len(added)
    print('registry published=%d' % len(pub))
    return 0


if __name__ == '__main__':
    sys.exit(main())
