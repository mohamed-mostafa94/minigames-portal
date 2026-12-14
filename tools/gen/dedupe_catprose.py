#!/usr/bin/env python3
"""Remove repeated category prose from a built page, keeping the first copy of each paragraph.

Main, 14 Dec 2026: 40 listing pages carried the same paragraph inside every section (1,394 copies).
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
P = re.compile(r'<p class="b2-catprose">(.*?)</p>', re.S)
EMPTY_ARTICLE = re.compile(r'<div class="article">\s*</div>')


def dedupe(html):
    seen = set()
    removed = 0

    def keep(m):
        nonlocal removed
        text = re.sub(r"\s+", " ", m.group(1)).strip()
        if text in seen:
            removed += 1
            return ""
        seen.add(text)
        return m.group(0)

    out = P.sub(keep, html)
    if removed:
        out = EMPTY_ARTICLE.sub("", out)
    return out, removed


def main(argv):
    apply = "--apply" in argv
    touched = total = 0
    for p in sorted(ROOT.glob("**/index.html")):
        s = p.read_text(encoding="utf-8")
        if "b2-catprose" not in s:
            continue
        out, removed = dedupe(s)
        if removed:
            touched += 1
            total += removed
            if apply:
                p.write_text(out, encoding="utf-8")
    print("%s: %d page(s), %d duplicate paragraph(s)"
          % ("APPLIED" if apply else "REPORT", touched, total))


if __name__ == "__main__":
    main(sys.argv[1:])
