#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Move the "more games" block up under the game, and show more of it.

WHERE IT SITS is one line: PLACEMENT, below. HOW MANY CARDS SHOW is the next one: VISIBLE.
Nothing else in the tree carries either.

The block is `<div class="b2-nxhead">…</div><div class="b2-nx">…</div>`. The pages already
carry 150 cards each; the count on screen is a CSS cutoff (`> a:nth-child(n+9)`), so showing
more is that one number and no card changes shape.

    "under-info-table"  directly after the game's information table and its share row, before
                        the article - the visitor meets more games without scrolling to the foot
    "after-controls"    after the lede and the controls card, still above the article (where the
                        block sat on most pages before 14 December)
    "foot"              never guessed at; reported, not moved

    python3 tools/gen/fix_next_up_block.py --dry
    python3 tools/gen/fix_next_up_block.py

Idempotent: a page already in the wanted order is left alone, so a second run changes nothing.
A page whose shape does not match is reported and skipped, never guessed at.
"""
import argparse
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("game", "ar/game", "fr/game")

# ---------------------------------------------------------------------------------------
# The one place each number lives.
# ---------------------------------------------------------------------------------------
PLACEMENT = "under-info-table"     # "under-info-table" | "after-controls" | "foot"
VISIBLE = 12                       # cards shown; the grid is 4 across

NXHEAD = '<div class="b2-nxhead">'
NXGRID = '<div class="b2-nx">'
OLD_CUTOFF = re.compile(r'(\.b2-nx\s*>\s*a:nth-child\(n\+)(\d+)(\))')


def close_of(s, start):
    """Index just past the </div> that closes the div opened at `start`."""
    depth = 0
    for m in re.finditer(r'<div\b|</div>', s[start:]):
        if m.group(0) == '</div>':
            depth -= 1
            if depth == 0:
                return start + m.end()
        else:
            depth += 1
    return -1


def pages():
    for lang in LANGS:
        base = ROOT / lang
        if not base.is_dir():
            continue
        for d in sorted(base.iterdir()):
            f = d / "index.html"
            if f.is_file():
                yield f


def set_cutoff(s, visible):
    return OLD_CUTOFF.sub(lambda m: m.group(1) + str(visible + 1) + m.group(3), s)


def anchor_after_table(s):
    """Just past the share row that follows the information table (or past the table)."""
    t = s.find('</table>')
    if t < 0:
        return -1
    t += len('</table>')
    shr = s.find('<div class="shr">', t)
    if shr >= 0 and shr - t < 2000:          # the share row belongs to the table block
        return close_of(s, shr)
    return t


def anchor_after_controls(s):
    """The old resting place: after the lede and the controls card, before the article."""
    c = s.find('<div class="b2-ctl">')
    if c < 0:
        return -1
    return close_of(s, c)


def move(s):
    """Return (new_text, status): moved | already | skip:<why>."""
    i = s.find(NXHEAD)
    if i < 0:
        return s, "skip:no-block"
    j = s.find(NXGRID, i)
    if j < 0:
        return s, "skip:no-grid"
    end = close_of(s, j)
    if end < 0:
        return s, "skip:unclosed-grid"
    block = s[i:end]

    rest = s[:i] + s[end:]
    if PLACEMENT == "foot":
        return s, "skip:no-foot-anchor"        # never guess where the foot is
    anchor = (anchor_after_controls(rest) if PLACEMENT == "after-controls"
              else anchor_after_table(rest))
    if anchor < 0:
        return s, "skip:no-table"
    # removing the block does not move anything before it, so if it was already exactly after
    # the table (and its share row) the anchor lands where the block used to start
    if anchor == i:
        return s, "already"
    return rest[:anchor] + block + rest[anchor:], "moved"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry", action="store_true")
    args = ap.parse_args()

    counts = {"moved": 0, "already": 0, "skip": 0, "css": 0}
    problems = []
    for f in pages():
        s = f.read_text(encoding="utf-8")
        new, status = move(s)
        new = set_cutoff(new, VISIBLE)
        if new != s:
            counts["css"] += 1
        key = "skip" if status.startswith("skip") else status
        counts[key] += 1
        if status.startswith("skip"):
            problems.append("%s %s" % (f.relative_to(ROOT), status))
        if not args.dry and new != s:
            f.write_text(new, encoding="utf-8")

    print("placement %s | visible %d | moved %d | already %d | skip %d | pages written %d"
          % (PLACEMENT, VISIBLE, counts["moved"], counts["already"], counts["skip"], counts["css"]))
    for p in problems:
        print("SKIP", p)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
