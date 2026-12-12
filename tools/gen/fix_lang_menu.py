#!/usr/bin/env python3
"""Repoint the language menu and the image preload at the page they sit on.

Every one of the 1,431 game pages carried the same two references, both left
behind when the pages were cloned from the 2048 page:

  * the globe menu's three links went to /game/2048/, /fr/game/2048/ and
    /ar/game/2048/ instead of this page's own three language versions;
  * <link rel="preload" as="image" fetchpriority="high"> pointed at the 2048
    screenshot, so every page told the browser to fetch a 2048 image first.

The header's own EN/ع/FR row was already correct; only the dropdown was wrong.
The preload is set to the page's own poster, read from the page itself, so the
two can never drift apart again.

    python3 tools/gen/fix_lang_menu.py            # report
    python3 tools/gen/fix_lang_menu.py --write    # apply
"""
import argparse
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
TREES = [('en', ROOT / 'game'), ('ar', ROOT / 'ar' / 'game'), ('fr', ROOT / 'fr' / 'game')]
BASE = 'https://boxgames.online'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--write', action='store_true')
    ap.add_argument('--only', default='')
    args = ap.parse_args()
    only = {s.strip() for s in args.only.split(',') if s.strip()}

    changed = 0
    problems = []
    for lang, tree in TREES:
        for p in sorted(tree.glob('*/index.html')):
            slug = p.parent.name
            if only and slug not in only:
                continue
            html = p.read_text(encoding='utf-8')
            new = html

            # 1. the globe menu
            m = re.search(r'<ul class="b2-lgm"[^>]*>.*?</ul>', html, re.S)
            if m:
                menu = m.group(0)
                fixed = re.sub(r'https://boxgames\.online/(?:ar/|fr/)?game/2048/',
                               lambda mm: mm.group(0).replace('/game/2048/', '/game/%s/' % slug),
                               menu)
                new = new.replace(menu, fixed, 1)

            # 2. the image preload, set to this page's own poster
            poster = re.search(r'<img[^>]*class="poster-bg"[^>]*src="([^"]+)"', html)
            if not poster:
                poster = re.search(r'<img[^>]*src="([^"]*assets/shots/[^"]+)"', html)
            pre = re.search(r'<link rel="preload" as="image" href="([^"]+)"[^>]*>', html)
            if pre and poster:
                src = poster.group(1).split('?')[0]
                if pre.group(1).split('?')[0] != src:
                    new = new.replace(pre.group(0), pre.group(0).replace(pre.group(1), src), 1)
            elif pre:
                problems.append((lang, slug, 'no poster to preload'))

            if new != html:
                changed += 1
                if args.write:
                    p.write_text(new, encoding='utf-8')

    for p in problems[:10]:
        print('  note %-3s %-30s %s' % p)
    print('\n%d page(s) %s' % (changed, 'changed' if args.write else 'would change'))
    return 0 if (args.write or not changed) else 1


if __name__ == '__main__':
    sys.exit(main())
