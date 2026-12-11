#!/usr/bin/env python3
"""One bottom bar: five items, on every page, in all three languages.

The bar was written in three places — the shell, add_nav_own.py and the game-page builders —
so the fourth item ("From Box Games" / "أعمالنا" / "Par Box Games") reached the game pages and
stopped there: 531 pages shipped three items inside a four-column grid, which splits the row
wrongly, and the Arabic game pages pointed that fourth item one directory too high. Two pages
also carried two current items at once.

The fifth item ("Computer games") went in on 11 December with the label collision fix at 390px,
because the keyboard-and-mouse shelf had no way into it from the bar. It is written here too: a
bar that lives only in the rendered pages is a bar the next rebuild reverts to four items.

This step owns the bar. It writes the same five items with absolute hrefs from one table, marks
exactly the item the page belongs to, and leaves the icons and the CSS fix-up alone. Running it
twice leaves the tree unchanged.

It runs last, because the theme steps re-emit the shell stylesheet and the page builders copy
the bar from a reference page.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
NAV = re.compile(r'<nav class="bnav"[^>]*>.*?</nav>', re.S)
SKIP_TOP = {"tools", "proto", "node_modules", "tmpcopy", "functions"}

IC = {
    "home": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.6 12 3.2l9 7.4"/>'
            '<path d="M5.6 9.7v11h12.8v-11"/></svg>',
    "games": '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.2" y="3.2" width="7.2" height="7.2" rx="1.6"/>'
             '<rect x="13.6" y="3.2" width="7.2" height="7.2" rx="1.6"/><rect x="3.2" y="13.6" width="7.2" '
             'height="7.2" rx="1.6"/><rect x="13.6" y="13.6" width="7.2" height="7.2" rx="1.6"/></svg>',
    "computer": '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.6" y="4.2" width="18.8" height="12" rx="2"/>'
                '<path d="M8.6 20h6.8M12 16.2V20"/></svg>',
    "own": '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2 20 7.5v9L12 20.8 4 16.5v-9z"/>'
           '<path d="M4 7.5l8 4.3 8-4.3M12 11.8v9"/></svg>',
    "search": '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.6"/>'
              '<path d="M20 20l-4.4-4.4"/></svg>',
}

LABELS = {
    "": {"home": "Home", "games": "All games", "computer": "Computer games",
         "own": "From Box Games", "search": "Search"},
    "ar": {"home": "الرئيسية", "games": "كل الألعاب", "computer": "ألعاب كمبيوتر",
           "own": "أعمالنا", "search": "بحث"},
    "fr": {"home": "Accueil", "games": "Tous les jeux", "computer": "Jeux d'ordinateur",
           "own": "Par Box Games", "search": "Recherche"},
}
# section key -> the path under the language root, in bar order
SECTIONS = (("home", ""), ("games", "games/"), ("computer", "computer-games/"),
            ("own", "from-box-games/"), ("search", "search/"))

FIX = ('<style id="bnavFix">'
       '.bnav{grid-template-columns:repeat(5,minmax(0,1fr))!important;flex-wrap:nowrap!important;'
       'padding:3px 2px calc(3px + env(safe-area-inset-bottom))!important}'
       '.bnav a,.bnav button{min-width:0!important;min-height:46px!important;padding:3px 0!important;'
       'font-size:8.6px!important;line-height:1.1!important;gap:1px!important;white-space:normal!important;'
       'text-align:center!important;padding:3px 4px!important;letter-spacing:-.1px!important}'
       '.bnav .ic,.bnav svg{font-size:9px!important;width:17px!important;height:17px!important}'
       '</style>')


def lang_of(rel):
    parts = rel.parts
    if parts and parts[0] in ("ar", "fr"):
        return parts[0]
    return ""


def section_of(rel):
    """The bar item the page belongs to. A game page marks nothing; the shelf it sits on does."""
    parts = list(rel.parts)
    if parts and parts[0] in ("ar", "fr"):
        parts = parts[1:]
    head = parts[0] if len(parts) > 1 else ""
    if head in ("game", "games-like"):
        return ""
    if head == "computer-games":
        return "computer"
    if head in ("games", "category", "tag", "arena"):
        return "games"
    if head == "from-box-games":
        return "own"
    if head == "search":
        return "search"
    if not head:
        return "home"
    return ""


def bar(lang, current):
    root = "/" if not lang else "/%s/" % lang
    labels = LABELS[lang]
    items = []
    for key, path in SECTIONS:
        cls = []
        if key == "own":
            cls.append("nav-own")
        if key == current:
            cls.append("on")
        attr = ' class="%s"' % " ".join(cls) if cls else ""
        items.append('<a%s href="%s%s">%s%s</a>' % (attr, root, path, IC[key], labels[key]))
    return '<nav class="bnav" aria-label="main">\n  ' + "\n  ".join(items) + "\n</nav>"


def main() -> int:
    pages = changed = styled = 0
    for p in sorted(ROOT.rglob("*.html")):
        rel = p.relative_to(ROOT)
        if rel.parts and rel.parts[0] in SKIP_TOP:
            continue
        t = p.read_text(encoding="utf-8", errors="ignore")
        if 'class="bnav"' not in t:
            continue
        pages += 1
        lang = lang_of(rel)
        new = NAV.sub(lambda _m: bar(lang, section_of(rel)), t, count=1)
        if 'id="bnavFix"' not in new:
            new = new.replace("</head>", FIX + "</head>", 1)
            styled += 1
        if new != t:
            p.write_text(new, encoding="utf-8")
            changed += 1
    print("fix_bnav: %d pages with a bottom bar, %d rewritten to five items, %d given the row fix"
          % (pages, changed, styled))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
