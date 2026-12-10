#!/usr/bin/env python3
"""Every game page shares its own game, not the site logo.

217 game pages pointed og:image at assets/og/default.jpg, the generic BOX GAMES card, so a
shared link showed a logo instead of the game. Each of those games now has a composed card
in assets/og/<slug>.jpg built from its own art, and this step points the share tags at it
with the dimensions the card really has.
"""
import json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
W, H = 1200, 630


def main():
    cat = json.loads((ROOT / "tools/gen/catalogue.json").read_text(encoding="utf-8"))
    changed = 0
    for g in cat["games"]:
        slug = g["slug"]
        card = ROOT / "assets/og" / ("%s.jpg" % slug)
        if not card.exists():
            continue
        url = "https://boxgames.online/assets/og/%s.jpg" % slug
        for base in ("game", "ar/game", "fr/game"):
            p = ROOT / base / slug / "index.html"
            if not p.exists():
                continue
            s = p.read_text(encoding="utf-8", errors="ignore")
            o = s
            s = re.sub(r'(<meta property="og:image" content=")[^"]*(")',
                       lambda m: m.group(1) + url + m.group(2), s)
            s = re.sub(r'(<meta property="og:image:width" content=")[^"]*(")',
                       lambda m: m.group(1) + str(W) + m.group(2), s)
            s = re.sub(r'(<meta property="og:image:height" content=")[^"]*(")',
                       lambda m: m.group(1) + str(H) + m.group(2), s)
            s = re.sub(r'(<meta name="twitter:image" content=")[^"]*(")',
                       lambda m: m.group(1) + url + m.group(2), s)
            if 'property="og:image:width"' not in s and 'property="og:image"' in s:
                s = s.replace('<meta property="og:image"',
                              '<meta property="og:image:width" content="%d">\n<meta property="og:image:height" content="%d">\n<meta property="og:image"' % (W, H), 1)
            if s != o:
                p.write_text(s, encoding="utf-8")
                changed += 1
    print("fix_og_cards: %d game pages now share their own card" % changed)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
