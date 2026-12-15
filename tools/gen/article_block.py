#!/usr/bin/env python3
"""Extract the article block from a game page by counting nested divs.

Main, 15 Dec 2026: two scripts measured the article with a regex that stopped at
the first `</div>` (or relied on a lookahead), so a page with a nested frame or a
faq inside the article was cut short and its word count read far too low. A regex
cannot balance tags; this counts them.

  from article_block import extract
  html = extract(page_source)          # the inner HTML of div.article, or None
"""
import re

_OPEN = re.compile(r'<div\b[^>]*>', re.I)
_TAG = re.compile(r'<(/?)div\b[^>]*>', re.I)


def extract(source, start=0):
    """Return the inner HTML of the first <div class="article"> at/after start."""
    i = source.find('<div class="article"', start)
    if i < 0:
        return None
    m = _OPEN.match(source, i)
    if not m:
        return None
    body_start = m.end()
    depth = 1
    for t in _TAG.finditer(source, body_start):
        depth += -1 if t.group(1) else 1
        if depth == 0:
            return source[body_start:t.start()]
    return None
