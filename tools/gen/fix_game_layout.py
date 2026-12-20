#!/usr/bin/env python3
"""Put a game page's Controls block where the reader expects it, and stop the fold from cutting it.

Measured on save-the-pets at 390px on 20 Dec 2026: the page header carried the lede, a controls
line, the Controls block and the facts row, and the whole header was wrapped in .bx-fold, which
clips at max-height:330px with a gradient and a floating "Read more". The clip fell inside the
Controls block, so the reader saw the heading with nothing under it, then "Read more", then the
article - the order Mohamed rejected: "the controls block must go at the end of the content".

What this does, per page:
  1. drops bx-fold from the header article, so nothing is clipped and no "Read more" is needed
  2. removes the .bx-more button that only expanded that clip
  3. moves the Controls block (and the single controls line above it) to after the article body
  4. drops the standalone controls line when it repeats the first line inside the Controls block

    python3 tools/gen/fix_game_layout.py --slug save-the-pets            # report
    python3 tools/gen/fix_game_layout.py --slug save-the-pets --write    # apply
"""
import argparse
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2] if len(pathlib.Path(__file__).resolve().parents) > 2 else pathlib.Path.cwd()
LANGS = [("en", ""), ("ar", "ar/"), ("fr", "fr/")]
HEAD = re.compile(r'<article class="txt bx-fold game-txt">(.*?)</article>', re.S)
CTRL_LINE = re.compile(r'<div class="ctrl"><span>[^<]*</span><span>[^<]*</span></div>')
MORE = re.compile(r'<button type="button" class="bx-more"[^>]*>[^<]*</button>')


def balanced_div(s, start):
    depth = 0
    for m in re.finditer(r'<div\b|</div>', s[start:]):
        depth += 1 if m.group(0).startswith('<div') else -1
        if depth == 0:
            return s[start:start + m.end()]
    raise ValueError('unbalanced div')


def fix(html):
    n = {'fold': 0, 'more': 0, 'moved': 0, 'dedup': 0}
    m = HEAD.search(html)
    if not m:
        return html, n
    head = m.group(0)
    body = m.group(1)

    # the Controls block, exactly as it stands
    i = body.find('<div class="b2-ctl">')
    ctl_block = balanced_div(body, i) if i >= 0 else ''

    # the single controls line above it, when there is one
    line = ''
    lm = CTRL_LINE.search(body[:i] if i > 0 else body)
    if lm:
        line = lm.group(0)

    new_head = head
    if 'bx-fold' in new_head:
        new_head = new_head.replace('<article class="txt bx-fold game-txt">',
                                    '<article class="txt game-txt">', 1)
        n['fold'] += 1
    new_head, k = MORE.subn('', new_head)
    n['more'] += k

    # take the controls out of the header
    moved = ''
    if ctl_block:
        new_head = new_head.replace(ctl_block, '', 1)
        moved = ctl_block
    if line:
        # a lone line that repeats the first row of the block adds nothing
        first_row = CTRL_LINE.search(ctl_block).group(0) if ctl_block and CTRL_LINE.search(ctl_block) else ''
        if line == first_row:
            new_head = new_head.replace(line, '', 1)
            n['dedup'] += 1
        else:
            new_head = new_head.replace(line, '', 1)
            moved = line + moved
    if moved:
        n['moved'] += 1

    html = html.replace(head, new_head, 1)

    # put it after the article body
    j = html.find('<div class="article">')
    if j >= 0 and moved:
        art = balanced_div(html, j)
        html = html.replace(art, art + '\n' + moved, 1)
    return html, n


def main() -> int:
    global ROOT
    ap = argparse.ArgumentParser()
    ap.add_argument('--slug', action='append', required=True)
    ap.add_argument('--write', action='store_true')
    ap.add_argument('--root', default=str(ROOT))
    a = ap.parse_args()
    ROOT = pathlib.Path(a.root)

    total = {'fold': 0, 'more': 0, 'moved': 0, 'dedup': 0, 'pages': 0}
    for slug in a.slug:
        for lang, prefix in LANGS:
            p = ROOT / prefix / 'game' / slug / 'index.html'
            if not p.exists():
                print('%s %s: no page' % (slug, lang))
                continue
            before = p.read_text(encoding='utf-8')
            after, n = fix(before)
            if after != before:
                total['pages'] += 1
                for k in ('fold', 'more', 'moved', 'dedup'):
                    total[k] += n[k]
                print('%-26s %-3s fold=%d more=%d moved=%d dedup=%d'
                      % (slug, lang, n['fold'], n['more'], n['moved'], n['dedup']))
                if a.write:
                    p.write_text(after, encoding='utf-8')
    print('pages %(pages)d · fold %(fold)d · more %(more)d · moved %(moved)d · dedup %(dedup)d' % total)
    return 0


if __name__ == '__main__':
    sys.exit(main())
