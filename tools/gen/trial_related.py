#!/usr/bin/env python3
"""TRIAL ONLY (Main, 15 Dec 2026 16:25) - the related-games layout Mohamed asked for.

Desktop (>=1100px): five same-category games in a column left of the player, five in a column
right of it, and ten in a horizontal strip under the player. Mobile: the strip only, no columns.
The "More in <category>" link is removed from the game page - it stays on category pages.

This script rewrites pages in place and is NOT part of the publish path. Run it on a trial
branch only. Re-running is safe: it strips its own block first.
"""
import re, sys, os, html

START, END = '<!--rel-tri:start-->', '<!--rel-tri:end-->'
CARD_OPEN = '<div class="b2-gcard'

CSS = """<style data-fx="reltri">
.rel-tri{display:block}
.rel-col{display:none}
.rel-strip{display:flex;gap:10px;overflow-x:auto;padding:12px 0 4px;scroll-snap-type:x mandatory}
.rel-strip a{flex:0 0 92px;display:block;text-align:center;text-decoration:none;scroll-snap-align:start}
.rel-strip img{width:56px;height:56px;border-radius:12px;display:block;margin:0 auto 6px;background:var(--card)}
.rel-strip b{display:block;font-size:11.5px;font-weight:650;color:var(--txt);line-height:1.25;max-height:2.6em;overflow:hidden}
.rel-strip i{display:block;font-size:10px;color:var(--mut);font-style:normal;margin-top:2px}
.rel-h{font-size:12px;font-weight:700;color:var(--dim);padding:2px 0 8px}
@media(min-width:1100px){
  .rel-tri{display:grid;grid-template-columns:200px minmax(0,1fr) 200px;gap:20px;align-items:start;max-width:1120px;margin:0 auto}
  .rel-col{display:flex;flex-direction:column;gap:8px}
  .rel-col .rel-h{grid-column:1/-1}
  .rel-col a{display:flex;align-items:center;gap:9px;padding:7px 8px;border:1px solid var(--line);border-radius:10px;background:var(--card);text-decoration:none}
  .rel-col img{width:34px;height:34px;border-radius:8px;flex:0 0 auto}
  .rel-col b{font-size:12px;font-weight:650;color:var(--txt);display:block;line-height:1.2;max-height:2.4em;overflow:hidden}
  .rel-col i{font-size:10px;color:var(--mut);font-style:normal;display:block}
  .rel-strip{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:10px;overflow:visible;max-width:1120px;margin:0 auto}
  .rel-strip a{flex:none}
}
</style>"""


def items_of(page):
    """(href, icon, name, category) for the same-category list already on the page."""
    m = re.search(r'<div class="b2-nx">(.*?)</div>', page, re.S)
    if not m:
        return []
    out = []
    for a in re.finditer(r'<a href="([^"]+)">\s*<img[^>]*src="([^"]+)"[^>]*>\s*<span><b>(.*?)</b><i>(.*?)</i></span>', m.group(1), re.S):
        out.append((a.group(1), a.group(2), a.group(3), a.group(4)))
    return out


def strip_own(page):
    page = re.sub(re.escape(START) + r'.*?' + re.escape(END) + r'\n?', '', page, flags=re.S)
    page = re.sub(r'<style data-fx="reltri">.*?</style>\n?', '', page, flags=re.S)
    return page


def card_col(it):
    href, icon, name, cat = it
    return ('<a href="%s"><img loading="lazy" src="%s" alt="" width="34" height="34">'
            '<span><b>%s</b><i>%s</i></span></a>' % (href, icon, name, cat))


def card_strip(it):
    href, icon, name, cat = it
    return ('<a href="%s"><img loading="lazy" src="%s" alt="" width="56" height="56">'
            '<b>%s</b><i>%s</i></a>' % (href, icon, name, cat))


def _match_close(page, open_idx):
    """Index just past the </div> that closes the div starting at open_idx."""
    depth = 0
    for m in re.finditer(r'<(/?)div\b[^>]*>', page[open_idx:], re.I):
        depth += -1 if m.group(1) else 1
        if depth == 0:
            return open_idx + m.end()
    return -1


def build(page, heading='More games like this'):
    items = items_of(page)
    if len(items) < 20:
        return None, len(items)
    m = re.search(r'<div class="b2-gcard[^"]*"[^>]*>', page)
    if not m:
        return None, len(items)
    close = _match_close(page, m.start())
    if close < 0:
        return None, len(items)
    gcard = page[m.start():close]
    left, right, strip = items[0:5], items[5:10], items[10:20]
    block = (START + CSS +
             '<div class="rel-tri">'
             '<aside class="rel-col rel-left"><div class="rel-h">%s</div>%s</aside>' % (heading, ''.join(card_col(i) for i in left)) +
             gcard +
             '<aside class="rel-col rel-right"><div class="rel-h">&nbsp;</div>%s</aside>' % ''.join(card_col(i) for i in right) +
             '</div>' +
             '<div class="rel-strip">%s</div>' % ''.join(card_strip(i) for i in strip) +
             END)
    out = page[:m.start()] + block + page[close:]
    # the old "Next up" list and its "More in <category>" link are replaced by the block above
    out = re.sub(r'<div class="b2-nxhead">.*?</div>\s*<div class="b2-nx">.*?</div>\s*', '', out, flags=re.S)
    return out, len(items)


def main():
    targets = sys.argv[1:]
    for t in targets:
        page = open(t, encoding='utf-8').read()
        page = strip_own(page)
        new, n = build(page)
        if not new:
            print('SKIP %s (only %d related games)' % (t, n)); continue
        open(t, 'w', encoding='utf-8').write(new)
        print('WROTE %s (%d related games)' % (t, n))


if __name__ == '__main__':
    main()
