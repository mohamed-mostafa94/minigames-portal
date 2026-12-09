#!/usr/bin/env python3
"""Add every tag page to sitemap-pages.xml, in all three languages.

make_sitemaps.py splits the flat sitemap that was frozen in a past commit, so a page
built after that commit never reaches any sitemap. Tag pages are built by build_tag.py
and this step puts them in, one <url> per language with the usual alternates. It is
idempotent: a URL already present is left alone.

    python3 tools/gen/add_tag_sitemaps.py
"""
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import b2
import build_tag

SM = pathlib.Path("sitemap-pages.xml")
BASE = "https://boxgames.online"


def url_for(lang, slug):
    return BASE + b2.tag_href(lang, slug)


def main():
    s = SM.read_text(encoding="utf-8")
    added = 0
    for slug, _copy, _games in build_tag.TAGS:
        for lang in ("en", "ar", "fr"):
            loc = url_for(lang, slug)
            if '<loc>%s</loc>' % loc in s:
                continue
            block = ('<url><loc>%s</loc>'
                     '<xhtml:link rel="alternate" hreflang="en" href="%s"/>'
                     '<xhtml:link rel="alternate" hreflang="ar" href="%s"/>'
                     '<xhtml:link rel="alternate" hreflang="fr" href="%s"/>'
                     '<xhtml:link rel="alternate" hreflang="x-default" href="%s"/>'
                     '</url>\n' % (loc, url_for("en", slug), url_for("ar", slug),
                                    url_for("fr", slug), url_for("en", slug)))
            s = s.replace("</urlset>", block + "</urlset>", 1)
            added += 1
    SM.write_text(s, encoding="utf-8")
    print("tag sitemap entries added: %d" % added)


if __name__ == "__main__":
    main()
