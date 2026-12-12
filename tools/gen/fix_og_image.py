#!/usr/bin/env python3
"""Point the share card at an image built for sharing.

Some pages hand Facebook and X a thumbnail the vendor supplied: 540x960 portrait,
800x600, or the 600x375 hero strip. The card gets cropped or letterboxed and the
link looks broken next to every other link. This swaps in the 1200x630 card the
site already keeps in assets/og/, per game where one exists and the site card
where it does not.

The list of pages comes from the audit (rows.json, type og_image_wrong_size), so
this repairs the measured pages rather than guessing. Idempotent: a page already
pointing at its card is left alone.
"""
import argparse, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
SITE = "https://boxgames.online/"
FALLBACK = SITE + "assets/og/home.jpg"


def page_path(url):
    rel = url[len(SITE):].strip("/")
    return ROOT / rel / "index.html" if rel else ROOT / "index.html"


def target(url):
    m = re.search(r"/game/([^/]+)/$", url)
    if m:
        card = ROOT / "assets" / "og" / (m.group(1) + ".jpg")
        if card.exists():
            return SITE + "assets/og/%s.jpg" % m.group(1)
    return FALLBACK


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--write", action="store_true")
    ap.add_argument("--rows", default="/tmp/audit/rows.json")
    args = ap.parse_args()
    rows = json.load(open(args.rows))
    urls = [r["url"] for r in rows if r["type"] == "og_image_wrong_size"]
    n = 0
    for u in urls:
        p = page_path(u)
        if not p.exists():
            continue
        html = p.read_text(encoding="utf-8")
        want = target(u)
        new = re.sub(r'(<meta property="og:image" content=")[^"]*(")', r"\g<1>" + want + r"\2", html, count=1)
        new = re.sub(r'(<meta name="twitter:image" content=")[^"]*(")', r"\g<1>" + want + r"\2", new, count=1)
        if new == html:
            continue
        n += 1
        if args.write:
            p.write_text(new, encoding="utf-8")
        else:
            print("would fix", u, "->", want)
    print("pages fixed:", n)


if __name__ == "__main__":
    main()
