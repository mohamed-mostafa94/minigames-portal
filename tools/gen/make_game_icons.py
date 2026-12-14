#!/usr/bin/env python3
"""A game page without its two tile files shows a blank square on every list.

Every card on the site points at /assets/icons/v2/<slug>-120.webp and
-240.webp. When those two files are missing, the page itself is fine and the
lists show a placeholder, so nothing looks broken in the build.

This generates the pair from the game's own capture, /assets/shots/<slug>-1-v1.webp,
by centre-cropping it square and scaling down. It is a real picture of the game,
not a substitute for the provider's own artwork: when the provider ships an icon,
tools/gen/icon_tiles.py writes that over these paths.

    python3 tools/gen/make_game_icons.py            # generate whatever is missing
    python3 tools/gen/make_game_icons.py --check    # report only, exit 1 if any are missing

Run from the repository root. Idempotent: a slug with both files is left alone.
"""
import pathlib
import sys

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
ICONS = ROOT / "assets" / "icons" / "v2"
SHOTS = ROOT / "assets" / "shots"
SIZES = (240, 120)


def pages():
    for base in ("game", "ar/game", "fr/game"):
        for p in sorted((ROOT / base).glob("*/index.html")):
            yield p.parent.name


def shot_for(slug):
    direct = SHOTS / ("%s-1-v1.webp" % slug)
    if direct.exists():
        return direct
    for p in sorted(SHOTS.glob("%s-1-*.webp" % slug)):
        return p
    return None


def missing(slug):
    return [s for s in SIZES if not (ICONS / ("%s-%d.webp" % (slug, s))).exists()]


def main():
    check = "--check" in sys.argv
    slugs = sorted(set(pages()))
    made = []
    no_shot = []
    for slug in slugs:
        need = missing(slug)
        if not need:
            continue
        src = shot_for(slug)
        if src is None:
            no_shot.append(slug)
            continue
        if check:
            made.append(slug)
            continue
        with Image.open(src) as im:
            im = im.convert("RGB")
            w, h = im.size
            side = min(w, h)
            left, top = (w - side) // 2, (h - side) // 2
            square = im.crop((left, top, left + side, top + side))
            for size in need:
                square.resize((size, size), Image.LANCZOS).save(
                    ICONS / ("%s-%d.webp" % (slug, size)), "WEBP", quality=90)
        made.append(slug)

    if made:
        print("make_game_icons: %d game(s) %s an icon: %s"
              % (len(made), "need" if check else "given", ", ".join(made)))
    else:
        print("make_game_icons: every game has both tiles")
    if no_shot:
        print("make_game_icons: NO CAPTURE to build from, so these stay blank: %s"
              % ", ".join(no_shot))
        return 1
    return 1 if (check and made) else 0


if __name__ == "__main__":
    sys.exit(main())
