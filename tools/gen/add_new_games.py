#!/usr/bin/env python3
"""List newly published games everywhere they belong.

A game page that exists but is missing from the catalogue record shape, the
listing grids and the sitemap is reachable from search engines only. This
script fixes that for a named list of slugs:

  * rewrites each slug's catalogue record into the shape the generators read
    (title and name per language, cat, label, listed_in)
  * inserts a listing card, in the current lazy v2 shape, into the English,
    Arabic and French home grid, "all games" grid and category grid
  * adds the three language URLs to sitemap-games.xml with hreflang alternates
    and the game's poster as the image entry

Run:  python3 tools/gen/add_new_games.py slug [slug ...]
      python3 tools/gen/add_new_games.py --all-batch   # the 13 Dec batch
"""
import json
import pathlib
import re
import sys

from fix_unpublished_cards import eligible, indexable

ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE = "https://boxgames.online"
LANGS = ("", "ar", "fr")
LAZY = ("data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7")

BATCH = ["draw-the-bridge", "arrow-jam-3d", "smash-mania", "droppy-world", "mirage-stop",
         "oops-milo", "robot-sumo", "class-run", "trap-castle", "sweet-match",
         "corsa-park", "spinrush"]


def catalogue():
    return json.loads((ROOT / "tools/gen/catalogue.json").read_text(encoding="utf-8"))


def block(slug):
    return json.loads((ROOT / "tools/gen/games" / (slug + ".json")).read_text(encoding="utf-8"))


def fix_records(slugs):
    data = catalogue()
    by_slug = {g["slug"]: g for g in data["games"]}
    for slug in slugs:
        b = block(slug)
        cat = b["category"].lower().replace("two player", "two-player")
        cat = {"hypercasual": "arcade"}.get(cat, cat)
        rec = by_slug.get(slug, {})
        rec.update({
            "slug": slug,
            "cat": cat,
            "label": None,
            "title": {lang: b["meta"][lang]["title"] for lang in ("en", "ar", "fr")},
            "listed_in": [cat],
            "name": {lang: b["name"] for lang in ("en", "ar", "fr")},
        })
        if slug not in by_slug:
            data["games"].append(rec)
    # counts must describe the list, not a stale hand-kept tally
    counts = {k: 0 for k in data["counts"]}
    for g in data["games"]:
        for c in (g.get("listed_in") or [g.get("cat")]):
            counts[c] = counts.get(c, 0) + 1
    counts["all"] = len(data["games"])
    data["counts"] = counts
    (ROOT / "tools/gen/catalogue.json").write_text(
        json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return data


def card(slug, name, prefix):
    return ('<a class="b2-c" href="%sgame/%s/"><span class="b2-art">'
            '<img src="%s" data-src="/assets/icons/v2/%s-240.webp" '
            'data-srcset="/assets/icons/v2/%s-120.webp 120w, /assets/icons/v2/%s-240.webp 240w" '
            'sizes="(min-width:760px) 9vw, 30vw" alt="%s" width="240" height="240" '
            'fetchpriority="low" decoding="async"></span><span class="b2-nm">%s</span></a>'
            % (prefix, slug, LAZY, slug, slug, slug, name, name))


def insert_cards(slugs, data):
    names = {g["slug"]: (g.get("name") or {}) for g in data["games"]}
    cats = {g["slug"]: (g.get("listed_in") or [g.get("cat")])[0] for g in data["games"]}
    added = 0
    for slug in slugs:
        for lang in LANGS:
            if not eligible(slug, lang):
                continue
            pre = (lang + "/") if lang else ""
            href_prefix = "/" + pre if pre else "/"
            nm = names[slug].get(lang) or names[slug].get("en") or slug
            for rel, anchor in (("index.html", '<div class="b2-g">'),
                                ("games/index.html", 'id="b2g"'),
                                ("category/%s/index.html" % cats[slug], 'id="b2g"')):
                path = ROOT / pre / rel
                if not path.exists():
                    continue
                html = path.read_text(encoding="utf-8")
                if 'game/%s/"' % slug in html:
                    continue
                at = html.find(anchor)
                if at < 0:
                    continue
                close = html.find(">", at)
                if close < 0:
                    continue
                html = html[:close + 1] + card(slug, nm, href_prefix) + html[close + 1:]
                path.write_text(html, encoding="utf-8")
                added += 1
    return added


def sitemap(slugs):
    path = ROOT / "sitemap-games.xml"
    xml = path.read_text(encoding="utf-8")
    added = 0
    for slug in slugs:
        urls = {"en": "%s/game/%s/" % (BASE, slug),
                "ar": "%s/ar/game/%s/" % (BASE, slug),
                "fr": "%s/fr/game/%s/" % (BASE, slug)}
        alts = "".join('<xhtml:link rel="alternate" hreflang="%s" href="%s"/>' % (k, v)
                       for k, v in urls.items())
        alts += '<xhtml:link rel="alternate" hreflang="x-default" href="%s"/>' % urls["en"]
        image = ('<image:image><image:loc>%s/assets/shots/%s-1-v1.webp</image:loc></image:image>'
                 % (BASE, slug))
        for lang, url in urls.items():
            if not indexable(slug, "" if lang == "en" else lang):
                continue
            if "<loc>%s</loc>" % url in xml:
                continue
            xml = xml.replace("</urlset>",
                              "<url><loc>%s</loc>%s%s</url>\n</urlset>" % (url, alts, image))
            added += 1
    path.write_text(xml, encoding="utf-8")
    return added


def main(argv):
    records_only = "--records-only" in argv
    args = [a for a in argv if a != "--records-only"]
    slugs = BATCH if (not args or args == ["--all-batch"]) else args
    data = fix_records(slugs)
    if records_only:
        print("records fixed: %d (listing unchanged)" % len(slugs))
        return
    cards = insert_cards(slugs, data)
    sm = sitemap(slugs)
    print("records fixed: %d | cards added: %d | sitemap urls added: %d" % (len(slugs), cards, sm))
    print("counts:", data["counts"])


if __name__ == "__main__":
    main(sys.argv[1:])
