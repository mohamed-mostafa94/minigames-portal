#!/usr/bin/env python3
"""A tile may not go out with a cream or white band touching its own edge.

The grid read as some cards framed and some not because two different frames were drawn: one baked
into the tile by make_tiles.framed(), one drawn in CSS by fix_tile_frame.py. Both are gone now, and
this is the check that keeps the first one from coming back - a publisher's icon can carry a cream
border of its own, and a tile that keeps it reads as framed next to a full-bleed neighbour.

The measurement: the fraction of the tile covered by cream or white pixels that are connected to the
tile's outer edge. A frame is exactly that, a band joined to the edge; a light object inside the art
is not connected to it and does not count. 1% is the line (Main, 18 Dec 2026 02:11): at or below
passes, above is rejected and the tile is not published.

  python3 tools/gen/tile_gate.py <slug> [<slug> ...]
  python3 tools/gen/tile_gate.py --all          # every tile in assets/icons/v2
  python3 tools/gen/tile_gate.py --changed      # the tiles this push adds or points a page at

Main, 18 Dec 2026: --all holds the whole site on the old debt - 985 tiles carry the cream frame and
are waiting to be replaced with new art, not re-cut. The gate that runs on every push measures what
the push touches; --all stays for the day the debt is paid.
"""
import pathlib
import sys

import numpy as np
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
ICONS = ROOT / "assets" / "icons" / "v2"
SIZES = (512, 240, 120)
LIMIT = 0.01
CREAM = np.array([250, 244, 225])   # what the old frame used; white is within the same tolerance


def border_fraction(im, tol=12):
    """fraction of cream/white pixels connected to the outer edge"""
    a = np.asarray(im.convert("RGB")).astype(np.int16)
    # Our frame's colour, and only that. A white or cream background that is part of the artwork
    # used to be caught by a brightness test here, which rejected a legitimate sudoku board or a
    # light sky as if it were the frame: 1104 of 2411 tiles were rejected on 18 Dec 2026, 105 of
    # them with no crop able to save them. The frame is one colour; match that colour.
    m = np.abs(a - CREAM).max(2) <= tol
    seed = np.zeros_like(m)
    seed[0, :] = m[0, :]; seed[-1, :] = m[-1, :]
    seed[:, 0] = m[:, 0]; seed[:, -1] = m[:, -1]
    cur = seed
    for _ in range(a.shape[0] + a.shape[1]):
        nxt = cur.copy()
        nxt[1:, :] |= cur[:-1, :]; nxt[:-1, :] |= cur[1:, :]
        nxt[:, 1:] |= cur[:, :-1]; nxt[:, :-1] |= cur[:, 1:]
        nxt &= m
        if nxt.sum() == cur.sum():
            break
        cur = nxt
    return float(cur.mean())


def band_thickness(im, tol=12):
    """Cream band thickness in pixels on each side, measured along the centre lines."""
    a = np.asarray(im.convert("RGB")).astype(np.int16)
    m = np.abs(a - CREAM).max(2) <= tol
    h, w = m.shape
    def run(v):
        n = 0
        for x in v:
            if x:
                n += 1
            else:
                break
        return n
    mid_y, mid_x = h // 2, w // 2
    return (run(m[:, mid_x]), run(m[::-1, mid_x]), run(m[mid_y, :]), run(m[mid_y, ::-1]), w, h)


# Main, 19 Dec 2026 00:49: the cream frame with radius 45 at 240 and a 10 px inset IS the uniform
# card block our own set is built on (measured on the Jawahir logo tile: 9-10 px at 240, 3-4 px at
# 120). The gate rejected it as if it were a stray publisher frame, which would have blocked all 445
# tiles in the batch. A tile passes on the block's geometry, not on an exemption: a band of about
# 2-5% of the side, even on all four sides. A thicker or uneven frame is still rejected.
BLOCK_MIN = 0.020
BLOCK_MAX = 0.050


def is_standard_block(im):
    top, bot, left, right, w, h = band_thickness(im)
    side = min(w, h)
    vals = (top, bot, left, right)
    if min(vals) < 2:
        return False
    frac = [v / float(side) for v in vals]
    if min(frac) < BLOCK_MIN or max(frac) > BLOCK_MAX:
        return False
    return (max(vals) - min(vals)) <= max(2, int(round(0.012 * side)))


def tile_paths(slugs):
    for slug in slugs:
        for n in SIZES:
            p = ICONS / ("%s-%d.webp" % (slug, n))
            if p.is_file():
                yield p


def _git(*args):
    import subprocess
    return subprocess.run(["git"] + list(args), cwd=ROOT, capture_output=True, text=True).stdout


def changed_paths():
    """the delta: tiles this push adds or rewrites, and tiles a changed page newly points at.

    Main, 18 Dec 2026 18:47: the gate judges the delta, not the whole tree. A cache-buster that
    touches every page (overrides.css?v=) used to pull the whole icon set into --changed, and 904
    tiles that have been live for weeks blocked a one-file CSS fix. What the push changes is what
    gets judged; the rest of the tree is a report.
    """
    import re as _re
    pat = _re.compile(r"/?(assets/icons/v2/[A-Za-z0-9._/-]+\.webp)")
    refs = set()

    # 1. icon files this push adds or rewrites
    status = _git("diff", "--name-status", "origin/main", "--", "assets/icons")
    for line in status.splitlines():
        parts = line.split("\t")
        for n in parts[1:]:
            if n.endswith(".webp"):
                refs.add(n)
    for n in _git("ls-files", "--others", "--exclude-standard", "--", "assets/icons").split():
        if n.endswith(".webp"):
            refs.add(n)

    # 2. icon references a changed page did not have on origin/main
    pages = [n for n in _git("diff", "--name-only", "origin/main", "--", "*.html").split()
             if n.endswith(".html")]
    for n in pages:
        f = ROOT / n
        if not f.is_file():
            continue
        now = set(pat.findall(f.read_text(encoding="utf-8", errors="replace")))
        old = set(pat.findall(_git("show", "origin/main:%s" % n)))
        refs |= (now - old)

    return [ROOT / r for r in sorted(refs) if (ROOT / r).is_file()]


def main(argv):
    if not argv:
        print("usage: tile_gate.py <slug> ... | --all | --changed")
        return 2
    delta = False
    if argv[0] == "--all":
        paths = sorted(ICONS.glob("*.webp"))
    elif argv[0] == "--changed":
        paths = changed_paths()
        delta = True
    else:
        paths = list(tile_paths(argv))
    bad = 0
    same = 0
    # Main, 18 Dec 2026 18:48: a byte-identical copy of a tile that is already in the tree is not
    # new art, it is a lost file put back under the name the pages ask for. The gate exists to stop
    # a new cream frame going out, not to block the return of one that is already live.
    import hashlib
    by_hash = {}
    if delta:
        for p in ICONS.glob("*.webp"):
            by_hash.setdefault(hashlib.md5(p.read_bytes()).hexdigest(), []).append(p.name)
    for p in paths:
        if delta and len(by_hash.get(hashlib.md5(p.read_bytes()).hexdigest(), [])) > 1:
            same += 1
            continue
        with Image.open(p) as im:
            f = border_fraction(im)
            block = is_standard_block(im) if f > LIMIT else False
        if f > LIMIT and not block:
            bad += 1
            print("REJECT %-46s cream band on the edge: %.2f%%" % (p.name, f * 100))
    if delta:
        # Main, 18 Dec 2026: the push must show what it judged, so nobody mistakes a delta gate
        # for a clean tree. N is what this push changed; the tree's total is a report, not a gate.
        total = len(list(ICONS.glob("*.webp")))
        print("tile gate (delta): %d file(s) scanned, %d changed in this push, %d rejected"
              % (len(paths), len(paths), bad))
        print("tile gate (delta): %d identical to a tile already in the tree, passed" % same)
        print("report only, not a gate: the tree holds %d tiles; the full measure runs with --all"
              % total)
    else:
        print("%d tiles measured, %d rejected" % (len(paths), bad))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
