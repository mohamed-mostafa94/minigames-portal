#!/usr/bin/env python3
"""Put every game that has a page into every listing that should show it.

add_games.py did this for the old icard shape and stopped matching when the grids moved
to b2-c, so two published games (table-tennis-rivals, grim-spell) had a live page, a
sitemap entry and no card anywhere: reachable from search engines only.

The full set is the English listing grid (games/index.html), which is the page whose job
is to hold every game. This script adds any game that grid carries to the other listings
and to the three search indexes, and adds a named slug everywhere. A page that already
links the slug is left alone, so a rerun changes nothing.

    python3 tools/gen/add_listing_cards.py               # sync every listing to the grid
    python3 tools/gen/add_listing_cards.py grim-spell    # one named slug everywhere
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools" / "gen"))
from build_gm import SPECS  # noqa: E402
from fix_unpublished_cards import clean_listings, eligible  # noqa: E402

LANGS = {"": "en", "ar": "ar", "fr": "fr"}
CATS = {"Action": "action", "Sports": "sports", "Puzzle": "puzzle", "Arcade": "arcade",
        "Racing": "racing", "Shooting": "shooting", "Strategy": "strategy",
        "Two player": "two-player", "Computer": "computer-games"}

_raw = json.loads((ROOT / "tools" / "gen" / "catalogue.json").read_text(encoding="utf-8"))
CAT = {g["slug"]: g for g in (_raw if isinstance(_raw, list) else _raw["games"])}


def name(slug, lang):
    n = (CAT.get(slug, {}).get("name") or {}).get(lang)
    if n:
        return n
    return SPECS[slug]["title"] if slug in SPECS else slug.replace("-", " ").title()


def cat_of(slug):
    if slug in CAT and CAT[slug].get("listed_in"):
        return CAT[slug]["listed_in"][0]
    if slug in SPECS:
        c = SPECS[slug]["category"][0]
        return CATS.get(c, c.lower())
    return None


def icon_ver(slug):
    best = None
    for f in (ROOT / "assets" / "icons").glob("%s-240.v*.*" % slug):
        m = re.search(r"\.v(\d+)\.(?:png|webp)$", f.name)
        if m and (best is None or int(m.group(1)) > best):
            best = int(m.group(1))
    if best is None:
        raise SystemExit("no icon file on disk for %s: run tools/gen/new_game_tiles.py" % slug)
    return "v%d" % best


def icon_base(slug, lang):
    """The artwork the tile should carry: an Arabic wordmark for the Arabic pages when the
    game has one, the Latin artwork otherwise. A game whose logo is a wordmark reads as the
    wrong language on the other pages' tiles, and the two exports sit side by side on disk."""
    if lang == "ar" and list((ROOT / "assets" / "icons").glob("%s-ar-240.v*.*" % slug)):
        return slug + "-ar"
    return slug


def v2_icon(slug, lang):
    """The tile art under assets/icons/v2/, which is where the batches put it.

    Two layouts live on disk: the old versioned one (icons/<slug>-240.v3.png) and the v2
    folder the new patches write (icons/v2/<slug>-240.webp, sometimes with a -v3 suffix).
    The card has to point at the file that exists, so this returns the exact basename or
    None."""
    d = ROOT / "assets" / "icons" / "v2"
    b = icon_base(slug, lang)
    if not d.is_dir():
        return None
    best = None
    for f in d.glob("%s-240*.webp" % b):
        m = re.search(r"-(\d+)(?:-v(\d+))?\.webp$", f.name)
        if not m:
            continue
        ver = int(m.group(2) or 0)
        if best is None or ver > best[0]:
            best = (ver, f.name)
    if best is None:
        return None
    return best[1][:-len("-240" + best[1].split("-240", 1)[1])] or None


def card(slug, lang, prefix, ver):
    b = icon_base(slug, lang)
    base = v2_icon(slug, lang)
    if base:
        stem = base + "-240" + ("" if base.endswith("-240") else "")
        return ('<a class="b2-c" href="%sgame/%s/"><span class="b2-art">'
                '<img loading="lazy" fetchpriority="low" src="/assets/icons/v2/%s.webp" '
                'srcset="/assets/icons/v2/%s-120%s.webp 120w, /assets/icons/v2/%s.webp 240w" '
                'sizes="(min-width:760px) 9vw, 30vw" alt="%s" width="240" height="240" '
                'decoding="async"></span><span class="b2-nm">%s</span></a>'
                % (prefix, slug, stem,
                   base, stem.split("-240", 1)[1] if "-240" in stem else "",
                   stem, name(slug, lang), name(slug, lang)))
    ver = icon_ver(b)
    return ('<a class="b2-c" href="%sgame/%s/"><span class="b2-art">'
            '<img loading="lazy" fetchpriority="low" src="/assets/icons/%s-240.%s.png" '
            'srcset="/assets/icons/%s-120.%s.webp 120w, /assets/icons/%s-240.%s.png 240w" '
            'sizes="(min-width:760px) 9vw, 30vw" alt="%s" width="240" height="240" '
            'decoding="async"></span><span class="b2-nm">%s</span></a>'
            % (prefix, slug, b, ver, b, ver, b, ver, name(slug, lang), name(slug, lang)))


def grid_span(s, anchor):
    """The span of the grid that holds `anchor`, or None when this page does not have that anchor.

    20 Dec 2026: this used to be `s.index(anchor)`, so one page whose markup had moved took the
    whole run down with a bare ValueError that named neither the page nor the anchor. A page we
    cannot place a card in is now reported and skipped; the other pages still get their cards.
    """
    at = s.find(anchor)
    if at < 0:
        return None
    open_at = s.rindex("<div", 0, at)
    depth, i = 0, open_at
    while True:
        nxt_o = s.find("<div", i + 1)
        nxt_c = s.find("</div>", i + 1)
        if nxt_c < 0:
            return None
        if 0 <= nxt_o < nxt_c:
            depth += 1
            i = nxt_o
        else:
            if depth == 0:
                return open_at, nxt_c
            depth -= 1
            i = nxt_c


def targets(slug):
    cat = cat_of(slug)
    out = []
    for pre, lang in LANGS.items():
        p = (pre + "/" if pre else "")
        out.append((p + "index.html", lang, "/" + p, '<div class="b2-g">'))
        out.append((p + "games/index.html", lang, "/" + p, 'id="b2g"'))
        if cat:
            out.append((p + "category/%s/index.html" % cat, lang, "/" + p, 'id="b2g"'))
    return out


def grid_slugs():
    # Main, 16 Dec 2026: the list came from /games/index.html alone, so a game the catalogue
    # holds but that page has not linked yet (a brand-new one) was never given a card anywhere
    # and the section count stayed behind. The catalogue is the source; the page is a projection.
    out = [g["slug"] for g in CAT.values() if g.get("listed_in") and eligible(g["slug"])]
    page = (ROOT / "games/index.html").read_text(encoding="utf-8")
    out += [slug for slug in re.findall(r'href="/game/([a-z0-9-]+)/"', page) if eligible(slug)]
    return list(dict.fromkeys(out))


def main(argv):
    cards, links, removed = clean_listings()
    print(f"unpublished removed: {cards} cards, {links} text links, {len(removed)} slugs")
    want = argv or grid_slugs()
    added = 0
    for slug in want:
        if not any(eligible(slug, pre) for pre in LANGS):
            print(f"{slug}: not eligible for listing; no cards added")
            continue
        # a slug whose art is only in assets/icons/v2/ needs no old-layout version
        ver = "v2" if v2_icon(slug, "en") else icon_ver(slug)
        touched = []
        for path, lang, prefix, anchor in targets(slug):
            if not eligible(slug, "" if lang == "en" else lang):
                continue
            p = ROOT / path
            if not p.exists():
                print("   %-34s MISSING PAGE" % path)
                continue
            s = p.read_text(encoding="utf-8")
            # a card can be written root-relative or relative on the ar/fr pages; both mean the
            # card is already there, and only checking the first form added it a second time.
            if ('%sgame/%s/"' % (prefix, slug)) in s or ('"%sgame/%s/"' % (prefix.lstrip('/'), slug)) in s:
                continue
            span = grid_span(s, anchor)
            if not span:
                print("   %-34s SKIPPED: anchor not found: %s" % (path, anchor[:70]))
                continue
            a, b = span
            p.write_text(s[:b] + card(slug, lang, prefix, ver) + s[b:], encoding="utf-8")
            touched.append(path)
        for lang in ("en", "ar", "fr"):
            if not eligible(slug, "" if lang == "en" else lang):
                continue
            jp = ROOT / "assets" / "data" / ("search-%s.json" % lang)
            data = json.loads(jp.read_text(encoding="utf-8"))
            if any(row[0] == slug for row in data):
                continue
            data.append([slug, name(slug, lang), 0, ver])
            jp.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
            touched.append("search-" + lang)
        if touched:
            added += 1
            print("%-24s %s" % (slug, ", ".join(touched)))
    print("slugs changed: %d" % added)


if __name__ == "__main__":
    main(sys.argv[1:])
