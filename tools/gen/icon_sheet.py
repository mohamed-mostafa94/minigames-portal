#!/usr/bin/env python3
"""Proof sheet for one tile look: 12 awkward sources, as served today against the new shape.

The grid tiles render at 175x175 CSS px (1:1, object-fit cover) at a 1920 viewport, measured
live on the home page and on /games/, and the art served into them is a 240x240 square - 1.37x
the rendered size, not the 2x a retina screen wants. This sheet shows the same twelve games
twice, on the canvas the template renders at 2x (350x350):
  before - the tile the site serves today, cropped exactly the way the browser crops it
  after  - the same source art composed straight into the square canvas, whole, on a blurred
           copy of itself, which is the look every game would share

No artwork is generated: the source is the publisher's cover, the tile already on disk, or a
frame from the game.

    python3 tools/gen/icon_sheet.py                       # writes /downloads/icon-sheet-2x.png
    python3 tools/gen/icon_sheet.py --out /tmp/sheet.png
"""
import argparse
import io
import pathlib
import re
import subprocess

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[2]
COVER = "https://img.gamepix.com/games/%s/cover/%s.png?w=480"
W, H = 350, 350                      # 2x the rendered 175x175 tile, measured live at a 1920 viewport
PAD = 0.045

# slug, what makes it awkward
CASES = [
    ("water-sort-puzzle", "logo clipped by the crop"),
    ("boxing-stars", "logo-heavy, almost no art"),
    ("jelly-mix-up", "dark, small logo"),
    ("helix-blitz", "very bright"),
    ("battle-shot-elite", "a screenshot, not an icon"),
    ("minesweeper", "plain grid, no art at all"),
    ("combat-landing", "wide logo on a dark screenshot"),
    ("seat-the-guests", "busy, edge-to-edge art"),
    ("toss-ammo", "logo hard against the edge"),
    ("petdoku", "bright, characters at the edges"),
    ("pull-the-thread-puzzle", "dark line art on flat colour"),
    ("2048", "our own game, a real frame"),
]


def fetch(url):
    r = subprocess.run(["curl", "-sS", "--max-time", "25", "-o", "-", url], capture_output=True)
    if r.returncode != 0 or not r.stdout:
        return None
    try:
        im = Image.open(io.BytesIO(r.stdout))
        im.load()
        return im.convert("RGB")
    except Exception:
        return None


def namespace(slug):
    p = ROOT / "game" / slug / "index.html"
    if not p.exists():
        return None
    s = p.read_text(encoding="utf-8")
    m = re.search(r"play\.gamepix\.com%2F([a-z0-9-]+)%2Fembed|play\.gamepix\.com/([a-z0-9-]+)/embed", s)
    return (m.group(1) or m.group(2)) if m else None


def served_tile(slug):
    for v in ("4", "3", "2"):
        p = ROOT / "assets" / "icons" / ("%s-240.v%s.webp" % (slug, v))
        if p.exists():
            return Image.open(p).convert("RGB")
    return None


def source_art(slug):
    ns = namespace(slug)
    if ns:
        art = fetch(COVER % (ns, ns))
        if art:
            return art, "publisher cover"
    art = served_tile(slug)
    if art:
        return art, "tile on disk"
    for cand in sorted((ROOT / "assets" / "shots").glob(slug + "*.webp")):
        return Image.open(cand).convert("RGB"), "game frame"
    return None, "none"


def cover_crop(im):
    sc = max(W / im.width, H / im.height)
    im = im.resize((max(W, round(im.width * sc)), max(H, round(im.height * sc))), Image.LANCZOS)
    l = (im.width - W) // 2
    t = (im.height - H) // 2
    return im.crop((l, t, l + W, t + H))


def compose(art):
    """The one look: whole art, centred, on a blurred dark copy of itself, 16:10."""
    pad = round(H * PAD)
    bg = cover_crop(art).filter(ImageFilter.GaussianBlur(radius=max(6, H // 12)))
    bg = ImageEnhance.Brightness(bg).enhance(0.8)
    fit = min((W - 2 * pad) / art.width, (H - 2 * pad) / art.height)
    fg = art.resize((max(1, round(art.width * fit)), max(1, round(art.height * fit))), Image.LANCZOS)
    tile = bg.copy()
    tile.paste(fg, ((W - fg.width) // 2, (H - fg.height) // 2))
    return tile


def font(size):
    return ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", size)


def tag(draw, xy, text):
    f = font(15)
    tw = draw.textlength(text, font=f)
    x, y = xy
    draw.rectangle([x, y, x + tw + 12, y + 22], fill=(10, 6, 28))
    draw.text((x + 6, y + 3), text, font=f, fill=(255, 255, 255))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="/downloads/icon-sheet-2x.png")
    a = ap.parse_args()

    cols, gap, label = 4, 10, 26
    rows = (len(CASES) + cols - 1) // cols
    cw, ch = W, H * 2 + label + 10
    sheet = Image.new("RGB", (cols * cw + (cols + 1) * gap, rows * ch + (rows + 1) * gap), (12, 8, 30))
    d = ImageDraw.Draw(sheet)
    report = []
    for i, (slug, why) in enumerate(CASES):
        art, src = source_art(slug)
        if art is None:
            report.append((slug, "no art", "MISSING"))
            continue
        before = cover_crop(served_tile(slug) or art)
        after = compose(art)
        cx = gap + (i % cols) * (cw + gap)
        cy = gap + (i // cols) * (ch + gap)
        d.text((cx, cy), slug, font=font(17), fill=(255, 255, 255))
        d.text((cx, cy + 19), why + " - " + src, font=font(13), fill=(170, 160, 210))
        sheet.paste(before, (cx, cy + label))
        sheet.paste(after, (cx, cy + label + H + 10))
        tag(d, (cx + 6, cy + label + 6), "BEFORE")
        tag(d, (cx + 6, cy + label + H + 16), "AFTER")
        report.append((slug, why, src))
    sheet.save(a.out)
    for slug, why, src in report:
        print("%-26s %-34s %s" % (slug, why, src))
    print("sheet: %s  %dx%d" % (a.out, sheet.width, sheet.height))


if __name__ == "__main__":
    main()
