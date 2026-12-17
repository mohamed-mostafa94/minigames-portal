#!/usr/bin/env python3
"""The drawer shows short category labels, not the SEO page titles.

The drawer took its label from the category page's own title, so it read "Free action games to play in
your browser" eight times over. The long title stays where it earns its keep (the category page H1, the
page title and the meta); the drawer and any nav list get one or two words. Counts are plain small
numbers, not pills. Order: the close X at the top, then the categories, then From Box Games last; the
Back row is gone because the X already closes the drawer.

Rewrites the block on every page that carries it, so an older drawer is corrected rather than skipped.
"""
import re, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = {"": ("Categories", "From Box Games", "Close"),
         "ar": ("الفئات", "أعمالنا", "إغلاق"),
         "fr": ("Catégories", "Nos créations", "Fermer")}
SHORT = {
    "": {"action": "Action", "arcade": "Arcade", "puzzle": "Puzzle", "sports": "Sports",
         "racing": "Racing", "shooting": "Shooting", "strategy": "Strategy", "two-player": "Two player"},
    "ar": {"action": "أكشن", "arcade": "أركيد", "puzzle": "ألغاز", "sports": "رياضة",
           "racing": "سباقات", "shooting": "رماية", "strategy": "استراتيجية", "two-player": "لاعبان"},
    "fr": {"action": "Action", "arcade": "Arcade", "puzzle": "Puzzle", "sports": "Sport",
           "racing": "Course", "shooting": "Tir", "strategy": "Stratégie", "two-player": "Deux joueurs"},
}
CATS = ("action", "arcade", "puzzle", "sports", "racing", "shooting", "strategy", "two-player")
CARD = re.compile(r'<a\b[^>]*class="[^"]*\bb2-c\b[^"]*"[^>]*href="[^"]*/game/([a-z0-9-]+)/"'
                  r'|<a\b[^>]*href="[^"]*/game/([a-z0-9-]+)/"[^>]*class="[^"]*\bb2-c\b[^"]*"')
SPAN_CSS_OLD = ('.dw-list a span{margin-inline-start:auto;font-weight:700;font-size:12.5px;'
                'color:var(--dim);background:rgba(127,127,127,.14);border-radius:999px;padding:2px 9px}')
SPAN_CSS_NEW = ('.dw-list a span{margin-inline-start:auto;font-weight:600;font-size:12.5px;'
                'color:var(--dim);background:none;border-radius:0;padding:0}')
DW_RE = re.compile(r'<aside class="dw" id="navDrawer".*?</aside>', re.S)


def counts(lang):
    base = ROOT / lang
    out = []
    for c in CATS:
        p = base / "category" / c / "index.html"
        if not p.exists():
            continue
        h = p.read_text(encoding="utf-8", errors="ignore")
        # Cards only. Counting every /game/ link on the page counted the "More in" rail and the
        # prose links too, so the drawer said Arcade 205 against the 202 cards the page renders,
        # and Puzzle 227 against 225 (Main, 17 Dec 2026: two numbers for one thing on one page).
        # Same rule as category_counts.py: the grid is the count.
        n = len({(m.group(1) or m.group(2)) for m in CARD.finditer(h)})
        out.append((c, SHORT[lang][c], n))
    return out


def drawer(lang):
    cats_l, own_l, close_l = LANGS[lang]
    pre = "/" + lang + "/" if lang else "/"
    items = "".join('<a href="%scategory/%s/">%s<span>%d</span></a>' % (pre, c, name, n)
                    for c, name, n in counts(lang))
    return ('<aside class="dw" id="navDrawer" role="dialog" aria-modal="true" aria-label="%s" hidden>'
            '<div class="dw-h"><span>%s</span><button class="dw-x" type="button" aria-label="%s">&times;</button></div>'
            '<nav class="dw-list">%s<a class="dw-own" href="%sfrom-box-games/">%s</a></nav></aside>'
            ) % (cats_l, cats_l, close_l, items, pre, own_l)


def main():
    done = 0
    for lang in LANGS:
        base = ROOT / lang if lang else ROOT
        dw = drawer(lang)
        for p in base.rglob("*.html"):
            rel = p.relative_to(base)
            if rel.parts and rel.parts[0] in {"tools", "proto", "node_modules", "ar", "fr"}:
                continue
            t = p.read_text(encoding="utf-8", errors="ignore")
            if 'id="navDrawer"' not in t:
                continue
            new = DW_RE.sub(lambda m: dw, t, count=1)
            new = new.replace(SPAN_CSS_OLD, SPAN_CSS_NEW)
            if new != t:
                p.write_text(new, encoding="utf-8")
                done += 1
    print("fix_drawer_labels: %d pages rewritten" % done)


if __name__ == "__main__":
    main()
