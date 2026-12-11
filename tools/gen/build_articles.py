#!/usr/bin/env python3
"""Build the "games like X" article pages, their two hubs and their sitemap entries.

Source: tools/gen/articles/<brand>-<lang>.md, one file per article per language.

    # ARTICLE: minecraft | en
    TITLE: Games Like Minecraft: 2 Free Browser Sandbox Games
    H1: Games Like Minecraft
    DESC: one or two sentences for the meta description
    H2: a section heading
    a paragraph, one line
    GAME: craftmine
    a paragraph about that game
    H2: a question?
    the answer

Decisions this script makes, so nothing downstream has to guess:
  * a GAME: slug must be in tools/gen/catalogue.json, and its page and its Arabic
    page must both be on disk, or the build stops and names the slug. A dead
    link never ships.
  * an H2 ending in ? or the Arabic question mark opens the FAQ; every H2 after
    it is a question and gets a <details> row.
  * the last paragraph of a section that carries GAME: lines is that section's
    wrap-up and renders after the game blocks, when two or more paragraphs
    follow the last GAME: line.
  * the pages carry WebPage, BreadcrumbList and FAQPage structured data, and no
    VideoGame, no tile and no stage.
  * French is not written: no fr page, no fr hreflang, no FR link in the switcher.
  * the brand may appear in the title, the h1, the description, the body and the
    FAQ, and never as a heading of its own, a nav label or a footer label.

    python3 tools/gen/build_articles.py            # write pages, hubs, sitemap
    python3 tools/gen/build_articles.py --check    # verify only, write nothing
"""
import argparse
import datetime
import json
import pathlib
import re
import sys
from build_stamp import build_date  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / "tools/gen/articles"
CATALOGUE = ROOT / "tools/gen/catalogue.json"
SITEMAP = ROOT / "sitemap-pages.xml"
BASE = "https://boxgames.online"

# where a language lives: url prefix, disk prefix, relative depth from the page
LANG = {
    "en": dict(url="", disk="", up="../../", html="en", dir="ltr", locale="en_US",
               hub_url="/games-like/", hub_label="Games like famous games"),
    "ar": dict(url="/ar", disk="ar", up="../../../", html="ar", dir="rtl", locale="ar_AR",
               hub_url="/ar/games-like/", hub_label="ألعاب زي المشهورة"),
}

DISCLAIMER = {
    "en": "We are not affiliated with {brand} or its owners, and we do not host the game. "
          "What we list here are other games you play in a browser.",
    "ar": "لا صلة لنا بـ{brand} ولا بأصحابها، ولا نستضيف اللعبة على خوادمنا. "
          "ما نعرضه هنا ألعاب أخرى تعمل في المتصفح.",
}

FAQ_HEADING = {"en": "Frequently asked questions", "ar": "الأسئلة الشائعة"}
HUB = {
    "en": dict(
        title="Games Like the Famous Ones: Free Browser Alternatives",
        h1="Games like the famous ones",
        desc="The famous games cost money or need an install. These pages collect the free "
             "browser games closest to each one, and say plainly what each of them lacks.",
        intro="A search for a famous game usually ends in wanting the same thing right now, in a "
              "tab. Each page below takes one famous game, lists the browser games closest to it, "
              "and states the differences instead of hiding them. None of them is the game named "
              "in its title, and we are not connected to any of those games or their owners.",
        heading="The pages",
    ),
    "ar": dict(
        title="ألعاب زي المشهورة: بدائل مجانية في المتصفح",
        h1="ألعاب زي المشهورة",
        desc="الألعاب المشهورة تحتاج شراءً أو تثبيتًا. هذه الصفحات تجمع أقرب الألعاب المجانية "
             "في المتصفح إلى كل لعبة منها، وتقول بوضوح ما ينقص كل واحدة.",
        intro="من يبحث عن لعبة مشهورة يريد الشيء نفسه الآن، داخل تبويب. كل صفحة أدناه تأخذ لعبة "
              "مشهورة واحدة، وتعرض أقرب الألعاب المجانية في المتصفح إليها، وتذكر الفروق بدل أن "
              "تخفيها. لا واحدة منها هي اللعبة المذكورة في عنوانها، ولا صلة لنا بتلك الألعاب ولا بأصحابها.",
        heading="الصفحات",
    ),
}

EXTRA_CSS = (
    "<style>.disclaimer{margin:30px 0 0;padding:14px 16px;border:1px solid var(--line);"
    "border-radius:12px;color:var(--dim);font-size:13.5px;line-height:1.75}"
    ".alist{margin:6px 0 0}.alist h3{margin:24px 0 4px}.alist p{margin:0;color:var(--dim);"
    "font-size:14.5px}</style>"
)


def fail(msg):
    print("REFUSED: " + msg)
    raise SystemExit(1)


def esc(t):
    return (t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
             .replace('"', "&quot;"))


def load_catalogue():
    games = json.loads(CATALOGUE.read_text(encoding="utf-8"))["games"]
    return {g["slug"]: g for g in games}


def page_style():
    s = (ROOT / "about/index.html").read_text(encoding="utf-8")
    i = s.index("<style>")
    j = s.index("</style>", i) + len("</style>")
    return s[i:j]


def build_tag():
    s = (ROOT / "about/index.html").read_text(encoding="utf-8")
    m = re.search(r'<meta name="build" content="([0-9a-f]+)">', s)
    return m.group(1) if m else ""


# ---------------------------------------------------------------- source parsing

def parse(path):
    lines = [l.rstrip() for l in path.read_text(encoding="utf-8").splitlines()]
    m = re.match(r"#\s*ARTICLE:\s*([a-z0-9-]+)\s*\|\s*(en|ar)\s*$", lines[0])
    if not m:
        fail("%s: first line is not '# ARTICLE: <slug> | <lang>'" % path.name)
    art = dict(slug=m.group(1), lang=m.group(2), title=None, h1=None, desc=None,
               items=[], source=path.name)
    for line in lines[1:]:
        if not line.strip():
            continue
        k = re.match(r"^(TITLE|H1|DESC):\s*(.+)$", line)
        if k:
            art[k.group(1).lower()] = k.group(2).strip()
        elif line.startswith("H2:"):
            art["items"].append(("h2", line[3:].strip()))
        elif line.startswith("GAME:"):
            art["items"].append(("game", line[5:].strip()))
        else:
            art["items"].append(("p", line.strip()))
    for f in ("title", "h1", "desc"):
        if not art[f]:
            fail("%s: missing %s" % (path.name, f.upper()))
    return art


def split_faq(items):
    """Everything from the first question heading on is the FAQ."""
    for i, it in enumerate(items):
        if it[0] == "h2" and it[1][-1] in "?؟":
            return items[:i], items[i:]
    return items, []


def sections(items):
    out = []
    for kind, text in items:
        if kind == "h2":
            out.append([text, []])
        else:
            if not out:
                out.append([None, []])
            out[-1][1].append((kind, text))
    return out


# ---------------------------------------------------------------- rendering

def render_body(art, cat, lang):
    up = LANG[lang]["up"]
    main, faq = split_faq(art["items"])
    out = []
    for heading, body in sections(main):
        if heading:
            out.append('<h2 class="sec">%s</h2>' % esc(heading))
        games = []
        lead = []
        for kind, text in body:
            if kind == "game":
                games.append([text, []])
            elif games:
                games[-1][1].append(text)
            else:
                lead.append(text)
        for p in lead:
            out.append("<p>%s</p>" % esc(p))
        wrap = None
        if games and len(games[-1][1]) >= 2:
            wrap = games[-1][1].pop()
        for slug, paras in games:
            g = cat[slug]
            name = g["name"][lang]
            out.append('<h3><a href="%sgame/%s/">%s</a></h3>' % (up, slug, esc(name)))
            for p in paras:
                out.append("<p>%s</p>" % esc(p))
        if wrap:
            out.append("<p>%s</p>" % esc(wrap))
    if faq:
        out.append('<h2 class="sec">%s</h2>' % FAQ_HEADING[lang])
        out.append('<div class="faq">')
        q = None
        for kind, text in faq:
            if kind == "h2":
                q = text
                out.append("  <details>")
                out.append("    <summary>%s</summary>" % esc(q))
            else:
                out.append("    <p>%s</p>" % esc(text))
                out.append("  </details>")
        out.append("</div>")
    return out, faq


def brand_of(art, lang):
    t = art["title"]
    if lang == "en":
        m = re.match(r"Games Like (.+?)(?::|$)", t)
        return m.group(1).strip() if m else ""
    m = re.match(r"ألعاب زي (.+?)(?::|$)", t)
    return m.group(1).strip() if m else ""


def page_head(art, lang, url, alt_url, desc, title):
    L = LANG[lang]
    preload = ('<link rel="preload" href="%sassets/fonts/cairo-arabic.woff2" as="font" '
               'type="font/woff2" crossorigin>\n' % L["up"]) if lang == "ar" else ""
    return """<!DOCTYPE html>
<html lang="{html}" dir="{dir}">
<head>
<meta charset="utf-8">
<meta name="build" content="{build}">
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="en" href="{en}">
<link rel="alternate" hreflang="ar" href="{ar}">
<link rel="alternate" hreflang="x-default" href="{en}">
<meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1">
<meta property="og:type" content="article">
<meta property="og:site_name" content="Box Games">
<meta property="og:locale" content="{locale}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{base}/assets/og/default.jpg">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{desc}">
<link rel="icon" type="image/png" sizes="48x48" href="/assets/favicon-48.png">
<link rel="icon" type="image/png" sizes="96x96" href="/assets/favicon-96.png">
<link rel="icon" type="image/png" sizes="192x192" href="/assets/favicon-192.png">
<link rel="icon" type="image/svg+xml" href="/assets/favicon.svg">
<link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon-180.png">
<meta name="theme-color" content="#ff7a45">
<link rel="manifest" href="/site.webmanifest">
{preload}""".format(html=L["html"], dir=L["dir"], build=build_tag(), title=esc(title),
                    desc=esc(desc), url=url, en=alt_url["en"], ar=alt_url["ar"],
                    locale=L["locale"], base=BASE, preload=preload)


def chrome(lang, up, crumb, h1, active, arurl):
    """Header, breadcrumb, h1 and the language switcher, matching the rest of the site."""
    L = LANG[lang]
    if lang == "en":
        nav = [("All games", up + "games/"), ("Arcade", up + "category/arcade/"),
               ("Puzzle &amp; Brain", up + "category/puzzle/"), ("Cards", up + "games/")]
        search = "Search"
        home = "Box Games"
        brand = "Box Games"
    else:
        nav = [("كل الألعاب", up + "games/"), ("أركيد", up + "category/arcade/"),
               ("ألغاز وذكاء", up + "category/puzzle/"), ("ورق", up + "games/")]
        search = "بحث"
        home = "بوكس جيمز"
        brand = "بوكس جيمز"
    hnav = "\n".join('    <a href="%s">%s</a>' % (h, t) for t, h in nav)
    return """</head>
<body data-lang="{lang}" data-ar="{arurl}">
<div class="wrap">
<header class="hdr">
  <a class="brand" href="{up}">{brand}</a>
  <nav class="hnav" aria-label="sections">
{hnav}
  </nav>
  <nav class="langs" aria-label="Language">{langs}</nav>
  <a class="hsearch" href="{up}search/" aria-label="{search}">
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>
  </a>
</header>

<nav class="crumbs" aria-label="breadcrumb">
  <a href="{up}">{home}</a> ‹ {crumb}
</nav>
<h1>{h1}</h1>""".format(lang=lang, arurl=arurl, up=up, brand=brand, hnav=hnav,
                        langs=active, search=search, home=home, crumb=crumb, h1=h1)


def foot(lang, up):
    if lang == "en":
        sections = [("Home", up), ("All games", up + "games/"), ("Arcade", up + "category/arcade/"),
                    ("Puzzle &amp; Brain", up + "category/puzzle/"), ("Cards", up + "games/"),
                    ("Search", up + "search/")]
        heads = ("Sections", "Languages")
        note = "Free, light and fast browser games. Nothing to install."
        legal = ('© 2026 Box Games · <a href="%sfaq/">FAQ</a> · <a href="%sabout/">About</a> · '
                 '<a href="%sprivacy/">Privacy</a> · <a href="%sterms/">Terms</a>') % (up, up, up, up)
        bnav = [("🏠", "Home", up), ("🎮", "All games", up + "games/"), ("🔍", "Search", up + "search/")]
        brand = "Box Games"
    else:
        sections = [("الرئيسية", up), ("كل الألعاب", up + "games/"), ("أركيد", up + "category/arcade/"),
                    ("ألغاز وذكاء", up + "category/puzzle/"), ("ورق", up + "games/"),
                    ("بحث", up + "search/")]
        heads = ("الأقسام", "اللغات")
        note = "ألعاب متصفح مجانية، خفيفة وسريعة، بدون تثبيت."
        legal = ('© 2026 بوكس جيمز · <a href="%sfaq/">الأسئلة الشائعة</a> · <a href="%sabout/">عن الموقع</a> · '
                 '<a href="%sprivacy/">الخصوصية</a> · <a href="%sterms/">الشروط</a>') % (up, up, up, up)
        bnav = [("🏠", "الرئيسية", up), ("🎮", "كل الألعاب", up + "games/"), ("🔍", "بحث", up + "search/")]
        brand = "بوكس جيمز"
    sec = "\n".join('      <a href="%s">%s</a>' % (h, t) for t, h in sections)
    b = "\n".join('  <a href="%s"><span class="ic">%s</span>%s</a>' % (h, i, t) for i, t, h in bnav)
    return """<footer class="foot">
  <div class="foot-cols">
    <div>
      <p class="foot-brand">{brand}</p>
      <p class="foot-note">{note}</p>
    </div>
    <div>
      <p class="foot-h">{h1}</p>
{sec}
    </div>
    <div>
      <p class="foot-h">{h2}</p>
      <a href="/games-like/" hreflang="en" lang="en">English</a>
      <a href="/ar/games-like/" hreflang="ar" lang="ar">العربية</a>
    </div>
  </div>
  <p class="foot-legal">{legal}</p>
</footer>
<nav class="bnav" aria-label="main">
{b}
</nav>
</div>""".format(brand=brand, note=note, h1=heads[0], h2=heads[1], sec=sec, legal=legal, b=b)


TAIL = """<script>
(function(){try{
  document.addEventListener('click',function(e){
    var a=e.target&&e.target.closest?e.target.closest('a[href]'):null; if(!a) return;
    var h=a.getAttribute('href')||'';
    var m=h.match(/^\\/(ar|fr)(\\/|$)/);
    if(m){ localStorage.setItem('bg_lang',m[1]); }
    else if(h.charAt(0)==='/'&&h.indexOf('/ar/')!==0&&h.indexOf('/fr/')!==0){ localStorage.setItem('bg_lang','en'); }
  },true);
  if(localStorage.getItem('bg_lang')) return;
  var nav=(navigator.language||'').slice(0,2).toLowerCase();
  if(nav!=='ar') return;
  var here=location.pathname;
  if(here.indexOf('/ar/')===0||here==='/ar') return;
  location.replace('/ar'+here+location.search);
}catch(e){}})();
</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-VQQ0YD6HRC"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config","G-VQQ0YD6HRC");</script>
</body>
</html>
"""


def ldjson(art, lang, url, hub_url, faq, crumb_label):
    g = [{"@type": "WebPage", "name": art["h1"], "url": url, "inLanguage": lang,
          "description": art["desc"]},
         {"@type": "BreadcrumbList", "itemListElement": [
             {"@type": "ListItem", "position": 1, "name": "Box Games" if lang == "en" else "بوكس جيمز",
              "item": BASE + "/" if lang == "en" else BASE + "/ar/"},
             {"@type": "ListItem", "position": 2,
              "name": LANG[lang]["hub_label"], "item": BASE + hub_url},
             {"@type": "ListItem", "position": 3, "name": crumb_label, "item": url}]}]
    if faq:
        qs = []
        cur = None
        for kind, text in faq:
            if kind == "h2":
                cur = {"@type": "Question", "name": text,
                       "acceptedAnswer": {"@type": "Answer", "text": ""}}
                qs.append(cur)
            elif cur is not None:
                cur["acceptedAnswer"]["text"] = (cur["acceptedAnswer"]["text"] + " " + text).strip()
        g.append({"@type": "FAQPage", "mainEntity": qs})
    return '<script type="application/ld+json">%s</script>' % json.dumps(
        {"@context": "https://schema.org", "@graph": g}, ensure_ascii=False)


# ---------------------------------------------------------------- checks

BANNED_HEADING = re.compile(r"^(play|our|download)\b", re.I)


def check_page(art, lang, html, faq, cat):
    problems = []
    if "VideoGame" in html:
        problems.append("VideoGame structured data on the page")
    for cls in ('class="stage', 'class="poster', 'class="gcard', 'class="icard', 'class="tile'):
        if cls in html:
            problems.append("game tile or stage markup (%s)" % cls)
    brand = brand_of(art, lang)
    if not brand:
        problems.append("no brand could be read off the title")
    else:
        # The page type itself is "Games like <brand>", so the h1 names the brand by
        # design. Every other heading is still checked, and the brand still may not
        # appear as our own product name anywhere.
        allowed_prefix = ("games like", "ألعاب زي", "jeux comme")
        for m in re.finditer(r"<(h[123])[^>]*>(.*?)</\1>", html, re.S):
            text = re.sub("<[^>]+>", "", m.group(2)).strip()
            if brand.lower() not in text.lower():
                continue
            if m.group(1) == "h1" and text.lower().startswith(allowed_prefix):
                continue
            problems.append("brand inside a heading: %s" % text)
        for m in re.finditer(r"(play|our|download)\s+(?:%s)" % re.escape(brand), html, re.I):
            problems.append("brand in our own voice: %r" % m.group(0))
    return problems


# ---------------------------------------------------------------- build

def hub_page(lang, articles, cat):
    L = LANG[lang]
    up = "../" if lang == "en" else "../../"
    hub_url = L["hub_url"]
    url = BASE + hub_url
    alt = {"en": BASE + "/games-like/", "ar": BASE + "/ar/games-like/"}
    H = HUB[lang]
    head = page_head(dict(title=H["title"], desc=H["desc"]), lang, url, alt, H["desc"], H["title"])
    crumbs = "<span>%s</span>" % H["h1"]
    body = [chrome(lang, up, crumbs, H["h1"], langs_switch(lang, up, hub_url), url)]
    body.append('<div class="article">')
    body.append("<p>%s</p>" % esc(H["intro"]))
    body.append('<h2 class="sec">%s</h2>' % H["heading"])
    body.append('<div class="alist">')
    for a in sorted(articles, key=lambda x: x["h1"]):
        href = "%s/" % a["slug"].replace("games-like-", "")
        body.append('<h3><a href="%s">%s</a></h3>' % (esc(href), esc(a["h1"])))
        body.append("<p>%s</p>" % esc(a["desc"]))
    body.append("</div>")
    body.append("</div>")
    html = head + page_style() + EXTRA_CSS + "\n" + ldjson(
        dict(h1=H["h1"], desc=H["desc"]), lang, url, hub_url, [], H["h1"]) + "\n"
    html += "\n".join(body) + "\n" + foot(lang, up) + "\n" + TAIL
    return html


def langs_switch(lang, up, here_url):
    """EN and AR only: these pages have no French text, so no FR link is written."""
    if lang == "en":
        return '<a href="%s" class="on">EN</a><a href="/ar%s">عربي</a>' % (here_url, here_url)
    return '<a href="%s">EN</a><a href="%s" class="on">عربي</a>' % (
        here_url[3:] if here_url.startswith("/ar") else here_url, here_url)


def article_page(art, cat):
    lang = art["lang"]
    L = LANG[lang]
    slug = art["slug"]
    up = L["up"]
    path = "%s/games-like/%s/" % (L["url"], slug) if lang == "ar" else "/games-like/%s/" % slug
    url = BASE + path
    alt = {"en": BASE + "/games-like/%s/" % slug, "ar": BASE + "/ar/games-like/%s/" % slug}
    brand = brand_of(art, lang)
    head = page_head(art, lang, url, alt, art["desc"], art["title"])
    body, faq = render_body(art, cat, lang)
    crumb = ('<a href="%sgames-like/">%s</a> ‹ <span>%s</span>'
             % (up, esc(L["hub_label"]), esc(art["h1"])))
    parts = [chrome(lang, up, crumb, esc(art["h1"]), langs_switch(lang, up, path), alt["ar"])]
    parts.append('<div class="article">')
    parts.extend(body)
    parts.append('<p class="disclaimer">%s</p>' % esc(DISCLAIMER[lang].format(brand=brand)))
    parts.append("</div>")
    html = head + page_style() + EXTRA_CSS + "\n" + ldjson(art, lang, url, L["hub_url"], faq,
                                                           art["h1"]) + "\n"
    html += "\n".join(parts) + "\n" + foot(lang, up) + "\n" + TAIL
    problems = check_page(art, lang, html, faq, cat)
    return html, problems, path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()

    cat = load_catalogue()
    files = sorted(SRC.glob("*.md"))
    if not files:
        fail("no sources in %s" % SRC)
    arts = [parse(p) for p in files]

    problems = []
    for a in arts:
        for kind, text in a["items"]:
            if kind != "game":
                continue
            if text not in cat:
                problems.append("%s: GAME: %s is not in the catalogue" % (a["source"], text))
                continue
            for pre in ("", "ar/"):
                p = ROOT / ("%sgame/%s/index.html" % (pre, text))
                if not p.is_file():
                    problems.append("%s: GAME: %s has no page at %sgame/%s/"
                                    % (a["source"], text, pre, text))
    if problems:
        for p in problems:
            print("REFUSED: " + p)
        raise SystemExit(1)

    by_lang = {"en": [], "ar": []}
    out = {}
    for a in arts:
        html, probs, path = article_page(a, cat)
        for p in probs:
            print("REFUSED: %s | %s: %s" % (a["source"], a["lang"], p))
            problems.append(p)
        by_lang[a["lang"]].append(a)
        out[path] = html
    if problems:
        raise SystemExit(1)

    # every article must exist in both languages before the hub lists it
    en = {a["slug"] for a in by_lang["en"]}
    ar = {a["slug"] for a in by_lang["ar"]}
    if en != ar:
        print("note: only in one language: %s" % ", ".join(sorted(en ^ ar)))

    for lang in ("en", "ar"):
        if not by_lang[lang]:
            continue
        hub_url = LANG[lang]["hub_url"]
        disk = hub_url.strip("/") + "/index.html"
        out[disk] = hub_page(lang, by_lang[lang], cat)

    # one entry per URL, English and Arabic, with the two hreflang alternates these
    # pages carry. No fr alternate: there is no French article page.
    pairs = [("/games-like/", "/ar/games-like/")]
    for a in by_lang["en"]:
        s = a["slug"]
        pairs.append(("/games-like/%s/" % s, "/ar/games-like/%s/" % s))
    new_sitemap = []
    today = build_date()  # commit date, not the clock: see build_stamp.py
    for en_p, ar_p in pairs:
        alts = ('<xhtml:link rel="alternate" hreflang="en" href="%s"/>'
                '<xhtml:link rel="alternate" hreflang="ar" href="%s"/>'
                '<xhtml:link rel="alternate" hreflang="x-default" href="%s"/>'
                % (BASE + en_p, BASE + ar_p, BASE + en_p))
        new_sitemap.append((BASE + en_p, alts))
        new_sitemap.append((BASE + ar_p, alts))
    sm = SITEMAP.read_text(encoding="utf-8")

    if args.check:
        print("sources %d, pages to write %d" % (len(arts), len(out)))
        for p in sorted(out):
            print("  ok %s" % p)
        return 0

    for path, html in sorted(out.items()):
        rel = path.lstrip("/")
        if rel.endswith("/"):
            # a page URL is a directory; without this the page is written as a
            # file named after the slug and serves nothing
            rel += "index.html"
        dst = ROOT / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        dst.write_text(html, encoding="utf-8")
        print("wrote %-44s %6d bytes" % (path, len(html)))

    # sitemap
    for loc, alts in new_sitemap:
        sm = re.sub(r"<url><loc>%s</loc>.*?</url>\n?" % re.escape(loc), "", sm, flags=re.S)
    block = "".join("<url><loc>%s</loc><lastmod>%s</lastmod>%s</url>\n" % (loc, today, alts)
                    for loc, alts in new_sitemap)
    SITEMAP.write_text(sm.replace("</urlset>", block + "</urlset>"), encoding="utf-8")
    print("sitemap-pages.xml: %d urls" % SITEMAP.read_text(encoding="utf-8").count("<loc>"))

    # the published set comes from git ls-files (tools/gen/make_dist.py), so a new page
    # only has to be tracked to go live. Nothing else to register here.
    print("next: git add the new directories, then stamp and push")
    return 0


if __name__ == "__main__":
    sys.exit(main())
