#!/usr/bin/env python3
"""Crop each captured screenshot down to the game frame box and save it as the poster.

The captures were taken on /play-ext/, which puts the game iframe on a flat dark
background. The frame box is the largest rectangle of non-background pixels, so we
find it from the pixels rather than from remembered coordinates.
"""
import sys, pathlib
from PIL import Image
from collections import Counter

ROOT = pathlib.Path(__file__).resolve().parents[2]

SHOTS = {
    "spin-unlock": "/downloads/cloud-browser-20261207-014412.png",
    "erase-the-extra-part": "/downloads/cloud-browser-20261207-014455.png",
    "sands-of-anubis": "/downloads/cloud-browser-20261207-015140.png",
    "scampurr": "/downloads/cloud-browser-20261207-015242.png",
    "duckling-rush-io": "/downloads/cloud-browser-20261207-015332.png",
}

def frame_box(im):
    w, h = im.size
    px = im.convert("RGB").load()
    # background = most common colour along the outer 2px ring
    ring = Counter()
    for x in range(w):
        ring[px[x, 0]] += 1
        ring[px[x, h - 1]] += 1
    for y in range(h):
        ring[px[0, y]] += 1
        ring[px[w - 1, y]] += 1
    bg = ring.most_common(1)[0][0]

    def differs(c, tol=12):
        return abs(c[0] - bg[0]) > tol or abs(c[1] - bg[1]) > tol or abs(c[2] - bg[2]) > tol

    cols = [x for x in range(w) if sum(1 for y in range(0, h, 4) if differs(px[x, y])) > h / 4 / 2]
    rows = [y for y in range(h) if sum(1 for x in range(0, w, 4) if differs(px[x, y])) > w / 4 / 2]
    if not cols or not rows:
        return None, bg
    return (min(cols), min(rows), max(cols) + 1, max(rows) + 1), bg

for slug, path in SHOTS.items():
    im = Image.open(path)
    box, bg = frame_box(im)
    if box is None:
        print(f"REFUSED {slug}: no frame found"); sys.exit(1)
    x0, y0, x1, y1 = box
    crop = im.crop(box).convert("RGB")
    out = ROOT / "assets" / "shots" / f"{slug}-1-v1.webp"
    crop.save(out, "WEBP", quality=88, method=6)
    print(f"{slug:22s} shot {im.size} bg {bg} box {box} -> {crop.size} {out.stat().st_size//1024}KB")
