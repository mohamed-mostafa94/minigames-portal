#!/usr/bin/env python3
"""Compose a 1200x630 share card for a game that has none, from the art we already hold.

The card is the game's own tile (the provider's poster for a pack game, our own shot
otherwise) contained on the site's dark background: the whole tile, nothing cropped,
because a cropped game is not the game. WhatsApp and Telegram both render 1.91:1.
"""
import json, pathlib, sys
from PIL import Image, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parents[2]
W, H = 1200, 630
TOP, BOT = (26, 45, 58), (11, 17, 26)

def background():
    im = Image.new("RGB", (W, H))
    d = im.load()
    for y in range(H):
        t = y / (H - 1)
        c = tuple(round(TOP[i] + (BOT[i] - TOP[i]) * t) for i in range(3))
        for x in range(W):
            d[x, y] = c
    return im

def card(tile_path, out_path):
    tile = Image.open(tile_path).convert("RGBA")
    box_w, box_h = 1040, 520
    # never upscale: a blown-up tile is soft, so it sits at its native size instead
    s = min(1.0, box_w / tile.width, box_h / tile.height)
    tw, th = max(1, int(tile.width * s)), max(1, int(tile.height * s))
    tile = tile.resize((tw, th), Image.LANCZOS)
    im = background()
    x, y = (W - tw) // 2, (H - th) // 2
    # soft shadow so the art sits on the background instead of floating
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sh.paste(Image.new("RGBA", (tw, th), (0, 0, 0, 150)), (x, y + 10))
    sh = sh.filter(ImageFilter.GaussianBlur(18))
    im = Image.alpha_composite(im.convert("RGBA"), sh).convert("RGB")
    im.paste(tile, (x, y), tile)
    im.save(out_path, "JPEG", quality=86, optimize=True, progressive=True)
    return tw, th

def main():
    cat = json.loads((ROOT / "tools/gen/catalogue.json").read_text(encoding="utf-8"))
    og = ROOT / "assets/og"; shots = ROOT / "assets/shots"
    have = {p.stem for p in og.glob("*.jpg")} | {p.stem for p in og.glob("*.png")}
    made = skipped = 0
    for g in cat["games"]:
        s = g["slug"]
        if s in have:
            skipped += 1; continue
        tiles = sorted(shots.glob("%s-1-v*.webp" % s)) or sorted(shots.glob("%s*.webp" % s))
        if not tiles:
            print("no tile for", s); continue
        card(tiles[-1], og / ("%s.jpg" % s))
        made += 1
    print("og cards: %d made, %d already had one" % (made, skipped))

if __name__ == "__main__":
    main()
