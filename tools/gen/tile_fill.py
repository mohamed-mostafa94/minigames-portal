#!/usr/bin/env python3
"""Build the tile look: whole publisher art, extended to fill the square, plus the house element.

DRAFT - not wired into rebuild.py and it writes nothing under assets/ unless --write is passed, so
nothing here can reach the site by accident. Switch it on once the look is chosen.

The canvas is 350x350, twice the 175px the grid renders at. The source is the publisher's cover at
480 wide, falling back to the tile already on disk, then to a game frame. Wide art is fitted to the
width and the leftover space is filled with a blurred, flipped continuation of the art's own top and
bottom edges, so no logo is ever cut and there are no dark bands. The house element sits at the edges
only: a hairline frame (white under lime), a soft lime rise along the bottom edge, a corner mark, and
a baked 18px radius.

    python3 tools/gen/tile_fill.py --slugs 2048,blocks --out /downloads/tiles-350   # preview
    python3 tools/gen/tile_fill.py --all --write                                    # assets/icons/*.350.webp
"""
import argparse
import io
import pathlib
import re
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parents[2]
COVER = "https://img.gamepix.com/games/%s/cover/%s.png?w=480"
S = 350
LIME = (198, 249, 77)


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


def source_art(slug):
    ns = namespace(slug)
    if ns:
        art = fetch(COVER % (ns, ns))
        if art:
            return art, "cover"
    for v in ("4", "3", "2"):
        p = ROOT / "assets" / "icons" / ("%s-240.v%s.webp" % (slug, v))
        if p.exists():
            return Image.open(p).convert("RGB"), "tile"
    for c in sorted((ROOT / "assets" / "shots").glob(slug + "*.webp")):
        return Image.open(c).convert("RGB"), "frame"
    return None, "none"


def extend_fill(art, size=S):
    w, h = art.size
    if w >= h:
        nh = max(1, round(size * h / w))
        core = art.resize((size, nh), Image.LANCZOS)
        canvas = Image.new("RGB", (size, size))
        top = (size - nh) // 2
        strip = max(4, nh // 12)
        if top:
            up = art.crop((0, 0, w, strip)).resize((size, top), Image.LANCZOS)
            canvas.paste(up.filter(ImageFilter.GaussianBlur(radius=max(6, top // 3))).transpose(Image.FLIP_TOP_BOTTOM), (0, 0))
        bottom = size - nh - top
        if bottom:
            dn = art.crop((0, h - strip, w, h)).resize((size, bottom), Image.LANCZOS)
            canvas.paste(dn.filter(ImageFilter.GaussianBlur(radius=max(6, bottom // 3))).transpose(Image.FLIP_TOP_BOTTOM), (0, top + nh))
        canvas.paste(core, (0, top))
        return canvas
    nw = max(1, round(size * w / h))
    core = art.resize((nw, size), Image.LANCZOS)
    canvas = Image.new("RGB", (size, size))
    left = (size - nw) // 2
    strip = max(4, nw // 12)
    if left:
        lf = art.crop((0, 0, strip, h)).resize((left, size), Image.LANCZOS)
        canvas.paste(lf.filter(ImageFilter.GaussianBlur(radius=max(6, left // 3))).transpose(Image.FLIP_LEFT_RIGHT), (0, 0))
    right = size - nw - left
    if right:
        rt = art.crop((w - strip, 0, w, h)).resize((right, size), Image.LANCZOS)
        canvas.paste(rt.filter(ImageFilter.GaussianBlur(radius=max(6, right // 3))).transpose(Image.FLIP_LEFT_RIGHT), (left + nw, 0))
    canvas.paste(core, (left, 0))
    return canvas


def house(tile):
    im = tile.convert("RGBA")
    w, h = im.size
    rise = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(rise)
    band = int(h * 0.22)
    for i in range(band):
        d.rectangle([0, h - 1 - i, w, h - i], fill=LIME + (int(52 * (i / band) ** 1.6),))
    im = Image.alpha_composite(im, rise)
    fr = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(fr)
    d.rounded_rectangle([1, 1, w - 2, h - 2], radius=16, outline=(255, 255, 255, 34), width=2)
    d.rounded_rectangle([1, 1, w - 2, h - 2], radius=16, outline=LIME + (150,), width=1)
    im = Image.alpha_composite(im, fr)
    m = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(m)
    bx, by, bs = w - 34, 18, 16
    d.rounded_rectangle([bx, by, bx + bs, by + bs], radius=4, outline=LIME + (225,), width=2)
    d.rectangle([bx + 5, by + 5, bx + bs - 5, by + bs - 5], fill=LIME + (150,))
    im = Image.alpha_composite(im, m)
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=18, fill=255)
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    out.paste(im, (0, 0), mask)
    return out


def build(slug, write=False, out=None):
    art, src = source_art(slug)
    if art is None:
        return "no-art"
    tile = house(extend_fill(art))
    if write:
        dst = ROOT / "assets" / "icons" / ("%s-350.v5.webp" % slug)
    elif out:
        dst = pathlib.Path(out) / ("%s.png" % slug)
        dst.parent.mkdir(parents=True, exist_ok=True)
    else:
        return src
    tile.save(dst, "WEBP" if dst.suffix == ".webp" else "PNG", quality=88 if dst.suffix == ".webp" else None)
    return "%s %s -> %s" % (slug, src, dst)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--slugs", default="")
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--write", action="store_true", help="write assets/icons/<slug>-350.v5.webp")
    ap.add_argument("--out", default="")
    a = ap.parse_args()
    if a.all:
        slugs = sorted(p.name for p in (ROOT / "game").iterdir() if p.is_dir())
    else:
        slugs = [x.strip() for x in a.slugs.split(",") if x.strip()]
    for slug in slugs:
        print(build(slug, a.write, a.out))


if __name__ == "__main__":
    main()
