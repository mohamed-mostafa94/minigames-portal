#!/usr/bin/env python3
"""The Arabic UI labels that sat in dialect, in فصحى, on every page carrying them.

Two kinds, and they behave differently:

  the share bar   انسخ اللينك -> انسخ الرابط, اتنسخ -> تم النسخ
                  No template in tools/gen emits these words: they are in each
                  page's markup, so this script is the one edit, and it must be
                  re-run after any rebuild that regenerates the share bar.
  the play hint   دوس Play جوه اللعبة كمان لما تظهر ->
                  اضغط Play مرة أخرى داخل اللعبة بعد أن تُحمَّل
                  tools/gen/add_play_hint.py emits this one, and its HINT["ar"]
                  is fixed at the source; this pair only repairs pages written
                  before that fix, because the script skips a page that already
                  has its span.

Idempotent: a page already carrying the فصحى words is left alone.
"""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAIRS = [('انسخ اللينك', 'انسخ الرابط'), ('اتنسخ', 'تم النسخ'),
         ('دوس Play جوه اللعبة كمان لما تظهر', 'اضغط Play مرة أخرى داخل اللعبة بعد أن تُحمَّل')]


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
