#!/usr/bin/env python3
"""Remove a sentence that a page says twice, keeping its first appearance.

Main, 14 Dec 2026 10:49: the paragraph-level dedupe cleans listing pages, but a game page can
repeat one sentence inside two different paragraphs, which the reader sees just the same. This
works at the sentence, not the paragraph: a sentence of 60 characters or more that already
appeared on the page is cut, and a paragraph left with nothing is removed.

  python3 tools/gen/dedupe_sentences.py            # apply
  python3 tools/gen/dedupe_sentences.py --check    # report only, exit 1 if any page repeats
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PARA = re.compile(r"<p[^>]*>.*?</p>", re.S)
MIN = 60


def sentences(text):
    parts = re.split(r"(?<=[.!?؟])\s+", text)
    return [p for p in parts if p.strip()]


def plain(html_text):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", html_text)).strip()


def fix_page(s):
    """Return (new_html, removed_count)."""
    seen = set()
    removed = 0

    def one_para(m):
        nonlocal removed
        para = m.group(0)
        inner = re.match(r"(<p[^>]*>)(.*?)(</p>)", para, re.S)
        if not inner:
            return para
        open_tag, body, close_tag = inner.groups()
        if "<" in body:            # links, emphasis: leave it to a human
            return para
        parts = sentences(plain(body))
        if len(parts) < 1:
            return para
        keep = []
        for p in parts:
            key = re.sub(r"\s+", " ", p).strip()
            if len(key) >= MIN and key in seen:
                removed += 1
                continue
            if len(key) >= MIN:
                seen.add(key)
            keep.append(p)
        if not keep:
            return ""
        if len(keep) == len(parts):
            return para
        return "%s%s%s" % (open_tag, " ".join(keep), close_tag)

    return PARA.sub(one_para, s), removed


def main(argv):
    check_only = "--check" in argv
    pages = 0
    total = 0
    for p in sorted(ROOT.rglob("index.html")):
        rel = str(p.relative_to(ROOT))
        if rel.startswith(".git/") or rel.startswith("_deprecated/"):
            continue
        s = p.read_text(encoding="utf-8")
        new, removed = fix_page(s)
        if removed:
            pages += 1
            total += removed
            if not check_only:
                p.write_text(new, encoding="utf-8")
    if check_only:
        print("dedupe_sentences --check: %d page(s) repeat a sentence (%d sentence(s))" % (pages, total))
        return 1 if pages else 0
    print("dedupe_sentences: %d page(s), %d repeated sentence(s) removed" % (pages, total))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
