#!/usr/bin/env python3
"""Build a page for a pack row: the provider's own title, their own poster, their own embed.

The pack rows carry a slug, a category, an embed URL and a title. There is no prose in them and we do
not invent any, so a pack page is the shell every game page has (stage, player, title, rating, next up,
footer) with the article and the FAQ left out rather than filled with words nobody wrote. The poster is
the provider's own cover art, already downloaded to assets/shots/<slug>-1-v1.webp.

Usage:
  python3 tools/gen/build_pack_pages.py crazy-knife [more slugs...]
"""
import json, re, sys, pathlib
from urllib.parse import quote

from category_display import category_label
from embed_url import tagged
from retire_games import records as retirement_records

ROOT = pathlib.Path(__file__).resolve().parents[2]
SHELL = {"en": ROOT / "game" / "1941-frozen-front" / "index.html",
         "ar": ROOT / "ar" / "game" / "1941-frozen-front" / "index.html",
         "fr": ROOT / "fr" / "game" / "1941-frozen-front" / "index.html"}
OUT = {"en": "game", "ar": "ar/game", "fr": "fr/game"}
CAT_LABEL = {"action": "Action", "arcade": "Arcade", "puzzle": "Puzzle", "sports": "Sports",
             "racing": "Racing", "shooting": "Shooting", "strategy": "Strategy",
             "two-player": "Two Player"}
CAT_LABEL_AR = {"action": "أكشن", "arcade": "أركيد", "puzzle": "ألغاز", "sports": "رياضة",
                "racing": "سباقات", "shooting": "رماية", "strategy": "استراتيجية",
                "two-player": "لاعبان"}
CAT_LABEL_FR = {"action": "Action", "arcade": "Arcade", "puzzle": "Puzzle", "sports": "Sport",
                "racing": "Course", "shooting": "Tir", "strategy": "Stratégie",
                "two-player": "Deux joueurs"}


# Per-language description built from this page's own title when the row carries no prose.
SOCIAL_DESC = {"en": "Play %s online for free, no download.",
               "ar": "العب %s أونلاين مجانًا وبدون تحميل.",
               "fr": "Jouez à %s en ligne gratuitement, sans téléchargement."}


def rows():
    """Every pack row we hold, keyed by slug, from tools/gen/pack_rows.json.

    Slugs in tools/gen/removed_slugs.json are excluded: those games were taken down
    because nobody ever saw them run, and a rebuild must not bring them back.
    """
    allrows = json.loads((ROOT / "tools" / "gen" / "pack_rows.json").read_text(encoding="utf-8"))
    gone = retirement_records()
    return {k: v for k, v in allrows.items() if k not in gone}


def strip(html, pattern):
    return re.sub(pattern, "", html, count=1, flags=re.S)


def drop_block(html, cls):
    """Remove one whole <div class="cls"> element, counting nested divs.

    The patterns this replaces used .*?</div>, which stops at the FIRST inner </div>: the
    donor's article (9.8 kB, titled after its own game) survived the strip and shipped under
    the new game's name. Balanced counting is the only way to remove the whole element.
    """
    m = re.search(r'<div class="%s">' % cls, html)
    if not m:
        return html, 0
    depth = 0
    for d in re.finditer(r'<div\b|</div>', html[m.start():]):
        depth += -1 if d.group(0) == '</div>' else 1
        if depth == 0:
            end = m.start() + d.end()
            return html[:m.start()] + html[end:], 1
    return html, 0


def repair_shell(s, slug, lang):
    """The strips above can swallow the shell's main close and footer opening.

    drop_block() and the rail strips work on the shell text, and on the current shell the
    removal reaches past </main> and the <footer class="foot"> opening while leaving the
    footer's later children in place. A page without them renders the footer inside main and
    loses the footer element entirely, so both are restored here, from markers that survive.
    """
    if "</main>" not in s:
        for cand in ('<div class="foot-theme"', '<div class="b2-fx"', '<div class="foot-cols"'):
            i = s.find(cand)
            if i > 0:
                return s[:i] + '</main>\n<footer class="foot">\n' + s[i:]
        raise SystemExit("%s/%s: no footer anchor, cannot restore </main>" % (slug, lang))
    if "<footer" not in s:
        i = s.find("</main>") + len("</main>")
        return s[:i] + '\n<footer class="foot">\n' + s[i:]
    return s


def build(row, lang):
    if row["slug"] in retirement_records():
        raise SystemExit(f"RETIRED: will not build {row['slug']}")
    slug = row["slug"]
    title = (row.get("title_i18n") or {}).get(lang) or row["title"]
    w, h = int(row["w"]), int(row["h"])
    shell = SHELL[lang].read_text(encoding="utf-8")
    s = shell
    # drop the donor's facts and instructions: we did not check this game's players or controls
    for lab in ("Players", "Controls", "Joueurs", "Commandes", "اللاعبون", "التحكّم", "التحكم"):
        s = re.sub(r'<div><b>%s</b><span>[^<]*</span></div>' % lab, '', s)
    # the donor's Controls box goes whatever follows it: the old strip only fired when the box sat
    # directly above b2-nxhead, so on the rest of the shells it stayed and the page carried two
    # Controls boxes - the donor's claim and the game's own.
    while True:
        s, n = drop_block(s, "b2-ctl")
        if not n:
            break
    # Main, 16 Dec 2026: the page must carry its own Controls box and Platform line. They used to
    # be added by hand on every page because the generator wrote an empty box and no Platform row.
    # Both come from the row now, and a row without them stops the build instead of shipping a
    # page whose Controls line is the donor's.
    controls = row.get("controls")
    platform = row.get("platform")
    if not controls or not platform or lang not in controls or lang not in platform:
        raise SystemExit(
            "PACK ROW %s has no controls/platform for %s: add row['controls'] and "
            "row['platform'] (one entry per language) - the page may not ship an empty Controls "
            "box or a missing Platform line" % (slug, lang))
    h2 = {"en": "Controls", "ar": "التحكّم", "fr": "Commandes"}[lang]
    rows = "".join('<div class="ctrl"><span>%s</span><span>%s</span></div>' % (e, t)
                   for e, t in controls[lang])
    ctlbox = '<div class="b2-ctl"><h2>%s</h2>%s</div>' % (h2, rows)
    plat_label = {"en": "Platform", "ar": "الجهاز", "fr": "Plateforme"}[lang]
    facts = '<div class="b2-facts"><div><b>%s</b><span>%s</span></div></div>' % (
        plat_label, platform[lang])
    if '<div class="article"' in s:
        s = s.replace('<div class="article"', ctlbox + facts + '\n<div class="article"', 1)
    else:
        raise SystemExit("PACK ROW %s: no article to hang the Controls box above" % slug)
    s = strip(s, r'<a class="b2-bk"[^>]*>.*?</a>')
    # drop the prose we do not have
    s = strip(s, r'<p class="b2-glede">.*?</p>')
    for cls in ("article", "faq"):
        # the shell carries the writer block twice on 22 pages, so one pass is not enough
        while True:
            s, n = drop_block(s, cls)
            if not n:
                break
    # stage shape and poster
    s = s.replace("stage-land", "stage-land" if w >= h else "stage-port")
    # the embed frame carries the game's declared size in data-gw/data-gh, and the page's own
    # script sets --gar from it at runtime: left at the shell's 480x320 it overrode the geometry
    # written below, so a portrait game still got a landscape stage.
    s = re.sub(r'data-gw="\d+" data-gh="\d+"', 'data-gw="%d" data-gh="%d"' % (w, h), s)
    s = re.sub(r'width=&quot;\d+&quot; height=&quot;\d+&quot;',
               'width=&quot;%d&quot; height=&quot;%d&quot;' % (w, h), s)
    s = re.sub(r'--gar:\d+/\d+;--garr:[\d.]+;--garp:[\d.]+;--gpos:\d+/\d+;--gposr:[\d.]+',
               "--gar:%d/%d;--garr:%.5f;--garp:%.5f;--gpos:%d/%d;--gposr:%.5f"
               % (w, h, h / w, w / h, w, h, h / w), s, count=1)
    s = s.replace("assets/shots/1941-frozen-front-1-v1.webp", "assets/shots/%s-1-v1.webp" % slug)
    s = re.sub(r'(<img class="poster-bg"[^>]*?)width="\d+" height="\d+"', r'\1width="%d" height="%d"' % (w, h), s, count=1)
    s = s.replace('alt="1941 Frozen Front"', 'alt="%s"' % title)
    s = s.replace('title="1941 Frozen Front"', 'title="%s"' % title)
    s = s.replace("1941 Frozen Front", title)
    # the breadcrumb and the spec table still named the SHELL's category (Shooting/Arcade), so one
    # page said Shooting, Arcade and Racing at once, and "More in Shooting" listed the wrong games
    lab_crumb = category_label(lang, row["cat"])
    s = re.sub(r'(<nav class="crumbs".*?/category/)[a-z-]+(/[^"]*">)[^<]*(</a>)',
               lambda m: m.group(1) + row["cat"] + m.group(2) + lab_crumb + m.group(3), s, count=1, flags=re.S)
    for rowlab in ("Genre", "الفئة", "Catégorie", "Category"):
        s = re.sub(r'(<th scope="row"[^>]*>%s</th><td[^>]*>)(.*?)(</td>)' % re.escape(rowlab),
                   lambda m: m.group(1) + lab_crumb + m.group(3), s, count=1)
    # the Screen cell was the SHELL's own value, so every page built from it said Landscape
    # whatever the game does; the game's declared size is the ratio the stage renders at.
    scr = {"en": ("Landscape", "Portrait"), "ar": ("أفقي", "عمودي"),
           "fr": ("Paysage", "Portrait")}[lang][0 if w >= h else 1]
    for rowlab in ("Screen", "الشاشة", "Écran"):
        s = re.sub(r'(<th scope="row"[^>]*>%s</th><td[^>]*>)(.*?)(</td>)' % re.escape(rowlab),
                   lambda m: m.group(1) + scr + m.group(3), s, count=1)
    # and the stage's baked ratio constants stayed at the shell's own 1.50000, so a portrait
    # game got a landscape frame with the poster cropped inside it
    ratio = "%.5f" % (w / h)
    s = re.sub(r'(\* )1\.50000(\)\))', lambda m: m.group(1) + ratio + m.group(2), s)
    s = re.sub(r'(aspect-ratio:var\(--gar,)1\.50000(\))', lambda m: m.group(1) + ratio + m.group(2), s)
    s = re.sub(r'(More in|المزيد في|Plus de)\s*[A-Za-z\u0600-\u06FF]+',
               lambda m: m.group(1) + " " + lab_crumb, s)
    # the related cards were the SHELL's neighbours: a Racing page listed 8 Shooting games.
    # Keep only the cards whose own label is this game's category.
    m_nx = re.search(r'<div class="b2-nx">(.*?)</div>', s, re.S)
    if m_nx:
        cards = re.findall(r'<a href="[^"]*">.*?</a>', m_nx.group(1), re.S)
        keep = [c for c in cards if re.search(r'<i>\s*%s\s*</i>' % re.escape(lab_crumb), c)]
        if keep:
            s = s[:m_nx.start(1)] + "".join(keep) + s[m_nx.end(1):]
        else:
            # no neighbour from this category exists on the shell: drop the whole rail rather
            # than print "More in Racing" over a list of Shooting games
            s = re.sub(r'<div class="b2-nxhead">.*?</div>\s*<div class="b2-nx">.*?</div>\s*</div>',
                       "", s, count=1, flags=re.S)
            s = re.sub(r'<div class="b2-nxhead">.*?</div>\s*<div class="b2-nx">.*?</div>',
                       "", s, count=1, flags=re.S)
    # the poster logo still pointed at the SHELL's icon version (<slug>-240.v15.webp), which no
    # new game has: the page shipped a 404 and the poster showed no logo at all. Point it at the
    # newest icon that actually exists for this slug, and make og:image an absolute URL of the
    # poster instead of the game's title with a declared 1200x630 behind nothing.
    icons = sorted(ROOT.glob("assets/icons/v2/%s-240.webp" % slug)) or \
            sorted(ROOT.glob("assets/icons/%s-240.*" % slug))
    if icons:
        s = re.sub(r'(class="poster-logo"[^>]*?)src="[^"]*"',
                   lambda m: '%ssrc="/%s"' % (m.group(1), icons[-1].relative_to(ROOT).as_posix()), s)
    poster = sorted(ROOT.glob("assets/shots/%s-1-v1.webp" % slug))
    if poster:
        from PIL import Image as _Img
        pw, ph = _Img.open(poster[-1]).size
        abs_poster = "https://boxgames.online/" + poster[-1].relative_to(ROOT).as_posix()
        for prop in ("og:image", "twitter:image"):
            s = re.sub(r'(<meta (?:property|name)="%s" content=")[^"]*(")' % re.escape(prop),
                       lambda m: m.group(1) + abs_poster + m.group(2), s)
        s = re.sub(r'(<meta property="og:image:width" content=")\d+(")', lambda m: m.group(1)+str(pw)+m.group(2), s)
        s = re.sub(r'(<meta property="og:image:height" content=")\d+(")', lambda m: m.group(1)+str(ph)+m.group(2), s)
    # the publisher row names the provider that serves this game, not the shell's own
    PUB = {"play.gamepix.com": "GamePix", "html5.gamemonetize.co": "GameMonetize",
           "html5.gamemonetize.games": "GameMonetize", "boxgames.online": "Box Games"}
    # Main, 16 Dec 2026: the row carries the embed URL; the host field can be missing, and when
    # it was, the publisher fell back to whatever the shell said. Read the host from the embed
    # itself so the row names the provider that actually serves the game.
    _host = (row.get("host") or "").replace("https://", "").replace("http://", "").rstrip("/")
    if not _host:
        from urllib.parse import urlparse
        _host = urlparse(row.get("u") or "").netloc
    pub = PUB.get(_host)
    if pub:
        s = re.sub(r'(<th scope="row"[^>]*>(?:Publisher|Éditeur|الناشر)</th><td[^>]*>)(.*?)(</td>)',
                   lambda mm: mm.group(1) + pub + mm.group(3), s)

    # the share links carry the donor's headline encoded in text=; the new page must not
    from urllib.parse import quote as _q
    # the share URLs write the parameter as &amp;text=, so a lookbehind on [?&]text= never
    # matched them and every share still posted the DONOR's title ("1941 Frozen Front online").
    s = re.sub(r'([?&](?:amp;)?text=)[^"&]*', lambda m: m.group(1) + _q(title, safe=""), s)
    # embed
    embed = row["u"]
    new_src = "../../play-ext/?u=%s&t=%s&w=%d&h=%d&l=%s&nr=1" % (quote(tagged(embed), safe=""), quote(title, safe=""), w, h, lang)
    s = re.sub(r'data-src="[^"]*play-ext[^"]*"', 'data-src="%s"' % new_src, s, count=1)
    # title, meta, canonical
    label = category_label(lang, row["cat"])
    s = re.sub(r"<title>.*?</title>", "<title>%s</title>" % title.replace("&", "&amp;"), s, count=1, flags=re.S)
    # The pattern stops before the tag's own closing ">", so the replacement must not add a
    # second one: a doubled ">" ends the head early and every following <link> lands in the
    # body, which renders as a stray ">" glyph at the top of the page.
    s = re.sub(r'<meta name="description" content="[^"]*"(?=>)',
               '<meta name="description" content="%s"' % title.replace('"', "&quot;"), s, count=1)
    # Social copy is never inherited from the shell. Until 17 Dec this block rewrote only some
    # fields and left og:title as "1941 Frozen Front: a snowy hex battlefield and a Tiger tank"
    # on eight GameMonetize pages, and the shell's own og:description on fourteen more: the
    # first thing Google and Facebook showed about each page named another game. Every social
    # field is now written from this row's own title, and the build refuses when there is no
    # title to write. Owner's rule (17 Dec): take the og from the page, never a default.
    title = (title or "").strip()
    if not title:
        raise SystemExit("PACK ROW %s [%s]: no title, refusing to inherit the shell's social copy" % (slug, lang))
    social_desc = (row.get("desc_i18n") or {}).get(lang) or row.get("desc") or SOCIAL_DESC[lang] % title
    for prop, value in (("og:title", title), ("twitter:title", title),
                        ("og:description", social_desc), ("twitter:description", social_desc),
                        ("og:image:alt", title), ("twitter:image:alt", title)):
        s = re.sub(r'(<meta (?:property|name)="%s" content=")[^"]*(")' % re.escape(prop),
                   lambda m, v=value: m.group(1) + v.replace('"', "&quot;") + m.group(2), s)
    # a donor sentence that survives any of the rewrites above is a build failure, not a warning
    DONOR_MARKERS = ("1941", "Frozen Front", "المتجمدة", "snowy hex", "Tiger tank", "hex battlefield")
    for prop in ("og:title", "og:description", "twitter:title", "twitter:description"):
        found = re.search(r'<meta (?:property|name)="%s" content="([^"]*)"' % re.escape(prop), s)
        if found and any(marker in found.group(1) for marker in DONOR_MARKERS):
            raise SystemExit("PACK ROW %s [%s]: %s still carries the donor: %r"
                             % (slug, lang, prop, found.group(1)[:80]))
    s = re.sub(r'<h1[^>]*>.*?</h1>', '<h1>%s</h1>' % title, s, count=1, flags=re.S)
    s = re.sub(r'<div class="b2-k">.*?</div>', '<div class="b2-k">%s</div>' % label, s, count=1, flags=re.S)
    s = re.sub(r'<span class="chip">.*?</span>', '<span class="chip">%s</span>' % label, s, count=1, flags=re.S)
    s = s.replace('data-g="1941-frozen-front"', 'data-g="%s"' % slug)
    # every remaining donor path, and the graph fields that named the donor
    s = s.replace("1941-frozen-front", slug)
    # The donor's category is its own. The breadcrumb and the facts row must name this
    # row's category instead, in this page's language, or the crumb contradicts the chip.
    lab = category_label(lang, row["cat"])
    s = re.sub(r'<div><b>([^<]*)</b><span>Shooting</span></div>',
               lambda m: '<div><b>%s</b><span>%s</span></div>' % (m.group(1), lab), s)

    def _fix_ld(m):
        blk = m.group(1)
        blk = blk.replace('"name": "Shooting"', '"name": %s' % json.dumps(lab, ensure_ascii=False))
        blk = re.sub(r'(https://boxgames\.online(?:/[a-z]{2})?/category/)shooting/',
                     lambda mm: mm.group(1) + row["cat"] + '/', blk)
        return '<script type="application/ld+json">%s</script>' % blk
    s = re.sub(r'<script type="application/ld\+json">(.*?)</script>', _fix_ld, s, flags=re.S)
    s = re.sub(r'"alternateName":\s*\[[^\]]*\],?', '', s, count=1)
    # the FAQ node describes questions the page no longer carries: drop it, and name the game in the graph
    def fix_graph(mm):
        try:
            d = json.loads(mm.group(1))
        except Exception:
            return mm.group(0)
        g = [n for n in d.get("@graph", []) if n.get("@type") != "FAQPage"]
        DESC = {"en": "Play %s online for free, no download.",
                "ar": "العب %s أونلاين مجانًا وبدون تحميل.",
                "fr": "Jouez à %s en ligne gratuitement, sans téléchargement."}
        for n in g:
            if n.get("@type") == "VideoGame":
                n["name"] = title
                # the graph still described the donor: its war, its genre, its pitch
                n["description"] = DESC[lang] % title
                n["genre"] = lab
                n["url"] = "https://boxgames.online" + ("/" if lang == "en" else "/" + lang) + "/game/" + slug + "/"
        d["@graph"] = g
        return '<script type="application/ld+json">' + json.dumps(d, ensure_ascii=False) + "</script>"
    s = re.sub(r'<script type="application/ld\+json">(.*?)</script>', fix_graph, s, count=1, flags=re.S)
    if lang != "en":
        # the page sits one directory deeper under /ar/ and /fr/, so every relative path gains a level
        s = s.replace("../../", "../../../")
    dest = ROOT / OUT[lang] / slug / "index.html"
    dest.parent.mkdir(parents=True, exist_ok=True)
    s = repair_shell(s, slug, lang)

    dest.write_text(s, encoding="utf-8")
    return dest


def main():
    R = rows()
    made = []
    for slug in sys.argv[1:]:
        row = R.get(slug)
        if not row:
            print("no row for", slug); continue
        for lang in ("en", "ar", "fr"):
            made.append(build(row, lang))
    for p in made:
        print("built", p.relative_to(ROOT))


if __name__ == "__main__":
    main()
