#!/usr/bin/env python3
"""Put the one bottom bar on the pages that never had a site shell.

Every other page carries the five-item bar. These pages were built as standalone documents
with their own inline styles and no site header or footer, so the bar never reached them and
a reader who landed on one had no way back into the site from the page itself.

They also carry none of the site's colour variables, so the bar's own rules would fall back to
nothing and paint an invisible strip. This step writes the bar with its variables scoped to
itself, and gives the page the same bottom padding the other pages use so the bar never sits on
top of the last line of text. The bar is hidden from 700px up, exactly as it is everywhere else.

Two pages are deliberately not in the list:
  play/      the engine's full-viewport play surface: a fixed bar covers the playfield.
  play-ext/  the frame host that game pages load inside an iframe, with no site stylesheet;
             a bar there would draw a site nav inside the game frame.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]

TARGETS = ("arena/index.html", "privacy/apps/index.html", "privacy/twin-space/index.html",
           "towam-privacy/index.html", "ar/towam-privacy/index.html")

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
SECTIONS = (("home", ""), ("games", "games/"), ("computer", "computer-games/"),
            ("own", "from-box-games/"), ("search", "search/"))

# The bar's colours, scoped to the bar, plus the page padding and the wide-screen hide rule the
# rest of the site already applies.
STYLE = ('<style id="bnavFix">'
         '.bnav{--card:#FFFFFF;--line:#DDE1E8;--dim:#5A6270;--acc:#4C7A00}'
         '@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .bnav{'
         '--card:#141C31;--line:#25304A;--dim:#93A0B8;--acc:#C6F94D}}'
         ':root[data-theme="dark"] .bnav{--card:#141C31;--line:#25304A;--dim:#93A0B8;--acc:#C6F94D}'
         '.bnav{position:fixed;left:0;right:0;bottom:0;z-index:40;display:grid;'
         'grid-template-columns:repeat(5,minmax(0,1fr));background:var(--card);'
         'border-top:1px solid var(--line);padding:3px 2px calc(3px + env(safe-area-inset-bottom))}'
         '.bnav a{display:flex;flex-direction:column;align-items:center;justify-content:center;'
         'text-align:center;gap:1px;min-width:0;min-height:46px;padding:3px 4px;font-size:8.6px;'
         'line-height:1.1;letter-spacing:-.1px;color:var(--dim);text-decoration:none}'
         '[dir=rtl] .bnav a{letter-spacing:0}'
         '.bnav a.on{color:var(--acc)}'
         '.bnav svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.7;'
         'stroke-linecap:round;stroke-linejoin:round}'
         '.bnav a.on svg{stroke-width:2.5}'
         'body{padding-bottom:74px}'
         '@media (min-width:700px){.bnav{display:none}body{padding-bottom:0}}'
         '</style>')


def lang_of(rel):
    parts = rel.parts
    if parts and parts[0] in ("ar", "fr"):
        return parts[0]
    return ""


def section_of(rel):
    parts = list(rel.parts)
    if parts and parts[0] in ("ar", "fr"):
        parts = parts[1:]
    head = parts[0] if len(parts) > 1 else ""
    if head in ("arena", "games", "game", "category", "tag"):
        return "games"
    if head == "computer-games":
        return "computer"
    if head == "from-box-games":
        return "own"
    if head == "search":
        return "search"
    return ""


def bar(lang, current):
    root = "/" if not lang else "/%s/" % lang
    items = []
    for key, path in SECTIONS:
        cls = []
        if key == "own":
            cls.append("nav-own")
        if key == current:
            cls.append("on")
        attr = ' class="%s"' % " ".join(cls) if cls else ""
        items.append('<a%s href="%s%s">%s%s</a>' % (attr, root, path, IC[key], LABELS[lang][key]))
    return '<nav class="bnav" aria-label="main">\n  ' + "\n  ".join(items) + "\n</nav>"


def main() -> int:
    done = 0
    for rel_s in TARGETS:
        p = ROOT / rel_s
        rel = p.relative_to(ROOT)
        t = p.read_text(encoding="utf-8")
        if 'class="bnav"' in t:
            print("%s: already has a bar" % rel_s)
            continue
        nav = bar(lang_of(rel), section_of(rel))
        new = t.replace("</body>", nav + "\n</body>", 1)
        if 'id="bnavFix"' not in new:
            new = new.replace("</head>", STYLE + "</head>", 1)
        p.write_text(new, encoding="utf-8")
        done += 1
        print("%s: bar added (%s)" % (rel_s, lang_of(rel) or "en"))
    print("add_bottom_bar: %d pages" % done)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
