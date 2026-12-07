#!/usr/bin/env python3
"""Split sitemap.xml into an index with one child sitemap per page type.

Reads the existing sitemap.xml as the source of truth for URLs, lastmod and
hreflang alternates, so nothing is added or dropped. Writes the index back to
sitemap.xml plus sitemap-games.xml, sitemap-categories.xml and sitemap-pages.xml,
with each game URL carrying its poster as an image entry.

The flat sitemap is read from the content commit named in SRC, never from the working
tree, so a rerun splits the same URL set instead of splitting its own output.

Run:  python3 tools/gen/make_sitemaps.py
"""
import re
import pathlib
import subprocess
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(".")
SRC = "986afcf33859145b791b00187f2ed09deb346ec5"
BASE = "https://boxgames.online"
SM = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
XH = "{http://www.w3.org/1999/xhtml}"
NS = {"sm": SM[1:-1], "xhtml": XH[1:-1]}

HEAD = ('<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'
        ' xmlns:xhtml="http://www.w3.org/1999/xhtml"'
        ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n')
TAIL = "</urlset>\n"


def path_of(loc):
    return loc[len(BASE):] if loc.startswith(BASE) else loc


def slug_of(loc):
    m = re.match(r"^(?:/(ar|fr))?/game/([a-z0-9-]+)/$", path_of(loc))
    return m.group(2) if m else None


def kind(loc):
    p = path_of(loc)
    if slug_of(loc):
        return "games"
    if re.match(r"^(?:/(ar|fr))?/category/", p) or re.match(r"^(?:/(ar|fr))?/games/$", p):
        return "categories"
    return "pages"


def main():
    flat = subprocess.run(["git", "show", "%s:sitemap.xml" % SRC], cwd=str(ROOT),
                          capture_output=True, text=True, check=True).stdout
    root = ET.fromstring(flat)
    buckets = {"games": [], "categories": [], "pages": []}
    missing_poster = []
    for url in root.findall("sm:url", NS):
        loc = url.find("sm:loc", NS).text.strip()
        k = kind(loc)
        lastmod = url.find("sm:lastmod", NS)
        alts = [(l.get("hreflang"), l.get("href")) for l in url.findall("xhtml:link", NS)]
        poster = None
        slug = slug_of(loc)
        if slug:
            for rel in ("assets/shots/%s-1-v1.webp" % slug,
                        "assets/shots/%s-1.webp" % slug,
                        "assets/cards/%s-400.webp" % slug):
                if (ROOT / rel).exists():
                    poster = "%s/%s" % (BASE, rel)
                    break
            else:
                missing_poster.append(slug)
        buckets[k].append((loc, lastmod.text.strip() if lastmod is not None else None, alts, poster))

    for k, items in buckets.items():
        out = [HEAD]
        for loc, lastmod, alts, poster in items:
            out.append("<url><loc>%s</loc>" % loc)
            if lastmod:
                out.append("<lastmod>%s</lastmod>" % lastmod)
            for hl, href in alts:
                out.append('<xhtml:link rel="alternate" hreflang="%s" href="%s"/>' % (hl, href))
            if poster:
                out.append("<image:image><image:loc>%s</image:loc></image:image>" % poster)
            out.append("</url>\n")
        out.append(TAIL)
        (ROOT / ("sitemap-%s.xml" % k)).write_text("".join(out), encoding="utf-8")

    index = ['<?xml version="1.0" encoding="UTF-8"?>\n'
             '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n']
    for k in ("games", "categories", "pages"):
        index.append("<sitemap><loc>%s/sitemap-%s.xml</loc></sitemap>\n" % (BASE, k))
    index.append("</sitemapindex>\n")
    (ROOT / "sitemap.xml").write_text("".join(index), encoding="utf-8")

    total = sum(len(v) for v in buckets.values())
    print("games %d, categories %d, pages %d, total %d"
          % (len(buckets["games"]), len(buckets["categories"]), len(buckets["pages"]), total))
    if missing_poster:
        print("no poster for: %s" % ", ".join(sorted(set(missing_poster))))


if __name__ == "__main__":
    main()
