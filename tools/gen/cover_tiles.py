#!/usr/bin/env python3
"""Build a square tile from the publisher's cover art, keeping the logo whole.

The publisher ships two images per game: a square icon, which is artwork with no title on
it, and a cover, which carries the game's logo and title art. A square tile cut from the
cover would slice the logo off, so the cover is fitted inside the square and the space
around it is filled with a blurred, darkened copy of the same cover. The tile then reads as
the game's own key art rather than as a fragment of it.

    python3 tools/gen/cover_tiles.py --slugs a,b,c     # or --from-page (every page's embed)
    python3 tools/gen/cover_tiles.py --all

Writes assets/icons/<slug>-{240,120}.v3.webp. Games with no cover are left alone and keep
their existing icon tiles; the run reports which those were.
"""
import argparse
import io
import json
import pathlib
import re
import subprocess
import sys

from PIL import Image, ImageEnhance, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parents[2]
COVER = "https://img.gamepix.com/games/%s/cover/%s.png?w=480"


def embed_namespace(slug):
    """The publisher's namespace for a slug, taken from the page's own embed URL."""
    p = ROOT / "game" / slug / "index.html"
    if not p.exists():
        return None
    s = p.read_text(encoding="utf-8")
    m = re.search(r"play\.gamepix\.com%2F([a-z0-9-]+)%2Fembed|play\.gamepix\.com/([a-z0-9-]+)/embed", s)
    if not m:
        return None
    return m.group(1) or m.group(2)


def all_slugs():
    return sorted(p.name for p in (ROOT / "game").iterdir() if p.is_dir())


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


def compose(cover, size):
    pad = max(2, round(size * 0.02))
    inner = size - 2 * pad
    # background: the same cover scaled to fill the square, blurred and toned down
    scale = max(size / cover.width, size / cover.height)
    bg = cover.resize((max(size, round(cover.width * scale)), max(size, round(cover.height * scale))), Image.LANCZOS)
    left = (bg.width - size) // 2
    top = (bg.height - size) // 2
    bg = bg.crop((left, top, left + size, top + size))
    bg = bg.filter(ImageFilter.GaussianBlur(radius=max(3, size // 24)))
    bg = ImageEnhance.Brightness(bg).enhance(0.62)
    # foreground: the whole cover, logo and all, fitted inside the square
    fit = min(inner / cover.width, inner / cover.height)
    fg = cover.resize((max(1, round(cover.width * fit)), max(1, round(cover.height * fit))), Image.LANCZOS)
    tile = bg.copy()
    tile.paste(fg, ((size - fg.width) // 2, (size - fg.height) // 2))
    return tile


def build(slug):
    ns = embed_namespace(slug)
    if not ns:
        return "no-cover"          # not a GamePix game, or a page with no embed
    cover = fetch(COVER % (ns, ns))
    if cover is None:
        return "no-cover"
    for size in (240, 120):
        tile = compose(cover, size)
        tile.save(ROOT / "assets" / "icons" / ("%s-%d.v3.webp" % (slug, size)), "WEBP", quality=84, method=6)
    return "ok"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--slugs", default="")
    ap.add_argument("--all", action="store_true")
    args = ap.parse_args()
    slugs = all_slugs() if args.all else [x.strip() for x in args.slugs.split(",") if x.strip()]
    ok, skipped = [], []
    for slug in slugs:
        r = build(slug)
        (ok if r == "ok" else skipped).append(slug)
    print("tiles built from cover art: %d" % len(ok))
    print("kept their icon tile: %d %s" % (len(skipped), skipped[:12]))
    (ROOT / "tmp_cover_slugs.txt").write_text("\n".join(ok) + "\n")
    print("covered slugs written to tmp_cover_slugs.txt")


if __name__ == "__main__":
    main()
