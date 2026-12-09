#!/usr/bin/env python3
"""Give the games with no publisher cover a tile that carries their name.

Nine games in the catalogue have no cover art in the feed, only a square icon with no title
on it. On a grid of covered tiles they read as a gap. This composes the same shape as
cover_tiles.py - the game's own art filling the square - and typesets the name along the
bottom over a soft dark band, big enough to read at 120px on a phone.

    python3 tools/gen/name_tiles.py --sheet /downloads/name-tiles.png   # preview only
    python3 tools/gen/name_tiles.py --write                             # writes assets

Writes assets/icons/<slug>-{240,120}.v4.webp, a new name because the old one is cached for
a year. tools/gen/bump_tile_names.py picks v4 up from the files.
"""
import argparse
import json
import pathlib
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[2]
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
SLUGS = ["snake", "2048", "blocks", "colony-flow", "spin-unlock",
         "erase-the-extra-part", "sands-of-anubis", "scampurr", "duckling-rush-io",
         # Their publisher icon carries no illustration: a flat 1VS1 badge, a black frame with
         # two bars, a dark ring. Their own in-play art reads better at 120px than the icon does.
         "tennis-1vs1", "8bit-classic-pingpong", "pong-with-powers"]
# Square art cut from the game's own frame, when the icon is the problem rather than the name.
ART = {"tennis-1vs1": "/tmp/tileart/tennis-1vs1.png",
       "8bit-classic-pingpong": "/tmp/tileart/8bit-classic-pingpong.png",
       "pong-with-powers": "/tmp/tileart/pong-with-powers.png"}
# Their art already carries the title, so typesetting it again prints it twice.
TITLE_IN_ART = {"2048", "spin-unlock", "sands-of-anubis", "scampurr", "duckling-rush-io"}


def name_of(slug):
    d = json.loads((ROOT / "tools/gen/catalogue.json").read_text(encoding="utf-8"))
    rows = d if isinstance(d, list) else d.get("games", d)
    for r in rows:
        if r["slug"] == slug:
            return r["name"]["en"] if isinstance(r.get("name"), dict) else r["name"]
    return slug


SHOT_FIRST = {"blocks"}  # its icon is almost black; a frame from the game reads better


def base_art(slug, size):
    """The game's own square art, at the requested size."""
    if slug in ART:
        import pathlib as _p
        f = _p.Path(ART[slug])
        if f.exists():
            return Image.open(f).convert("RGB").resize((size, size), Image.LANCZOS)
    if slug in SHOT_FIRST:
        for shot in sorted((ROOT / "assets" / "shots").glob("%s-*.webp" % slug)):
            try:
                im = Image.open(shot).convert("RGB")
            except Exception:
                continue
            w, h = im.size
            side = min(w, h)
            im = im.crop(((w - side) // 2, (h - side) // 2, (w - side) // 2 + side, (h - side) // 2 + side))
            return im.resize((size, size), Image.LANCZOS)
    for suffix in ("v3", "v2"):
        p = ROOT / "assets" / "icons" / ("%s-240.%s.webp" % (slug, suffix))
        if p.exists():
            return Image.open(p).convert("RGB").resize((size, size), Image.LANCZOS)
    return None


def wrap(draw, text, font, maxw):
    words, lines, cur = text.split(), [], ""
    for w in words:
        t = (cur + " " + w).strip()
        if draw.textlength(t, font=font) <= maxw:
            cur = t
        else:
            if cur:
                lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines[:2]


def compose(slug, size):
    art = base_art(slug, size)
    if art is None or slug in TITLE_IN_ART:
        return art
    # soft dark band along the bottom so the name is readable on any art
    band = Image.new("L", (size, size), 0)
    bd = ImageDraw.Draw(band)
    band_h = int(size * 0.34)
    bd.rectangle([0, size - band_h, size, size], fill=200)
    band = band.filter(ImageFilter.GaussianBlur(size * 0.05))
    shade = Image.new("RGB", (size, size), (6, 7, 10))
    art = Image.composite(shade, art, band.point(lambda v: int(v * 0.78)))
    d = ImageDraw.Draw(art)
    pad = round(size * 0.07)
    fs = round(size * 0.125)
    while fs > 8:
        font = ImageFont.truetype(FONT, fs)
        lines = wrap(d, name_of(slug), font, size - 2 * pad)
        if len(lines) <= 2 and all(d.textlength(l, font=font) <= size - 2 * pad for l in lines):
            break
        fs -= 1
    font = ImageFont.truetype(FONT, fs)
    lh = round(fs * 1.16)
    y = size - pad - lh * len(lines) + round((lh - fs) / 2)
    for line in lines:
        d.text((pad, y), line, font=font, fill=(255, 255, 255), stroke_width=max(1, fs // 14),
               stroke_fill=(6, 7, 10))
        y += lh
    return art


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--sheet")
    ap.add_argument("--write", action="store_true")
    a = ap.parse_args()
    made = {}
    for slug in SLUGS:
        for size in (240, 120):
            im = compose(slug, size)
            if im is None:
                print("no art for", slug); continue
            made[(slug, size)] = im
            if a.write:
                im.save(ROOT / "assets" / "icons" / ("%s-%d.v4.webp" % (slug, size)), "WEBP", quality=86, method=6)
        print("%-24s %s" % (slug, "written" if a.write else "composed"))
    if a.sheet:
        cols, cell, gap = 5, 240, 14
        rows = (len(SLUGS) + cols - 1) // cols
        W = cols * cell + (cols + 1) * gap
        H = rows * (cell + 40 + 120) + gap
        sheet = Image.new("RGB", (W, H), (10, 10, 11))
        for i, slug in enumerate(SLUGS):
            r, c = divmod(i, cols)
            x = gap + c * (cell + gap)
            y = gap + r * (cell + 40 + 120)
            sheet.paste(made[(slug, 240)], (x, y))
            sheet.paste(made[(slug, 120)], (x, y + cell + 8))
        sheet.save(a.sheet)
        print("sheet:", a.sheet)


if __name__ == "__main__":
    main()
