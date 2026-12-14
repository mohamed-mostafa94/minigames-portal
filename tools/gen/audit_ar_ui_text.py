#!/usr/bin/env python3
"""Inventory the Arabic UI text baked into the pages, and where each line comes from.

Article prose is not UI text. This looks only at the chrome: attributes a reader
hears or sees (aria-label, title, data-t, placeholder) and the text of the small
elements around the game frame (buttons, chips, the play hint, drawer rows,
breadcrumb), never inside div.article.

For every distinct string it prints the page count and the source:

  generator   a tools/gen script contains the string, so a fix there reaches every
              page the next time that script runs (named)
  none        no script holds it: it lives in each page's markup, so it has to be
              edited page by page, and a rebuild can bring the old words back

    python3 tools/gen/audit_ar_ui_text.py
    python3 tools/gen/audit_ar_ui_text.py --min-pages 5
"""
import argparse
import collections
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
ATTRS = ('aria-label', 'title', 'data-t', 'placeholder')
SMALL = re.compile(r'<(?:button|option|summary)\b[^>]*>(.*?)</(?:button|option|summary)>', re.S)
CHIP = re.compile(r'<a class="b2-ch"[^>]*>(.*?)</a>', re.S)
PLAYSUB = re.compile(r'<span class="play-sub">(.*?)</span>', re.S)
AR = re.compile(r'[\u0600-\u06FF]')


def clean(t):
    """One string per element: nested spans are separate lines on the page."""
    return [' '.join(x.split()) for x in re.split(r'<[^>]+>', t) if x.strip()]


def strings_of(page):
    s = page.read_text(encoding='utf-8')
    s = re.sub(r'<script.*?</script>|<style.*?</style>|<svg.*?</svg>', ' ', s, flags=re.S)
    i = s.find('<div class="article"')
    j = s.find('</main>', i if i > 0 else 0)
    chrome = (s[:i] + s[j:]) if i > 0 else s
    out = set()
    for a in ATTRS:
        for m in re.finditer(a + r'="([^"]{1,80})"', chrome):
            out.add(m.group(1).strip())
    for rx in (SMALL, CHIP, PLAYSUB):
        for m in rx.finditer(chrome):
            for t in clean(m.group(1)):
                out.add(t)
    return {t for t in out if t and AR.search(t)}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--min-pages', type=int, default=1)
    ap.add_argument('--out', help='write the table as markdown to this path')
    a = ap.parse_args()
    counts = collections.Counter()
    pages = sorted((ROOT / 'ar').rglob('*.html'))
    for p in pages:
        for t in strings_of(p):
            counts[t] += 1
    scripts = [x for x in (ROOT / 'tools' / 'gen').glob('*.py') if x.name != pathlib.Path(__file__).name]
    # a label can also live in a data file the builder reads
    # only the label tables at tools/gen root: a game's own block JSON mentions
    # «فاتح» in its prose and would answer for every string in the site
    scripts += [x for x in (ROOT / 'tools' / 'gen').glob('*.json') if not x.name.endswith('.figures.json')]
    bodies = {s.name: s.read_text(encoding='utf-8', errors='ignore') for s in scripts}
    rows = []
    for t, n in counts.most_common():
        if n < a.min_pages:
            continue
        # A chip reads «أركيد 189» and the 189 comes from the catalogue, so the
        # generator holds the word with a %s or a number: compare with digits masked.
        core = re.sub(r'\d+', ' ', t)
        core = ' '.join(core.split())
        src = []
        for name, body in bodies.items():
            if t in body:
                src.append(name)
            elif core and core in body:
                src.append(name)
        rows.append((t, n, src))
    print('%d distinct Arabic UI strings over %d pages' % (len(rows), len(pages)))
    print('')
    print('Two things to read this table with. «المنبع» means a script or data file')
    print('carries the text, not that it is the one that wrote it into the page.')
    print('A string with no generator is not a defect: it is correct copy that cannot')
    print('be changed in one place, so a future edit to it needs a repair script like')
    print('fix_share_labels.py rather than 500 hand edits.')
    print('')
    out = pathlib.Path(a.out) if a.out else None
    lines = ['| النص | صفحات | المصدر | يتصلّح منين |', '|---|---|---|---|']
    print('| النص | صفحات | المصدر | يتصلّح منين |')
    print('|---|---|---|---|')
    for t, n, src in rows:
        where = ', '.join(src) if src else 'مفيش مولّد — مدفون في كل صفحة'
        if len(src) > 3:
            where = ', '.join(src[:3]) + ' +%d' % (len(src) - 3)
        line = '| %s | %d | %s | %s |' % (t.replace('|', '/'), n, where, 'المنبع' if src else 'صفحة صفحة')
        print(line)
        lines.append(line)
    if out:
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text('\n'.join(lines) + '\n', encoding='utf-8')
        print('\nwritten to %s' % out)
    return 0


if __name__ == '__main__':
    sys.exit(main())
