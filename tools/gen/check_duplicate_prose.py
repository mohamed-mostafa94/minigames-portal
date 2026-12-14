#!/usr/bin/env python3
"""Fail the build when a paragraph or a heading repeats inside an article.

A page can grow a second copy of its own sections and still look plausible: the word count goes
up, every other check passes, and the reader meets the same heading twice. That happened on
ar/game/big-donuts-mania and survived a day of measurement because the measure was a word count.

This checks every game page in all three languages, not only the pages a batch touched.
"""
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PAGES = sorted(list((ROOT / "game").glob("*/index.html")) +
               list((ROOT / "ar" / "game").glob("*/index.html")) +
               list((ROOT / "fr" / "game").glob("*/index.html")))
MIN_CHARS = 40          # shorter than this is a label, and labels legitimately repeat


def article_body(html):
    """The whole article, not the first chunk of it.

    The old pattern was `<div class="article">(.*?)</div>`, which stops at the first nested
    </div>: a page with a table or a faq div early in the article was only half checked, and a
    duplicate further down could not be seen. Slice to the end of <main> instead, so nesting
    does not decide how much of the page is read.
    """
    i = html.find('<div class="article">')
    if i < 0:
        return ""
    j = html.find("</main>", i)
    return html[i:j] if j > 0 else html[i:]


def paragraphs(html):
    body = article_body(html)
    if not body:
        return []
    out = []
    for raw in re.findall(r"<(?:p|h2|h3|li)[^>]*>(.*?)</(?:p|h2|h3|li)>", body, re.S):
        text = " ".join(re.sub(r"<[^>]+>", " ", raw).split())
        if len(text) >= MIN_CHARS:
            out.append(text)
    return out


def main():
    bad = []
    for page in PAGES:
        html = page.read_text(encoding="utf-8", errors="ignore")
        counts = Counter(paragraphs(html))
        dups = [(text, n) for text, n in counts.items() if n > 1]
        if dups:
            rel = page.relative_to(ROOT)
            for text, n in dups[:3]:
                bad.append("%s: paragraph appears %d times: %r" % (rel, n, text[:70]))
    print("check_duplicate_prose: %d pages, %d duplicated paragraphs" % (len(PAGES), len(bad)))
    for line in bad[:12]:
        print("  " + line)
    if bad:
        sys.exit(1)


if __name__ == "__main__":
    main()
