#!/usr/bin/env python3
"""Re-cut the tiles we already serve so the art reaches the card's edge.

The grid read as some cards framed and some not because two frames were drawn: one baked into the
tile by make_tiles.framed(), one drawn in CSS by fix_tile_frame.py. The CSS one is gone
(fix_tile_frame.py). This removes the one inside the image, from the tile itself - no publisher is
asked for art again, because the art we serve is the art we chose, and a re-fetch would swap a real
picture for a placeholder whenever the publisher's CDN answers with one.

For each existing tile it measures the cream or white band connected to the tile's outer edge
(tile_gate.border_fraction), crops inward until that band is gone, and writes a new version file
next to the old one (-240.vN.webp). The page keeps serving the old file until sync_refs points it at
the new one, so a run that fails half way changes nothing a visitor sees.

A tile that still fails the gate after the last pass is NOT written: it is reported, and the old
file keeps serving. The gate is the same one push.sh blocks on.

  python3 tools/gen/unframe_tiles.py <slug> [<slug> ...]
  python3 tools/gen/unframe_tiles.py --changed        # the game pages this push touches
  python3 tools/gen/unframe_tiles.py --all
"""
import io
import os
import pathlib
import re
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from tile_gate import LIMIT, border_fraction   # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
ICONS = ROOT / "assets" / "icons" / "v2"
SIZES = (240, 120)
PASSES = 8
STEP = 0.03          # of the short side, per pass
PLATE = (230, 233, 239)   # #E6E9EF, the card plate


def newest(slug, size):
    best = None
    for p in list(ICONS.glob("%s-%d.v*.webp" % (slug, size))) + list(ICONS.glob("%s-%d-v*.webp" % (slug, size))):
        m = re.search(r"[.-]v(\d+)\.webp$", p.name)
        if m:
            v = int(m.group(1))
            if best is None or v > best[0]:
                best = (v, p)
    plain = ICONS / ("%s-%d.webp" % (slug, size))
    if best is None and plain.is_file():
        return (0, plain)
    return best


def recut(im):
    """crop the cream/white band connected to the edge; returns (image, passes used)"""
    cur = im.convert("RGB")
    used = 0
    for _ in range(PASSES):
        if border_fraction(cur) <= LIMIT * 0.6:
            break
        d = max(2, int(round(min(cur.size) * STEP)))
        if min(cur.size) - 2 * d < 64:
            break
        cur = cur.crop((d, d, cur.size[0] - d, cur.size[1] - d))
        used += 1
    # keep the file's own dimensions: the page asks for 240w and 120w, and a smaller file under a
    # 240w descriptor is a lie the browser's density selection acts on.
    if used and cur.size != im.size:
        cur = cur.resize(im.size, Image.LANCZOS)
    return cur, used


def one(slug, changed):
    done = []
    for size in SIZES:
        cur = newest(slug, size)
        if cur is None:
            continue
        v, path = cur
        with Image.open(path) as im:
            if border_fraction(im) <= LIMIT:
                done.append((size, "clean", v))
                continue
            out, passes = recut(im)
            if border_fraction(out) > LIMIT:
                done.append((size, "REJECTED", v))
                continue
            buf = io.BytesIO()
            out.save(buf, "WEBP", quality=92, method=6)
            new = ICONS / ("%s-%d-v%d.webp" % (slug, size, v + 1))
            new.write_bytes(buf.getvalue())
            changed[(slug, size)] = v + 1
            done.append((size, "rewritten v%d" % (v + 1), v))
    return done


def pages():
    """every tracked index.html, from the index - walking the tree on this repo takes minutes"""
    import subprocess
    out = subprocess.run(["git", "ls-files", "*.html"], cwd=ROOT, capture_output=True, text=True, check=True)
    for line in out.stdout.splitlines():
        if line.startswith(("dist/", "proto/", "tools/")):
            continue
        path = ROOT / line
        if path.is_file():          # a tracked page can be deleted in a desk's working tree
            yield path


def sync_refs(changed):
    # The tree names a versioned tile two ways: <slug>-240.v3.webp and <slug>-240-v3.webp. Both
    # are rewritten, and an unversioned <slug>-240.webp is pointed at the new version too.
    if not changed:
        return 0
    touched = 0
    for p in pages():
        t = p.read_text(encoding="utf-8", errors="replace")
        n = t
        for (slug, size), v in changed.items():
            base = re.escape("/assets/icons/v2/%s-%d" % (slug, size))
            n = re.sub(base + r"(?:[.-]v\d+)?\.webp", "/assets/icons/v2/%s-%d-v%d.webp" % (slug, size, v), n)
        if n != t:
            p.write_text(n, encoding="utf-8")
            touched += 1
    return touched


def main(argv):
    if not argv:
        print("usage: unframe_tiles.py <slug> ... | --all")
        return 2
    if argv[0] == "--all":
        slugs = sorted({p.name.rsplit("-", 1)[0] for p in ICONS.glob("*-240*.webp")})
    else:
        slugs = argv
    changed = {}
    rejected = []
    for slug in slugs:
        res = one(slug, changed)
        bad = [r for r in res if r[1] == "REJECTED"]
        if bad:
            rejected.append(slug)
        if any(r[1].startswith("rewritten") for r in res):
            print("%-40s %s" % (slug, ", ".join("%d:%s" % (r[0], r[1]) for r in res)))
    pages = sync_refs(changed)
    print("unframe_tiles: %d tiles rewritten, refs updated on %d pages, %d rejected"
          % (len(changed), pages, len(rejected)))
    if rejected:
        print("REJECTED (old tile still serving): " + ", ".join(rejected))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
