#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""check_listing_published.py — no listing surface may link a game that is not published.

Main, 18 Dec 2026 21:20: /games/ listed 675 links = 651 published + 24 in `available` status, and all
24 are noindex. The site was sending visitors and crawlers into pages it tells search engines to
ignore: wasted crawl budget, and a thin page nobody asked for.

One check, every surface: /games/, every category page, and the related-games blocks inside game
pages, in all three languages. The published set comes from registry.json, the same set the sitemap
uses. Exit 1 names the slug and the surface; a listing that links an unpublished game fails the build.

    python3 tools/gen/check_listing_published.py [--json]
"""
import json, pathlib, re, sys

VERSION = "v1.0-2026-12-18"
ROOT = pathlib.Path(__file__).resolve().parents[2]
LINK = re.compile(r'href="(?:https://boxgames\.online)?/(?:ar/|fr/)?game/([a-z0-9-]+)/"')
SURFACES = [("games", ROOT / "games" / "index.html"),
            ("ar/games", ROOT / "ar" / "games" / "index.html"),
            ("fr/games", ROOT / "fr" / "games" / "index.html")]


def published():
    reg = ROOT / "registry.json"
    if not reg.exists():
        raise SystemExit("REFUSED: registry.json is missing, so the published set cannot be read")
    games = json.loads(reg.read_text(encoding="utf-8")).get("games", [])
    return {g["slug"] for g in games if g.get("status") == "published"}


def surfaces():
    for name, path in SURFACES:
        if path.is_file():
            yield name, path
    for lang in ("", "ar/", "fr/"):
        for p in sorted((ROOT / lang / "category").glob("*/index.html")):
            yield "%scategory/%s" % (lang, p.parent.name), p
    for p in sorted((ROOT / "game").glob("*/index.html")):
        yield "related:%s" % p.parent.name, p


def main(argv):
    pub = published()
    bad, checked = [], 0
    for name, path in surfaces():
        text = path.read_text(encoding="utf-8", errors="replace")
        checked += 1
        for slug in sorted(set(LINK.findall(text))):
            if slug not in pub:
                bad.append((name, slug))
    if "--json" in argv:
        print(json.dumps({"version": VERSION, "surfaces": checked, "violations":
                          [{"surface": s, "slug": g} for s, g in bad]}, ensure_ascii=False))
    else:
        print("listing gate %s | %d surface(s) checked | %d violation(s)" % (VERSION, checked, len(bad)))
        for s, g in bad[:60]:
            print("  UNPUBLISHED  %-34s links %s" % (s, g))
        if len(bad) > 60:
            print("  ... and %d more" % (len(bad) - 60))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
