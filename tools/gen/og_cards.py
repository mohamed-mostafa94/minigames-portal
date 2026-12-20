#!/usr/bin/env python3
"""Point every game page's share tags at its 1200x630 card.

A game page gets its own card from assets/og/<slug>.jpg, in all three
languages; a game with no card yet falls back to assets/og/default.jpg, which
is the same 1200x630 shape, so a timeline never has to guess the size of the
image it is about to draw. The card URL, its declared size and its alt text are
set here, and the twitter image follows the same card.

The run ends by asserting its own result: every game page in en, ar and fr
must carry an assets/og card, og:image:width/height and twitter:image, or the
build fails here instead of shipping a half-converted set.

    python3 tools/gen/og_cards.py            # game pages, then assert
    python3 tools/gen/og_cards.py --check    # report only, no writes
"""
import argparse
import pathlib
import re
import subprocess
from functools import lru_cache
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE = "https://boxgames.online"
OG = ROOT / "assets" / "og"
W, H = 1200, 630

GAME = re.compile(r"^(?:ar/|fr/)?game/([a-z0-9-]+)/index\.html$")


# Versioned share images keep changed artwork separate from cached older cards.
SHARE_CARD_OVERRIDES = {"1-speed-click": "assets/og/1-speed-click-share-5e3c6a6d82.jpg", "alnaji": "assets/og/alnaji-commander-share-04da53df5ca1.jpg", "arrowmiz": "assets/og/arrowmiz-open-path-share-799c6333710c.jpg", "bimka-the-master-of-destruction": "assets/og/bimka-the-master-of-destruction-share-ebec5fcc3e.jpg", "car-crush-realistic-destruction": "assets/og/car-crush-realistic-destruction-share-51979a6bb2.jpg", "cars-vs-keyboard": "assets/og/cars-vs-keyboard-share-556e4257a1.jpg", "chicago-mayhem": "assets/og/chicago-mayhem-share-a396437c98.jpg", "cold-iron-last-extraction": "assets/og/cold-iron-last-extraction-share-4aa4f04207.jpg", "draw-crash-race": "assets/og/draw-crash-race-share-f45099cb2c.jpg", "extreme-car-driving-simulator-classic": "assets/og/extreme-car-driving-simulator-classic-share-f73046557f.jpg", "formula-car-circuit-racing": "assets/og/formula-car-circuit-racing-share-9354498483.jpg", "hatch-or-steal-online": "assets/og/hatch-or-steal-online-share-3ac8f6e2e8.jpg", "help-me-brain-tricky-story": "assets/og/help-me-brain-tricky-story-share-b8a50de9a6.jpg", "m5-cs-winter-drift": "assets/og/m5-cs-winter-drift-share-971315dc66.jpg", "moto-escape-keyboard-1-speed": "assets/og/moto-escape-keyboard-1-speed-share-b5e686fbb1.jpg", "obby-supercar-race-on-keyboard": "assets/og/obby-supercar-race-on-keyboard-share-e6add9e93c.jpg", "one-more-descent": "assets/og/one-more-descent-share-a435269d4b.jpg", "pitbike-obby": "assets/og/pitbike-obby-share-cfc9261219.jpg", "road-chase-zombie-shooter": "assets/og/road-chase-zombie-shooter-share-47dab18ad5.jpg", "wrong-lane-on-the-edge": "assets/og/wrong-lane-on-the-edge-share-37c85bfd2b.jpg"}


def card_for(path):
    m = GAME.match(path)
    if m and m.group(1) in SHARE_CARD_OVERRIDES:
        return SHARE_CARD_OVERRIDES[m.group(1)]
    if m and (OG / ("%s.jpg" % m.group(1))).exists():
        return "assets/og/%s.jpg" % m.group(1)
    return "assets/og/default.jpg"


def title_of(s):
    m = re.search(r"<title>(.*?)</title>", s, re.S)
    return m.group(1).strip() if m else "Box Games"


def set_meta(s, attr, key, value):
    """Replace the tag if it exists, otherwise insert it before </head>."""
    pat = re.compile(r'<meta %s="%s" content="[^"]*">' % (attr, re.escape(key)))
    tag = '<meta %s="%s" content="%s">' % (attr, key, value)
    if pat.search(s):
        return pat.sub(tag, s, count=1)
    return s.replace("</head>", tag + "\n</head>", 1)


def canonical_of(s):
    """The page's own URL, as its canonical link states it."""
    m = re.search(r'<link rel="canonical" href="([^"]+)"', s)
    return m.group(1) if m else None


def fix(s, path):
    card = BASE + "/" + card_for(path)
    alt = title_of(s).replace('"', "&quot;")
    url = canonical_of(s)
    if url:
        # og:url is the page's canonical, never its title: a share card that names the
        # game as its own URL gives the timeline nothing to open.
        s = set_meta(s, "property", "og:url", url)
    s = set_meta(s, "property", "og:image", card)
    s = set_meta(s, "property", "og:image:width", str(W))
    s = set_meta(s, "property", "og:image:height", str(H))
    s = set_meta(s, "property", "og:image:alt", alt)
    s = set_meta(s, "name", "twitter:image", card)
    s = set_meta(s, "name", "twitter:image:alt", alt)
    return s


def game_pages():
    out = []
    for pre in ("", "ar/", "fr/"):
        for d in sorted((ROOT / pre / "game").glob("*/")):
            f = d / "index.html"
            if f.exists():
                out.append(str(f.relative_to(ROOT)))
    return out


REQ = [
    ('property', 'og:image', None),
    ('property', 'og:url', None),
    ('property', 'og:image:width', str(W)),
    ('property', 'og:image:height', str(H)),
    ('name', 'twitter:image', None),
]


@lru_cache(maxsize=None)
def image_size(path):
    try:
        with Image.open(path) as img:
            return img.size
    except OSError:
        return None


def audit(files):
    bad = []
    for f in files:
        s = (ROOT / f).read_text(encoding="utf-8")
        for attr, key, want in REQ:
            m = re.search(r'<meta %s="%s" content="([^"]*)">' % (attr, re.escape(key)), s)
            if not m:
                bad.append((f, key, "missing"))
                continue
            got = m.group(1)
            if want and got != want:
                bad.append((f, key, got))
            if key == "og:url" and not got.startswith(BASE + "/game/") and not got.startswith(BASE + "/ar/game/") and not got.startswith(BASE + "/fr/game/"):
                bad.append((f, key, got))
            if key == "og:image":
                if "/assets/og/" not in got:
                    bad.append((f, key, got))
                # the card has to exist on disk: a share tag that 404s is worse than the default card
                rel = got.split("boxgames.online/", 1)[-1]
                if not (ROOT / rel).exists():
                    bad.append((f, "card exists on disk", rel))
                elif image_size(ROOT / rel) != (W,H):
                    bad.append((f, "card pixel dimensions", image_size(ROOT / rel)))
    return bad


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    files = game_pages()
    changed = 0
    cards = 0
    fell_back = []
    for f in files:
        p = ROOT / f
        s = p.read_text(encoding="utf-8")
        new = fix(s, f)
        if card_for(f) == "assets/og/default.jpg":
            fell_back.append(f)
        else:
            cards += 1
        if new != s:
            changed += 1
            if not a.check:
                p.write_text(new, encoding="utf-8")
    print("game pages %d, own card %d, default card %d, changed %d"
          % (len(files), cards, len(fell_back), changed))
    if fell_back:
        slugs = sorted({f.split("/")[-2] for f in fell_back})
        print("no card yet (%d): %s" % (len(slugs), " ".join(slugs)))
    if a.check:
        return
    bad = audit(files)
    if bad:
        for f, key, got in bad[:20]:
            print("BAD %s %s=%s" % (f, key, got))
        raise SystemExit("og_cards: %d share-tag problems after the pass" % len(bad))
    print("assert ok: every game page carries a 1200x630 og card, width, height and twitter:image")


if __name__ == "__main__":
    main()
