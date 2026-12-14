#!/usr/bin/env python3
"""Remove a repeated FAQ question from a built game page, keeping the first.

    python3 tools/gen/dedupe_faq.py            # every game page, all three languages
    python3 tools/gen/dedupe_faq.py --check    # exit 1 when a page still repeats a question
    python3 tools/gen/dedupe_faq.py --slugs cat-clicker jelly-mash

A page that asks the same question twice under itself reads as a mistake to the visitor, and the
pair counts as duplicate content. The comparison is on the question, not the answer: the same
question with two answers is still one question, and the first one stays.
"""
import argparse
import html
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = {'en': 'game', 'ar': 'ar/game', 'fr': 'fr/game'}
DETAIL = re.compile(r'<details[^>]*>\s*<summary>(.*?)</summary>.*?</details>', re.S)


def key(text):
    plain = html.unescape(re.sub(r'<[^>]+>', ' ', text))
    return ' '.join(plain.lower().split()).rstrip('?!. ')


def clean(page):
    s = page.read_text(encoding='utf-8', errors='ignore')
    seen, drop = set(), []
    for m in DETAIL.finditer(s):
        k = key(m.group(1))
        if not k:
            continue
        if k in seen:
            drop.append(m.group(0))
        else:
            seen.add(k)
    if not drop:
        return s, 0
    for block in drop:
        s = s.replace(block, '', 1)
    return s, len(drop)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--check', action='store_true')
    ap.add_argument('--slugs', nargs='*')
    args = ap.parse_args()
    pages = fixed = total = 0
    for base in OUT.values():
        for page in sorted((ROOT / base).glob('*/index.html')):
            if args.slugs and page.parent.name not in args.slugs:
                continue
            pages += 1
            new, removed = clean(page)
            if removed:
                total += removed
                fixed += 1
                if args.check:
                    print('DUPLICATE FAQ %s: %d repeated question(s)'
                          % (page.relative_to(ROOT), removed))
                else:
                    page.write_text(new, encoding='utf-8')
                    print('fixed %s: %d repeated question(s) removed' % (page.relative_to(ROOT), removed))
    verb = 'repeats a question' if args.check else 'fixed'
    print('faq duplicates: %d page(s) checked, %d %s, %d question(s) removed'
          % (pages, fixed, verb, 0 if args.check else total))
    if args.check and fixed:
        return 1
    return 0


if __name__ == '__main__':
    sys.exit(main())
