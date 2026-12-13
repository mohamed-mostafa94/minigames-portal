#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""One category row per French game page, not two.

142 French pages carry a game-info table whose first block already says the genre, and then a
second block that opens with "Catégorie" and repeats the same value. The reader sees the same fact
twice under two names. This drops the repeated row and keeps everything else, including the
players, platform and record rows that only the second block has.

Idempotent: a page without a "Catégorie" row is left alone.

    python3 tools/gen/fix_fr_categorie_row.py [--dry]
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
ROW = re.compile(r'<tr><th scope="row"[^>]*>([^<]*)</th><td[^>]*>([^<]*)</td></tr>')


def main():
    dry = "--dry" in sys.argv
    pages = fixed = 0
    for p in sorted((ROOT / "fr" / "game").glob("*/index.html")):
        s = p.read_text(encoding="utf-8")
        m = re.search(r'<table class="b2-info".*?</table>', s, re.S)
        if not m:
            continue
        table = m.group(0)
        rows = ROW.findall(table)
        if not rows:
            continue
        genre = next((v for k, v in rows if k.strip() == "Genre"), None)
        if genre is None:
            continue
        target = None
        for r in ROW.finditer(table):
            if r.group(1).strip() == "Catégorie" and r.group(2).strip() == genre.strip():
                target = r
                break
        if not target:
            continue
        new_table = table[:target.start()] + table[target.end():]
        pages += 1
        if not dry:
            p.write_text(s[:m.start()] + new_table + s[m.end():], encoding="utf-8")
        fixed += 1
    print("%s: %d French page(s) had the repeated Catégorie row, %d removed"
          % ("dry run" if dry else "applied", pages, fixed))


if __name__ == "__main__":
    main()
