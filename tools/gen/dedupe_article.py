#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""One article per game page.

Five pages were built from a shell that carried a second article block, and the builder that
filled them only replaces an article followed by a FAQ, so the new body landed beside the old one:
every section appeared twice and 30-38% of the page's paragraphs were a repeat. build_from_block
has deduped since, but those five pages are not rebuilt by the normal build.

This removes the repeat only when the second copy is the same text as the first - it deletes
nothing that says something the page does not already say. Idempotent: a page with one article is
left alone.

    python3 tools/gen/dedupe_article.py [--dry]
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SLUGS = ("parking-solution", "head-the-ball", "super-bike-racing", "ramp-racing", "cycle-extreme")
DIRS = {"en": "game", "ar": "ar/game", "fr": "fr/game"}
ART = '<div class="article">'


def block_end(text, start):
    depth = 0
    for m in re.finditer(r'<div\b|</div>', text[start:]):
        if m.group(0) == "</div>":
            depth -= 1
            if depth == 0:
                return start + m.end()
        else:
            depth += 1
    raise SystemExit("unbalanced div at %d" % start)


def norm(html):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html)).strip()


def main():
    dry = "--dry" in sys.argv
    for slug in SLUGS:
        for lang, d in DIRS.items():
            p = ROOT / d / slug / "index.html"
            if not p.exists():
                continue
            s = p.read_text(encoding="utf-8")
            starts = [m.start() for m in re.finditer(re.escape(ART), s)]
            if len(starts) < 2:
                continue
            first_end = block_end(s, starts[0])
            first = norm(s[starts[0]:first_end])
            removed = 0
            for st in reversed(starts[1:]):
                end = block_end(s, st)
                if norm(s[st:end]) == first:
                    s = s[:st] + s[end:]
                    removed += 1
                else:
                    print("DIFFERENT second copy, left alone: %s/%s" % (d, slug))
            if removed and not dry:
                p.write_text(s, encoding="utf-8")
            print("%s/%s: removed %d duplicate article block(s)" % (d, slug, removed))


if __name__ == "__main__":
    main()
