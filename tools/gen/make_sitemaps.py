#!/usr/bin/env python3
"""Write the sitemaps from the tree the build just produced.

A sitemap is a promise: every URL in it is a page the site has and wants in the index. So every
list here is read from the built tree instead of from a hand-kept URL list:

  games       the games the /games/ listing links to, in each language whose page exists and
              whose own <meta name="robots"> does not say noindex
  categories  every /category/ directory on disk, plus the /games/ listing itself
  pages       the site's own sections, the tag pages, the computer-games section and the
              Arrow Maze page

One rule holds for all three: a page that asks not to be indexed is never listed, in any
language. prune_sitemap.py refuses a sitemap that advertises a noindex page, so reading the
page's own robots meta here is what keeps the two in agreement.

The game list used to be read from a flat sitemap frozen at one commit. A game published after
that commit could be live, listed on /games/, and missing from every sitemap - seventy were.
Nothing is frozen now; the tree is the list, and a page added later enters the sitemap on the
build that adds it.

lastmod is carried over from the sitemap files being replaced. The honest lastmod is the last
change to a page's own content, not the deploy, and every build rewrites and re-stamps every
page, so the commit date of a built page says nothing. A URL that was not in a sitemap before
gets no lastmod rather than a wrong one.

Run:  python3 tools/gen/make_sitemaps.py
"""
import re
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE = "https://boxgames.online"
LANGS = ("en", "ar", "fr")
# pages kept only to redirect to their replacement; they must never be in a sitemap
DELIBERATE_REDIRECTS = {"grass-cutting-puzzle"}
GAME_LOC = __import__("re").compile(r"/game/([a-z0-9-]+)/?$")

SITEMAPS = ("sitemap-games.xml", "sitemap-categories.xml", "sitemap-pages.xml")

# The site's own sections, one directory each, in every language. A new section is added here
# in the same commit that adds the page.
STATIC_PAGES = ("", "faq", "about", "privacy", "terms", "embed")

GAME_HREF = re.compile(r'href="(?:https://boxgames\.online)?/game/([a-z0-9-]+)/"')
ROBOTS = re.compile(r'<meta name="robots" content="([^"]*)"')
LOC = re.compile(r"<loc>([^<]+)</loc>")
LASTMOD = re.compile(r"<lastmod>([^<]+)</lastmod>")
BLOCK = re.compile(r"<url>(?:(?!</url>).)*?</url>", re.S)

HEAD = ('<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'
        ' xmlns:xhtml="http://www.w3.org/1999/xhtml"'
        ' xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n')
TAIL = "</urlset>\n"


def rel_dir(lang, path):
    """The directory a page lives in: English at the root, the other two behind their prefix."""
    prefix = "" if lang == "en" else lang
    return "/".join(part for part in (prefix, path.strip("/")) if part)


def page_of(lang, path):
    rel = rel_dir(lang, path)
    return (ROOT / rel / "index.html") if rel else (ROOT / "index.html")


def loc_of(lang, path):
    rel = rel_dir(lang, path)
    return ("%s/%s/" % (BASE, rel)) if rel else (BASE + "/")


def asks_noindex(page):
    """True when the page itself says not to index it. No robots meta means indexable."""
    meta = ROBOTS.search(page.read_text(encoding="utf-8", errors="ignore"))
    return bool(meta and "noindex" in meta.group(1))


def indexable_langs(path):
    """Languages this page exists in and wants indexed in, and the ones it refuses."""
    present, refused, absent = [], [], []
    for lang in LANGS:
        page = page_of(lang, path)
        if not page.exists():
            absent.append(lang)
        elif asks_noindex(page):
            refused.append(lang)
        else:
            present.append(lang)
    return present, refused, absent


def alternates(path, langs):
    alts = [(lang, loc_of(lang, path)) for lang in langs]
    if "en" in langs:
        alts.append(("x-default", loc_of("en", path)))
    return alts


def previous_lastmods():
    """loc -> the lastmod the sitemaps being replaced already recorded for it."""
    out = {}
    for name in SITEMAPS:
        path = ROOT / name
        if not path.exists():
            continue
        for block in BLOCK.findall(path.read_text(encoding="utf-8")):
            loc, lastmod = LOC.search(block), LASTMOD.search(block)
            # A date, or nothing: the old generator wrote a filename into this field on 276 URLs,
            # and carrying that forward would keep publishing a value that is not a date.
            if loc and lastmod and re.fullmatch(r"\d{4}-\d{2}-\d{2}", lastmod.group(1)):
                out[loc.group(1)] = lastmod.group(1)
    return out



def sitemap_registry_drift(emitted):
    """Named differences between the published games and the URLs just written, both directions.

    Published = registry.json status 'published'. A deliberate redirect (a page kept only to 301 to
    its replacement) is not published content even when the registry still says so; it is listed in
    DELIBERATE_REDIRECTS and named in the output rather than skipped in silence.
    """
    import json as _json
    reg = ROOT / "registry.json"
    if not reg.exists():
        return ["registry.json is missing, so the published set cannot be checked"]
    games = _json.loads(reg.read_text(encoding="utf-8")).get("games", [])
    published = {g["slug"] for g in games if g.get("status") == "published"}
    out = set()
    for loc, _prev, _alts, _img in emitted:
        m = GAME_LOC.search(loc)
        if m:
            out.add(m.group(1))
    drift = []
    for slug in sorted(published - out):
        if slug in DELIBERATE_REDIRECTS:
            drift.append("%s: published in the registry but kept only as a redirect - the registry "
                         "status is wrong, not the sitemap" % slug)
        else:
            drift.append("%s: published and indexable but NOT in the sitemap" % slug)
    for slug in sorted(out - published):
        drift.append("%s: in the sitemap but not published in the registry" % slug)
    return drift


def catalogue():
    """The games the site serves, read from the game page tree.

    The listing is not the source. Main, 19 Dec 2026: the sitemap held 650 games while the site
    served 688 game pages - thirty-eight pages were live and returning 200 and were in no sitemap,
    because /games/ only links the games the registry still calls published. The pages are the
    site: a game is in the catalogue when its page exists on disk. The listing follows this, not
    the other way round, and live-slugs.txt reads the sitemaps so it inherits the fix.
    """
    games = sorted(p.parent.name for p in (ROOT / "game").glob("*/index.html"))
    slugs = [g for g in games if g not in DELIBERATE_REDIRECTS]
    if not slugs:
        raise SystemExit("REFUSED: no game pages on disk, so the catalogue cannot be read")
    return slugs


def poster(slug):
    for rel in ("assets/shots/%s-1-v1.webp" % slug, "assets/shots/%s-1.webp" % slug,
                "assets/cards/%s-400.webp" % slug):
        if (ROOT / rel).exists():
            return "%s/%s" % (BASE, rel)
    return None



EXCLUDED_REPORT = "tools/gen/sitemap_excluded.json"


def write_excluded_report(noindex_skipped, absent_games):
    """Record which games the sitemaps leave out and why. Documentation only.

    This file changes nothing: the sitemaps are still built from each page's own robots meta.
    It exists because a count ("36 games are missing") is not a record - the names and the
    reason per language are. A game leaves this list by being written, not by being edited here.
    """
    import json
    absent = dict(absent_games)
    games = set(catalogue())
    rows = []
    for path, refused in noindex_skipped:
        # games arrive as a bare slug, categories and pages as a path
        if path.startswith("game/"):
            slug = path.split("/", 1)[1]
        elif path in games:
            slug = path
        else:
            continue
        rows.append({
            "slug": slug,
            "noindex_in": sorted(refused),
            "no_page_in": sorted(absent.get(slug, [])),
            "reason": "the page itself asks not to be indexed: it carries no written article in that language",
        })
    for slug, langs in absent_games:
        if any(r["slug"] == slug for r in rows):
            continue
        rows.append({
            "slug": slug,
            "noindex_in": [],
            "no_page_in": sorted(langs),
            "reason": "no page exists in that language",
        })
    rows.sort(key=lambda r: r["slug"])
    out = {
        "_note": ("Games listed on /games/ that the sitemaps leave out, with the reason. "
                  "Generated by tools/gen/make_sitemaps.py on every build; edit nothing here. "
                  "A game drops off this list when its article is written and the page stops "
                  "asking for noindex - the sitemaps read each page's own robots meta, not this file."),
        "generated_by": "tools/gen/make_sitemaps.py",
        "count": len(rows),
        "games": rows,
    }
    (ROOT / EXCLUDED_REPORT).write_text(json.dumps(out, indent=1, ensure_ascii=False) + "\n",
                                        encoding="utf-8")


def main():
    prev = previous_lastmods()
    buckets = {"games": [], "categories": [], "pages": []}
    noindex_skipped = []   # (path, languages the page itself refuses)
    no_english = []        # a game listed on /games/ with no English page to point at
    partial = []           # a game listed in fewer languages than the site has
    no_poster = []
    absent_games = []      # a listed game with no page at all in some language

    # A game whose page exists and asks to be indexed belongs in the sitemap whether or not the
    # catalogue lists it (measured 15 Dec 2026: 179 indexable pages were live and missing).
    # moto-x3m is left out on purpose: its URL is 301 on Cloudflare today (R14), so listing it
    # would point a search engine at a redirect. Take it off this list when the rule is gone.
    # moto-x3m left this set on 17 Dec 2026: measured 200 with no redirect on all three
    # languages (/game/, /ar/game/, /fr/game/), so the R14 301 that justified the skip is gone.
    SKIP = set()
    slugs = set(catalogue())
    slugs |= {p.parent.name for p in (ROOT / "game").glob("*/index.html")}
    for slug in sorted(slugs - SKIP):
        path = "game/%s" % slug
        langs, refused, absent = indexable_langs(path)
        if refused:
            noindex_skipped.append((slug, refused))
        if absent:
            absent_games.append((slug, absent))
            print("no page: %s in %s" % (slug, ", ".join(absent)))
        if "en" not in langs:
            no_english.append(slug)
        if len(langs) < len(LANGS):
            partial.append((slug, langs))
        alts = alternates(path, langs)
        img = poster(slug)
        if img is None:
            no_poster.append(slug)
        for lang in langs:
            loc = loc_of(lang, path)
            buckets["games"].append((loc, prev.get(loc), alts, img))

    sections = [("category/%s" % p.parent.name) for p in sorted((ROOT / "category").glob("*/index.html"))]
    sections.insert(0, "games")
    for path in sections:
        langs, refused, absent = indexable_langs(path)
        if refused:
            noindex_skipped.append((path, refused))
        if absent:
            print("no page: %s in %s" % (path, ", ".join(absent)))
        alts = alternates(path, langs)
        for lang in langs:
            loc = loc_of(lang, path)
            buckets["categories"].append((loc, prev.get(loc), alts, None))

    pages = list(STATIC_PAGES)
    pages += ["computer-games", "from-box-games/arrowmiz", "games-without-download", "ar/games-without-download", "fr/jeux-en-ligne-pc"]
    pages += ["tag/%s" % p.parent.name for p in sorted((ROOT / "tag").glob("*/index.html"))]
    for path in pages:
        langs, refused, absent = indexable_langs(path)
        if refused:
            noindex_skipped.append((path, refused))
        if absent:
            print("no page: %s in %s" % (path, ", ".join(absent)))
        alts = alternates(path, langs)
        for lang in langs:
            loc = loc_of(lang, path)
            buckets["pages"].append((loc, prev.get(loc), alts, None))

    for kind, items in buckets.items():
        out = [HEAD]
        for loc, lastmod, alts, img in items:
            out.append("<url><loc>%s</loc>" % loc)
            if lastmod:
                out.append("<lastmod>%s</lastmod>" % lastmod)
            for hreflang, href in alts:
                out.append('<xhtml:link rel="alternate" hreflang="%s" href="%s"/>' % (hreflang, href))
            if img:
                out.append("<image:image><image:loc>%s</image:loc></image:image>" % img)
            out.append("</url>\n")
        out.append(TAIL)
        (ROOT / ("sitemap-%s.xml" % kind)).write_text("".join(out), encoding="utf-8")

    index = ['<?xml version="1.0" encoding="UTF-8"?>\n'
             '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n']
    for kind in ("games", "categories", "pages"):
        index.append("<sitemap><loc>%s/sitemap-%s.xml</loc></sitemap>\n" % (BASE, kind))
    index.append("</sitemapindex>\n")
    (ROOT / "sitemap.xml").write_text("".join(index), encoding="utf-8")

    write_excluded_report(noindex_skipped, absent_games)

    # Main, 18 Dec 2026 21:17: a page that is indexable but missing from the sitemap is invisible to
    # the one mechanism that tells search engines it exists, and traffic numbers would never show it
    # - it just looks like a page nobody searches for. Both directions are checked and named, no
    # silent skip: a published game that is not emitted, and an emitted URL that is not published.
    drift = sitemap_registry_drift(buckets["games"])
    if drift:
        print("SITEMAP REFUSED: the sitemap and the published set disagree")
        for line in drift:
            print("  " + line)
        return 1

    games = len(buckets["games"])
    print("catalogue: %d games listed on /games/" % len(catalogue()))
    print("games %d, categories %d, pages %d, total %d"
          % (games, len(buckets["categories"]), len(buckets["pages"]),
             games + len(buckets["categories"]) + len(buckets["pages"])))
    print("noindex pages left out: %d urls, %d games"
          % (sum(len(l) for _p, l in noindex_skipped), len(noindex_skipped)))
    print("games listed in fewer than %d languages: %d" % (len(LANGS), len(partial)))
    if no_english:
        print("listed without an indexable English page: %s" % ", ".join(sorted(no_english)))
    if no_poster:
        print("no poster for: %s" % ", ".join(sorted(set(no_poster))))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
