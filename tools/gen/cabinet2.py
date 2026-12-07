#!/usr/bin/env python3
"""Cabinet wall, stage 2: the listing gets a count line, a chip row and a real filter.

Counts are computed from the same cards the grid is built from, in the page's own
language, so a count can never disagree with the tiles under it. The chips filter in
place (data-cat on every card); the two-player control is an attribute over the current
view, ANDed with the category, never a fifth category. Both come from the catalogue the
game pages carry: the category chip and the Players row.

No URL, page title, h1 word, article prose or sitemap entry changes.

Usage:
  python3 tools/gen/cabinet2.py [--dry]
"""
import re, sys, pathlib, html

ROOT = pathlib.Path(__file__).resolve().parents[2]
CSS_PATH = ROOT / "assets" / "cabinet-listing.css"
LINK = '<link rel="stylesheet" href="/assets/cabinet-listing.css">'

# page-level strings we author, per language
T = {
    "en": dict(all="All", two="Two-player", empty="No two-player games here. Clear the filter.",
               count="{n} games, no install, nothing to download",
               lede="Pick any tile and it starts on this page. No sign-up and no payment.",
               match="{n} games match \u201c{q}\u201d",
               label="Categories", emptycat="No games in this category."),
    "ar": dict(all="الكل", two="لاعبان", empty="لا توجد ألعاب للاعبين هنا. أزل التصفية.",
               count="{n} لعبة، بلا تثبيت وبلا تنزيل",
               lede="اختر أي بطاقة وتبدأ اللعبة هنا. بلا تسجيل وبلا دفع.",
               match="{n} لعبة تطابق \u201c{q}\u201d",
               label="الفئات", emptycat="لا توجد ألعاب في هذه الفئة."),
    "fr": dict(all="Tout", two="Deux joueurs", empty="Aucun jeu à deux joueurs ici. Retirez le filtre.",
               count="{n} jeux, sans installation, rien à télécharger",
               lede="Choisissez une vignette et le jeu démarre ici. Sans inscription et sans paiement.",
               match="{n} jeux correspondent à \u00ab {q} \u00bb",
               label="Catégories", emptycat="Aucun jeu dans cette catégorie."),
}
HOME = {"en": ROOT / "index.html", "ar": ROOT / "ar" / "index.html", "fr": ROOT / "fr" / "index.html"}
SHELF_T = {"en": dict(new="New this week", played="Most played", two="Two-player", see="See all {n} games"),
           "ar": dict(new="جديد هذا الأسبوع", played="الأكثر لعباً", two="لاعبان", see="شاهد كل الألعاب ({n})"),
           "fr": dict(new="Nouveautés", played="Les plus joués", two="Deux joueurs", see="Voir les {n} jeux")}
NEW6 = ["jewel-blocks", "super-candy-jewels", "princess-rescue-fruit-connect", "underwater", "ocean-crash", "tiny-tomb"]
CARD_BLOCK = re.compile(r'<a class="icard"[^>]*>.*?</a>', re.S)
PAGES = {"en": ROOT / "games" / "index.html",
         "ar": ROOT / "ar" / "games" / "index.html",
         "fr": ROOT / "fr" / "games" / "index.html"}

CSS = """
/* 2. the listing: count line, chip row, attribute line, empty state */
.count-line{font-size:var(--fs-label);font-weight:var(--fw-ui);color:var(--muted);margin:6px 0 0}
.chips{display:flex;flex-wrap:wrap;gap:var(--gap-chip);margin:14px 0 0}
.chip-l{font:inherit;font-size:var(--fs-card);font-weight:var(--fw-ui);padding:8px 14px;border-radius:var(--r-pill);
  border:1px solid var(--line);background:var(--surface);color:var(--text);cursor:pointer;min-height:var(--touch);
  display:inline-flex;align-items:center}
.chip-l:hover{border-color:var(--line-strong)}
.chip-l[aria-pressed="true"]{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.attrline{display:flex;flex-wrap:wrap;gap:var(--gap-chip);margin:8px 0 0}
.attr-toggle{font:inherit;font-size:var(--fs-card);font-weight:var(--fw-ui);padding:8px 14px;border-radius:var(--r-pill);
  border:1px solid var(--line);background:transparent;color:var(--text);cursor:pointer;min-height:var(--touch);
  display:inline-flex;align-items:center}
.attr-toggle[aria-pressed="true"]{background:var(--raised);border-color:var(--line-strong)}
.empty{background:var(--surface);border:1px solid var(--line);border-radius:var(--r-panel);
  padding:var(--s5);font-size:var(--fs-body);color:var(--text);margin:var(--s4) 0 0}
.igrid{margin-top:var(--s5)}
.icard[hidden]{display:none}
/* 5. home: the page title is the loudest thing again, the featured name steps down,
   and each shelf heading carries a count that matches its own tiles */
.pageh1{font-size:var(--fs-title);font-weight:var(--fw-title);line-height:1.15;letter-spacing:-.4px}
.hero h2{font-size:var(--fs-section);letter-spacing:-.3px}
.shelf{margin:0 0 var(--s6)}
.shelf-h{margin:var(--shelf-head-top) 0 var(--shelf-head-bottom)}
.shelf-h h2{font-size:var(--fs-section);font-weight:var(--fw-heading);letter-spacing:-.3px}
.shelf-count{font-size:var(--fs-label);font-weight:var(--fw-ui);color:var(--muted);margin-inline-start:6px}
.ends{margin:var(--s5) 0 var(--s6)}
.ends .pill{background:var(--accent);color:var(--accent-ink);font-weight:var(--fw-title)}
/* 7. spacing rhythm: two section gaps, one grid gap, everywhere */
h2.sec{margin:var(--s6) 0 var(--s3)}
.article h3{margin-top:var(--s5)}
.article figure,.shots-row figure{margin:var(--s5) 0}
.foot{margin-top:var(--s7)}
@media (min-width:900px){h2.sec{margin-top:var(--s7)}}
"""

CHIP = re.compile(r'<span class="chip">([^<]*)</span>')
PLAYERS = {"en": re.compile(r'Players</b>\s*<span>([^<]*)</span>'),
           "ar": re.compile(r'اللاعبون</b>\s*<span>([^<]*)</span>'),
           "fr": re.compile(r'Joueurs</b>\s*<span>([^<]*)</span>')}
TWO = ("2", "لاعبان")
CARD = re.compile(r'<a class="icard"[^>]*href="\.\./game/([^/]+)/"')


def game_page(lang, slug):
    p = ROOT / ("game" if lang == "en" else f"{lang}/game") / slug / "index.html"
    return p.read_text(encoding="utf-8") if p.exists() else ""


def catalogue(lang):
    """slug -> (category label, is_two_player) from the page's own game pages."""
    page = PAGES[lang].read_text(encoding="utf-8")
    slugs = CARD.findall(page)
    out = {}
    for s in slugs:
        h = game_page(lang, s)
        m = CHIP.search(h)
        cat = html.unescape(m.group(1)).strip() if m else ""
        p = PLAYERS[lang].search(h)
        two = bool(p and any(t in p.group(1) for t in TWO))
        out[s] = (cat, two)
    return slugs, out


def build_chips(lang, slugs, cat):
    order = []
    for s in slugs:
        c = cat[s][0]
        if c and c not in order:
            order.append(c)
    counts = {c: sum(1 for s in slugs if cat[s][0] == c) for c in order}
    order.sort(key=lambda c: -counts[c])
    t = T[lang]
    parts = ['<div class="chips" role="group" aria-label="%s">' % t["label"]]
    parts.append('<button class="chip-l" type="button" data-cat="all" aria-pressed="true">%s %d</button>'
                 % (t["all"], len(slugs)))
    for c in order:
        parts.append('<button class="chip-l" type="button" data-cat="%s" aria-pressed="false">%s %d</button>'
                     % (html.escape(c, quote=True), c, counts[c]))
    parts.append("</div>")
    return "\n".join(parts), counts


def apply(lang, dry=False):
    p = PAGES[lang]
    page = p.read_text(encoding="utf-8")
    if "cabinet-listing.css" not in page:
        page = page.replace("</head>", LINK + "\n</head>", 1)
    slugs, cat = catalogue(lang)
    two_total = sum(1 for s in slugs if cat[s][1])
    chips, counts = build_chips(lang, slugs, cat)
    t = T[lang]

    # data attributes on the cards: the grid and the counts come from one catalogue
    def tag(m):
        slug = m.group(1)
        c, two = cat.get(slug, ("", False))
        return ('<a class="icard" data-cat="%s" data-two="%s" href="../game/%s/"'
                % (html.escape(c, quote=True), "1" if two else "0", slug))
    page = re.sub(r'<a class="icard"(?: data-cat="[^"]*")?(?: data-two="[^"]*")? href="\.\./game/([^/]+)/"', tag, page)

    if 'class="chips"' in page:
        page = re.sub(r'<div class="chips"[^>]*>.*?</div>', chips, page, count=1, flags=re.S)
    if 'class="chips"' not in page:
        page = page.replace('<div class="igrid">', chips + '\n<div class="attrline">'
                            '<button class="attr-toggle" type="button" id="twoToggle" aria-pressed="false">'
                            + t["two"] + " · " + str(two_total) + '</button></div>\n'
                            '<p class="empty" id="emptyState" hidden>' + t["empty"] + '</p>\n'
                            '<div class="igrid" id="grid">', 1)
    # keep the attribute label and the empty text in step with the catalogue on every run
    page = re.sub(r'(id="twoToggle" aria-pressed="(?:true|false)">)[^<]*(</button>)',
                  lambda m: m.group(1) + t["two"] + " · " + str(two_total) + m.group(2), page, count=1)
    page = re.sub(r'(<p class="empty" id="emptyState" hidden>)[^<]*(</p>)',
                  lambda m: m.group(1) + t["empty"] + m.group(2), page, count=1)
    page = page.replace('<p class="count-line">', '<p class="count-line" id="countLine">')
    if 'class="count-line"' not in page:
        page = re.sub(r'(</h1>\n)', r'\1<p class="count-line" id="countLine">' + t["count"].format(n=len(slugs)) + "</p>\n", page, count=1)
    page = re.sub(r'<p class="lede">[^<]*</p>', '<p class="lede">' + t["lede"] + "</p>", page, count=1)
    if 'id="cabFilter"' in page:
        page = re.sub(r'<script id="cabFilter">.*?</script>', '', page, count=1, flags=re.S)
    if 'id="cabFilter"' not in page:
        js = """<script id="cabFilter">
(function(){
 var g=document.getElementById('grid'); if(!g) return;
 var cards=[].slice.call(g.querySelectorAll('.icard'));
 var chips=[].slice.call(document.querySelectorAll('.chip-l'));
 var tg=document.getElementById('twoToggle'), empty=document.getElementById('emptyState');
 var cat='all', two=false, LABEL=%s, COUNT=%s;
 function view(){return cards.filter(function(c){return cat==='all'||c.dataset.cat===cat;});}
 function apply(){
  var v=view(), shown=0;
  cards.forEach(function(c){var ok=(cat==='all'||c.dataset.cat===cat)&&(!two||c.dataset.two==='1'); c.hidden=!ok; if(ok) shown++;});
  chips.forEach(function(b){b.setAttribute('aria-pressed', String(b.dataset.cat===cat));});
  if(tg){var n=v.filter(function(c){return c.dataset.two==='1';}).length;
   tg.setAttribute('aria-pressed', String(two));
   tg.textContent=LABEL+' · '+n+(cat==='all'?'':' of '+v.length);}
  if(empty){empty.hidden=shown>0; empty.textContent=two?%s:%s;}
  var cl=document.getElementById('countLine'); if(cl){cl.textContent=COUNT.replace('{n}',shown);}
 }
 chips.forEach(function(b){b.addEventListener('click',function(){cat=b.dataset.cat; apply();});});
 if(tg){tg.addEventListener('click',function(){two=!two; apply();});}
 apply();
})();
</script>
""" % (repr(t["two"]), repr(t["count"]), repr(t["empty"]), repr(t["emptycat"]))
        page = page.replace("</body>", js + "</body>", 1)

    if not dry:
        p.write_text(page, encoding="utf-8")
    return dict(lang=lang, cards=len(slugs), two=two_total, cats=counts)


def apply_home(lang, dry=False):
    """Three named shelves of twelve, each with a count that matches its own tiles."""
    p = HOME[lang]
    page = p.read_text(encoding="utf-8")
    if "cabinet-listing.css" not in page:
        page = page.replace("</head>", LINK + "\n</head>", 1)
    if 'class="shelf"' in page:
        return dict(home=lang, skipped="already shelved")
    m = re.search(r'<div class="igrid">(.*?)</div>', page, re.S)
    if not m:
        return dict(home=lang, skipped="no grid")
    blocks = CARD_BLOCK.findall(m.group(1))
    def slug(b):
        mm = re.search(r'href="(?:\.\./)?game/([^/]+)/"', b)
        return mm.group(1) if mm else ""
    by = {slug(b): b for b in blocks}
    order = [slug(b) for b in blocks]
    new = [s for s in NEW6 if s in by]
    played = [s for s in order if s not in new][:12]
    two = [s for s in order if s in CAT2.get(lang, [])][:12]
    t = SHELF_T[lang]
    def shelf(title, slugs):
        if not slugs:
            return ""
        inner = "\n".join(by[s] for s in slugs)
        return ('<section class="shelf">\n<div class="shelf-h"><h2>%s <span class="shelf-count">%d</span></h2></div>\n'
                '<div class="igrid">\n%s\n</div>\n</section>\n' % (title, len(slugs), inner))
    out = shelf(t["new"], new) + shelf(t["played"], played) + shelf(t["two"], two)
    out += ('<p class="ends"><a class="pill" href="games/">%s</a></p>' % t["see"].format(n=len(order)))
    page = page[:m.start()] + out + page[m.end():]
    if not dry:
        p.write_text(page, encoding="utf-8")
    return dict(home=lang, new=len(new), played=len(played), two=len(two), total=len(order))


SEARCH = {"en": ROOT / "search" / "index.html", "ar": ROOT / "ar" / "search" / "index.html",
          "fr": ROOT / "fr" / "search" / "index.html"}


def apply_search(lang, dry=False):
    p = SEARCH[lang]
    page = p.read_text(encoding="utf-8")
    if "cabinet-listing.css" not in page:
        page = page.replace("</head>", LINK + "\n</head>", 1)
    if 'id="searchCount"' not in page:
        page = page.replace('<div class="igrid" id="res">',
                            '<p class="count-line" id="searchCount" hidden></p>\n<div class="igrid" id="res">', 1)
    t = T[lang]
    new = """(function(){
  var q = document.getElementById('q'), res = document.getElementById('res'),
      none = document.getElementById('none'), cnt = document.getElementById('searchCount');
  var tiles = Array.prototype.slice.call(res.querySelectorAll('.icard'));
  var MATCH = %s;
  function run(){
    var v = q.value.trim().toLowerCase(), armed = v.length >= 2, shown = 0;
    tiles.forEach(function(t){
      var hit = armed && t.getAttribute('data-name').indexOf(v) > -1;
      t.style.display = hit ? '' : 'none'; if (hit) shown++;
    });
    res.style.display = armed ? '' : 'none';
    if (cnt) { cnt.hidden = !armed; cnt.textContent = armed ? MATCH.replace('{n}', shown).replace('{q}', v) : ''; }
    if (none) { none.hidden = !(armed && shown === 0); }
  }
  var initial = new URLSearchParams(location.search).get('q') || '';
  if (initial) { q.value = initial; }
  q.addEventListener('input', run);
  run();
})();""" % repr(t["match"])
    import re as _re
    page = _re.sub(r'\(function\(\)\{\s*var q = document\.getElementById\(' + "'q'" + r'\).*?\}\)\(\);',
                   new, page, count=1, flags=_re.S)
    if not dry:
        p.write_text(page, encoding="utf-8")
    return dict(search=lang, hasCount='id="searchCount"' in page)


FUN_FIX = {"en": ("Fun", "Puzzle & Brain"), "ar": ("مرح", "ألغاز وذكاء"), "fr": ("Fun", "Réflexion")}


def migrate_fun(dry=False):
    """fruit-merge-reloaded was the only game in a category of one with no page behind it."""
    out = []
    for lang, (old, new) in FUN_FIX.items():
        d = ROOT / ("game" if lang == "en" else f"{lang}/game") / "fruit-merge-reloaded"
        p = d / "index.html"
        if not p.exists():
            continue
        s = p.read_text(encoding="utf-8")
        before = s
        s = s.replace('<span class="chip">%s</span>' % old, '<span class="chip">%s</span>' % new)
        s = s.replace('<b>Category</b><span>%s</span>' % old, '<b>Category</b><span>%s</span>' % new)
        s = s.replace('<b>الفئة</b><span>%s</span>' % old, '<b>الفئة</b><span>%s</span>' % new)
        s = s.replace('<b>Catégorie</b><span>%s</span>' % old, '<b>Catégorie</b><span>%s</span>' % new)
        if s != before and not dry:
            p.write_text(s, encoding="utf-8")
        out.append((lang, s != before))
    return dict(fun=out)


CAT2 = {}


def load_cat():
    for lang in ("en", "ar", "fr"):
        slugs, cat = catalogue(lang)
        CAT2[lang] = [s for s in slugs if cat[s][1]]
    CAT2.setdefault("en", [])


def main():
    dry = "--dry" in sys.argv
    if not dry:
        CSS_PATH.write_text(CSS.strip() + "\n", encoding="utf-8")
    for lang in ("en", "ar", "fr"):
        print(apply(lang, dry))
    print(migrate_fun(dry))
    for lang in ("en", "ar", "fr"):
        print(apply(lang, dry))
    for lang in ("en", "ar", "fr"):
        print(apply_search(lang, dry))
    load_cat()
    for lang in ("en", "ar", "fr"):
        print(apply_home(lang, dry))


if __name__ == "__main__":
    main()
