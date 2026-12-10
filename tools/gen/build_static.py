#!/usr/bin/env python3
"""Put the static pages (about, faq, privacy, terms, cookie policy, games-like, towam-privacy,
contact) on the same shell as the game pages, without touching a word of their copy.

Each page was hand-written as a full copy of the old header, nav, crumbs, h1, article and
footer. Only the shell is stale: the article body is what the visitor came for. So this keeps
the page's own head (title, description, canonical, hreflang, its article styles) and its
article markup byte for byte, and swaps the old header/nav block for the b2 header the game
pages use. The language switch in that header is built from the page's own language, so it
still lands on the same page in the other two.

Idempotent: a page that already carries class="b2-hd" is left alone.
"""
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import b2  # noqa: E402  (the shell helpers live there)

PAGES = ["about", "cookie-policy", "faq", "games-like", "games-like/subway-surfers", "privacy", "terms",
         "towam-privacy", "contact"]
PATH = {"en": "%s/index.html", "ar": "ar/%s/index.html", "fr": "fr/%s/index.html"}


def convert(lang, page):
    p = b2.ROOT / (PATH[lang] % page)
    if not p.exists():
        return "missing"
    s = p.read_text(encoding="utf-8")
    if 'class="b2-hd"' in s:
        return "already"
    if '<header class="hdr">' not in s or '<nav class="crumbs"' not in s:
        return "unexpected"
    body_at = s.index("<body")
    head = s[:body_at]
    body_open = s[s.index("<body"):s.index(">", body_at) + 1]
    after_nav = s.index("</nav>", s.index('<nav class="crumbs"')) + len("</nav>")
    foot_at = s.index('<footer class="foot"')
    middle = s[after_nav:foot_at]
    h1 = re.search(r"<h1[^>]*>(.*?)</h1>", middle, re.S)
    if h1 and '<div class="article">' in middle:
        # the h1 belongs in the same column as the copy, not above it
        middle = middle.replace(h1.group(0), "", 1)
        middle = middle.replace('<div class="article">',
                                '<div class="article"><h1 class="b2-ph1 b2-ph1v">%s</h1>'
                                % h1.group(1).strip(), 1)
    elif h1:
        middle = middle.replace(h1.group(0), '<h1 class="b2-ph1 b2-ph1v">%s</h1>' % h1.group(1).strip(), 1)
    tail = s[foot_at:]
    st = ('<style>.st-wrap{max-width:1060px;margin:0 auto}'
          '.st-wrap .article{padding-bottom:24px}</style>')
    out = (st + b2.defer_gtag(head).replace("</head>", "<style>%s%s</style>%s\n</head>"
                                       % (b2.CSS, b2.EXTRA_CSS, b2.EXTRA_JS))
           + body_open + b2.head_common(lang, "static")
           + '<div class="st-wrap">' + middle + tail)
    p.write_text(out, encoding="utf-8")
    return "converted"


def main():
    only = sys.argv[1:] or PAGES
    for page in only:
        for lang in ("en", "ar", "fr"):
            print("%-14s %-3s %s" % (page, lang, convert(lang, page)))


if __name__ == "__main__":
    main()
