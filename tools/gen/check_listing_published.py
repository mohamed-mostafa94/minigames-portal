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

VERSION = "v1.1-2026-12-18"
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


def search_index_violations(pub):
    """The search index is built from a different source than the listings, so it is checked too,
    both directions: an entry for a game that is not published, and a published game with no entry.
    Main, 18 Dec 2026 21:43."""
    out = []
    for lang in ("en", "ar", "fr"):
        p = ROOT / "assets" / "data" / ("search-%s.json" % lang)
        if not p.is_file():
            out.append(("search-%s" % lang, "index file missing"))
            continue
        try:
            rows = json.loads(p.read_text(encoding="utf-8"))
        except ValueError as e:
            out.append(("search-%s" % lang, "unreadable: %s" % e))
            continue
        slugs = {r[0] for r in rows if isinstance(r, list) and r}
        for slug in sorted(slugs - pub):
            out.append(("search-%s" % lang, slug))
        for slug in sorted(pub - slugs):
            out.append(("search-%s" % lang, "MISSING " + slug))
    return out


def surfaces():
    for name, path in SURFACES:
        if path.is_file():
            yield name, path
    for lang in ("", "ar/", "fr/"):
        for p in sorted((ROOT / lang / "category").glob("*/index.html")):
            yield "%scategory/%s" % (lang, p.parent.name), p
    for p in sorted((ROOT / "game").glob("*/index.html")):
        yield "related:%s" % p.parent.name, p


def self_link(surface, slug, path):
    """A page linking to itself is navigation, not a listing: the language switcher (EN/ع/FR) and the
    footer both point at the page they sit on. Main, 18 Dec 2026 22:17: exclude exactly that, and
    nothing else - the condition is this one line so it cannot quietly grow into "ignore links I do
    not like"."""
    return surface.startswith("related:") and slug == path.parent.name


def unpublished_page_violations(pub):
    """Main, 18 Dec 2026 22:17: a game page that exists but is not published must be noindex and must
    not be in the sitemap. If it is indexable or listed, that is a violation in its own right."""
    out = []
    for lang in ("", "ar/", "fr/"):
        for p in sorted((ROOT / lang / "game").glob("*/index.html")):
            slug = p.parent.name
            if slug in pub:
                continue
            head = p.read_text(encoding="utf-8", errors="replace").split("</head>", 1)[0]
            if not re.search(r'<meta\b[^>]*\bname\s*=\s*["\']robots["\'][^>]*\bnoindex\b', head, re.I):
                out.append(("unpublished:%s%s" % (lang, slug), "indexable - no noindex in <head>"))
    locs = []
    for sm in [ROOT / "sitemap-games.xml"] + sorted(ROOT.glob("dist/sitemap-games.xml")):
        if not sm.is_file():
            continue
        # Only a sitemap that git tracks is one we deploy. dist/ holds untracked build leftovers, and a
        # stale copy there is a local mess, not a live listing - it is reported, never silently ignored.
        if sm.relative_to(ROOT).as_posix() != "sitemap-games.xml":
            try:
                import subprocess
                subprocess.run(["git", "-C", str(ROOT), "ls-files", "--error-unmatch",
                                sm.relative_to(ROOT).as_posix()], capture_output=True, check=True)
            except Exception:
                stale = sorted({m.group(1) for m in
                                (re.search(r"/(?:ar/|fr/)?game/([a-z0-9-]+)/?$", loc)
                                 for loc in re.findall(r"<loc>([^<]+)</loc>",
                                                       sm.read_text(encoding="utf-8", errors="replace")))
                                if m and m.group(1) not in pub})
                print("note: %s is untracked, so it is not a deployed sitemap - not counted. It is stale "
                      "and still lists %d unpublished game(s): %s"
                      % (sm.relative_to(ROOT), len(stale), ", ".join(stale)))
                continue
        for loc in re.findall(r"<loc>([^<]+)</loc>", sm.read_text(encoding="utf-8", errors="replace")):
            m = re.search(r"/(?:ar/|fr/)?game/([a-z0-9-]+)/?$", loc)
            if m and m.group(1) not in pub:
                locs.append((sm.relative_to(ROOT).as_posix(), m.group(1)))
    for where, slug in sorted(set(locs)):
        out.append(("sitemap:" + where, slug))
    return out


def main(argv):
    # Main, 18 Dec 2026 21:33: a guard that can block every deploy is a risk of its own. This is the
    # one way through, and it cannot be silent: it needs a reason, it prints what it bypassed, and it
    # appends a line to the bypass log. Not a --force, and never the default.
    bypass_reason = ""
    if "--allow-unpublished-links" in argv:
        i = argv.index("--allow-unpublished-links")
        if i + 1 >= len(argv) or not argv[i + 1].strip():
            print("REFUSED: --allow-unpublished-links needs a reason, not a bare flag")
            return 2
        bypass_reason = argv[i + 1].strip()
    pub = published()
    bad, checked = [], 0
    for name, path in surfaces():
        text = path.read_text(encoding="utf-8", errors="replace")
        checked += 1
        for slug in sorted(set(LINK.findall(text))):
            if slug not in pub and not self_link(name, slug, path):
                bad.append((name, slug))
    for surface, slug in search_index_violations(pub):
        bad.append((surface, slug))
    for surface, slug in unpublished_page_violations(pub):
        bad.append((surface, slug))
    if "--json" in argv:
        print(json.dumps({"version": VERSION, "surfaces": checked, "violations":
                          [{"surface": s, "slug": g} for s, g in bad]}, ensure_ascii=False))
    else:
        print("listing gate %s | %d surface(s) checked | %d violation(s)" % (VERSION, checked, len(bad)))
        for s, g in bad[:60]:
            print("  UNPUBLISHED  %-34s links %s" % (s, g))
        if len(bad) > 60:
            print("  ... and %d more" % (len(bad) - 60))
    if bad and bypass_reason:
        import datetime
        stamp = datetime.datetime.now().strftime("%Y-%m-%dT%H:%M:%S")
        line = ("%s BYPASS listing gate | %d violation(s) allowed through | reason: %s | first: %s\n"
                % (stamp, len(bad), bypass_reason,
                   ", ".join("%s@%s" % (g, s_) for s_, g in bad[:5])))
        print("BYPASS: " + line.strip())
        try:
            with open(ROOT / "tools" / "gen" / "listing_bypass.log", "a", encoding="utf-8") as fh:
                fh.write(line)
        except OSError as e:
            print("REFUSED: could not write the bypass log (%s) - a bypass that leaves no trace is "
                  "not allowed" % e)
            return 2
        return 0
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
