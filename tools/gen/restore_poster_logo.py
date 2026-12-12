#!/usr/bin/env python3
"""Put the game's own icon back on the pre-play poster where it is missing.

add_poster_logo.py inserts that <img> once, but it is not a step in rebuild.py, so every
page a later build step regenerated came back without it: 267 of 1,425 game pages had no
logo in the poster and no reference to their own icon file at all. This fills the gap and
is safe to run on every build.

Idempotent: a page that already has the logo is left alone.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ('', 'ar/', 'fr/')
LOGO = re.compile(r'<img[^>]*class="poster-logo"')
VEIL = '<span class="poster-veil" aria-hidden="true"></span>'
ICONS = ROOT / 'assets' / 'icons'


def newest_icon(slug):
    best = None
    for p in ICONS.glob('%s-240.*' % slug):
        m = re.search(r'\.v(\d+)\.(webp|png)$', p.name)
        if not m:
            continue
        rank = (int(m.group(1)), 1 if m.group(2) == 'webp' else 0)
        if best is None or rank > best[0]:
            best = (rank, '/assets/icons/' + p.name)
    return best[1] if best else None


def main(argv):
    apply = '--apply' in argv
    fixed = have = nologo = 0
    for lang in LANGS:
        for page in sorted((ROOT / lang / 'game').glob('*/index.html')):
            slug = page.parent.name
            s = page.read_text(encoding='utf-8')
            if LOGO.search(s):
                have += 1
                continue
            if VEIL not in s:
                nologo += 1
                continue
            icon = newest_icon(slug)
            if not icon:
                nologo += 1
                continue
            tag = ('<img class="poster-logo" src="%s" alt="" width="240" height="240" '
                   'loading="eager" decoding="async">' % icon)
            new = s.replace(VEIL, VEIL + tag, 1)
            fixed += 1
            if apply:
                page.write_text(new, encoding='utf-8')
    print('already had a logo: %d | restored: %d | no icon file: %d' % (have, fixed, nologo))


if __name__ == '__main__':
    main(sys.argv)
