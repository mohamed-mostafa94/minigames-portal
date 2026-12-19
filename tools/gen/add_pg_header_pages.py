#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Put the header unit on the pages add_pg_header.py never reached.

Main, 20 Dec 2026 00:57 (from Mohamed): "the computer-games page has no header banner". The cause
is in add_pg_header.py: its targets() only walks game/*/index.html, so the listing, tag, static and
computer-games pages were never touched - and those pages have no <main> either, so the same
insertion point would have failed anyway.

The slot goes right under the nav bar: before <main> when the page has one, otherwise after the
last </nav> (the language / pills bar), which is the same place on the page.

  python3 tools/gen/add_pg_header_pages.py --dry
  python3 tools/gen/add_pg_header_pages.py
"""
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SLOT = ('<div class="pg-ad pg-ad-hd" data-ad="banner_4" aria-hidden="true">'
        '<div id="pgadhd"></div></div>')
SKIP_DIRS = {'data', 'almostafa', 'tools', 'game', 'embed'}


def insert(s):
    if 'data-ad="banner_4"' in s:
        return s, 'already'
    i = s.find('<main')
    if i >= 0:
        return s[:i] + SLOT + s[i:], 'ok-main'
    j = s.rfind('</nav>')
    if j < 0:
        return s, 'no-anchor'
    j += len('</nav>')
    return s[:j] + SLOT + s[j:], 'ok-nav'


def main(argv):
    dry = '--dry' in argv
    counts = {}
    for p in sorted(ROOT.rglob('index.html')):
        rel = p.relative_to(ROOT).as_posix()
        parts = rel.split('/')
        if parts[0] in SKIP_DIRS or any(x in SKIP_DIRS for x in parts):
            continue
        s = p.read_text(encoding='utf-8')
        new, why = insert(s)
        counts[why] = counts.get(why, 0) + 1
        if why.startswith('ok') and not dry:
            p.write_text(new, encoding='utf-8')
    print(dict(sorted(counts.items())), 'dry' if dry else 'written')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
