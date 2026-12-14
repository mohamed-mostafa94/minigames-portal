#!/usr/bin/env python3
"""The share bar's Arabic labels, in فصحى, on every page that carries them.

The labels live in the page markup itself: there is no shared component or
template in tools/gen that emits them, so this script is the single edit that
applies them everywhere, and it is idempotent.

    انسخ اللينك -> انسخ الرابط
    اتنسخ       -> تم النسخ

The builder's page template still writes the old words, so a rebuild that
regenerates the share bar will bring them back: run this after such a rebuild.
"""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAIRS = [('انسخ اللينك', 'انسخ الرابط'), ('اتنسخ', 'تم النسخ')]


def main():
    changed = pages = 0
    for p in sorted((ROOT / 'ar').rglob('*.html')):
        s = p.read_text(encoding='utf-8')
        out = s
        for a, b in PAIRS:
            out = out.replace(a, b)
        if out != s:
            p.write_text(out, encoding='utf-8')
            pages += 1
            changed += sum(s.count(a) for a, _ in PAIRS)
    print('share labels: %d replacement(s) on %d page(s)' % (changed, pages))
    return 0


if __name__ == '__main__':
    sys.exit(main())
