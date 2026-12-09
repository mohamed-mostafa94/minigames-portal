#!/usr/bin/env python3
"""Give the three home pages their own 1200x630 share card.

The home shell is rebuilt from a frozen old-shape source, so the share tags have to be
set on the built page. The card is the brand card with a strip of real frames; a game
card is 1200x630 JPEG and home now matches it instead of a 600x375 webp.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
URL = "https://boxgames.online/assets/og/home.jpg"
PAGES = ("index.html", "ar/index.html", "fr/index.html")


def main():
    for p in PAGES:
        f = ROOT / p
        s = f.read_text(encoding="utf-8")
        o = s
        s = re.sub(r'<meta property="og:image" content="[^"]*">',
                   '<meta property="og:image" content="%s">' % URL, s, count=1)
        if '<meta property="og:image:width"' not in s:
            s = re.sub(r'(<meta property="og:image" content="[^"]*">)',
                       r'\1\n<meta property="og:image:width" content="1200">\n'
                       r'<meta property="og:image:height" content="630">', s, count=1)
        else:
            s = re.sub(r'<meta property="og:image:width" content="[^"]*">',
                       '<meta property="og:image:width" content="1200">', s, count=1)
            s = re.sub(r'<meta property="og:image:height" content="[^"]*">',
                       '<meta property="og:image:height" content="630">', s, count=1)
        if 'name="twitter:image"' in s:
            s = re.sub(r'<meta name="twitter:image" content="[^"]*">',
                       '<meta name="twitter:image" content="%s">' % URL, s, count=1)
        else:
            s = s.replace("</head>", '<meta name="twitter:image" content="%s">\n</head>' % URL, 1)
        if s != o:
            f.write_text(s, encoding="utf-8")
        print("home og:", p, "set")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
