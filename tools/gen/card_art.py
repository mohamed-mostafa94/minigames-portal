#!/usr/bin/env python3
"""card_art.py - the one place that builds a game card.

The rule (Mohamed, 20 Dec 2026): a card is the game's square drawing, whole and
uncropped, inside a 480x360 frame. Nothing is cut off the drawing. The side bands
are filled from the image's own colours, so the card reads as one picture.

    from card_art import card_480x360
    card_480x360(Image.open("assets/thumbs/v3/<slug>-512.webp"))

CLI
    python3 tools/gen/card_art.py --slugs a,b,c
    python3 tools/gen/card_art.py --all
    python3 tools/gen/card_art.py --all --check        # measure, write nothing

Source art per slug: assets/thumbs/v3/<slug>-512.webp (the square drawing).
Output: assets/thumbs/v3/<slug>.webp at exactly 480x360.
"""
import argparse
import pathlib
import sys

from PIL import Image, ImageEnhance, ImageFilter

CARD_W, CARD_H = 480, 360
SIDE = (CARD_W - CARD_H) // 2          # 60 px each side
FEATHER = 18                           # px over which the square melts into the fill
FILL_BLUR = 26
FILL_DARKEN = 0.90
QUALITY = 82

ROOT = pathlib.Path(__file__).resolve().parents[2]
THUMBS = ROOT / "assets" / "thumbs" / "v3"


def card_480x360(square: Image.Image) -> Image.Image:
    """The square drawing whole and uncropped, centred in a 480x360 card."""
    sq = square.convert("RGB").resize((CARD_H, CARD_H), Image.LANCZOS)
    # background: the same drawing stretched across the frame and blurred, so the
    # side bands carry the picture's own colours instead of a flat grey.
    bg = square.convert("RGB").resize((CARD_W, CARD_H), Image.LANCZOS).filter(
        ImageFilter.GaussianBlur(FILL_BLUR))
    bg = ImageEnhance.Brightness(bg).enhance(FILL_DARKEN)
    canvas = bg.copy()

    mask = Image.new("L", (CARD_H, CARD_H), 255)
    px = mask.load()
    for x in range(FEATHER):
        a = int(255 * x / FEATHER)
        for y in range(CARD_H):
            px[x, y] = a
            px[CARD_H - 1 - x, y] = a
    canvas.paste(sq, (SIDE, 0), mask)
    return canvas


def source_for(slug: str):
    p = THUMBS / ("%s-512.webp" % slug)
    return p if p.exists() else None


def all_slugs():
    out = []
    for p in sorted(THUMBS.glob("*.webp")):
        n = p.name
        if n.endswith(("-i.webp", "-120.webp", "-512.webp")) or ".v2." in n:
            continue
        out.append(n[:-5])
    return out


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--slugs")
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--check", action="store_true", help="measure only, write nothing")
    a = ap.parse_args(argv)
    slugs = a.slugs.split(",") if a.slugs else (all_slugs() if a.all else [])
    if not slugs:
        ap.error("give --slugs or --all")
    made, skipped, bad = 0, [], []
    for slug in slugs:
        src = source_for(slug)
        if src is None:
            skipped.append(slug)
            continue
        card = card_480x360(Image.open(src))
        if card.size != (CARD_W, CARD_H):
            bad.append((slug, card.size))
            continue
        if not a.check:
            card.save(THUMBS / ("%s.webp" % slug), "WEBP", quality=QUALITY, method=6)
        made += 1
    print("cards %d | skipped (no 512 source): %d %s | wrong size: %d %s"
          % (made, len(skipped), skipped[:5], len(bad), bad[:3]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
