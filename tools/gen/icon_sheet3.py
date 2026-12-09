#!/usr/bin/env python3
"""Three-way proof sheet for one tile look, on the canvas the grid renders at 2x (350x350).

Column 1  today      - the 240x240 tile the site serves now, scaled up
Column 2  crop       - the publisher art filling the square edge to edge, with the crop window
                       chosen to keep the content whole: a high-pass energy map finds what the
                       art is actually about (logo, characters, HUD) and the square is placed to
                       contain it, falling back to a centred crop when the content is too wide
Column 3  house      - the same crop plus the one element every tile shares: a lime hairline
                       frame, a soft lime rise along the bottom edge, and a small corner mark,
                       all at the edges so the art stays readable

No artwork is generated. The source is the publisher's cover, the tile on disk, or a game frame.

    python3 tools/gen/icon_sheet3.py [--out /downloads/icon-sheet-3col.png]
"""
import argparse
import io
import pathlib
import re
import subprocess

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[2]
COVER = "https://img.gamepix.com/games/%s/cover/%s.png?w=480"
S = 350                     # 2x the measured 175px render
LIME = (198, 249, 77)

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
    t = served_tile(slug)
    if t:
        return t, "tile on disk"
    for c in sorted((ROOT / "assets" / "shots").glob(slug + "*.webp")):
        return Image.open(c).convert("RGB"), "game frame"
    return None, "none"


def content_box(art):
    """Where the art is actually doing something, from a high-pass energy map."""
    g = art.convert("L")
    blur = g.filter(ImageFilter.GaussianBlur(radius=max(3, min(g.size) // 24)))
    hp = ImageChops.difference(g, blur)
    w, h = hp.size
    px = hp.load()
    cols = [0] * w
    rows = [0] * h
    for y in range(h):
        for x in range(w):
            v = px[x, y]
            if v:
                cols[x] += v
                rows[y] += v
    def span(vals, n):
        mx = max(vals) or 1
        thr = mx * 0.18
        idx = [i for i, v in enumerate(vals) if v > thr]
        if not idx:
            return 0, n
        return idx[0], idx[-1] + 1
    x0, x1 = span(cols, w)
    y0, y1 = span(rows, h)
    return x0, y0, x1, y1


def crop_fill(art):
    """Square crop that keeps the content whole when it fits, else centred."""
    w, h = art.size
    side = min(w, h)
    x0, y0, x1, y1 = content_box(art)
    cw, ch = x1 - x0, y1 - y0
    if cw <= side and ch <= side:
        cx, cy = (x0 + x1) // 2, (y0 + y1) // 2
        l = min(max(0, cx - side // 2), w - side)
        t = min(max(0, cy - side // 2), h - side)
    else:
        l, t = (w - side) // 2, (h - side) // 2
    return art.crop((l, t, l + side, t + side)).resize((S, S), Image.LANCZOS)


def extend_fill(art):
    """Fill the square with the whole art: scale to the fitting side, then continue the art's own
    edge colours into the space left over, so there is no band and nothing is cut off."""
    w, h = art.size
    if w >= h:                                  # wide art: fit width, extend above and below
        nh = max(1, round(S * h / w))
        core = art.resize((S, nh), Image.LANCZOS)
        canvas = Image.new("RGB", (S, S))
        top = (S - nh) // 2
        strip = max(4, nh // 12)
        up = art.crop((0, 0, w, strip)).resize((S, top), Image.LANCZOS) if top else None
        dn = art.crop((0, h - strip, w, h)).resize((S, S - nh - top), Image.LANCZOS) if S - nh - top else None
        if up is not None:
            up = up.filter(ImageFilter.GaussianBlur(radius=max(6, top // 3)))
            up = up.transpose(Image.FLIP_TOP_BOTTOM)
            canvas.paste(up, (0, 0))
        if dn is not None:
            dn = dn.filter(ImageFilter.GaussianBlur(radius=max(6, (S - nh - top) // 3)))
            dn = dn.transpose(Image.FLIP_TOP_BOTTOM)
            canvas.paste(dn, (0, top + nh))
        canvas.paste(core, (0, top))
        return canvas
    nw = max(1, round(S * w / h))               # tall art: fit height, extend left and right
    core = art.resize((nw, S), Image.LANCZOS)
    canvas = Image.new("RGB", (S, S))
    left = (S - nw) // 2
    strip = max(4, nw // 12)
    lf = art.crop((0, 0, strip, h)).resize((left, S), Image.LANCZOS) if left else None
    rt = art.crop((w - strip, 0, w, h)).resize((S - nw - left, S), Image.LANCZOS) if S - nw - left else None
    if lf is not None:
        lf = lf.filter(ImageFilter.GaussianBlur(radius=max(6, left // 3))).transpose(Image.FLIP_LEFT_RIGHT)
        canvas.paste(lf, (0, 0))
    if rt is not None:
        rt = rt.filter(ImageFilter.GaussianBlur(radius=max(6, (S - nw - left) // 3))).transpose(Image.FLIP_LEFT_RIGHT)
        canvas.paste(rt, (left + nw, 0))
    canvas.paste(core, (left, 0))
    return canvas


def house(tile):
    """The shared element: hairline frame, lime rise at the bottom, corner mark."""
    im = tile.convert("RGBA")
    w, h = im.size
    # lime rise along the bottom edge, strongest at the very bottom, never over the middle
    rise = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(rise)
    band = int(h * 0.22)
    for i in range(band):
        a = int(52 * (i / band) ** 1.6)
        d.rectangle([0, h - 1 - i, w, h - i], fill=LIME + (a,))
    im = Image.alpha_composite(im, rise)
    # hairline frame, inset, so the art keeps its edge
    fr = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(fr)
    d.rounded_rectangle([1, 1, w - 2, h - 2], radius=16, outline=(255, 255, 255, 34), width=2)
    d.rounded_rectangle([1, 1, w - 2, h - 2], radius=16, outline=LIME + (150,), width=1)
    im = Image.alpha_composite(im, fr)
    # corner mark: a small lime box outline, top inline-end
    m = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(m)
    bx, by, bs = w - 34, 18, 16
    d.rounded_rectangle([bx, by, bx + bs, by + bs], radius=4, outline=LIME + (225,), width=2)
    d.rectangle([bx + 5, by + 5, bx + bs - 5, by + bs - 5], fill=LIME + (150,))
    im = Image.alpha_composite(im, m)
    # bake the radius so the look holds wherever the tile is used
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=18, fill=255)
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    out.paste(im, (0, 0), mask)
    return out


def font(size, bold=True):
    f = "DejaVuSans-Bold.ttf" if bold else "DejaVuSans.ttf"
    return ImageFont.truetype("/usr/share/fonts/truetype/dejavu/" + f, size)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default="/downloads/icon-sheet-3col.png")
    ap.add_argument("--slice", default="", help="start:end over the case list, to keep a sheet readable")
    a = ap.parse_args()
    global CASES
    if a.slice:
        lo, hi = (int(x) if x else None for x in (a.slice.split(":") + [""])[:2])
        CASES = CASES[lo:hi]
    gap, head, tagh = 12, 30, 24
    block_w = S * 4 + gap * 3
    block_h = head + S + tagh
    per_row = 1
    rows = (len(CASES) + per_row - 1) // per_row
    sheet = Image.new("RGB", (per_row * block_w + (per_row + 1) * gap,
                              rows * block_h + (rows + 1) * gap), (10, 10, 11))
    d = ImageDraw.Draw(sheet)
    d.text((gap, 6), "Box Games tiles at 350x350 (2x the 175px grid render):  today  |  edge-to-edge crop  |  fill, art extended  |  fill + house",
           font=font(17), fill=(237, 238, 240))
    for i, (slug, why) in enumerate(CASES):
        art, src = source_art(slug)
        if art is None:
            continue
        before = (served_tile(slug) or art).resize((S, S), Image.LANCZOS)
        crop = crop_fill(art)
        fill = extend_fill(art)
        brand = house(fill)
        bx = gap + (i % per_row) * (block_w + gap)
        by = gap + 26 + (i // per_row) * (block_h + gap)
        d.text((bx, by), "%s - %s (%s)" % (slug, why, src), font=font(15), fill=(185, 174, 232))
        y = by + head
        for j, (img, label) in enumerate([(before, "TODAY"), (crop, "CROP"), (fill, "FILL"), (brand, "FILL + HOUSE")]):
            x = bx + j * (S + gap)
            sheet.paste(img.convert("RGB"), (x, y))
            d.text((x + 4, y + S + 4), label, font=font(14), fill=(198, 249, 77) if j == 3 else (150, 145, 175))
    sheet.save(a.out)
    print("sheet: %s  %dx%d" % (a.out, sheet.width, sheet.height))


if __name__ == "__main__":
    main()
