#!/usr/bin/env python3
"""Find game pages that no one can reach, and listing entries with no page behind them.

A game page can exist on disk in all three languages and still be dead weight: missing from
the catalogue, so no grid lists it; missing from the sitemap, so search never hears of it. The
reverse is worse, because a listing that links nowhere is a broken site. This checks both
directions for every language, and separates the pages that are deliberately out of the
sitemap (their own <meta name="robots"> says noindex, which make_sitemaps.py honours) from the
ones that fell out by accident.

Exit code is 0 when nothing is wrong, 1 when a real orphan exists, so it can gate a build.

  python3 tools/gen/check_orphans.py
  python3 tools/gen/check_orphans.py --quiet     # only the verdict
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = {"en": "game", "ar": "ar/game", "fr": "fr/game"}
GAME_LOC = re.compile(r'<loc>https://boxgames\.online/(?:ar/|fr/)?game/([^/]+)/</loc>')
ROBOTS = re.compile(r'<meta name="robots" content="([^"]*)"')


def pages(lang):
    d = ROOT / LANGS[lang]
    return {p.parent.name for p in d.glob("*/index.html")}


def catalogue():
    data = json.load(open(ROOT / "tools/gen/catalogue.json", encoding="utf-8"))
    recs = data if isinstance(data, list) else data["games"]
    return {r["slug"] for r in recs}


def sitemap_games():
    slugs = set()
    for f in sorted(ROOT.glob("sitemap*.xml")):
        for m in GAME_LOC.finditer(f.read_text(encoding="utf-8", errors="replace")):
            slugs.add(m.group(1))
    return slugs


def asks_noindex(slug):
    page = ROOT / "game" / slug / "index.html"
    if not page.exists():
        return False
    meta = ROBOTS.search(page.read_text(encoding="utf-8", errors="replace"))
    return bool(meta and "noindex" in meta.group(1))


def main():
    quiet = "--quiet" in sys.argv
    cat = catalogue()
    per_lang = {lang: pages(lang) for lang in LANGS}
    sm = sitemap_games()
    all_pages = set().union(*per_lang.values())

    problems = 0

    # 1. a page with no catalogue record: nothing lists it, and it is invisible everywhere
    no_record = sorted(all_pages - cat)
    if no_record:
        problems += len(no_record)
        print("NO CATALOGUE RECORD (%d): %s" % (len(no_record), ", ".join(no_record)))

    # 2. a catalogue record with no page: every listing links to a 404
    no_page = sorted(cat - all_pages)
    if no_page:
        problems += len(no_page)
        print("CATALOGUE RECORD BUT NO PAGE (%d): %s" % (len(no_page), ", ".join(no_page)))

    # 3. a page in one language but not another: a language switch that lands on nothing
    partial = sorted(s for s in all_pages
                     if any(s not in per_lang[l] for l in LANGS))
    if partial:
        problems += len(partial)
        print("MISSING IN SOME LANGUAGE (%d): %s" % (len(partial), ", ".join(partial)))

    # 4. a sitemap entry with no page: a promise to a crawler we cannot keep
    sm_dead = sorted(sm - all_pages)
    if sm_dead:
        problems += len(sm_dead)
        print("SITEMAP URL WITHOUT A PAGE (%d): %s" % (len(sm_dead), ", ".join(sm_dead)))

    # 5. an indexable page left out of the sitemap: the real orphan, and the only one that is
    #    a mistake. A noindex page is out on purpose and is reported as a count, not a problem.
    noindex = {s for s in all_pages if asks_noindex(s)}
    absent = all_pages - sm
    orphans = sorted(absent - noindex)
    if orphans:
        problems += len(orphans)
        print("INDEXABLE PAGE MISSING FROM THE SITEMAP (%d): %s" % (len(orphans), ", ".join(orphans)))

    if not quiet:
        print("pages %d (en %d, ar %d, fr %d) | catalogue %d | sitemap games %d"
              % (len(all_pages), len(per_lang["en"]), len(per_lang["ar"]), len(per_lang["fr"]),
                 len(cat), len(sm)))
        print("noindex pages deliberately outside the sitemap: %d" % len(noindex & absent))

    if problems:
        print("check_orphans: %d problem(s)" % problems)
        return 1
    print("check_orphans: no orphans, every page is reachable and every listing has a page")
    return 0


if __name__ == "__main__":
    sys.exit(main())
