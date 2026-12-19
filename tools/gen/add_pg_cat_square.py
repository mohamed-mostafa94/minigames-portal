#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Put the square Playgama unit on category pages, where the live site has it.

Main, 20 Dec 2026 00:48: the v3 template dropped banner_3 from category pages entirely (measured:
main /ar/category/puzzle/ has 1, the v3 build has 0).

The live slot sits after the first paragraph of the category prose and before the next section
heading. The v3 category template has no `p.b2-catprose` at all - its prose lives in
`<section class="txt bx-fold">` under the first `<h2>` - so the slot goes after the first `</p>`
inside that section, which is the same place on the page: after the opening paragraph, before the
next heading.

Idempotent: a page that already carries data-ad="banner_3" is left alone.
Game pages are handled by add_pg_square.py.

  python3 tools/gen/add_pg_cat_square.py --dry
  python3 tools/gen/add_pg_cat_square.py
"""
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SLOT = ('<div class="pg-ad pg-ad-sq" data-ad="banner_3" aria-hidden="true">'
        '<div id="pgadsq"></div></div>')
SEC = '<section class="txt bx-fold">'


def insert(s):
    if 'data-ad="banner_3"' in s:
        return s, 'already'
    i = s.find(SEC)
    if i < 0:
        # older markup: the live prose paragraph class
        i = s.find('class="b2-catprose"')
        if i < 0:
            return s, 'no-prose'
    j = s.find('</p>', i)
    if j < 0:
        return s, 'no-close'
    j += len('</p>')
    return s[:j] + SLOT + s[j:], 'ok'


def main(argv):
    dry = '--dry' in argv
    counts = {}
    for p in sorted(ROOT.rglob('index.html')):
        rel = p.relative_to(ROOT).as_posix()
        if '/category/' not in rel and not rel.startswith('category/'):
            continue
        s = p.read_text(encoding='utf-8')
        if SEC not in s and 'class="b2-catprose"' not in s:
            continue
        new, why = insert(s)
        counts[why] = counts.get(why, 0) + 1
        if why == 'ok' and not dry:
            p.write_text(new, encoding='utf-8')
    print(dict(sorted(counts.items())), 'dry' if dry else 'written')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
