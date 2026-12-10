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
import json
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


def git_dates():
    """path -> the date of the last commit that touched it, from one pass over the log.

    A lastmod copied from a sitemap frozen at an old commit tells Google a page has not changed
    since that commit, which is checkable and false: every page here is rebuilt and re-stamped
    each deploy. The date of the commit that last wrote the file is the honest one.
    """
    out = subprocess.run(["git", "log", "--pretty=format:C%cs", "--name-only"], cwd=str(ROOT),
                         capture_output=True, text=True, check=True).stdout
    dates, cur = {}, None
    for line in out.splitlines():
        if line.startswith("C"):
            cur = line[1:].strip()
        elif line.strip() and cur:
            dates.setdefault(line.strip(), cur)  # the log is newest first
    return dates


DATES = git_dates()

# A page's own content lives in these files, not in the HTML the build writes: the game's entry in
# the catalogue, its row of facts, its tile, and the writer's article. The date that belongs in a
# sitemap is the last commit that changed one of those for that game. Every build rewrites and
# re-stamps all 1,131 pages, so the last commit that touched a built page is always the deploy
# itself, and a sitemap that says everything changed today, every day, is one Google learns to
# ignore.
SRC_FILES = ("tools/gen/catalogue.json", "tools/gen/pack_rows.json", "tools/gen/tiles.json")
SLUG_ALIAS = {"zombie-war-2026": "alnaji", "asteroids-survival": "space-survival"}


def _json_at(commit, path):
    r = subprocess.run(["git", "show", "%s:%s" % (commit, path)], cwd=str(ROOT),
                       capture_output=True, text=True)
    if r.returncode:
        return None
    try:
        return json.loads(r.stdout)
    except ValueError:
        return None


def _by_slug(obj):
    if not isinstance(obj, dict):
        return {}
    if isinstance(obj.get("games"), list):
        return {g["slug"]: g for g in obj["games"] if isinstance(g, dict) and "slug" in g}
    return {k: v for k, v in obj.items() if isinstance(v, dict)}


def source_dates():
    """slug -> date of the last commit that changed that game's own source or article."""
    dates = {}
    for path in SRC_FILES:
        log = subprocess.run(["git", "log", "--pretty=format:%H %cs", "--", path], cwd=str(ROOT),
                             capture_output=True, text=True, check=True).stdout
        for line in log.splitlines():
            if not line.strip():
                continue
            commit, date = line.split()
            now, was = _by_slug(_json_at(commit, path)), _by_slug(_json_at(commit + "^", path))
            for slug in set(now) | set(was):
                if now.get(slug) != was.get(slug):
                    dates.setdefault(slug, date)  # newest first
    for rel, date in DATES.items():
        m = re.match(r"^tools/gen/writer/(.+?)(?:-[0-9a-f]{8})?\.md$", rel)
        if m:
            slug = SLUG_ALIAS.get(m.group(1), m.group(1))
            dates[slug] = max(dates.get(slug, ""), date)
    return dates


CONTENT = source_dates()


def main():
    flat = subprocess.run(["git", "show", "%s:sitemap.xml" % SRC], cwd=str(ROOT),
                          capture_output=True, text=True, check=True).stdout
    root = ET.fromstring(flat)
    buckets = {"games": [], "categories": [], "pages": []}
    missing_poster = []
    dropped = []
    for url in root.findall("sm:url", NS):
        loc = url.find("sm:loc", NS).text.strip()
        k = kind(loc)
        lastmod = url.find("sm:lastmod", NS)
        alts = [(l.get("hreflang"), l.get("href")) for l in url.findall("xhtml:link", NS)]
        poster = None
        slug = slug_of(loc)
        if not (ROOT / path_of(loc).strip("/") / "index.html").exists():
            # A sitemap names pages that exist. A removed card game or cards section now
            # 301s to /games/, so its URL must not be listed in any language.
            dropped.append(loc)
            continue
        if slug:
            for rel in ("assets/shots/%s-1-v1.webp" % slug,
                        "assets/shots/%s-1.webp" % slug,
                        "assets/cards/%s-400.webp" % slug):
                if (ROOT / rel).exists():
                    poster = "%s/%s" % (BASE, rel)
                    break
            else:
                missing_poster.append(slug)
        rel = path_of(loc).strip("/") + "/index.html"
        date = (CONTENT.get(slug) if slug else None) or DATES.get(rel) or (
            lastmod.text.strip() if lastmod is not None else None)
        buckets[k].append((loc, date, alts, poster))

    # The flat sitemap was frozen at the commit in SRC, before the ten front-group arcade pages
    # were built. The catalogue is the authority for which games the site lists, so a game it
    # names that the flat sitemap never saw is added here in the same shape, one URL per
    # language. No lastmod: nothing on disk carries the date those pages were written.
    catalogue = json.loads((ROOT / "tools/gen/catalogue.json").read_text(encoding="utf-8"))
    have = {loc for items in buckets.values() for (loc, _l, _a, _p) in items}
    added = []
    for g in catalogue["games"]:
        slug = g["slug"]
        locs = {"en": "%s/game/%s/" % (BASE, slug), "ar": "%s/ar/game/%s/" % (BASE, slug),
                "fr": "%s/fr/game/%s/" % (BASE, slug)}
        if locs["en"] in have or not (ROOT / ("game/%s/index.html" % slug)).exists():
            continue
        alts = [("en", locs["en"]), ("ar", locs["ar"]), ("fr", locs["fr"]),
                ("x-default", locs["en"])]
        poster = None
        for rel in ("assets/shots/%s-1-v1.webp" % slug, "assets/shots/%s-1.webp" % slug,
                    "assets/cards/%s-400.webp" % slug):
            if (ROOT / rel).exists():
                poster = "%s/%s" % (BASE, rel)
                break
        if poster is None:
            missing_poster.append(slug)
        for lang in ("en", "ar", "fr"):
            if locs[lang] not in have:
                buckets["games"].append((locs[lang], CONTENT.get(slug) or DATES.get(
                    "%sgame/%s/index.html" % ("" if lang == "en" else lang + "/", slug)), alts, poster))
                have.add(locs[lang])
        added.append(slug)

    if dropped:
        print("dropped %d URLs whose page no longer exists: %s"
              % (len(dropped), ", ".join(sorted(dropped)[:8])))

    # The computer games section is a page the catalogue does not describe: it collects games
    # that keep their own shelf. It is listed here in three languages with its alternates.
    sec = {"en": "%s/computer-games/" % BASE, "ar": "%s/ar/computer-games/" % BASE,
           "fr": "%s/fr/computer-games/" % BASE}
    if (ROOT / "computer-games" / "index.html").exists():
        alts = [("en", sec["en"]), ("ar", sec["ar"]), ("fr", sec["fr"]), ("x-default", sec["en"])]
        for lang in ("en", "ar", "fr"):
            if sec[lang] not in have:
                buckets["pages"].append((sec[lang], None, alts, None))
                have.add(sec[lang])

    # Arrow Maze's download page moved into our own section: /download/arrowmiz/ now 301s to
    # /from-box-games/arrowmiz/, which is the canonical page for it in all three languages and
    # carries the store detail and the store questions. A canonical page belongs in the sitemap.
    dl = {"en": "%s/from-box-games/arrowmiz/" % BASE, "ar": "%s/ar/from-box-games/arrowmiz/" % BASE,
          "fr": "%s/fr/from-box-games/arrowmiz/" % BASE}
    if (ROOT / "from-box-games/arrowmiz/index.html").exists():
        alts = [("en", dl["en"]), ("ar", dl["ar"]), ("fr", dl["fr"]), ("x-default", dl["en"])]
        for lang in ("en", "ar", "fr"):
            rel = ("ar/" if lang == "ar" else "fr/" if lang == "fr" else "") + "from-box-games/arrowmiz/index.html"
            if (ROOT / rel).exists() and dl[lang] not in have:
                buckets["pages"].append((dl[lang], None, alts, None))
                have.add(dl[lang])

    # Categories are the authority on disk, not the frozen flat sitemap: that file predates
    # action, sports, racing, shooting, strategy and two-player, so five live sections were
    # invisible to search while their pages answered 200. Every category directory that exists
    # is listed here in every language it exists in, and the build fails if the sitemap and the
    # tree ever disagree again.
    cat_slugs = sorted(p.parent.name for p in (ROOT / "category").glob("*/index.html"))
    listed = set()
    for loc, _l, _a, _p in buckets["categories"]:
        m = re.match(r"^(?:/(ar|fr))?/category/([a-z0-9-]+)/$", path_of(loc))
        if m:
            listed.add(m.group(2))
    for slug in cat_slugs:
        locs = {"en": "%s/category/%s/" % (BASE, slug), "ar": "%s/ar/category/%s/" % (BASE, slug),
                "fr": "%s/fr/category/%s/" % (BASE, slug)}
        alts = [("en", locs["en"]), ("ar", locs["ar"]), ("fr", locs["fr"]), ("x-default", locs["en"])]
        for lang in ("en", "ar", "fr"):
            rel = ("ar/category/%s/index.html" % slug) if lang == "ar" else (
                  ("fr/category/%s/index.html" % slug) if lang == "fr" else
                  ("category/%s/index.html" % slug))
            if not (ROOT / rel).exists():
                continue
            if locs[lang] not in have:
                buckets["categories"].append((locs[lang], None, alts, None))
                have.add(locs[lang])
    # Tag pages are the authority on disk, exactly like categories: every /tag/ directory that
    # exists is listed here in every language it exists in. This used to be a separate step that
    # ran after make_sitemaps.py, which meant any rebuild that regenerated the sitemaps dropped
    # the tag URLs; they are generated here, in the pass that writes the file.
    tag_slugs = sorted(p.parent.name for p in (ROOT / "tag").glob("*/index.html"))
    tag_urls = 0
    for slug in tag_slugs:
        locs = {"en": "%s/tag/%s/" % (BASE, slug), "ar": "%s/ar/tag/%s/" % (BASE, slug),
                "fr": "%s/fr/tag/%s/" % (BASE, slug)}
        alts = [("en", locs["en"]), ("ar", locs["ar"]), ("fr", locs["fr"]), ("x-default", locs["en"])]
        for lang in ("en", "ar", "fr"):
            rel = (("ar/tag/%s/index.html" % slug) if lang == "ar" else
                   ("fr/tag/%s/index.html" % slug) if lang == "fr" else
                   ("tag/%s/index.html" % slug))
            if not (ROOT / rel).exists():
                continue
            if locs[lang] not in have:
                buckets["pages"].append((locs[lang], DATES.get(rel), alts, None))
                have.add(locs[lang])
                tag_urls += 1
    print("tags: %d live tag pages, %d URLs" % (len(tag_slugs), tag_urls))

    sm_cats = set()
    for loc, _l, _a, _p in buckets["categories"]:
        m = re.match(r"^(?:/(ar|fr))?/category/([a-z0-9-]+)/$", path_of(loc))
        if m:
            sm_cats.add(m.group(2))
    if sm_cats != set(cat_slugs):
        raise SystemExit("REFUSED: sitemap categories %s do not match the live sections %s"
                         % (sorted(sm_cats), cat_slugs))
    print("categories: %d live sections x their languages = %d URLs"
          % (len(cat_slugs), sum(1 for l, _m, _a, _p in buckets["categories"]
                                 if re.match(r"^(?:/(ar|fr))?/category/", path_of(l)))))

    # A section page is as fresh as the freshest game on it; /games/ as fresh as the whole
    # catalogue. Its own HTML changes every build, so its own file date says nothing.
    cat_date, overall = {}, max(CONTENT.values()) if CONTENT else None
    for g in catalogue["games"]:
        d = CONTENT.get(g["slug"])
        if not d:
            continue
        for c in {g.get("cat")} | set(g.get("listed_in") or []):
            if c:
                cat_date[c] = max(cat_date.get(c, ""), d)
    for i, (loc, _l, alts, poster) in enumerate(buckets["categories"]):
        m = re.match(r"^(?:/(ar|fr))?/(?:category/([a-z0-9-]+)|games)/$", path_of(loc))
        d = cat_date.get(m.group(2)) if m and m.group(2) else overall
        if d:
            buckets["categories"][i] = (loc, d, alts, poster)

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
    if added:
        print("added from the catalogue: %d games, %s" % (len(added), ", ".join(sorted(added))))


if __name__ == "__main__":
    main()
