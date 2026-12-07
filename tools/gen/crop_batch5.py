#!/usr/bin/env python3
"""Cut the five reviewer captures into posters (405x720) and icons (240/120)."""
import pathlib
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
SHOTS = {
    "merge-3d-match-3-balloons": ("/downloads/cloud-browser-20261207-063145-8f6c8090.png", (330, 285, 530, 485)),
    "spooky-merge":              ("/downloads/cloud-browser-20261207-063328-0900787a.png", (285, 1045, 425, 1185)),
    "screw-drop-match":          ("/downloads/cloud-browser-20261207-063446-c2a3e80e.png", (25, 150, 205, 330)),
    "nuts-bolts-wood-screw-puzzle": ("/downloads/cloud-browser-20261207-063614-adf5c232.png", (215, 690, 455, 930)),
    "cubica":                    ("/downloads/cloud-browser-20261207-063832-ea61680d.png", (240, 600, 480, 840)),
}
for slug, (path, box) in SHOTS.items():
    im = Image.open(path).convert("RGB")
    poster = im.resize((405, 720), Image.LANCZOS)
    p = ROOT / "assets" / "shots" / f"{slug}-1-v1.webp"
    poster.save(p, "WEBP", quality=88, method=6)
    icon = im.crop(box).resize((240, 240), Image.LANCZOS)
    i240 = ROOT / "assets" / "icons" / f"{slug}-240.webp"; icon.save(i240, "WEBP", quality=90, method=6)
    i120 = ROOT / "assets" / "icons" / f"{slug}-120.webp"; icon.resize((120, 120), Image.LANCZOS).save(i120, "WEBP", quality=90, method=6)
    print(f"{slug:30s} shot {im.size} poster {poster.size} {p.stat().st_size//1024}KB  icon box {box} {i240.stat().st_size//1024}KB")
