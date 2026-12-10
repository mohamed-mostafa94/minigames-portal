#!/usr/bin/env python3
"""Give a page the site's top bar.

Most pages are rebuilt by b2.py from their own older version and come out with the b2 shell
already on them. A page that is cloned from tools/gen/template/<lang>.tpl instead keeps that
template's <header class="hdr"> shell, and none of the chrome passes will dress it, because they
only look for a page that already has the b2 bar. That is how Arrow Maze's page kept losing its
header and taking the download page with it.

This lifts the bar, the bottom bar, the drawer, the two scripts the buttons run on and the rules
they are drawn with out of a page that b2.py built, and puts them on the page being cloned. Only
the chrome rules are taken: the game page's stylesheet also carries the stage, the grid and the
page-level body rules, and lifting those whole flattens a page that is not shaped like a game.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
REF_SLUG = "100-doors-escape-puzzle"   # a game page b2.py builds, so it carries the bar
KEYS = (".b2-hd", ".b2-gbar", ".b2-mk", ".b2-bmk", ".b2-lg", ".b2-srch", ".b2-sq",
        ".b2-bm", ".mnu-btn", ".dw-scrim", ".dw-", ".dw{", "#navDrawer")


def _ref_page(lang):
    p = ROOT / ("" if lang == "en" else lang + "/") / "game" / REF_SLUG / "index.html"
    return p if p.is_file() else None


def _chunks(css):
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


def _keep(css):
    kept = []
    for c in _chunks(css):
        head = c.split("{", 1)[0]
        if head.strip().startswith(("@media", "@supports")):
            inner = c[c.find("{") + 1:c.rfind("}")]
            sub = _keep(inner)
            if sub:
                kept.append(head + "{" + sub + "}")
        elif any(k in head for k in KEYS):
            kept.append(c)
    return "".join(kept)


def apply(s, lang, slug):
    """Return s with the b2 chrome on it. Unchanged if the reference page is not built yet."""
    ref = _ref_page(lang)
    if ref is None or 'class="b2-gbar"' in s:
        return s
    gh = ref.read_text(encoding="utf-8")
    i0 = gh.find('<div class="b2-gbar">')
    if i0 == -1:
        return s
    depth, d_end = 0, -1
    for m in re.finditer(r"<(/?)div\b[^>]*>", gh[i0:]):
        depth += -1 if m.group(1) else 1
        if depth == 0:
            d_end = i0 + m.end()
            break
    if d_end == -1:
        return s
    bar = gh[i0:d_end]
    # the bar's links point at the reference game; move them to this one
    bar = bar.replace("game/%s/" % REF_SLUG, "game/%s/" % slug)
    # On a game page b2.py's own bar carries a back arrow where the hamburger goes, and the drawer
    # pass swaps it for the hamburger. That pass skips a page that already has the drawer, and this
    # one does, so the swap has to happen here or the page ships with a back arrow and no menu.
    if 'id="menuBtn"' not in bar:
        lbl = {"en": "Menu", "ar": "القائمة", "fr": "Menu"}[lang]
        btn = ('<button class="mnu-btn" id="menuBtn" type="button" aria-label="%s" aria-expanded="false" '
               'aria-controls="navDrawer"><svg viewBox="0 0 24 24" aria-hidden="true">'
               '<path d="M4 7h16M4 12h16M4 17h16"/></svg></button>') % lbl
        if '<a class="b2-bk"' in bar:
            bar = re.sub(r'<a class="b2-bk"[^>]*>[^<]*</a>', lambda _m: btn, bar, count=1)
        else:
            bar = bar.replace('<div class="b2-gbar">', '<div class="b2-gbar">' + btn, 1)
    if re.search(r'<header class="hdr">.*?</header>', s, re.S):
        s = re.sub(r'<header class="hdr">.*?</header>', lambda _m: bar, s, count=1, flags=re.S)
    else:
        s = re.sub(r'<div class="b2-gbar">.*?</div>', lambda _m: bar, s, count=1, flags=re.S)
    m = re.search(r'<nav class="bnav"[^>]*>.*?</nav>', gh, re.S)
    if m:
        s = re.sub(r'<nav class="bnav"[^>]*>.*?</nav>', lambda _m: m.group(0), s, count=1, flags=re.S)
    dw = re.search(r'<div class="dw-scrim"[^>]*></div>\s*<aside class="dw"[^>]*>.*?</aside>', gh, re.S)
    if dw and 'id="navDrawer"' not in s:
        s = s.replace("</body>", dw.group(0) + "\n</body>", 1)
    for m in re.finditer(r'<script[^>]*(?:id="dwJs"|data-fx="langmenu")[^>]*>.*?</script>', gh, re.S):
        if m.group(0) not in s:
            s = s.replace("</body>", m.group(0) + "\n</body>", 1)
    for m in re.finditer(r"<style([^>]*)>(.*?)</style>", gh, re.S):
        attrs, body = m.group(1), m.group(2)
        css = body if ("dwCss" in attrs or "hdr-mark" in attrs) else _keep(body)
        if not css.strip():
            continue
        tag = "<style%s>%s</style>" % (attrs, css)
        if tag not in s:
            s = s.replace("</head>", tag + "\n</head>", 1)
    return s
