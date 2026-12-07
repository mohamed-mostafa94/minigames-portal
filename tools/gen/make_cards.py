#!/usr/bin/env python3
"""Build a 1200x630 share card per game from its own poster art.

The card is the site's own frame: the brand gradient, a soft vignette, the wordmark
top-left, and the game's poster inside it at its own aspect, never stretched. Text is
the Latin wordmark only, so the same card works for all three languages.

    python3 tools/gen/make_cards.py [slug ...]      # no slug = every game
"""
import pathlib, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = pathlib.Path(".")
OUT = ROOT / "assets" / "cards"
W, H = 1200, 630
BG1, BG2 = (42, 27, 94), (13, 11, 30)
ORANGE = (255, 122, 69)
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"


def gradient():
    im = Image.new("RGB", (W, H), BG2)
    d = ImageDraw.Draw(im)
    for y in range(H):
        t = y / (H - 1)
        c = tuple(int(BG1[i] * (1 - t) + BG2[i] * t) for i in range(3))
        d.line([(0, y), (W, y)], fill=c)
    return im


def poster_for(slug):
    for rel in ("assets/shots/%s-1-v1.webp" % slug, "assets/shots/%s-1.webp" % slug,
                "assets/cards/%s-400.webp" % slug):
        p = ROOT / rel
        if p.exists():
            return p
    return None


def build(slug, out_dir):
    src = poster_for(slug)
    if src is None:
        return None
    card = gradient()
    art = Image.open(src).convert("RGB")
    # fit inside the frame, never stretched, never cropped
    maxw, maxh = 900, 500
    k = min(maxw / art.width, maxh / art.height)
    art = art.resize((max(1, int(art.width * k)), max(1, int(art.height * k))), Image.LANCZOS)
    # soft shadow behind the art
    sh = Image.new("RGBA", card.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(sh)
    x = (W - art.width) // 2
    y = 105 + (maxh - art.height) // 2
    d.rounded_rectangle([x - 6, y - 6, x + art.width + 6, y + art.height + 6], radius=22, fill=(0, 0, 0, 140))
    card = Image.alpha_composite(card.convert("RGBA"), sh.filter(ImageFilter.GaussianBlur(18))).convert("RGB")
    card.paste(art, (x, y))
    d = ImageDraw.Draw(card)
    d.rounded_rectangle([x - 2, y - 2, x + art.width + 2, y + art.height + 2], radius=18, outline=(255, 255, 255, 40), width=2)
    f = ImageFont.truetype(FONT, 40)
    d.text((60, 44), "BOX GAMES", font=f, fill=(255, 255, 255))
    d.rectangle([60, 96, 60 + 96, 96 + 6], fill=ORANGE)
    out_dir.mkdir(parents=True, exist_ok=True)
    dst = out_dir / ("%s.jpg" % slug)
    card.save(dst, "JPEG", quality=86, optimize=True, progressive=True)
    return dst


def default_card(out_dir):
    """One brand card for any page that has no art of its own."""
    card = gradient()
    d = ImageDraw.Draw(card)
    f = ImageFont.truetype(FONT, 108)
    t = "BOX GAMES"
    w = d.textlength(t, font=f)
    d.text(((W - w) / 2, 250), t, font=f, fill=(255, 255, 255))
    d.rectangle([(W - 220) / 2, 392, (W + 220) / 2, 404], fill=ORANGE)
    f2 = ImageFont.truetype(FONT, 34)
    t2 = "Free browser games"
    w2 = d.textlength(t2, font=f2)
    d.text(((W - w2) / 2, 440), t2, font=f2, fill=(214, 208, 235))
    out_dir.mkdir(parents=True, exist_ok=True)
    dst = out_dir / "default.jpg"
    card.save(dst, "JPEG", quality=86, optimize=True, progressive=True)
    return dst


def main():
    slugs = sys.argv[1:]
    if not slugs:
        slugs = sorted(p.parent.name for p in (ROOT / "game").glob("*/index.html"))
    out_dir = ROOT / "assets" / "og"
    made = 0
    for s in slugs:
        if build(s, out_dir):
            made += 1
    d = default_card(out_dir)
    print("cards:", made, "default:", d, "->", out_dir)


if __name__ == "__main__":
    main()
