#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Take the header unit off the game/article pages only.

Main, 20 Dec 2026 00:56 (from Mohamed): the header banner belongs on the homepage and the other
pages, not inside an article - "we already have enough inside the article".

Removes the banner_4 slot from every page under game/ (all languages), leaves it everywhere else.
Idempotent.

  python3 tools/gen/drop_pg_header_game.py --dry
  python3 tools/gen/drop_pg_header_game.py
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SLOT = re.compile(r'<div class="pg-ad pg-ad-hd" data-ad="banner_4"[^>]*><div id="pgadhd"></div></div>')


def main(argv):
    dry = '--dry' in argv
    removed = kept = 0
    for p in sorted(ROOT.rglob('index.html')):
        rel = p.relative_to(ROOT).as_posix()
        parts = rel.split('/')
        if 'game' not in parts:
            continue
        s = p.read_text(encoding='utf-8')
        if 'data-ad="banner_4"' not in s:
            continue
        new, n = SLOT.subn('', s)
        if n:
            removed += 1
            if not dry:
                p.write_text(new, encoding='utf-8')
        else:
            kept += 1
    print({'removed_pages': removed, 'kept_pages': kept}, 'dry' if dry else 'written')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv[1:]))
