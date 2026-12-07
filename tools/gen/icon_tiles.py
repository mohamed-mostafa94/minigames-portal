#!/usr/bin/env python3
"""Turn a provider icon into the two tile files the pages already reference.

Every tile on the site points at /assets/icons/<slug>-120.webp and
/assets/icons/<slug>-240.webp (240x240 and 120x120, RGB webp). Swapping a tile
to the provider's own artwork is therefore a file write at those two paths and
nothing else: no markup, no CSS, no path changes.

The icon is square (512x512 from img.gamepix.com at ?w=512), so it is scaled
straight down with no crop and no padding. Nothing is generated until the
owner approves the artwork, so by default this writes into a staging directory;
--apply writes over the live tile paths.

    python3 tools/gen/icon_tiles.py                 # stage all 154 into /tmp/icontiles
    python3 tools/gen/icon_tiles.py --apply 2048    # replace one game's tiles
    python3 tools/gen/icon_tiles.py --apply         # replace every game's tiles
"""
import argparse
import json
import pathlib
import sys

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
ICONS = pathlib.Path("/tmp/icons512")
LIVE = ROOT / "assets" / "icons"
STAGE = pathlib.Path("/tmp/icontiles")
SIZES = ((240, 240), (120, 120))
# /assets/*.webp is immutable for a year, so a swap needs new names.
SUFFIX = ".v2"
QUALITY = 82


def catalogue_slugs():
    data = json.loads((ROOT / "tools" / "gen" / "catalogue.json").read_text(encoding="utf-8"))
    games = data if isinstance(data, list) else data.get("games", data)
    return [g["slug"] for g in games]


def build(slug, out_dir):
    src = ICONS / ("%s.png" % slug)
    if not src.exists():
        return None, "no icon at %s" % src
    im = Image.open(src).convert("RGB")
    w, h = im.size
    if w != h:
        return None, "icon is %dx%d, not square" % (w, h)
    written = []
    for size in SIZES:
        dest = out_dir / ("%s-%d%s.webp" % (slug, size[0], SUFFIX))
        im.resize(size, Image.LANCZOS).save(dest, "WEBP", quality=QUALITY, method=6)
        written.append(dest)
    return (written, "from %dx%d" % (w, h)), None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slugs", nargs="*", help="games to build (default: all)")
    ap.add_argument("--apply", action="store_true",
                    help="write over the live tile files instead of staging")
    ap.add_argument("--out", default=None, help="staging directory")
    args = ap.parse_args()

    slugs = args.slugs or catalogue_slugs()
    out_dir = pathlib.Path(args.out) if args.out else (LIVE if args.apply else STAGE)
    out_dir.mkdir(parents=True, exist_ok=True)

    built, missing, odd = 0, [], []
    for slug in slugs:
        res, err = build(slug, out_dir)
        if err:
            (odd if "not square" in err else missing).append("%s: %s" % (slug, err))
            continue
        built += 1
        if built <= 2 or args.apply:
            print("%-40s %s -> %s" % (slug, res[1], " ".join(p.name for p in res[0])))
    print("built %d of %d into %s" % (built, len(slugs), out_dir))
    if missing:
        print("no icon (%d): %s" % (len(missing), "; ".join(missing)))
    if odd:
        print("not square (%d): %s" % (len(odd), "; ".join(odd)))
    if not args.apply:
        print("staged only: nothing on the site changed")
    return 0 if not missing and not odd else 1


if __name__ == "__main__":
    sys.exit(main())
