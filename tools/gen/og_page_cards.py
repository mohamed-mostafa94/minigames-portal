#!/usr/bin/env python3
"""Point the section, tag and static pages at their own share card, and say so if one is missing.

Game pages get this from og_cards.py. These pages were falling back to the home card or, worse,
to a raw game screenshot, so a link to /category/racing/ unfurled as the same picture as every
other section. The card file is assets/og/pages/<kind>-<slug>-<lang>.jpg, 1200x630.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
BASE = "https://boxgames.online"
CARDS = ROOT / "assets" / "og" / "pages"
W, H = 1200, 630
LANGS = ("en", "ar", "fr")
SECTIONS = ("action", "arcade", "puzzle", "racing", "shooting", "sports", "strategy", "two-player")
TAGS = ("box-games",)
STATIC = ("games", "about", "contact", "privacy", "terms", "cookie-policy", "faq",
          "computer-games", "games-like")


def path_of(kind, slug, lang):
    parts = ([] if lang == "en" else [lang]) + ([kind] if kind else []) + [slug, "index.html"]
    return ROOT.joinpath(*parts)


def set_meta(s, url, alt):
    s = re.sub(r'<meta property="og:image" content="[^"]*">',
               '<meta property="og:image" content="%s">' % url, s, count=1)
    if 'property="og:image:width"' not in s:
        s = s.replace('<meta property="og:image" content="%s">' % url,
                      '<meta property="og:image" content="%s">\n<meta property="og:image:width" content="%d">\n'
                      '<meta property="og:image:height" content="%d">\n'
                      '<meta property="og:image:alt" content="%s">' % (url, W, H, alt), 1)
    else:
        s = re.sub(r'<meta property="og:image:width" content="\d+">',
                   '<meta property="og:image:width" content="%d">' % W, s, count=1)
        s = re.sub(r'<meta property="og:image:height" content="\d+">',
                   '<meta property="og:image:height" content="%d">' % H, s, count=1)
        s = re.sub(r'<meta property="og:image:alt" content="[^"]*">',
                   '<meta property="og:image:alt" content="%s">' % alt, s, count=1)
    s = re.sub(r'<meta name="twitter:image" content="[^"]*">',
               '<meta name="twitter:image" content="%s">' % url, s, count=1)
    return s


def main():
    done, bad = [], []
    jobs = ([("category", s) for s in SECTIONS] + [("tag", s) for s in TAGS]
            + [("", s) for s in STATIC])
    for kind, slug in jobs:
        for lang in LANGS:
            p = path_of(kind, slug, lang)
            card = CARDS / ("%s-%s-%s.jpg" % (kind or "page", slug, lang))
            if not p.exists():
                # No page to point at: /fr/games-like/ is answered by a redirect to the
                # English hub, so there is no French page and no French card to make.
                # Missing pages in general are check_language_parity's business, not this step's.
                continue
            if not card.exists():
                bad.append((str(p.relative_to(ROOT)), card.name))
                continue
            s = p.read_text(encoding="utf-8")
            rel = "assets/og/pages/" + card.name
            url = "%s/%s" % (BASE, rel)
            m = re.search(r"<title>(.*?)</title>", s, re.S)
            alt = " ".join(re.sub(r"<[^>]+>", " ", m.group(1)).split()) if m else "Box Games"
            out = set_meta(s, url, alt.replace('"', "&quot;"))
            if out != s:
                p.write_text(out, encoding="utf-8")
            done.append((str(p.relative_to(ROOT)), rel))
    print("og_page_cards: %d pages pointed at their own card, %d without one" % (len(done), len(bad)))
    for row in bad:
        print("  NO CARD %s (%s)" % row)


if __name__ == "__main__":
    main()
