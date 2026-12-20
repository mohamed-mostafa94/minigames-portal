#!/usr/bin/env python3
"""Make template aria-labels follow the page language (en/ar/fr).

Static labels that stayed English on /ar/ and /fr/ pages:
  aria-label="Language" · "Colour theme" · "QR code" · "breadcrumb" · "main"
Idempotent: run it again and nothing changes.
"""
import glob, re, sys

M = {
    'Language':     {'en': 'Language',      'ar': 'اللغة',          'fr': 'Langue'},
    'Colour theme': {'en': 'Colour theme',  'ar': 'الوضع اللوني',    'fr': 'Thème de couleur'},
    'QR code':      {'en': 'QR code',       'ar': 'رمز QR',         'fr': 'Code QR'},
    'breadcrumb':   {'en': 'breadcrumb',    'ar': 'مسار التنقل',     'fr': "fil d'Ariane"},
    'main':         {'en': 'main',          'ar': 'رئيسي',           'fr': 'principal'},
}

def lang_of(h):
    m = re.search(r'<html[^>]*\blang="([a-z]{2})"', h)
    return (m.group(1) if m else 'en')

def fix(path):
    h = open(path, encoding='utf-8', errors='ignore').read()
    l = lang_of(h)
    out = h
    for key, table in M.items():
        want = table.get(l, table['en'])
        for k in M:  # replace any language variant back to this page's language
            src = 'aria-label="%s"' % M[k][l] if k == key else None
        # replace any known variant of this label
        for variant in set(table.values()):
            out = out.replace('aria-label="%s"' % variant, 'aria-label="%s"' % want)
    if out != h:
        open(path, 'w', encoding='utf-8').write(out)
        return True
    return False

if __name__ == '__main__':
    pats = ['game/*/index.html', 'ar/game/*/index.html', 'fr/game/*/index.html',
            'category/*/index.html', 'ar/category/*/index.html', 'fr/category/*/index.html',
            'games/*/index.html', 'ar/games/*/index.html', 'fr/games/*/index.html',
            'tag/*/index.html', 'ar/tag/*/index.html', 'fr/tag/*/index.html']
    files = []
    for p in pats:
        files += glob.glob(p)
    n = 0
    for f in files:
        if fix(f):
            n += 1
    print('pages scanned:', len(files), 'changed:', n)
