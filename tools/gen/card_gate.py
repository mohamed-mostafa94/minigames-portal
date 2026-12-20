#!/usr/bin/env python3
"""card_gate.py - refuse a card that is the wrong size or has been cropped.

Two checks per card (assets/thumbs/v3/<slug>.webp):
  1. exactly 480x360.
  2. the drawing is whole: the card's centre 360x360 block must match the game's
     square source (<slug>-512.webp) scaled to 360. If the card was cropped to fill
     4:3, the centre block is a zoomed slice of the source and the match fails.

    python3 tools/gen/card_gate.py --all
    python3 tools/gen/card_gate.py --slugs a,b,c
    python3 tools/gen/card_gate.py --paths f1.webp f2.webp     # what push.sh passes

Exit 0 clean, 1 with violations listed.
"""
import argparse
import pathlib
import sys

from PIL import Image
import numpy as np

CARD_W, CARD_H = 480, 360
SIDE = (CARD_W - CARD_H) // 2
TOL = 14.0            # mean abs diff (0-255) allowed between card centre and source

ROOT = pathlib.Path(__file__).resolve().parents[2]
THUMBS = ROOT / "assets" / "thumbs" / "v3"


def check_card(card_path: pathlib.Path):
    slug = card_path.name[:-5]
    src = THUMBS / ("%s-512.webp" % slug)
    if not src.exists():
        return None                       # no source art: nothing to prove, skip
    card = Image.open(card_path).convert("RGB")
    if card.size != (CARD_W, CARD_H):
        return ("size %dx%d" % card.size, slug)
    ref = Image.open(src).convert("RGB").resize((CARD_H, CARD_H), Image.LANCZOS)
    centre = card.crop((SIDE, 0, SIDE + CARD_H, CARD_H))
    diff = float(np.abs(np.asarray(centre, dtype=float) - np.asarray(ref, dtype=float)).mean())
    if diff > TOL:
        return ("cropped or redrawn (centre differs by %.1f)" % diff, slug)
    return None


def all_cards():
    for p in sorted(THUMBS.glob("*.webp")):
        n = p.name
        if n.endswith(("-i.webp", "-120.webp", "-512.webp")) or ".v2." in n:
            continue
        yield p


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--slugs")
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--paths", nargs="*")
    a = ap.parse_args(argv)
    if a.paths:
        cards = [pathlib.Path(p) for p in a.paths if p.endswith(".webp")]
        cards = [p for p in cards if p.parent.name == "v3"
                 and not p.name.endswith(("-i.webp", "-120.webp", "-512.webp"))]
    elif a.slugs:
        cards = [THUMBS / ("%s.webp" % s) for s in a.slugs.split(",")]
    elif a.all:
        cards = list(all_cards())
    else:
        ap.error("give --all, --slugs or --paths")
    bad, checked = [], 0
    for c in cards:
        if not c.exists():
            continue
        checked += 1
        v = check_card(c)
        if v:
            bad.append(v)
    print("card gate: %d card(s) checked | %d violation(s)" % (checked, len(bad)))
    for why, slug in bad[:20]:
        print("  FAIL %s - %s" % (slug, why))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
