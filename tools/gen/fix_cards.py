#!/usr/bin/env python3
"""fix_cards.py - one frame on game cards, and the game's own icon instead of a
screenshot on the ten cards that still used /assets/shots/. Idempotent."""
import os, re, sys

CSS = ('<style data-fx="cardframe">'
       '.b2-c .b2-art{border:0!important}'
       '.b2-c .b2-art::after{box-shadow:none!important}'
       '.b2-c .b2-art img{transform:none!important}'
       '</style>')

CARD = re.compile(r'(<a class="b2-c" href="([^"]+)"[^>]*>\s*<span class="b2-art"><img[^>]*?src=")([^"]+)(")', re.S)


def run(root):
    st = {'pages': 0, 'css': 0, 'imgs': 0, 'missing': []}
    for dp, dn, fn in os.walk(root):
        dn[:] = [d for d in dn if d not in ('.git', 'node_modules', 'dist', '.next')]
        for f in fn:
            if not f.endswith('.html'):
                continue
            p = os.path.join(dp, f)
            h = open(p, encoding='utf-8').read()
            o = h
            if 'data-fx="cardframe"' not in h:
                h = h.replace('</head>', CSS + '</head>', 1)
                st['css'] += 1

            def fix(m):
                head, href, src, tail = m.group(1), m.group(2), m.group(3), m.group(4)
                if '/assets/shots/' not in src:
                    return m.group(0)
                slug = href.rstrip('/').split('/')[-1]
                icon = None
                for v in ('-240.v2', '-480.v2', '-240.v3', '-480.v3'):
                    c = '/assets/icons/%s%s.webp' % (slug, v)
                    if os.path.exists(os.path.join(root, c.lstrip('/'))):
                        icon = c
                        break
                if not icon:
                    st['missing'].append((slug, '/assets/icons/%s-240.v2.webp' % slug))
                    return m.group(0)
                st['imgs'] += 1
                return head + icon + tail

            h = CARD.sub(fix, h)
            if h != o:
                open(p, 'w', encoding='utf-8').write(h)
                st['pages'] += 1
    return st


if __name__ == '__main__':
    s = run(sys.argv[1] if len(sys.argv) > 1 else '.')
    print('pages changed %d | card css %d | shot imgs swapped %d' % (s['pages'], s['css'], s['imgs']))
    if s['missing']:
        print('MISSING ICON %d:' % len(s['missing']))
        for slug, icon in sorted(set(s['missing']))[:20]:
            print(' ', slug, icon)
