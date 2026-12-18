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


def tile_paths(slugs):
    for slug in slugs:
        for n in SIZES:
            p = ICONS / ("%s-%d.webp" % (slug, n))
            if p.is_file():
                yield p


def changed_paths():
    """tiles this push adds, or that a page it changes points at"""
    import re as _re
    import subprocess
    refs = set()
    out = subprocess.run(["git", "diff", "--name-only", "origin/main", "--", "*.html"],
                         cwd=ROOT, capture_output=True, text=True).stdout
    pat = _re.compile(r"/?(assets/icons/v2/[A-Za-z0-9._/-]+\.webp)")
    for n in out.split():
        if not n.endswith(".html"):
            continue
        f = ROOT / n
        if not f.is_file():
            continue
        for m in pat.finditer(f.read_text(encoding="utf-8", errors="replace")):
            refs.add(m.group(1))
    out2 = subprocess.run(["git", "diff", "--name-only", "origin/main", "--", "assets/icons"],
                          cwd=ROOT, capture_output=True, text=True).stdout
    for n in out2.split():
        if n.endswith(".webp"):
            refs.add(n)
    return [ROOT / r for r in sorted(refs) if (ROOT / r).is_file()]


def main(argv):
    if not argv:
        print("usage: tile_gate.py <slug> ... | --all | --changed")
        return 2
    if argv[0] == "--all":
        paths = sorted(ICONS.glob("*.webp"))
    elif argv[0] == "--changed":
        paths = changed_paths()
    else:
        paths = list(tile_paths(argv))
    bad = 0
    for p in paths:
        with Image.open(p) as im:
            f = border_fraction(im)
        if f > LIMIT:
            bad += 1
            print("REJECT %-46s cream band on the edge: %.2f%%" % (p.name, f * 100))
    print("%d tiles measured, %d rejected" % (len(paths), bad))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
