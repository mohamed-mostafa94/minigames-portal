#!/usr/bin/env python3
"""Point every page's share tags at its 1200x630 card.

A game page gets its own card from assets/og/<slug>.jpg; every other page gets
assets/og/default.jpg. The card URL, its declared size and its alt text are set
here, and the twitter image follows the same card, so a timeline never has to
guess the shape of the image it is about to draw.

    python3 tools/gen/og_cards.py            # every tracked page
    python3 tools/gen/og_cards.py --check    # report only
"""
import argparse
import pathlib
import re
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE = "https://boxgames.online"
OG = ROOT / "assets" / "og"
W, H = 1200, 630

GAME = re.compile(r"^(?:ar/|fr/)?game/([a-z0-9-]+)/index\.html$")


def card_for(path):
    m = GAME.match(path)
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


def fix(s, path):
    card = BASE + "/" + card_for(path)
    alt = title_of(s).replace('"', "&quot;")
    s = set_meta(s, "property", "og:image", card)
    s = set_meta(s, "property", "og:image:width", str(W))
    s = set_meta(s, "property", "og:image:height", str(H))
    s = set_meta(s, "property", "og:image:alt", alt)
    s = set_meta(s, "name", "twitter:image", card)
    s = set_meta(s, "name", "twitter:image:alt", alt)
    return s


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    files = subprocess.run(["git", "ls-files", "*.html"], cwd=str(ROOT),
                           capture_output=True, text=True, check=True).stdout.split()
    changed = 0
    cards = 0
    for f in files:
        p = ROOT / f
        s = p.read_text(encoding="utf-8")
        new = fix(s, f)
        if card_for(f) != "assets/og/default.jpg":
            cards += 1
        if new != s:
            changed += 1
            if not a.check:
                p.write_text(new, encoding="utf-8")
    print("pages %d, game cards %d, default %d, changed %d"
          % (len(files), cards, len(files) - cards, changed))


if __name__ == "__main__":
    main()
