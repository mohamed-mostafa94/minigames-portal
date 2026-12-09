#!/usr/bin/env python3
"""Build the home page's own 1200x630 share card: brand, tagline, a strip of real frames."""
import pathlib, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools" / "gen"))
import make_cards as mc

OUT = ROOT / "assets" / "og" / "home.jpg"
STRIP = ("fire-and-water-stickman", "tank-duel", "2-player-red-blue-pirates")

card = mc.gradient()
d = ImageDraw.Draw(card)
f = ImageFont.truetype(mc.FONT, 96)
t = "BOX GAMES"
w = d.textlength(t, font=f)
d.text(((mc.W - w) / 2, 96), t, font=f, fill=(255, 255, 255))
d.rectangle([(mc.W - 220) / 2, 228, (mc.W + 220) / 2, 240], fill=mc.ORANGE)
f2 = ImageFont.truetype(mc.FONT, 32)
t2 = "Free browser games, no download"
w2 = d.textlength(t2, font=f2)
d.text(((mc.W - w2) / 2, 272), t2, font=f2, fill=(214, 208, 235))

tw, th, gap = 340, 157, 24
x = (mc.W - (tw * len(STRIP) + gap * (len(STRIP) - 1))) // 2
y = 356
for slug in STRIP:
    p = ROOT / "assets" / "shots" / ("%s-1-v1.webp" % slug)
    art = Image.open(p).convert("RGB")
    k = max(tw / art.width, th / art.height)
    art = art.resize((int(art.width * k) + 1, int(art.height * k) + 1), Image.LANCZOS)
    bx, by = (art.width - tw) // 2, (art.height - th) // 2
    art = art.crop((bx, by, bx + tw, by + th))
    sh = Image.new("RGBA", (tw + 16, th + 16), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle([0, 0, tw + 15, th + 15], radius=12, fill=(0, 0, 0, 170))
    card.paste(Image.alpha_composite(card.crop((x - 8, y - 8, x + tw + 8, y + th + 8)).convert("RGBA"),
                                     sh.filter(ImageFilter.GaussianBlur(6))).convert("RGB"), (x - 8, y - 8))
    card.paste(art, (x, y))
    x += tw + gap

OUT.parent.mkdir(parents=True, exist_ok=True)
card.save(OUT, "JPEG", quality=86, optimize=True, progressive=True)
print("home card:", OUT, card.size)
