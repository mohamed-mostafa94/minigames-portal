#!/usr/bin/env python3
"""A hold is a decision: prove the tree still honours it.

Main, 18 Dec 2026. noindex_hold.json has carried the written decision for every held game since
15 Dec, but nothing checked that the rest of the tree agreed with it. A registry rebuilt from the
tree alone promoted 33 held games to `published` in one push, and the next build would have taken
them out of noindex and into the sitemap - a decision silently reversed by a generator.

This gate reads the decision and checks the three places it has to hold:

  registry.json   a held slug is never `published`
  the pages       every page that exists carries robots noindex
  every sitemap   the slug is absent (sitemap.xml is an index; the games live in sitemap-games.xml)

Run it after any build, and in push.sh before the push.

    python3 tools/gen/holds_respected.py            # exit 1 on a violation
    python3 tools/gen/holds_respected.py --json
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
HOLD = ROOT / "tools" / "gen" / "noindex_hold.json"
REG = ROOT / "registry.json"
SITEMAPS = ("sitemap.xml", "sitemap-games.xml", "sitemap-categories.xml", "sitemap-pages.xml")
ROBOTS = re.compile(r'<meta name="robots" content="([^"]*)"')
LANGS = ("game", "ar/game", "fr/game")


def load(path, default):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return default


def main(argv):
    doc = load(HOLD, {})
    held = set(doc.get("held") or {}) | set(doc.get("content_holds") or {})
    reg = load(REG, {"games": []})
    status = {g["slug"]: g.get("status") for g in reg.get("games", [])}
    sitemap = "".join((ROOT / n).read_text(encoding="utf-8")
                      for n in SITEMAPS if (ROOT / n).exists())

    published, indexable, in_sitemap, checked_pages = [], [], [], 0
    for slug in sorted(held):
        if status.get(slug) == "published":
            published.append(slug)
        for lang in LANGS:
            page = ROOT / lang / slug / "index.html"
            if not page.exists():
                continue
            checked_pages += 1
            m = ROBOTS.search(page.read_text(encoding="utf-8"))
            content = (m.group(1) if m else "").lower()
            if "noindex" not in content:
                indexable.append("%s/%s (robots: %s)" % (lang, slug, content or "none"))
        for lang in ("", "ar/", "fr/"):
            if ("/%sgame/%s/" % (lang, slug)) in sitemap:
                in_sitemap.append("%sgame/%s/" % (lang, slug))
                break

    if "--json" in argv:
        print(json.dumps({"held": len(held), "pages_checked": checked_pages,
                          "published": published, "indexable": indexable,
                          "in_sitemap": in_sitemap}, ensure_ascii=False))
    else:
        print("holds: %d held, %d pages checked" % (len(held), checked_pages))
        for name, rows in (("marked published in the registry", published),
                           ("page is not noindex", indexable),
                           ("listed in sitemap.xml", in_sitemap)):
            if rows:
                print("HOLD VIOLATION - %s: %d" % (name, len(rows)))
                for r in rows[:15]:
                    print("  " + r)
    return 1 if (published or indexable or in_sitemap) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
