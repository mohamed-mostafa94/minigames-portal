#!/usr/bin/env python3
"""One share card for the site-level pages, and share text that describes the page it is on.

The own-section pages are generated from the games shell, so they inherited its share image (a
raw Snake screenshot) and its share title ("All games"). A link to our own section was therefore
advertised by a different game and named the wrong page. This runs after the pages are written
and sets the brand card plus, on our own pages, the page's own title and lede as the share text.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
CARD = "https://boxgames.online/assets/og/card.png"
ALT = {"en": "Box Games: the cube logo on a dark background",
       "ar": "بوكس جيمز: شعار المكعب على خلفية داكنة",
       "fr": "Box Games : le logo cube sur fond sombre"}
LEDE = {
    "en": "Games and apps we build ourselves. The games run here in the browser; the apps are our own Android builds.",
    "ar": "ألعاب وتطبيقات نطوّرها بأنفسنا. الألعاب تعمل هنا في المتصفح، والتطبيقات على أندرويد.",
    "fr": "Des jeux et des applications que nous développons nous-mêmes. Les jeux se jouent ici dans le navigateur, les applications sur Android.",
}
OWN = ["from-box-games", "from-box-games/arrowmiz", "from-box-games/alnaji", "from-box-games/nazim",
       "from-box-games/mushafi", "from-box-games/towam"]
HOME = [""]


def set_meta(s, attr, name, value):
    """Replace a meta tag's content, or insert it after the og:image tag if it is missing."""
    pat = re.compile(r'<meta %s="%s" content="[^"]*">' % (attr, re.escape(name)))
    if pat.search(s):
        return pat.sub('<meta %s="%s" content="%s">' % (attr, name, value), s, count=1)
    anchor = re.search(r'<meta property="og:image"[^>]*>', s)
    if not anchor:
        return s
    return s[:anchor.end()] + '\n<meta %s="%s" content="%s">' % (attr, name, value) + s[anchor.end():]


def page_path(lang, rel):
    base = ROOT / lang if lang != "en" else ROOT
    return base / (rel + "/index.html" if rel else "index.html")


def main() -> int:
    n = 0
    for lang in ("en", "ar", "fr"):
        for rel in OWN + HOME:
            p = page_path(lang, rel)
            if not p.exists():
                print("fix_share_card: missing %s" % p)
                return 1
            s = p.read_text(encoding="utf-8")
            s = set_meta(s, "property", "og:image", CARD)
            s = set_meta(s, "property", "og:image:width", "1200")
            s = set_meta(s, "property", "og:image:height", "630")
            s = set_meta(s, "property", "og:image:alt", ALT[lang])
            s = set_meta(s, "name", "twitter:image", CARD)
            s = set_meta(s, "name", "twitter:card", "summary_large_image")
            if rel in OWN:
                title = re.search(r"<title>([^<]*)</title>", s)
                if title:
                    s = set_meta(s, "property", "og:title", title.group(1))
                    s = set_meta(s, "name", "twitter:title", title.group(1))
                s = set_meta(s, "property", "og:description", LEDE[lang])
                s = set_meta(s, "name", "twitter:description", LEDE[lang])
                s = re.sub(r'<meta name="description" content="[^"]*">',
                           '<meta name="description" content="%s">' % LEDE[lang], s, count=1)
            p.write_text(s, encoding="utf-8")
            n += 1
    print("fix_share_card: %d site-level pages on %s" % (n, CARD.rsplit("/", 1)[-1]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
