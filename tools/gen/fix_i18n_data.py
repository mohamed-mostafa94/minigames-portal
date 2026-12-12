#!/usr/bin/env python3
"""Point every game page's data-ar / data-fr at that game, not at 2048.

A destructive unify_all run baked the canonical page's fields into 1,401 game pages, so
their <body> carried data-ar="/ar/game/2048/" and data-fr="/fr/game/2048/". The visible
language switcher, the hreflang links and the canonical link were never wrong, and no
shipped script reads these two attributes, so this is a data repair, not a layout change.

Rewrites only the two attributes, from the page's own slug. Nothing else in the page is
touched, so the diff for every page is one line.

    python3 tools/gen/fix_i18n_data.py            # report
    python3 tools/gen/fix_i18n_data.py --apply
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
ORIGIN = 'https://boxgames.online'


def pages():
    for lang in ('', 'ar/', 'fr/'):
        yield from sorted((ROOT / lang / 'game').glob('*/index.html'))


def main(argv):
    apply = '--apply' in argv
    fixed = ok = 0
    for p in pages():
        slug = p.parent.name
        s = p.read_text(encoding='utf-8')
        ar = '%s/ar/game/%s/' % (ORIGIN, slug)
        fr = '%s/fr/game/%s/' % (ORIGIN, slug)
        new = s
        new = re.sub(r'(data-ar=")[^"]*(")', lambda m: m.group(1) + ar + m.group(2), new, count=1)
        new = re.sub(r'(data-fr=")[^"]*(")', lambda m: m.group(1) + fr + m.group(2), new, count=1)
        if new != s:
            fixed += 1
            if apply:
                p.write_text(new, encoding='utf-8')
        else:
            ok += 1
    print('pages already right: %d | rewritten: %d | total: %d' % (ok, fixed, ok + fixed))


if __name__ == '__main__':
    main(sys.argv)
