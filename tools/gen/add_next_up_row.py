#!/usr/bin/env python3
"""Give a game page its "Next up" row, the one build_gm.py does not write.

The shell pages built by build_gm.py came out with the CSS for .b2-nx and no markup at all,
so every page built that way lost its related-games list - the-visitor lost 169 links that way
on 16 Dec 2026 and had to be repaired by hand. A batch of 269 racing games would have shipped
the same way, so the block is a step now instead of a repair.

The row is the same shape fix_nextup.py rewrites and b2.py builds: an nxhead with the category
link, then 18 cards from the same category, 12 of them visible through the CSS cutoff. Cards
come from the catalogue, so a game with no page yet cannot appear.

    python3 tools/gen/add_next_up_row.py --slug the-visitor
    python3 tools/gen/add_next_up_row.py --slug a,b,c
    python3 tools/gen/add_next_up_row.py --all          # every page that lacks one
    python3 tools/gen/add_next_up_row.py --slug x --check   # exit 1 if the page has no row

Idempotent: a page that already carries the block is left byte-for-byte alone.
"""
import argparse
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import b2  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
DIR = {"en": "game", "ar": "ar/game", "fr": "fr/game"}
PRE = {"en": "/", "ar": "/ar/", "fr": "/fr/"}
HEAD = {
    "en": '<span>Next up</span><a href="/category/%s/">More in %s</a>',
    "ar": '<span>التالي</span><a href="/ar/category/%s/">المزيد في %s</a>',
    "fr": '<span>À suivre</span><a href="/fr/category/%s/">Plus de %s</a>',
}
CARDS = 18
ICONS = ROOT / "assets" / "icons" / "v2"
ANCHOR = '<div class="article">'


def card(slug, name, label, lang):
    return ('<a href="%sgame/%s/"><img loading="eager" fetchpriority="high" '
            'src="/assets/icons/v2/%s-120.webp" alt="" width="38" height="38" decoding="async">'
            '<span><b>%s</b><i>%s</i></span></a>'
            % (PRE[lang], slug, slug, name.replace("&", "&amp;"), label))


CATS = {"Action": "action", "Sports": "sports", "Puzzle": "puzzle", "Arcade": "arcade",
        "Racing": "racing", "Shooting": "shooting", "Strategy": "strategy",
        "Two player": "two-player", "Computer": "computer-games"}


def cat_of(slug, order):
    """The catalogue is one source; a page can also exist from a SPECS patch alone."""
    me = next((g for g in order if g["slug"] == slug), None)
    if me:
        return me["cat"]
    try:
        import build_gm  # noqa: WPS433
        spec = build_gm.SPECS.get(slug)
        if spec:
            return CATS.get((spec.get("category") or [""])[0], "")
    except Exception:
        pass
    return ""


def block(slug, lang, order):
    cat = cat_of(slug, order)
    if not cat:
        return None, "not in the catalogue and not in SPECS"
    label = b2.LABEL[cat][lang]
    pool = [g for g in order
            if g["cat"] == cat and g["slug"] != slug
            and (ICONS / ("%s-120.webp" % g["slug"])).exists()]
    if len(pool) < 6:
        return None, "only %d %s games with icons to point at" % (len(pool), cat)
    picked = pool[:CARDS]
    head = HEAD[lang] % (cat, label)
    return ('<div class="b2-nxhead">%s</div><div class="b2-nx">%s</div>'
            % (head, "".join(card(g["slug"], g["name"][lang], label, lang) for g in picked))), ""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--slug", default="")
    ap.add_argument("--all", action="store_true")
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()

    order = b2.ORDER
    if a.all:
        slugs = sorted(p.name for p in (ROOT / "game").iterdir() if (p / "index.html").exists())
    elif a.slug:
        slugs = [s.strip() for s in a.slug.split(",") if s.strip()]
    else:
        print("add_next_up_row: give --slug or --all")
        return 2

    wrote, already, problems = 0, 0, []
    for slug in slugs:
        for lang in ("en", "ar", "fr"):
            p = ROOT / DIR[lang] / slug / "index.html"
            if not p.exists():
                continue
            page = p.read_text(encoding="utf-8")
            if '<div class="b2-nxhead">' in page:
                already += 1
                continue
            if a.check:
                problems.append("%s: no Next up row" % p.relative_to(ROOT))
                continue
            if ANCHOR not in page:
                problems.append("%s: no article to put the row above" % p.relative_to(ROOT))
                continue
            blk, why = block(slug, lang, order)
            if not blk:
                problems.append("%s: %s" % (p.relative_to(ROOT), why))
                continue
            i = page.find(ANCHOR)
            p.write_text(page[:i] + blk + page[i:], encoding="utf-8")
            wrote += 1

    print("add_next_up_row: %d page(s) written, %d already had one, %d problem(s)"
          % (wrote, already, len(problems)))
    for x in problems[:40]:
        print("  " + x)
    if a.check and problems:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
