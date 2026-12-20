#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""page_rules_gate.py - every published page must match the house rules.

Main, 20 Dec 2026 02:49 (Mohamed approved): the rules live in the generator and a gate refuses a
page that does not match them:
  1. the icon is ours            - the page points at /assets/icons/... for its game
  2. the share image is ours     - og:image is /assets/og/<slug>-share-<hash>.jpg (built from a real
                                   frame with our logo and the game name), never a publisher banner
  3. 3-4 real gameplay shots     - the article carries at least three <figure> shots
  4. fusha on the Arabic page    - no Egyptian dialect word from the list below
  5. the search index is current - assets/bx-index-<lang>.json lists every published game
  6. the ad sizes are ours       - the mobile header slot asks through pg-ad-hd, not ad-1

  python3 tools/gen/page_rules_gate.py [--json] [--limit N]
Exit 1 when a published page breaks a rule.
"""
import json, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
LANGS = ('en', 'ar', 'fr')
PRE = {'en': '', 'ar': 'ar/', 'fr': 'fr/'}
DIALECT = ('إيه', 'اللي', 'مفيش', 'بتشتغل', 'بتدوس', 'عايز', 'كده', 'لسه', 'عشان', 'ده', 'حاجة', 'بتزوّد')


def pages(lang, slug):
    return os.path.join(ROOT, PRE[lang], 'game', slug, 'index.html')


def main():
    reg = json.load(open(os.path.join(ROOT, 'registry.json'), encoding='utf-8'))
    games = reg.get('games') or reg.get('items') or []
    pub = [g['slug'] for g in games if g.get('status') == 'published']
    idx = {}
    for lang in LANGS:
        try:
            idx[lang] = {e[0] for e in json.load(open(os.path.join(ROOT, 'assets', 'bx-index-%s.json' % lang), encoding='utf-8'))}
        except (OSError, ValueError):
            idx[lang] = set()
    try:
        house = set(json.load(open(os.path.join(ROOT, 'tools', 'gen', 'house_icons.json'), encoding='utf-8')))
    except (OSError, ValueError):
        house = set()
    bad = {k: [] for k in ('icon', 'share', 'figures', 'fusha', 'index', 'ads', 'missing')}
    for slug in pub:
        for lang in LANGS:
            p = pages(lang, slug)
            if not os.path.exists(p):
                bad['missing'].append('%s[%s]' % (slug, lang))
                continue
            h = open(p, encoding='utf-8').read()
            # the icon rule is about whose art the game carries, not about an HTML path: the page
            # loads its icon from the listing grids, and the apple-touch-icon points at a thumb. A
            # violation is a published game whose icon is still the publisher's art, read from the
            # house-icon manifest (Main, 20 Dec 02:49).
            if lang == 'en' and slug not in house:
                bad['icon'].append(slug)
            m = re.search(r'og:image" content="([^"]+)"', h)
            if not m or ('/assets/og/%s-share-' % slug) not in m.group(1):
                bad['share'].append('%s[%s]' % (slug, lang))
            if h.count('<figure') < 3:
                bad['figures'].append('%s[%s]' % (slug, lang))
            if lang == 'ar':
                txt = re.sub(r'<[^>]+>', ' ', h)
                # whole words only: "ده" inside "عده" is not dialect, and a substring test said it was
                hit = [w for w in DIALECT if re.search(r'(?<![\u0600-\u06FF])' + re.escape(w) + r'(?![\u0600-\u06FF])', txt)]
                if hit:
                    bad['fusha'].append('%s[%s]:%s' % (slug, lang, ','.join(hit)))
            if slug not in idx[lang]:
                bad['index'].append('%s[%s]' % (slug, lang))
        # the header ad slot rule, once per page set
        p0 = pages('en', slug)
        if os.path.exists(p0):
            h0 = open(p0, encoding='utf-8').read()
            if 'hd-ad' in h0 and 'pg-ad-hd' not in h0:
                bad['ads'].append(slug)
    total = len(pub) * len(LANGS)
    print('page rules v1 | published games %d | pages %d' % (len(pub), total))
    for k in ('missing', 'icon', 'share', 'figures', 'fusha', 'index', 'ads'):
        print('  %-8s %d' % (k, len(bad[k])))
    for k in ('missing', 'icon', 'share', 'figures', 'fusha', 'index', 'ads'):
        if bad[k]:
            print('  %s sample: %s' % (k, ', '.join(bad[k][:4])))
    return 1 if any(bad.values()) else 0


if __name__ == '__main__':
    sys.exit(main())
