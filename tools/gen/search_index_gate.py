#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""search_index_gate.py - the site search must list every published game.

Main, 20 Dec 2026 02:44: the search reads assets/bx-index-<lang>.json, written by the v3 builder.
A game published after the last build (1-speed-click) was in the registry and on its pages but not
in the index, so the search answered 650 while the registry held 651. This refuses a push whose
index and registry disagree, so it cannot happen again.
"""
import json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LANGS = ('en', 'ar', 'fr')


def main():
    reg = json.load(open(os.path.join(ROOT, 'registry.json'), encoding='utf-8'))
    games = reg.get('games') or reg.get('items') or []
    pub = {g['slug'] for g in games if g.get('status') == 'published'}
    bad = 0
    for lang in LANGS:
        p = os.path.join(ROOT, 'assets', 'bx-index-%s.json' % lang)
        try:
            idx = json.load(open(p, encoding='utf-8'))
        except (OSError, ValueError) as e:
            print('SEARCH-INDEX %s unreadable: %s' % (lang, e))
            bad += 1
            continue
        slugs = {e[0] for e in idx}
        missing = sorted(pub - slugs)
        print('SEARCH-INDEX %-2s entries=%d registry_published=%d missing=%d' % (lang, len(idx), len(pub), len(missing)))
        if missing:
            print('  MISSING ' + ', '.join(missing[:12]))
            bad += 1
    if bad:
        print('SEARCH-INDEX GATE: the search index disagrees with the registry - run tools/gen/make_search_index.py')
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
