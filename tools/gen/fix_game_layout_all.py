#!/usr/bin/env python3
"""Run fix_game_layout.fix() over every game page: no fold clip, Controls block last.

Dry by default; --write applies. One pass, one commit, one `git revert` to undo.

    python3 tools/gen/fix_game_layout_all.py                 # report only
    python3 tools/gen/fix_game_layout_all.py --write         # apply to all pages
    python3 tools/gen/fix_game_layout_all.py --only /tmp/list.txt --write
"""
import argparse
import importlib.util
import pathlib
import sys

HERE = pathlib.Path(__file__).resolve().parent
spec = importlib.util.spec_from_file_location('fgl', HERE / 'fix_game_layout.py')
fgl = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fgl)

LANGS = [('en', ''), ('ar', 'ar/'), ('fr', 'fr/')]


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument('--root', default=str(HERE.parents[1]))
    ap.add_argument('--write', action='store_true')
    ap.add_argument('--only', default='', help='file with one page path per line (relative to root)')
    a = ap.parse_args()
    root = pathlib.Path(a.root)

    if a.only:
        pages = [root / l.strip() for l in open(a.only, encoding='utf-8') if l.strip()]
    else:
        pages = []
        for lang, prefix in LANGS:
            pages += sorted((root / prefix / 'game').glob('*/index.html'))

    total = {'pages': 0, 'fold': 0, 'more': 0, 'moved': 0, 'dedup': 0}
    per_lang = {}
    skipped = 0
    for p in pages:
        before = p.read_text(encoding='utf-8')
        after, n = fgl.fix(before)
        if after == before:
            skipped += 1
            continue
        rel = str(p.relative_to(root))
        lang = rel.split('/')[0] if rel.split('/')[0] in ('ar', 'fr') else 'en'
        d = per_lang.setdefault(lang, {'pages': 0, 'fold': 0, 'more': 0, 'moved': 0, 'dedup': 0})
        total['pages'] += 1
        d['pages'] += 1
        for k in ('fold', 'more', 'moved', 'dedup'):
            total[k] += n[k]
            d[k] += n[k]
        if a.write:
            p.write_text(after, encoding='utf-8')
    for lang, _ in LANGS:
        d = per_lang.get(lang)
        if d:
            print('%-3s pages %d · fold %d · more %d · moved %d · dedup %d'
                  % (lang, d['pages'], d['fold'], d['more'], d['moved'], d['dedup']))
    print('TOTAL pages %d · fold %d · more %d · moved %d · dedup %d · unchanged %d'
          % (total['pages'], total['fold'], total['more'], total['moved'], total['dedup'], skipped))
    print('mode:', 'WRITE' if a.write else 'dry')
    return 0


if __name__ == '__main__':
    sys.exit(main())
