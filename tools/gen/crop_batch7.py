#!/usr/bin/env python3
"""Posters and icons for the two games of the second half of the 7 Dec batch."""
import pathlib
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
SHOTS = {
    "good-flower-master":    ("/downloads/cloud-browser-20261207-064008-83a74d7b.png", (290, 500, 530, 740)),
    "ball-sort-puzzle-game": ("/downloads/cloud-browser-20261207-064503.png", (250, 520, 490, 760)),
}
for slug, (path, box) in SHOTS.items():
    im = Image.open(path).convert("RGB")
    print(slug, "shot", im.size)
    poster = im.resize((405, 720), Image.LANCZOS)
    p = ROOT / "assets" / "shots" / f"{slug}-1-v1.webp"
    poster.save(p, "WEBP", quality=88, method=6)
    icon = im.crop(box).resize((240, 240), Image.LANCZOS)
    i240 = ROOT / "assets" / "icons" / f"{slug}-240.webp"; icon.save(i240, "WEBP", quality=90, method=6)
    icon.resize((120, 120), Image.LANCZOS).save(ROOT / "assets" / "icons" / f"{slug}-120.webp", "WEBP", quality=90, method=6)
    print(f"  poster {poster.size} {p.stat().st_size//1024}KB icon {box}")
