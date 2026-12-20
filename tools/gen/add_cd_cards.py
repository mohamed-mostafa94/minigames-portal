#!/usr/bin/env python3
"""Put a game card into the existing listing surfaces, using the card markup those pages already use.

The old tool (add_listing_cards.py) writes b2-c cards into a b2-g grid that no longer exists, and a
full generator rebuild reverts the 20 Dec work (the ad slot, the figures, the card titles). So this
script does one thing: it appends the same `cd` card the page already uses, at the end of the natural
container, on the home puzzle row, /games/ and the category page, in each language.

    python3 add_cd_cards.py --dry-run
"""
import argparse, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent if '__file__' in globals() else pathlib.Path('/tmp/bspv')
GAMES = [("save-the-pets", "Save the Pets"), ("rope-chef-cut-and-cook", "Rope Chef")]
LANGS = [("", ""), ("ar/", "ar/"), ("fr/", "fr/")]

def card(prefix, slug, title):
    return ('<a class="cd" href="%sgame/%s/" title="%s"><span class="cd-im">'
            '<img src="/assets/thumbs/v3/%s.webp" alt="%s" width="480" height="360" loading="lazy" decoding="async">'
            '</span><span class="cd-t">%s</span></a>' % (prefix, slug, title, slug, title, title))

def div_close(s, open_at):
    """index of the </div> that closes the <div> starting at open_at"""
    depth, j = 0, open_at
    while True:
        o = s.find('<div', j + 1); c = s.find('</div>', j + 1)
        if c < 0: return None
        if 0 <= o < c: depth += 1; j = o
        else:
            if depth == 0: return c
            depth -= 1; j = c

def home_puzzle_span(s, prefix=''):
    """the rw-s grid of the puzzle row: found by its own 'show all' link, so the heading markup
    (which carries an inline icon) does not have to be parsed."""
    m = re.search(r'<a class="rw-more" href="/%scategory/puzzle/">' % re.escape(prefix), s)
    if not m: return None
    g = s.find('<div class="rw-s">', m.end())
    if g < 0: return None
    return div_close(s, g)

def grid_close(s):
    """index of the </div> that closes the first <div class="grid"> in the page"""
    i = s.find('<div class="grid">')
    if i < 0: return None
    return div_close(s, i)

def targets(lang):
    out = []
    if lang == '':
        out.append(('index.html', home_puzzle_span))
        out.append(('games/index.html', grid_close))
        out.append(('category/puzzle/index.html', grid_close))
    else:
        out.append((lang + 'index.html', home_puzzle_span))
        out.append((lang + 'games/index.html', grid_close))
        out.append((lang + 'category/puzzle/index.html', grid_close))
    return out

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--dry-run', action='store_true'); ap.add_argument('--root', default='/tmp/bspv')
    a = ap.parse_args(); root = pathlib.Path(a.root)
    changed = 0
    for lang, prefix in LANGS:
        for rel, finder in targets(lang):
            p = root / rel
            if not p.exists(): print('%-34s MISSING PAGE' % rel); continue
            s = p.read_text(encoding='utf-8')
            before = s.count('class="cd"')
            todo = [(g, t) for g, t in GAMES if ('game/%s/"' % g) not in s]
            if not todo: print('%-34s cards %d -> %d (already there)' % (rel, before, before)); continue
            span = finder(s, prefix) if finder is home_puzzle_span else finder(s)
            if span is None: print('%-34s SKIPPED: container not found' % rel); continue
            at = span
            add = ''.join(card(prefix, g, t) for g, t in todo)
            s2 = s[:at] + add + s[at:]
            after = s2.count('class="cd"')
            print('%-34s cards %d -> %d (+%s)' % (rel, before, after, ','.join(g for g, _ in todo)))
            if not a.dry_run:
                p.write_text(s2, encoding='utf-8'); changed += 1
    print('pages written:', 0 if a.dry_run else changed)

if __name__ == '__main__':
    main()
