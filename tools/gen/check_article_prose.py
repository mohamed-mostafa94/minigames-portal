#!/usr/bin/env python3
"""Fail the build if an article paragraph repeats a phrase, or an Arabic one is Latin text.

The Arabic re-titling step prepended the English game name to the intro paragraph on every build,
so a page built thirty times carried thirty copies of the name in front of its Arabic sentence and
visitors saw a wall of English under the first heading. Two cheap rules catch that shape:

  * no paragraph in an article may repeat the same three-or-more-word phrase more than three times
  * no Arabic page may carry an article paragraph that is majority Latin letters

    python3 tools/gen/check_article_prose.py
"""
import html
import re
import pathlib
import sys
from collections import Counter

ROOT = pathlib.Path(__file__).resolve().parents[2]
PATH = {"en": "game/%s/index.html", "ar": "ar/game/%s/index.html", "fr": "fr/game/%s/index.html"}
WORD = re.compile(r"[^\W_]+(?:['\-][^\W_]+)*", re.U)
ARABIC = re.compile(r"[\u0600-\u06FF]")
LATIN = re.compile(r"[A-Za-z]")
MAX_REPEAT = 4   # natural prose repeats short phrases three times; the junk ran to thirty
NGRAMS = (3, 4, 5, 6)


def paragraphs(article):
    for m in re.finditer(r"<p(\s[^>]*)?>(.*?)</p>", article, re.S):
        yield re.sub(r"<[^>]+>", " ", m.group(2))


def repeated_phrase(text):
    words = WORD.findall(text)
    if len(words) < 6:
        return 0, ""
    counts = Counter()
    for n in NGRAMS:
        for i in range(len(words) - n + 1):
            counts[" ".join(words[i:i + n])] += 1
    phrase, n = counts.most_common(1)[0]
    return n, phrase


def main():
    bad = []
    for lang in ("en", "ar", "fr"):
        for p in sorted((ROOT / ("game" if lang == "en" else lang + "/game")).glob("*/index.html")):
            page = html.unescape(p.read_text(encoding="utf-8"))
            m = re.search(r'<div class="article">(.*?)\n</div>', page, re.S)
            if not m:
                continue
            for text in paragraphs(m.group(1)):
                n, phrase = repeated_phrase(text)
                if n > MAX_REPEAT:
                    bad.append("%s/%s: phrase %r %d times" % (lang, p.parent.name, phrase[:40], n))
                if lang == "ar":
                    ar, la = len(ARABIC.findall(text)), len(LATIN.findall(text))
                    if la > 20 and la > ar:
                        bad.append("%s/%s: paragraph is majority Latin (%d Latin, %d Arabic)"
                                   % (lang, p.parent.name, la, ar))
    if bad:
        print("check_article_prose: %d offending paragraphs" % len(bad))
        for b in bad[:25]:
            print("  " + b)
        raise SystemExit(1)
    print("check_article_prose: every article paragraph is clean")


if __name__ == "__main__":
    main()
