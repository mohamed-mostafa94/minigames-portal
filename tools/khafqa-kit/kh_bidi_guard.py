#!/usr/bin/env python3
"""kh_bidi_guard.py — refuse a content block that carries a bare numeric range.

Why: in Arabic (RTL) text a bare range like «8-9 مساءً» renders with its two ends
swapped for the reader, so «8-9» can read as «9-8» — a wrong alert time, a wrong
price band. The fix is to wrap the range itself: <span dir="ltr">8-9</span>.

Main, 2026-12-10 10:16: approved. Run it on the block BEFORE the REST PATCH:
    python3 kh_bidi_guard.py --file block.html            # exit 1 if a range is bare
    python3 kh_bidi_guard.py --file block.html --fix       # wrap them, print the fixed block
    cat block.html | python3 kh_bidi_guard.py --stdin

What counts as a RANGE (FAIL):
  * any token containing an en dash (–) between two numbers, e.g. «15.40 – 16.45»
  * a time range «1:00 – 9:00» / «09:00–10:00»
  * a hyphen token followed by a unit or a clock word: كم · كم/س · جنيه · جنيهًا · دولار ·
    درهم · ريال · دينار · مئوية · درجة · مم · لتر · كجم · % · مساءً · مساء · صباحًا · صباح ·
    عصرًا · ظهرًا · ليلًا · فجرًا — e.g. «8-9 مساءً», «3-5 كم», «15-25 جنيهًا»

What is NOT a range (reported as WARN only, never failed):
  * law / code / article references: 25-2019, RFC 2616-1999
  * negative numbers: -5, -12.5
  * scores: 2-1, 3-0 (Main: scores are not ranges)
  * versions: v1.8.22, 1.4.17
  * anything already wrapped in <span dir="ltr">, <bdi>, or inside a dir="ltr" element
  * anything inside an HTML tag or attribute (class names, hrefs, dates in meta)

Exit codes: 0 = clean (or fixed) · 1 = bare ranges found (nothing written) · 2 = input error.
"""
import re
import sys

VERSION = 'v1.0-2026-12-10'

UNITS = ('كم/س', 'كم', 'جنيهًا', 'جنيه', 'دولار', 'درهم', 'ريال', 'دينار', 'مئوية',
         'درجة', 'مم', 'لتر', 'كجم', 'كيلو', 'متر', 'ساعة', 'دقيقة', '%',
         'مساءً', 'مساء', 'صباحًا', 'صباح', 'عصرًا', 'ظهرًا', 'ليلًا', 'فجرًا')

NUM = r'\d{1,3}(?:[.,]\d+)?'
TOKEN = re.compile(
    r'(?<![\d\-–:.,])'
    r'(' + NUM + r'\s*[-–]\s*' + NUM + r'|\d{1,2}:\d{2}\s*[-–]\s*\d{1,2}:\d{2})'
    r'(?![\d\-–:.,])'
)
DATE_LIKE = re.compile(r'^\d{4}[-–]\d{1,2}[-–]\d{1,2}$')
CODE_LIKE = re.compile(r'^\d{1,4}[-–]\d{4}$')
VERSION_LIKE = re.compile(r'^v?\d+[.\-]\d+[.\-]\d+$')
WRAP_OPEN = '<span dir="ltr">'


def tag_spans(s):
    return [(m.start(), m.end()) for m in re.finditer(r'<[^>]*>', s)]


def in_spans(pos, spans):
    return any(a <= pos < b for a, b in spans)


def classify(token, after):
    t = token.strip()
    flat = t.replace(' ', '')
    if DATE_LIKE.match(flat):
        return 'warn', 'تاريخ'
    if CODE_LIKE.match(flat):
        return 'warn', 'مرجع قانون/كود'
    if VERSION_LIKE.match(flat):
        return 'warn', 'إصدار'
    if '–' in t:
        return 'range', 'شرطة النطاق –'
    if re.match(r'^\d{1,2}:\d{2}', t):
        return 'range', 'نطاق وقت'
    rest = after[:18]
    for u in UNITS:
        if rest.lstrip().startswith(u):
            return 'range', 'متبوع بوحدة/وقت: ' + u
    return 'warn', 'ممكن يكون نتيجة أو كود'


def _candidates(html):
    spans = tag_spans(html)
    for m in TOKEN.finditer(html):
        if in_spans(m.start(), spans):
            continue
        if html[max(0, m.start() - len(WRAP_OPEN)):m.start()] == WRAP_OPEN:
            continue
        yield m


def scan(html):
    fails, warns = [], []
    for m in _candidates(html):
        tok = m.group(1)
        kind, why = classify(tok, html[m.end():])
        ctx = re.sub(r'\s+', ' ', html[max(0, m.start() - 40):m.end() + 30]).strip()
        (fails if kind == 'range' else warns).append((tok, why, ctx))
    return fails, warns


def wrap(html):
    out, last, n = [], 0, 0
    for m in _candidates(html):
        tok = m.group(1)
        kind, _ = classify(tok, html[m.end():])
        if kind != 'range':
            continue
        out.append(html[last:m.start()])
        out.append(WRAP_OPEN + tok + '</span>')
        last = m.end()
        n += 1
    out.append(html[last:])
    fixed = ''.join(out)
    # proof, not a promise: the visible text is unchanged and the only tag change
    # is n added <span dir="ltr"> pairs. (Stripping every </span> would also remove
    # the wrappers that were already in the input, so compare on text + count.)
    strip = lambda x: re.sub(r'<[^>]*>', '', x)
    ok = (strip(fixed) == strip(html)
          and fixed.count(WRAP_OPEN) == html.count(WRAP_OPEN) + n
          and fixed.count('</span>') == html.count('</span>') + n)
    return fixed, n, ok


def main(argv):
    if '--file' in argv:
        html = open(argv[argv.index('--file') + 1], encoding='utf-8').read()
    elif '--stdin' in argv:
        html = sys.stdin.read()
    else:
        print(__doc__)
        return 2
    fails, warns = scan(html)
    if '--fix' in argv and fails:
        fixed, n, ok = wrap(html)
        if not ok:
            print('REFUSED: round-trip check failed — the wrap changed something else')
            return 1
        sys.stdout.write(fixed)
        print('\nFIXED %d range(s) [%s]' % (n, VERSION), file=sys.stderr)
        left, _ = scan(fixed)
        return 1 if left else 0
    for tok, why, ctx in fails:
        print('BIDI RANGE: «%s» (%s)\n   ...%s...' % (tok, why, ctx))
    for tok, why, ctx in warns:
        print('BIDI WARN : «%s» (%s)\n   ...%s...' % (tok, why, ctx))
    if not fails and not warns:
        print('BIDI OK [%s] — no bare numeric ranges' % VERSION)
        return 0
    print('\n%d range(s) bare · %d warning(s) · %s' % (len(fails), len(warns), VERSION))
    if fails:
        print('REFUSED: wrap each range in <span dir="ltr">…</span> (or re-run with --fix)')
        return 1
    print('BIDI OK (warnings only)')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
