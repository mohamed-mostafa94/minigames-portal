#!/usr/bin/env python3
"""One FAQ block per game page.

Sixteen games carry the FAQ twice: once after "Who it suits" and once after "How to start", neither
under a heading, so the visitor meets two lists of questions and cannot tell why. The block that
stays is the one the structured data describes - build_from_block writes the FAQPage schema from the
block's own FAQ, so the block the schema matches is the one the writer wrote; the other is the
template's copy.

    python3 tools/gen/single_faq.py --check
    python3 tools/gen/single_faq.py
    python3 tools/gen/single_faq.py --slugs cat-clicker jelly-mash
"""
import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = {'en': 'game', 'ar': 'ar/game', 'fr': 'fr/game'}
OPEN = '<div class="faq">'


def blocks(s):
    """(start, end) of every faq div, found by counting div depth rather than by regex."""
    out = []
    for m in re.finditer(re.escape(OPEN), s):
        depth, i = 0, m.start()
        while i < len(s):
            nxt_open = s.find('<div', i)
            nxt_close = s.find('</div>', i)
            if nxt_close == -1:
                break
            if nxt_open != -1 and nxt_open < nxt_close:
                depth += 1
                i = nxt_open + 4
            else:
                depth -= 1
                i = nxt_close + 6
                if depth == 0:
                    out.append((m.start(), i))
                    break
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--slugs', nargs='*')
    args = ap.parse_args()
    checked = hit = 0
    for base in OUT.values():
        for page in sorted((ROOT / base).glob('*/index.html')):
            if args.slugs and page.parent.name not in args.slugs:
                continue
            checked += 1
            s = page.read_text(encoding='utf-8', errors='ignore')
            spans = blocks(s)
            if len(spans) < 2:
                continue
            hit += 1
            if args.check:
                print('TWO FAQ BLOCKS %s: %d blocks' % (page.relative_to(ROOT), len(spans)))
                continue
            for start, end in reversed(spans[1:]):
                s = s[:start] + s[end:]
            page.write_text(s, encoding='utf-8')
            print('kept one faq block in %s (%d removed)' % (page.relative_to(ROOT), len(spans) - 1))
    print('single faq: %d page(s) checked, %d with more than one block' % (checked, hit))
    return 1 if (args.check and hit) else 0


if __name__ == '__main__':
    sys.exit(main())
