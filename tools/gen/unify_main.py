#!/usr/bin/env python3
"""Give every page one shared <main> container, without touching anything else.

Stage: page-shape unification, item 7. The site had no <main> anywhere except the
from-box-games family, so shared styling has nowhere to hang and every page type
carries its own copy of the layout rules.

What it does: wraps the page content - everything between the top bar and the
footer - in a bare <main> element. No class, no CSS, no attribute, so it adds a
block box and nothing else. The two tags are inserted into the existing text and
nothing around them is rewritten, so a page that changes differs by exactly those
two tags.

Idempotent: a page that already has <main> is left alone.
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SKIP = {'dist', 'node_modules', '.git', 'tools', 'proto', 'arena', 'play', 'play-ext',
        'downloads', 'shared', 'tmpcopy'}

VOID = {'br', 'img', 'meta', 'link', 'input', 'hr', 'source', 'path', 'use', 'circle',
        'rect', 'line', 'polyline', 'polygon', 'stop', 'area', 'col', 'embed', 'track', 'wbr'}

TAG = re.compile(r'<(/?)([a-zA-Z0-9]+)([^>]*?)(/?)>')


def pages():
    for dirpath, dirnames, filenames in os.walk(ROOT):
        dirnames[:] = [d for d in dirnames if d not in SKIP]
        if 'index.html' in filenames:
            yield os.path.join(dirpath, 'index.html')
        elif '404.html' in filenames and dirpath == ROOT:
            yield os.path.join(dirpath, '404.html')


def element_end(s, start):
    """Index just past the element whose opening tag begins at s[start]."""
    depth = 0
    i = start
    while True:
        m = TAG.search(s, i)
        if not m:
            return None
        closing, tag, _attrs, selfclose = m.group(1), m.group(2).lower(), m.group(3), m.group(4)
        if tag in VOID or selfclose:
            if not closing and depth == 0:
                return m.end()
            i = m.end()
            continue
        if closing:
            depth -= 1
            if depth == 0:
                return m.end()
        else:
            depth += 1
        i = m.end()


def content_start(s):
    """Where the page content begins: after <header>, else after the top bar div."""
    m = re.search(r'</header\s*>', s, re.I)
    if m:
        return m.end()
    m = re.search(r'<div[^>]*class="[^"]*\bb2-gbar\b[^"]*"[^>]*>', s)
    if m:
        return element_end(s, m.start())
    return None


def main():
    apply = '--apply' in sys.argv
    done = skipped = failed = 0
    for path in sorted(pages()):
        s = open(path, encoding='utf-8').read()
        if re.search(r'<main\b', s):
            skipped += 1
            continue
        start = content_start(s)
        foot = s.find('<footer')
        if start is None or foot == -1 or foot < start:
            failed += 1
            continue
        new = s[:start] + '<main>' + s[start:foot] + '</main>' + s[foot:]
        if apply:
            open(path, 'w', encoding='utf-8').write(new)
        done += 1
    print('wrapped:', done, '| already had <main>:', skipped, '| could not place:', failed)
    if not apply:
        print('(dry run - pass --apply to write)')


if __name__ == '__main__':
    main()
