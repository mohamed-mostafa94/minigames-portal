#!/usr/bin/env python3
"""Build a 1200x630 share card per game from its own poster art.

The card is the site's own frame: the brand gradient, a soft vignette, the wordmark
top-left, and the game's poster inside it at its own aspect, never stretched. Text is
the Latin wordmark only, so the same card works for all three languages.

    python3 tools/gen/make_cards.py [slug ...]      # no slug = every game
"""
import pathlib, sys
import numpy as np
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


# Posters that still carry a capture artefact, in poster pixel coordinates, patched by
# blurring their surroundings over the artefact. Add a row when a card is seen to have one.
PATCHES = {
    "tiny-tomb": (383, 732, 509, 861),
}

INSET = 4  # posters carry a thin light border from the capture; drop it rather than frame it twice


def trim_border(art):
    if art.width > 3 * INSET and art.height > 3 * INSET:
        return art.crop((INSET, INSET, art.width - INSET, art.height - INSET))
    return art


def find_pointer(art):
    """Look for the capture's mouse pointer near where the click landed.

    Returns a box or None. The test is deliberately narrow: a small cluster that mixes
    near-white and near-black pixels, in the band where our captures clicked. Anything
    wider starts matching the games' own white UI and in-game hand cursors.
    """
    a = np.asarray(art.convert("RGB")).astype(np.int16)
    h, w, _ = a.shape
    cx, cy = int(w * 0.55), int(h * 0.73)
    rad = int(min(w, h) * 0.10)
    x0, x1 = max(0, cx - rad), min(w, cx + rad)
    y0, y1 = max(0, cy - rad), min(h, cy + rad)
    win = a[y0:y1, x0:x1]
    if win.size == 0:
        return None
    near_white = (win.min(axis=2) > 235)
    near_black = (win.max(axis=2) < 60)
    if near_white.sum() < 60 or near_black.sum() < 30:
        return None
    ys, xs = np.nonzero(near_white)
    bw, bh = xs.max() - xs.min() + 1, ys.max() - ys.min() + 1
    if not (8 <= bw <= 45 and 8 <= bh <= 60):
        return None
    # the pointer is a tight blob, not a wide strip of UI text
    if near_white.sum() > 0.35 * bw * bh:
        return None
    return (x0 + xs.min() - 3, y0 + ys.min() - 3, x0 + xs.max() + 4, y0 + ys.max() + 4)


def patch(art, box):
    """Fill the box by continuing the art's own background across it.

    Poster backgrounds are smooth gradients, so each column is rebuilt by interpolating
    between the row just above the box and the row just below it. A blur would leave a
    visible smudge, which is the thing we are trying to remove.
    """
    a = np.asarray(art.convert("RGB")).astype(np.float32)
    h, w, _ = a.shape
    x0, y0, x1, y1 = [int(v) for v in box]
    pad = 6
    x0, y0 = max(1, x0 - pad), max(1, y0 - pad)
    x1, y1 = min(w - 1, x1 + pad), min(h - 1, y1 + pad)
    top = a[y0 - 1, x0:x1]
    bot = a[y1 + 1, x0:x1]
    n = y1 - y0
    t = np.linspace(0.0, 1.0, n, dtype=np.float32)[:, None, None]
    fill = top[None, :, :] * (1 - t) + bot[None, :, :] * t
    a[y0:y1, x0:x1] = fill
    out = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))
    # feather the seam so the rebuilt band does not read as a rectangle
    mask = Image.new("L", out.size, 0)
    ImageDraw.Draw(mask).rectangle([x0, y0, x1, y1], fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(4))
    return Image.composite(out, art.convert("RGB"), mask)


def build(slug, out_dir):
    src = poster_for(slug)
    if src is None:
        return None
    art = Image.open(src).convert("RGB")
    patched = False
    box = PATCHES.get(slug)  # find_pointer.py is not trustworthy yet: it scores every poster as a hit
    if box:
        art = patch(art, box)
        patched = True
    art = trim_border(art)
    # fit inside the frame, never stretched, never cropped
    maxw, maxh = 900, 500
    k = min(maxw / art.width, maxh / art.height)
    fit = art.resize((max(1, int(art.width * k)), max(1, int(art.height * k))), Image.LANCZOS)
    # fill the gutters with the same art, heavily blurred and darkened, so a tall poster
    # does not sit as a stamp in empty navy
    if fit.width < W - 160:
        bg = art.resize((W, int(W * art.height / art.width)), Image.LANCZOS)
        if bg.height < H:
            bg = bg.resize((int(H * bg.width / bg.height), H), Image.LANCZOS)
        bx = (bg.width - W) // 2
        by = (bg.height - H) // 2
        bg = bg.crop((bx, by, bx + W, by + H)).filter(ImageFilter.GaussianBlur(46))
        bg = Image.eval(bg, lambda v: int(v * 0.42))
        card = bg
        veil = Image.new("RGBA", card.size, (10, 8, 24, 96))
        card = Image.alpha_composite(card.convert("RGBA"), veil).convert("RGB")
    else:
        card = gradient()
    # soft shadow behind the art
    sh = Image.new("RGBA", card.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(sh)
    x = (W - fit.width) // 2
    y = 105 + (maxh - fit.height) // 2
    d.rounded_rectangle([x - 6, y - 6, x + fit.width + 6, y + fit.height + 6], radius=22, fill=(0, 0, 0, 150))
    card = Image.alpha_composite(card.convert("RGBA"), sh.filter(ImageFilter.GaussianBlur(20))).convert("RGB")
    card.paste(fit, (x, y))
    f = ImageFont.truetype(FONT, 40)
    d.text((60, 44), "BOX GAMES", font=f, fill=(255, 255, 255))
    d.rectangle([60, 96, 60 + 96, 96 + 6], fill=ORANGE)
    if patched:
        print("pointer patched:", slug)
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
