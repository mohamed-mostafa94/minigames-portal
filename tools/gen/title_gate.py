#!/usr/bin/env python3
"""A page title must not be a cut-down copy of the sentence the page already carries.

The defect this guards (19 Dec 2026): an audit pass on 16 Dec capped every title at 70 characters and
cut mid-phrase, so `head-ball-hyper-casual-game` shipped a <title> ending "...one floating ball and a"
while its own og:title held the whole sentence. Two more pages lost their last word the same way, one
had its title trimmed to "...cars out of", and `box-games-jawahir` ended on "browser, no" with the
word download gone. Readers saw the cut sentence in search results and in the tab.

A title is flagged when it is a strict prefix of the page's own og:title (the same sentence, stopped
early) or when it ends on a dangling connector - a sign it was cut rather than written.

    python3 tools/gen/title_gate.py [--all | --changed]

Exit 1 with the list when anything is flagged; --changed checks only the pages this branch changed
against origin/main, which is what a push needs.
"""
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
DANGLING = ('of', 'and', 'the', 'a', 'an', 'to', 'in', 'on', 'for', 'with', 'or', 'at', 'by',
            'from', 'your', 'this', 'that', 'is', 'are', 'no')


def pages(changed):
    if changed:
        out = subprocess.run(['git', 'diff', '--name-only', 'origin/main...HEAD'], cwd=str(ROOT),
                             capture_output=True, text=True).stdout.split()
        return [ROOT / p for p in out if p.endswith('index.html') and '/game/' in p and (ROOT / p).exists()]
    return sorted(ROOT.glob('*/game/*/index.html')) + sorted(ROOT.glob('game/*/index.html'))


def main():
    changed = '--changed' in sys.argv
    bad = []
    checked = 0
    for p in pages(changed):
        h = p.read_text(encoding='utf-8', errors='replace')
        t = re.search(r'<title>(.*?)</title>', h, re.S)
        o = re.search(r'<meta property="og:title" content="(.*?)"', h, re.S)
        if not t:
            bad.append((str(p.relative_to(ROOT)), 'no <title>'))
            continue
        checked += 1
        title = re.sub(r'\s+', ' ', t.group(1)).strip()
        og = re.sub(r'\s+', ' ', o.group(1)).strip() if o else ''
        if og and og != title and og.startswith(title):
            rest = og[len(title):]
            nxt = rest.lstrip(' ')
            # a cut sentence continues with a lower-case word after a space; a short brand title is
            # followed by a separator (":", " -", " |") or by a capitalised new sentence
            if rest.startswith(' ') and nxt and nxt[0].islower():
                bad.append((str(p.relative_to(ROOT)), 'title stops where og:title continues: %r' % title[-40:]))
                continue
        tail = title.rstrip(' )').split()[-1].lower() if title.split() else ''
        if title.endswith((',', '-', ':', ';')) or tail in DANGLING:
            bad.append((str(p.relative_to(ROOT)), 'ends on a dangling word: %r' % title[-40:]))
    for rel, why in bad:
        print('TITLE %s: %s' % (rel, why))
    print('title gate: %d page(s) checked, %d flagged' % (checked, len(bad)))
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
