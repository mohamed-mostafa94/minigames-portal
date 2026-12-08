#!/usr/bin/env python3
"""A long game name is never cut off.

Measured on the home grid at 1280x800: the label box is 94px wide, and the widest word in three names
("Microplastics Feeding", "Minesweeper", "Explainable Minesweeper") measures 98-99px at 13px. A single
word that cannot break does not wrap and does not trigger the line-clamp ellipsis, so it is simply cut
by overflow:hidden with text-overflow:clip. The clip was horizontal, not vertical.

So: the label may break a word that cannot fit, it ellipsises what is left, and in the desktop grid the
label drops to 12px, where all three names fit a line without breaking at all.

Idempotent: the block is replaced in place, and added where it is missing.
"""
import pathlib
import re

RULE = ('<style data-fx="tilefix">'
 '/* a game name may break a word it cannot fit, and what is still too long is ellipsised, never cut */'
 '.b2-c .b2-nm{overflow-wrap:break-word!important;word-break:normal!important;'
 'text-overflow:ellipsis!important;hyphens:auto}'
 '@media (min-width:760px){.b2-c .b2-nm{font-size:12px}}'
 '</style>')

OLD = re.compile(r'<style data-fx="tilefix">.*?</style>', re.S)


def main():
    replaced = added = 0
    for p in sorted(pathlib.Path('.').rglob('index.html')):
        if p.parts[0] == 'dist':
            continue
        s = p.read_text(encoding='utf-8')
        if 'class="b2-nm"' not in s:
            continue
        if OLD.search(s):
            new = OLD.sub(lambda m: RULE, s, count=1)
            if new != s:
                p.write_text(new, encoding='utf-8')
                replaced += 1
        else:
            p.write_text(s.replace('</head>', RULE + '</head>', 1), encoding='utf-8')
            added += 1
    print('tile name rule replaced:', replaced, 'added:', added)


if __name__ == '__main__':
    main()
