#!/usr/bin/env python3
"""Make a 4:3 card image from a square icon, and say which icons cannot be made that way.

Main, 19 Dec 2026: the 4:3 card is not a new icon run. Take the square file, take its leftmost
1px column and its rightmost 1px column, scale each horizontally to the padding the 4:3 frame
needs, and append one to each side. That is seamless on a flat background and on a gradient,
because the appended strip is the icon's own edge colour.

An icon whose subject runs into the frame edge cannot be extended that way: the strip would smear
the subject. Those are reported, not guessed at - the template draws them as a blurred, darkened
copy of the icon behind the square icon.

    python3 tools/gen/make_43_icons.py --limit 6 --dry
    python3 tools/gen/make_43_icons.py                 # writes assets/icons/<slug>-43.png
    python3 tools/gen/make_43_icons.py --json          # writes tools/gen/icon43.json for the build

Exit: 0 wrote or checked, 2 nothing to do (no source icons found).
"""
import argparse, json, pathlib, sys
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
ICONS = ROOT / "assets" / "icons"
OUT_JSON = ROOT / "tools" / "gen" / "icon43.json"
TARGET = 4 / 3


def edge_touch(im):
    """True when the icon's edge is not a flat colour, so the strip would smear something.

    The house frame wraps the art, so on a card icon the outermost column is one flat cream (or the
    icon's own background) all the way down and repeating it outward is invisible. Two cases break
    that: an edge that changes colour row to row (a subject running off the frame), and a
    transparent edge (no frame at all). Both are reported so the template can draw the blurred
    background instead of guessing.
    """
    im = im.convert("RGBA")
    w, h = im.size
    worst = 0.0
    for x in (0, w - 1):
        col = [im.getpixel((x, y)) for y in range(h)]
        alpha = sum(c[3] for c in col) / h
        if alpha < 40:
            return True
        d = 0
        for i in range(1, h):
            a, b = col[i - 1], col[i]
            if a[3] < 40 or b[3] < 40:
                continue
            d += abs(a[0] - b[0]) + abs(a[1] - b[1]) + abs(a[2] - b[2])
        worst = max(worst, d / 3 / max(1, h - 1))
    return worst > 6.0


def extend(im, out_h):
    """Square icon -> 4:3 by repeating its edge columns outward."""
    im = im.convert("RGBA")
    w, h = im.size
    pad = int(round((h * TARGET - w) / 2))
    if pad <= 0:
        return im.resize((int(round(h * TARGET)), h), Image.LANCZOS)
    left = im.crop((0, 0, 1, h)).resize((pad, h), Image.NEAREST)
    right = im.crop((w - 1, 0, w, h)).resize((pad, h), Image.NEAREST)
    canvas = Image.new("RGBA", (pad + w + pad, h), (0, 0, 0, 0))
    canvas.paste(left, (0, 0))
    canvas.paste(im, (pad, 0))
    canvas.paste(right, (pad + w, 0))
    return canvas


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--dry", action="store_true")
    ap.add_argument("--json", action="store_true", help="write tools/gen/icon43.json")
    a = ap.parse_args()
    sources = sorted(p for p in ICONS.glob("*-240.v15.webp"))
    if not sources:
        print("no *-240.v15.webp sources", file=sys.stderr)
        return 2
    if a.limit:
        sources = sources[:a.limit]
    made, touched, rows = 0, [], {}
    for src in sources:
        slug = src.name[: -len("-240.v15.webp")]
        dst = ICONS / ("%s-43.png" % slug)
        im = Image.open(src)
        touch = edge_touch(im)
        rows[slug] = {"file": "/assets/icons/%s-43.png" % slug, "edge": touch}
        if touch:
            touched.append(slug)
            continue
        if a.dry:
            made += 1
            continue
        extend(im, im.size[1]).save(dst, "PNG", optimize=True)
        made += 1
    if a.json:
        OUT_JSON.write_text(json.dumps(rows, indent=0, sort_keys=True), encoding="utf-8")
        print("wrote", OUT_JSON, len(rows), "slugs")
    print("sources %d | made %d | edge-touch %d %s" % (
        len(sources), made, len(touched), touched[:6]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
