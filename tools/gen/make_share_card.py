#!/usr/bin/env python3
"""Draw the site's share card: the cube, the wordmark, nothing that the crop can eat.

The card is the brand's own drawing rather than a screenshot of a game, so a link to any
site-level page is advertised by the site and not by whichever game was captured last.
Everything that matters sits inside the centre square, because WhatsApp crops the thumbnail
to a square and a 1200x630 card loses its outer thirds.
"""
import pathlib, sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[2]
W, H = 1200, 630
BG = (10, 10, 11)
TEAL = (30, 211, 192)
PURPLE = (122, 79, 224)
LIME = (198, 240, 60)
GREY = (156, 163, 175)
FONT_BOLD = "/usr/share/fonts/truetype/noto/NotoSansDisplay-Bold.ttf"
FONT_REG = "/usr/share/fonts/truetype/noto/NotoSans-Regular.ttf"


def glow(size, centre, radius, colour, alpha):
    layer = Image.new("L", size, 0)
    d = ImageDraw.Draw(layer)
    x, y = centre
    for i in range(radius, 0, -6):
        a = int(alpha * (1 - i / radius) ** 2)
        d.ellipse([x - i, y - i * 0.72, x + i, y + i * 0.72], fill=a)
    layer = layer.filter(ImageFilter.GaussianBlur(40))
    tint = Image.new("RGB", size, colour)
    return layer, tint


def spaced(draw, xy, text, font, fill, spacing):
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=font, fill=fill)
        x += draw.textlength(ch, font=font) + spacing
    return x - spacing


def main() -> int:
    card = Image.new("RGB", (W, H), BG)
    for centre, radius, colour, alpha in (((600, 170), 470, TEAL, 60), ((600, 600), 420, PURPLE, 55)):
        mask, tint = glow((W, H), centre, radius, colour, alpha)
        card = Image.composite(tint, card, mask.point(lambda v: int(v * 0.45)))

    cube = Image.open(ROOT / "assets/favicon-512.png").convert("RGBA").resize((230, 230), Image.LANCZOS)
    card.paste(cube, (W // 2 - 115, 96), cube)

    d = ImageDraw.Draw(card)
    word = ImageFont.truetype(FONT_BOLD, 78)
    tw = sum(d.textlength(c, font=word) for c in "BOX GAMES") + 8 * len("BOX GAMES")
    spaced(d, (W // 2 - tw / 2, 336), "BOX GAMES", word, (255, 255, 255), 8)
    d.rounded_rectangle([W // 2 - 34, 452, W // 2 + 34, 459], radius=4, fill=LIME)
    tag = ImageFont.truetype(FONT_REG, 32)
    line = "Free games you play in the browser"
    d.text((W // 2 - d.textlength(line, font=tag) / 2, 486), line, font=tag, fill=GREY)

    out = ROOT / "assets/og/card.png"
    card.save(out, "PNG", optimize=True)
    card.save("/downloads/share-card-1200x630.png")

    # proof shots: the square WhatsApp crops to, and the two thumbnail sizes it renders
    card.crop((285, 0, 915, 630)).resize((630, 630), Image.LANCZOS).save("/downloads/share-card-square-crop.png")
    for s in (60, 90):
        card.crop((285, 0, 915, 630)).resize((s, s), Image.LANCZOS).save("/downloads/share-card-thumb-%d.png" % s)
    print("make_share_card: %s (%dx%d, %d bytes)" % (out.relative_to(ROOT), W, H, out.stat().st_size))
    return 0


if __name__ == "__main__":
    sys.exit(main())
