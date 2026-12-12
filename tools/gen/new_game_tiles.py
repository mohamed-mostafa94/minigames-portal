#!/usr/bin/env python3
"""Write the two tile files a listing card points at, from the provider's own icon.

Every card on the site references /assets/icons/<slug>-120.v11.webp (120w) and
/assets/icons/<slug>-240.v11.png (240w). A game whose page was generated but whose
tiles were never written shows a broken image in every grid, so this fills the gap
from the provider icon for the same game id that the page embeds.

Idempotent: a slug whose two files already exist is skipped.
    python3 tools/gen/new_game_tiles.py grim-spell table-tennis-rivals
    python3 tools/gen/new_game_tiles.py      # every SPECS slug that has no tiles yet
"""
import io, pathlib, re, sys, urllib.request
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools" / "gen"))
from build_gm import SPECS  # noqa: E402

ICONS = ROOT / "assets" / "icons"
VER = "v11"
QUALITY = 82


GM = re.compile(r"gamemonetize\.co/([a-z0-9]+)/")


def gid(slug):
    m = GM.search(SPECS[slug]["embed"])
    if not m:
        raise ValueError("no gamemonetize id")
    return m.group(1)


def is_gamemonetize(slug):
    """A slug whose embed is not GameMonetize has no id to fetch from here.

    Its art comes from its own platform (GamePix: img.gamepix.com/games/<slug>/icon/<slug>.png).
    Before this the step raised on the first such slug and took the whole rebuild down:
    screw-sort-3d-screw-puzzle is a GamePix game with no tiles, and one slug stopped a build
    of 1,900 files.
    """
    return bool(GM.search(SPECS[slug]["embed"]))


def has_tiles(slug):
    """Any version counts: a game whose tiles were converted to v8 does not need v11."""
    return (any(ICONS.glob("%s-120.v*.*" % slug)) and any(ICONS.glob("%s-240.v*.*" % slug)))


def main(slugs):
    if not slugs:
        slugs = [s for s in SPECS if not has_tiles(s)]
        if not slugs:
            print("tiles: every SPECS slug already has both files")
            return
    # never raise on a slug this step cannot serve: name it and move on
    foreign = [s for s in slugs if not is_gamemonetize(s)]
    for s in foreign:
        print("%-34s not GameMonetize - icon comes from its own platform, skipped" % s)
    slugs = [s for s in slugs if s not in foreign]
    if not slugs:
        print("tiles: nothing left for this step")
        return
    for slug in slugs:
        small = ICONS / ("%s-120.%s.webp" % (slug, VER))
        big = ICONS / ("%s-240.%s.png" % (slug, VER))
        if small.exists() and big.exists():
            print("%-22s tiles already present" % slug)
            continue
        raw = None
        for name in ("512x512.jpg", "512x384.jpg"):
            url = "https://img.gamemonetize.com/%s/%s" % (gid(slug), name)
            try:
                raw = urllib.request.urlopen(url, timeout=30).read()
                break
            except Exception as exc:  # try the provider's other size, then say so
                last = exc
        if raw is None:
            raise SystemExit("no icon downloaded for %s: %s" % (slug, last))
        im = Image.open(io.BytesIO(raw)).convert("RGB")
        if im.width != im.height:
            side = min(im.size)
            im = im.crop(((im.width - side) // 2, (im.height - side) // 2,
                          (im.width + side) // 2, (im.height + side) // 2))
        im.resize((240, 240), Image.LANCZOS).save(big, optimize=True)
        im.resize((120, 120), Image.LANCZOS).save(small, "WEBP", quality=QUALITY, method=6)
        print("%-22s %s %d bytes | %s %d bytes" % (slug, big.name, big.stat().st_size,
                                                  small.name, small.stat().st_size))


if __name__ == "__main__":
    main(sys.argv[1:])
