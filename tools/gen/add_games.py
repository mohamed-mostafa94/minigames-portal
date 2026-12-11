#!/usr/bin/env python3
"""Add listing cards and sitemap entries for new game pages.

Refuses to add a slug that is already on a listing page, so a rerun is safe.
"""
import sys, pathlib, datetime
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from build_gm import SPECS
from build_stamp import build_date  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
SIZES = 'sizes="(min-width:700px) 112px, 84px"'
LISTS = {
    "index.html":        dict(prefix="",    href="game/%s/"),
    "games/index.html":  dict(prefix="../", href="../game/%s/"),
    "ar/index.html":     dict(prefix="../", href="game/%s/"),
    "fr/index.html":     dict(prefix="../", href="game/%s/"),
    "search/index.html": dict(prefix="../", href="../game/%s/", search=True),
    "ar/games/index.html": dict(prefix="../../", href="../game/%s/"),
    "fr/games/index.html": dict(prefix="../../", href="../game/%s/"),
}

def card(slug, title, prefix, href, search):
    data = 'data-name="%s" ' % SPECS[slug]["alt"] if search else ""
    return ('<a class="icard" %shref="%s"><img src="%sassets/icons/%s-120.v2.webp" '
            'srcset="%sassets/icons/%s-120.v2.webp 120w, %sassets/icons/%s-240.v2.webp 240w" %s '
            'alt="%s" width="120" height="120" loading="lazy" decoding="async">'
            '<span class="nm">%s</span></a>\n'
            % (data, href, prefix, slug, prefix, slug, prefix, slug, SIZES, title, title))

def main(slugs):
    today = build_date()  # commit date, not the clock: see build_stamp.py
    for path, cfg in LISTS.items():
        p = ROOT / path
        s = p.read_text(encoding="utf-8")
        for slug in slugs:
            if ('/%s/"' % slug) in s:
                raise SystemExit("REFUSED: %s already lists %s" % (path, slug))
        block = "".join(card(slug, SPECS[slug]["title"], cfg["prefix"],
                             cfg["href"] % slug, cfg.get("search")) for slug in slugs)
        pos = s.rfind('<a class="icard"')
        end = s.index("</a>", pos) + len("</a>")
        s = s[:end] + "\n" + block.rstrip("\n") + s[end:]
        p.write_text(s, encoding="utf-8")
        print("%-20s cards now %d" % (path, s.count('class="icard"')))
    sp = ROOT / "sitemap.xml"
    xml = sp.read_text(encoding="utf-8")
    out = []
    for slug in slugs:
        en = "https://boxgames.online/game/%s/" % slug
        ar = "https://boxgames.online/ar/game/%s/" % slug
        fr = "https://boxgames.online/fr/game/%s/" % slug
        alts = ('<xhtml:link rel="alternate" hreflang="en" href="%s"/>'
                '<xhtml:link rel="alternate" hreflang="ar" href="%s"/>'
                '<xhtml:link rel="alternate" hreflang="fr" href="%s"/>'
                '<xhtml:link rel="alternate" hreflang="x-default" href="%s"/>' % (en, ar, fr, en))
        for loc in (en, ar, fr):
            if "<loc>%s</loc>" % loc in xml:
                raise SystemExit("REFUSED: sitemap already has %s" % loc)
            out.append("<url><loc>%s</loc><lastmod>%s</lastmod>%s</url>\n" % (loc, today, alts))
    xml = xml.replace("</urlset>", "".join(out) + "</urlset>")
    sp.write_text(xml, encoding="utf-8")
    print("sitemap urls now", xml.count("<loc>"))

if __name__ == "__main__":
    main(sys.argv[1:])
