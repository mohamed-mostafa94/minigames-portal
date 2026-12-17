#!/usr/bin/env python3
"""Put the home grid in the provider order Mohamed chose, without touching anything else.

Order: stronghold-saladin-online first, then the Playgama games he named, then the rest of
Playgama in the order their own catalogue file lists them, then our own games, then GamePix,
then GameMonetize. The provider of every game is registry.json's source, which is derived from
the embed URL the page loads (tools/gen/fix_registry_source.py), not from a pipeline label.

    python3 tools/gen/reorder_home.py [--check]
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
FILES = ['index.html', 'ar/index.html', 'fr/index.html']
PINNED = ['stronghold-saladin-online', 'fragen', 'rivals-fps-online-shooter',
          'hazmob-fps-online-shooter']
GROUPS = ['playgama', 'self', 'gamepix', 'gamemonetize']
CARD = re.compile(r'<a class="b2-c" href="([^"]*?)/game/([^/"]+)/"[\s\S]*?</a>')


def order():
    reg = json.load(open(os.path.join(ROOT, 'registry.json'), encoding='utf-8'))
    src = {r['slug']: r.get('source') for r in reg['games']}
    cat = [g['slug'] for g in json.load(open(os.path.join(ROOT, 'tools/gen/playgama_catalogue.json')))]
    rank = {s: i for i, s in enumerate(cat)}
    home_list = []
    for m in CARD.finditer(open(os.path.join(ROOT, 'index.html'), encoding='utf-8').read()):
        if m.group(2) not in home_list:
            home_list.append(m.group(2))
    home = set(home_list)
    def group(slug):
        p = src.get(slug)
        if slug in PINNED:
            return 0
        if p in GROUPS:
            return 1 + GROUPS.index(p)
        return 9
    # Main, 17 Dec 2026: the newest games lead. The four Mohamed named stay pinned at the front
    # (his 15 Dec decision), and everything after them is ordered by the date registry.json records
    # for the page, newest first, whatever provider it comes from. Before this the provider
    # grouping put the 18 games published on 16-17 Dec at positions 150-620 of 621, which is the
    # opposite of what he asked for on 15 Dec, and the three languages each held a different order
    # because this script was never wired into rebuild.py.
    date = {r['slug']: str(r.get('published_at') or '') for r in reg['games']}
    pinned = [s for s in PINNED if s in home]
    rest = [s for s in home if s not in PINNED]
    rest.sort(key=lambda s: (date.get(s, ''), -home_list.index(s)), reverse=True)
    return pinned + rest, src, rank


def rewrite(path, seq):
    text = open(path, encoding='utf-8').read()
    it = iter(seq)
    def sub(m):
        slug = m.group(2)
        want = next(it)
        # same card, only the slug swapped: the visible card is rebuilt from the original card
        # of the game that must stand there, so name/icon/alt all stay the game's own.
        return m.group(0)
    return text


def main():
    check = '--check' in sys.argv
    seq, src, rank = order()
    print('home order: %d cards' % len(seq))
    print('first 20: ' + ' · '.join(seq[:20]))
    from collections import Counter
    print('groups: ' + str(Counter(src.get(s) if s not in PINNED else 'pinned' for s in seq)))
    changed = []
    for f in FILES:
        p = os.path.join(ROOT, f)
        text = open(p, encoding='utf-8').read()
        cards = [m for m in CARD.finditer(text)]
        if len(cards) != len(seq):
            raise SystemExit('%s has %d cards, the order has %d' % (f, len(cards), len(seq)))
        have = [m.group(2) for m in cards]
        if sorted(have) != sorted(seq):
            missing = set(seq) ^ set(have)
            raise SystemExit('%s cards differ from the order: %s' % (f, list(missing)[:5]))
        byslug = {m.group(2): m.group(0) for m in cards}
        if have == seq:
            continue
        out, pos = [], 0
        for m in cards:
            out.append(text[pos:m.start()])
            out.append(byslug[m.group(2)] if m.group(2) == seq[len(out) // 2] else '')
            pos = m.end()
        # rebuild by walking the sequence, not the old cards
        out, pos = [], 0
        for i, m in enumerate(cards):
            out.append(text[pos:m.start()])
            out.append(byslug[seq[i]])
            pos = m.end()
        out.append(text[pos:])
        new = ''.join(out)
        if not check:
            open(p, 'w', encoding='utf-8').write(new)
        changed.append(f)
    print('files rewritten: %d %s' % (len(changed), changed))
    if check and changed:
        print('FAIL: home order is not the provider order')
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
