#!/usr/bin/env python3
"""Make the second rail ad on a game page a square, like the one above it.

Mohamed, 20 Dec 2026 01:58 (telegram 189106833, with a screenshot of
/game/stronghold-saladin-online/): the two ads beside the game are both square units, one
above and one below, and the lower one was shipping tall. It was written as
`pg-ad-tall ad-sky` (300x600, then 160x600 once .ad-sky landed) while the square above it
is `pg-ad-sq ad-r` (300x250). pg-ads.v3.js picks the requested size from the box's class,
so the fix is the class, and the id has to differ or the second request reuses the first.

    python3 fix_rail_square.py            # from the repository root
"""
import pathlib
import sys

OLD = 'class="ad pg-ad pg-ad-tall ad-sky" data-ad="banner_2"><div id="pgad-l"></div>'
NEW = 'class="ad pg-ad pg-ad-sq ad-r" data-ad="banner_3"><div id="pgad-r2"></div>'


def main():
    root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else '.').resolve()
    if not (root / 'game').is_dir():
        raise SystemExit('run this from the repository root: no game/ under ' + str(root))
    files = changed = 0
    for p in sorted(root.rglob('index.html')):
        rel = p.relative_to(root).as_posix()
        if '/game/' not in '/' + rel:
            continue
        files += 1
        s = p.read_text(encoding='utf-8')
        if OLD in s:
            p.write_text(s.replace(OLD, NEW), encoding='utf-8')
            changed += 1
    print('game pages scanned=%d changed=%d' % (files, changed))


if __name__ == '__main__':
    main()
