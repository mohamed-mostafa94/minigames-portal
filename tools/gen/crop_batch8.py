#!/usr/bin/env python3
"""Poster and icons for Falling Fruits from reviewer A's mid-play capture."""
import pathlib
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
slug = "falling-fruits"
src = "/downloads/cloud-browser-20261207-084629-c3bc2c3d.png"
im = Image.open(src).convert("RGB")
print("capture", im.size)
poster = im.crop((438, 0, 843, 720))
p = ROOT / "assets" / "shots" / f"{slug}-1-v1.webp"
poster.save(p, "WEBP", quality=88, method=6)
icon = im.crop((438, 315, 843, 720)).resize((240, 240), Image.LANCZOS)
icon.save(ROOT / "assets" / "icons" / f"{slug}-240.webp", "WEBP", quality=90, method=6)
icon.resize((120, 120), Image.LANCZOS).save(ROOT / "assets" / "icons" / f"{slug}-120.webp", "WEBP", quality=90, method=6)
print("poster", poster.size, p.stat().st_size // 1024, "KB")
