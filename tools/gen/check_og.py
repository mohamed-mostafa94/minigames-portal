#!/usr/bin/env python3
"""Fail the build if any game page lost its 1200x630 share card.

og_cards.py writes the tags and asserts its own result mid-build; this is the
last word, after every later step has had its chance to rewrite a page. A page
that carries a raw screenshot, a missing width/height, or a twitter:image that
disagrees with its og:image stops the build here.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]


def main():
    bad = []
    total = 0
    for pre in ("", "ar/", "fr/"):
        for f in sorted((ROOT / pre / "game").glob("*/index.html")):
            total += 1
            s = f.read_text(encoding="utf-8")
            img = re.search(r'<meta property="og:image" content="([^"]*)"', s)
            tw = re.search(r'<meta name="twitter:image" content="([^"]*)"', s)
            if not img or "/assets/og/" not in img.group(1):
                bad.append((str(f.relative_to(ROOT)), "og:image"))
                continue
            rel = img.group(1).split("boxgames.online/", 1)[-1]
            if not (ROOT / rel).exists():
                bad.append((str(f.relative_to(ROOT)), "card exists on disk"))
            if '<meta property="og:image:width" content="1200">' not in s:
                bad.append((str(f.relative_to(ROOT)), "width"))
            if '<meta property="og:image:height" content="630">' not in s:
                bad.append((str(f.relative_to(ROOT)), "height"))
            if not tw or tw.group(1) != img.group(1):
                bad.append((str(f.relative_to(ROOT)), "twitter:image"))
    if bad:
        for f, k in bad[:20]:
            print("BAD %s %s" % (f, k))
        raise SystemExit("check_og: %d share-tag problems across %d game pages" % (len(bad), total))
    print("check_og: %d game pages, all on a 1200x630 card" % total)


if __name__ == "__main__":
    main()
