#!/usr/bin/env python3
"""The language switcher keeps the visitor on the page they are reading.

On our own product pages the header's three language links pointed at /games/, /ar/games/ and
/fr/games/ because the header was lifted from the All-games page. So a visitor playing Arrow Maze in
English who tapped Arabic landed on the games list, which reads as being thrown back to the start.

Every page now carries its own path in all three languages: the page you are on, with the language
segment swapped and nothing else. The hreflang alternates and the canonical are written from the same
path, so they agree with the switcher. A language whose page does not exist is not offered: the link
is dropped rather than sent to the homepage.

Idempotent: it recomputes every time from the file's own path.
"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
LP = re.compile(r'<span class="b2-lgs([^"]*)">.*?</span>', re.S)
HREF = re.compile(r'<link rel="(canonical|alternate)"[^>]*>')
ALT = re.compile(r'<link rel="alternate"[^>]*hreflang="[^"]*"[^>]*>\s*')


def variants(rel_dir):
    """rel_dir: directory of the page inside the site, e.g. 'from-box-games/arrowmiz' or 'ar/game/x'."""
    parts = [p for p in rel_dir.split("/") if p]
    lang = ""
    if parts and parts[0] in ("ar", "fr"):
        lang = parts[0]
        parts = parts[1:]
    base = "/" + ("/".join(parts) + "/" if parts else "")
    out = {}
    for l in ("", "ar", "fr"):
        p = base if not l else "/" + l + base
        out[l] = p
    return lang, out


def exists(path):
    f = ROOT / path.strip("/") / "index.html"
    if path.strip("/") == "":
        f = ROOT / "index.html"
    return f.exists()


def main():
    changed = 0
    for p in ROOT.rglob("index.html"):
        rel = p.relative_to(ROOT)
        parts = rel.parts
        if parts and parts[0] in ("tools", "proto", "node_modules", "downloads", "assets"):
            continue
        t = p.read_text(encoding="utf-8", errors="ignore")
        if '<span class="b2-lgs' not in t:
            continue
        lang, vs = variants("/".join(parts[:-1]))
        links = []
        for l, label, hl in (("", "EN", "en"), ("ar", "ع", "ar"), ("fr", "FR", "fr")):
            if not exists(vs[l]):
                continue
            on = " on" if l == lang else ""
            links.append('<a class="b2-lg%s" href="%s" hreflang="%s">%s</a>' % (on, vs[l], hl, label))
        # The span keeps whatever classes it already carries: a page dressed from a game page
        # has "b2-lgs b2-lgs-dw" there, and matching only the bare class left those pages
        # switching language to the homepage.
        t2 = LP.sub(lambda m: '<span class="b2-lgs%s">%s</span>' % (m.group(1), "".join(links)), t, count=1)
        # alternates + canonical from the same paths
        alts = "".join('<link rel="alternate" hreflang="%s" href="https://boxgames.online%s">\n' % (hl, vs[l])
                       for l, hl in (("", "en"), ("ar", "ar"), ("fr", "fr")) if exists(vs[l]))
        alts += '<link rel="alternate" hreflang="x-default" href="https://boxgames.online%s">\n' % vs[""]
        can = '<link rel="canonical" href="https://boxgames.online%s">\n' % vs[lang]
        if HREF.search(t2):
            first = HREF.search(t2)
            span = t2[first.start():]
            end = 0
            for m in re.finditer(r'<link rel="(?:canonical|alternate)"[^>]*>\n?', span):
                end = m.end()
            block = span[:end]
            if block != can + alts:
                t2 = t2[:first.start()] + can + alts + span[end:]
        if t2 != t:
            p.write_text(t2, encoding="utf-8")
            changed += 1
    print("fix_lang_switcher: %d pages rewritten" % changed)


if __name__ == "__main__":
    main()
