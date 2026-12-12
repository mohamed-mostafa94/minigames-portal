#!/usr/bin/env python3
"""Batch A of the page-shape unify: header 50px everywhere, footer columns one
across the board (one footer height), the Cards link in the text-page footers,
and the category chip bar on the two game pages that lacked it.

Idempotent: every step checks for its own marker first.
"""
import os, re, sys, glob

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
STYLE = '<style data-fx="unifyA">header.b2-hd{height:50px}.foot-cols{grid-template-columns:1fr}</style>'
CHIPS = {}

def read(p):
    with open(p, encoding='utf-8') as f:
        return f.read()

def write(p, s):
    with open(p, 'w', encoding='utf-8') as f:
        f.write(s)

def all_pages():
    out = []
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in
                       ('dist', 'node_modules', '.git', 'assets', 'tmpcopy', 'proto',
                        'tools', 'functions', 'downloads', 'shared', 'arena')]
        if 'index.html' in filenames:
            out.append(os.path.join(dirpath, 'index.html'))
        elif '404.html' in filenames and dirpath == ROOT:
            out.append(os.path.join(dirpath, '404.html'))
    return out

def chips_for(lang, base):
    """The chip bar exactly as that language's /games/ page builds it."""
    if lang not in CHIPS:
        src = os.path.join(ROOT, base, 'games', 'index.html')
        s = read(src)
        i = s.find('<div class="b2-chipwrap">')
        j = s.find('</div></div>', i) + 12
        CHIPS[lang] = s[i:j]
    return CHIPS[lang]

def strip_active(block):
    return block.replace(' class="b2-ch on"', ' class="b2-ch"')

def add_style(s):
    if 'data-fx="unifyA"' in s:
        return s, False
    k = s.rfind('</head>')
    if k < 0:
        return s, False
    return s[:k] + STYLE + s[k:], True

def add_chips(s, block):
    if '<div class="b2-chipwrap">' in s:
        return s, False
    k = s.find('</header>')
    if k < 0:
        return s, False
    k += len('</header>')
    return s[:k] + block + s[k:], True

CARDS_LABEL = {'en': 'Cards', 'ar': '\u0648\u0631\u0642', 'fr': 'Cartes'}

def add_cards_link(s, lang='en'):
    """Insert the Cards link the majority of pages carry, right after Puzzle."""
    i = s.find('<footer class="foot"')
    if i < 0:
        return s, False
    j = s.find('</footer>', i)
    seg = s[i:j]
    label = CARDS_LABEL.get(lang, 'Cards')
    if '>%s</a>' % label in seg:
        return s, False
    m = re.search(r'<a href="([^"]*category/puzzle/)">[^<]+</a>', seg)
    if not m:
        return s, False
    g = re.search(r'<a href="([^"]*games/)">', seg)
    if not g:
        return s, False
    cards = '<a href="%s">%s</a>' % (g.group(1), label)
    new_seg = seg.replace(m.group(0), m.group(0) + cards, 1)
    return s[:i] + new_seg + s[j:], True

def main(apply=False):
    pages = all_pages()
    stats = {'style': 0, 'chips': 0, 'cards': 0, 'skipped': 0}
    chips_targets = {'search', 'from-box-games'}
    text_targets = {'about', 'games-like'}
    for p in pages:
        rel = os.path.relpath(p, ROOT)
        parts = rel.split(os.sep)
        s = read(p)
        if '<footer class="foot"' not in s:
            stats['skipped'] += 1
            continue
        changed = False
        s, c = add_style(s)
        changed |= c; stats['style'] += int(c)
        base = parts[0] if len(parts) > 2 and parts[0] in ('ar', 'fr') else ''
        lang = base or 'en'
        sect = parts[1] if base else parts[0]
        depth_ok = len(parts) == (3 if base else 2)
        if sect in chips_targets and depth_ok:
            s, c = add_chips(s, strip_active(chips_for(lang, base)))
            changed |= c; stats['chips'] += int(c)
        s, c = add_cards_link(s, lang)
        changed |= c; stats['cards'] += int(c)
        if changed and apply:
            write(p, s)
    print(stats, 'pages scanned:', len(pages))

if __name__ == '__main__':
    main('--apply' in sys.argv)
