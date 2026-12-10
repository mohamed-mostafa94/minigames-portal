#!/usr/bin/env python3
"""Arrow Maze's download page: /download/arrowmiz/ in three languages.

Its own page type, not a copy of the game page: head and chrome come from the page template, the
body is the writer's download copy. No stage, no player, no rating block, no related rail. The
canonical points at the download page itself and the only game-page reference is one plain link.
"""
import html
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

ROOT = pathlib.Path(__file__).resolve().parents[2]
COPY = pathlib.Path("/downloads/arrowmiz-download-copy-4b8e12da-fc525670.md")
PLAY = "https://play.google.com/store/apps/details?id=com.techtopapp.arrowmaze"
SLUG = "arrowmiz"
NAME = {"en": "Arrow Maze 2026", "ar": "أروميز 2026", "fr": "Labyrinthe des flèches 2026"}
TITLE_LBL = {"en": "Title", "ar": "العنوان", "fr": "Titre"}
DESC_LBL = {"en": "Meta description", "ar": "وصف الصفحة", "fr": "Méta description"}


def blocks():
    raw = COPY.read_text(encoding="utf-8")
    out = {}
    for lang, head in (("ar", "## AR"), ("en", "## EN"), ("fr", "## FR")):
        start = raw.index(head)
        nxt = min([raw.index(h, start + 1) for h in ("## AR", "## EN", "## FR") if raw.find(h, start + 1) > 0] or [len(raw)])
        out[lang] = raw[start:nxt]
    return out


def field(block, label):
    m = re.search(r"\*\*%s\s*[:：]\*\*\s*(.+)" % re.escape(label), block)
    return m.group(1).strip() if m else ""


def sections(block):
    parts = re.split(r"\n###\s*", block)
    return [p.strip() for p in parts[1:]]


def paragraphs(text):
    out = []
    for chunk in re.split(r"\n\s*\n", text.strip()):
        chunk = " ".join(chunk.split())
        if not chunk or chunk.startswith("**Canonical"):
            continue
        chunk = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", chunk)
        chunk = re.sub(r"(https?://[^\s<]+)", r'<a href="\1">\1</a>', chunk)
        out.append("<p>%s</p>" % chunk)
    return out


def esc(t):
    """Light escape: the apostrophe in a French title belongs in the title, not as &#x27;."""
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def build(lang):
    blk = blocks()[lang]
    title = field(blk, TITLE_LBL[lang])
    desc = field(blk, DESC_LBL[lang])
    secs = sections(blk)
    intro, what, install, back, faq = secs[0], secs[1], secs[2], secs[3], secs[4]

    body = ["<h1>%s</h1>" % esc(title)]
    # the copy's opening section carries its own heading; it is a section, not a lede
    intro_head, _, intro_rest = intro.partition("\n")
    body.append('<h2 class="sec">%s</h2>' % " ".join(intro_head.split()))
    body += paragraphs(intro_rest)
    # section headings: keep the writer's own heading line for each section
    for s in (what, install, back):
        head, _, rest = s.partition("\n")
        body.append('<h2 class="sec">%s</h2>' % " ".join(head.split()))
        body += paragraphs(rest)
    details = []
    for chunk in re.split(r"\n\s*\n", faq.split("\n", 1)[1].strip()):
        chunk = " ".join(chunk.split())
        if not chunk or chunk.startswith("**Canonical"):
            continue
        m = re.match(r"\*\*(.+?)\*\*\s*(.*)$", chunk)
        if m:
            details.append("<details><summary>%s</summary><p>%s</p></details>" % (m.group(1), m.group(2)))
        elif details:
            details[-1] = details[-1].replace("</p></details>", " %s</p></details>" % chunk)
    body.append('<div class="faq">%s</div>' % "".join(details))

    tpl = (ROOT / "tools" / "gen" / "template" / ("%s.tpl" % lang)).read_text(encoding="utf-8")
    # the template is written for one slug; every path and name in it has to become this game's
    tpl = tpl.replace("box-tower", SLUG).replace("Box Tower", NAME[lang])
    # the site's palette is the light one; the game pages get there through their own controls,
    # this page type states it, so it cannot render in the dark default
    tpl = tpl.replace('<html lang="%s"' % lang, '<html lang="%s" data-theme="light"' % lang, 1)
    url = {"en": "https://boxgames.online/download/%s/", "ar": "https://boxgames.online/ar/download/%s/",
           "fr": "https://boxgames.online/fr/download/%s/"}[lang] % SLUG
    game = {"en": "https://boxgames.online/game/%s/", "ar": "https://boxgames.online/ar/game/%s/",
            "fr": "https://boxgames.online/fr/game/%s/"}[lang] % SLUG
    alts = {"en": "https://boxgames.online/download/%s/", "ar": "https://boxgames.online/ar/download/%s/",
            "fr": "https://boxgames.online/fr/download/%s/"}
    alts = {k: v % SLUG for k, v in alts.items()}

    # head: the page's own title, description, canonical and alternates
    tpl = re.sub(r"<title>.*?</title>", "<title>%s</title>" % esc(title), tpl, count=1, flags=re.S)
    tpl = re.sub(r'<meta name="description" content="[^"]*">',
                 '<meta name="description" content="%s">' % html.escape(desc, quote=True), tpl, count=1)
    tpl = re.sub(r'<link rel="canonical" href="[^"]*">', '<link rel="canonical" href="%s">' % url, tpl, count=1)
    tpl = re.sub(r'<link rel="alternate" hreflang="en" href="[^"]*">',
                 '<link rel="alternate" hreflang="en" href="%s">' % alts["en"], tpl, count=1)
    tpl = re.sub(r'<link rel="alternate" hreflang="ar" href="[^"]*">',
                 '<link rel="alternate" hreflang="ar" href="%s">' % alts["ar"], tpl, count=1)
    tpl = re.sub(r'<link rel="alternate" hreflang="fr" href="[^"]*">',
                 '<link rel="alternate" hreflang="fr" href="%s">' % alts["fr"], tpl, count=1)
    tpl = re.sub(r'<link rel="alternate" hreflang="x-default" href="[^"]*">',
                 '<link rel="alternate" hreflang="x-default" href="%s">' % alts["en"], tpl, count=1)
    tpl = re.sub(r'<meta property="og:title" content="[^"]*">',
                 '<meta property="og:title" content="%s">' % esc(title).replace('"', "&quot;"), tpl, count=1)
    tpl = re.sub(r'<meta property="og:description" content="[^"]*">',
                 '<meta property="og:description" content="%s">' % html.escape(desc, quote=True), tpl, count=1)
    tpl = re.sub(r'<meta property="og:url" content="[^"]*">', '<meta property="og:url" content="%s">' % url, tpl, count=1)
    tpl = re.sub(r'<meta name="twitter:title" content="[^"]*">',
                 '<meta name="twitter:title" content="%s">' % esc(title).replace('"', "&quot;"), tpl, count=1)
    tpl = re.sub(r'<meta name="twitter:description" content="[^"]*">',
                 '<meta name="twitter:description" content="%s">' % html.escape(desc, quote=True), tpl, count=1)
    # no game here: the poster preload and the VideoGame markup both go
    tpl = re.sub(r'<link rel="preload" as="image"[^>]*>\n?', "", tpl, count=1)
    tpl = re.sub(r'<script type="application/ld\+json">.*?</script>\n?', "", tpl, count=1, flags=re.S)
    tpl = re.sub(r'<body data-lang="[^"]*" data-ar="[^"]*" data-fr="[^"]*"',
                 '<body data-lang="%s" data-ar="%s" data-fr="%s"' % (lang, alts["ar"], alts["fr"]), tpl, count=1)
    # breadcrumb: Home / Download
    tpl = re.sub(r'<nav class="crumbs"[^>]*>.*?</nav>',
                 '<nav class="crumbs" aria-label="breadcrumb"><a href="%s">%s</a> ‹ <span>%s</span></nav>' % (
                     "../../",
                     {"en": "Box Games", "ar": "بوكس جيمز", "fr": "Box Games"}[lang],
                     html.escape(title)), tpl, count=1, flags=re.S)

    # cut the game body: keep up to the lede, then our own content, then the footer
    cut_from = tpl.index('<div class="b2-sig"')
    cut_to = tpl.index('<footer class="foot">')
    page = tpl[:cut_from] + "\n".join(body) + '\n<p class="more-link"><a href="%s">%s<span class="chev">›</span></a></p>\n' % (
        game, {"en": "Play it in the browser instead", "ar": "العبها في المتصفح بدلًا من ذلك",
               "fr": "Jouer dans le navigateur à la place"}[lang]) + tpl[cut_to:]
    # the h1 and lede are ours now; drop the template's
    page = re.sub(r"<h1>.*?</h1>\s*<p class=\"lede\">.*?</p>\s*", "", page, count=1, flags=re.S)

    # the header and the bottom bar come from the built game page: the chrome the site actually
    # serves is the one the later build passes rewrite, and the template still carries an older
    # version of it. Copying it here keeps the two page types identical instead of drifting.
    gp0 = ROOT / ("" if lang == "en" else lang + "/") / "game" / SLUG / "index.html"
    if gp0.exists():
        gh0 = gp0.read_text(encoding="utf-8")
        # the header the site actually serves is the B2 top bar: the hamburger, the mark and
        # wordmark, the globe, the search form and the language row. It is not a <header>
        # element, so it is lifted whole from the game page and swapped in for the template's
        # older <header class="hdr"> shell.
        i0 = gh0.find('<div class="b2-gbar">')
        if i0 != -1:
            # the whole top bar sits inside the b2-gbar div: the hamburger, the mark and
            # wordmark, the globe and its menu, the search form and the language row. Find that
            # div's own closing tag by counting depth; cutting at the first </span> landed inside
            # the bar and nested the page content under it.
            depth, d_end = 0, -1
            for m0 in re.finditer(r"<(/?)div\b[^>]*>", gh0[i0:]):
                depth += -1 if m0.group(1) else 1
                if depth == 0:
                    d_end = i0 + m0.end()
                    break
            if d_end != -1:
                chrome = gh0[i0:d_end]
                # the language links in that bar stay on this page type
                def _lg(am):
                    tag = am.group(0)
                    mc = re.search(r'hreflang="([a-z]{2})"', tag)
                    if not mc:
                        return tag
                    code = mc.group(1)
                    tag = re.sub(r'href="[^"]*"', 'href="%s"' % alts.get(code, alts["en"]), tag, count=1)
                    tag = re.sub(r'class="([^"]*)"',
                                 lambda cm: 'class="%s"' % (cm.group(1).replace(" on", "") + (" on" if code == lang else "")),
                                 tag, count=1)
                    return tag
                chrome = re.sub(r'<a\b[^>]*>', _lg, chrome)
                if re.search(r'<header class="hdr">.*?</header>', page, re.S):
                    page = re.sub(r'<header class="hdr">.*?</header>', lambda _m: chrome, page, count=1, flags=re.S)
                elif 'class="b2-gbar"' in page:
                    page = re.sub(r'<div class="b2-gbar">.*?</form>', lambda _m: chrome, page, count=1, flags=re.S)
        # the bottom bar
        m0 = re.search(r'<nav class="bnav"[^>]*>.*?</nav>', gh0, re.S)
        if m0 and re.search(r'<nav class="bnav"[^>]*>.*?</nav>', page, re.S):
            page = re.sub(r'<nav class="bnav"[^>]*>.*?</nav>', lambda _m: m0.group(0), page, count=1, flags=re.S)
        # the drawer the hamburger opens
        dw = re.search(r'<div class="dw-scrim"[^>]*></div>\s*<aside class="dw"[^>]*>.*?</aside>', gh0, re.S)
        if dw and 'id="navDrawer"' not in page:
            page = page.replace('</body>', dw.group(0) + '\n</body>', 1)
        # the two scripts the chrome's buttons run on: the drawer and the globe's menu
        for m0 in re.finditer(r'<script[^>]*(?:id="dwJs"|data-fx="langmenu")[^>]*>.*?</script>', gh0, re.S):
            blk = m0.group(0)
            if blk in page:
                continue
            page = page.replace('</body>', blk + '\n</body>', 1)
        # the style blocks that chrome is drawn with. The game page's main stylesheet also
        # carries the stage, the grid and the page-level body rules, so only the rules that name
        # the chrome are lifted out of it; the chrome-only blocks are taken whole.
        KEYS = (".b2-hd", ".b2-gbar", ".b2-mk", ".b2-bmk", ".b2-lg", ".b2-srch", ".b2-sq",
                ".b2-bm", ".mnu-btn", ".dw-scrim", ".dw-", ".dw{", "#navDrawer")
        def chunks(css):
            out, depth, buf = [], 0, ""
            for ch in css:
                buf += ch
                if ch == "{":
                    depth += 1
                elif ch == "}":
                    depth -= 1
                    if depth == 0:
                        out.append(buf)
                        buf = ""
            if buf.strip():
                out.append(buf)
            return out
        def keep(css):
            kept = []
            for c in chunks(css):
                head = c.split("{", 1)[0]
                if head.strip().startswith("@media") or head.strip().startswith("@supports"):
                    inner = c[c.find("{") + 1:c.rfind("}")]
                    sub = keep(inner)
                    if sub:
                        kept.append(head + "{" + sub + "}")
                elif any(k in head for k in KEYS):
                    kept.append(c)
            return "".join(kept)
        for m0 in re.finditer(r'<style([^>]*)>(.*?)</style>', gh0, re.S):
            attrs, body = m0.group(1), m0.group(2)
            whole = ('dwCss' in attrs) or ('hdr-mark' in attrs)
            css = body if whole else keep(body)
            if not css.strip():
                continue
            tag = "<style%s>%s</style>" % (attrs, css)
            if tag in page:
                continue
            page = page.replace('</head>', tag + '\n</head>', 1)
        # the two scripts the chrome's buttons run on: the drawer and the globe's menu
        for m0 in re.finditer(r'<script[^>]*(?:id="dwJs"|data-fx="langmenu")[^>]*>.*?</script>', gh0, re.S):
            blk = m0.group(0)
            if blk in page:
                continue
            page = page.replace('</body>', blk + '\n</body>', 1)
        # the style blocks that chrome is drawn with; the template's older copy has none of them
        for m0 in re.finditer(r'<style[^>]*>.*?</style>', gh0, re.S):
            blk = m0.group(0)
            if blk in page or not any(k in blk for k in ('.b2-hd', '.b2-gbar', '.b2-bmk', '.dw-scrim', '.mnu-btn', '.b2-lgm')):
                continue
            page = page.replace('</head>', blk + '\n</head>', 1)
    # no depth rewrite: <lang>/download/<slug>/ sits at the same depth as <lang>/game/<slug>/,
    # so the chrome's relative links resolve to the same place on both page types
    # the language switcher keeps the labels and the on-state the chrome gives it, and only its
    # hrefs change: the reader stays on this page type in the language they pick. This runs after
    # the chrome copy on purpose, because the copied header carries the game page's own switcher.
    def _langs(m):
        nav = m.group(0)
        def pick(text):
            t = text.strip().upper()
            if "عربي" in text or t == "AR":
                return "ar"
            if t == "FR":
                return "fr"
            return "en"
        def _a(am):
            key = pick(am.group(1))
            on = ' class="on"' if key == lang else ""
            return '<a href="%s"%s>%s</a>' % (alts[key], on, am.group(1))
        return re.sub(r"<a\b[^>]*>(.*?)</a>", _a, nav, flags=re.S)
    page = re.sub(r'<nav class="langs"[^>]*>.*?</nav>', _langs, page, count=1, flags=re.S)
    # the globe opens a menu of the same three languages; its links stay on this page type
    def _langmenu(m):
        menu = m.group(0)
        def _a(am):
            code = (re.search(r'hreflang="([a-z]{2})"', am.group(0)) or [None, "en"])[1]
            on = ' class="on"' if code == lang else ""
            return '<a href="%s" hreflang="%s"%s>%s</a>' % (alts.get(code, alts["en"]), code, on, am.group(1))
        return re.sub(r'<a\b[^>]*>(.*?)</a>', _a, menu, flags=re.S)
    page = re.sub(r'<ul class="b2-lgm"[^>]*>.*?</ul>', _langmenu, page, count=1, flags=re.S)
    # the site's light theme and the bottom-nav spacing live in style blocks the game page gets
    # from later build steps. This page type takes the same blocks rather than restyling itself,
    # so it cannot drift from the rest of the site.
    gp = ROOT / ("" if lang == "en" else lang + "/") / "game" / SLUG / "index.html"
    if gp.exists():
        gh = gp.read_text(encoding="utf-8")
        # the light palette itself: the game page's stylesheet carries it, the page template's older
        # copy does not, which is why this page type rendered in the dark default
        pal = re.search(r'\[data-theme="light"\]\{[^}]*\}', gh)
        if pal and '[data-theme="light"]{--bg1' not in page:
            page = page.replace("</head>", '<style data-fx="palette">%s</style>\n</head>' % pal.group(0), 1)
        for bid in ("foot-theme", "bnavFix", "headwt"):
            m = re.search(r'<style id="%s">.*?</style>' % bid, gh, re.S)
            if m and m.group(0) not in page:
                page = page.replace("</head>", m.group(0) + "\n</head>", 1)
    # the template's script reference is stale and, on this page type, unfingerprinted: the
    # asset pass runs before this step. Take the game page's own reference instead, so this page
    # loads the same script the rest of the site does.
    if gp.exists():
        mjs = re.search(r'<script[^>]+src="([^"]*assets/site[^"]*\.js[^"]*)"', gp.read_text(encoding="utf-8"))
        if mjs:
            page = re.sub(r'(<script[^>]+src=")[^"]*assets/site[^"]*\.js[^"]*(")',
                          lambda m: m.group(1) + mjs.group(1) + m.group(2), page, count=1)
    # the page is built last in the run, after the stamp is written, so it takes the stamp the
    # game page carries rather than the template's stale one
    if gp.exists():
        mst = re.search(r'<meta name="build" content="([^"]+)">', gp.read_text(encoding="utf-8"))
        if mst:
            page = re.sub(r'<meta name="build" content="[^"]*">',
                          '<meta name="build" content="%s">' % mst.group(1), page, count=1)
    out = ROOT / ("" if lang == "en" else lang + "/") / "download" / SLUG / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(page, encoding="utf-8")
    return out, len(details), title


for lang in ("en", "ar", "fr"):
    p, nfaq, t = build(lang)
    print("%s: %s  faq=%d  title=%s" % (lang, p, nfaq, t[:60]))
