#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Put the game's name above its information table, in every game page, in all three languages.

Why: on a phone the DOM order was table -> h1, so a visitor (and a crawler reading the same
order) met Genre / Plays on / Screen / Price / Publisher before the name of the game. The
owner asked for the name first and the table after it. Nothing else about either element
changes: same bytes, same attributes, same styles, order swapped.

    python3 tools/gen/fix_title_before_table.py --dry     # report, write nothing
    python3 tools/gen/fix_title_before_table.py           # write

Idempotent: a page already in the new order is left untouched, so running it twice leaves the
tree byte-identical. A page whose shape does not match exactly is reported and skipped, never
guessed at.
"""
import argparse
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("game", "ar/game", "fr/game")

TABLE = re.compile(r'<table class="b2-info".*?</table>', re.S)
# the title block: <div class="b2-gh"><h1>…</h1><div class="b2-k">…</div></div>
GH = re.compile(r'<div class="b2-gh">.*?</div></div>', re.S)


def pages():
    for lang in LANGS:
        base = ROOT / lang
        if not base.is_dir():
            continue
        for d in sorted(base.iterdir()):
            f = d / "index.html"
            if f.is_file():
                yield f


def fix(s):
    """Return (new_text, status). status: moved | already | skip."""
    t = TABLE.search(s)
    g = GH.search(s)
    if not t or not g:
        return s, "skip"
    # already moved: the title block comes before the table
    if g.start() < t.start():
        return s, "already"
    # the shape this script knows: the table is immediately followed by the title block
    if not s[t.end():].startswith('<div class="b2-gh">'):
        return s, "skip"
    block = g.group(0)
    if block.count("<div") != 2 or block.count("</div>") != 2:
        return s, "skip"
    rest = s[g.end():]
    # The share-style tag after the title block comes in two shapes on the live pages
    # (id="shr-css" and data-fx="share"); both are that same block. Requiring only the first
    # skipped two French pages that were otherwise in the shape this step repairs.
    if not (rest.startswith('<style id="shr-css">') or rest.startswith('<style data-fx="share">')):
        return s, "skip"
    return s[:t.start()] + block + t.group(0) + rest, "moved"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry", action="store_true")
    args = ap.parse_args()

    counts = {"moved": 0, "already": 0, "skip": 0}
    skipped = []
    for f in pages():
        s = f.read_text(encoding="utf-8")
        new, status = fix(s)
        counts[status] += 1
        if status == "skip":
            skipped.append(str(f.relative_to(ROOT)))
        if status == "moved" and not args.dry:
            f.write_text(new, encoding="utf-8")

    print("moved %d | already %d | skip %d" % (counts["moved"], counts["already"], counts["skip"]))
    for p in skipped:
        print("SKIP", p)
    return 1 if skipped else 0


if __name__ == "__main__":
    sys.exit(main())
