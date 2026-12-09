#!/usr/bin/env python3
"""Every internal link on an Arabic or French page keeps its language.

The generators emit game tiles, next-up rows, tag rows and search cards as root-relative
links (/game/<slug>/), which is right for English and wrong everywhere else: an Arabic
visitor who tapped any tile landed on the English page. Teaching every generator about the
prefix would leave the next one to forget, so this rewrites root-relative href/action
attributes on the built pages under /ar/ and /fr/ instead.

Left alone, deliberately:
  /assets/, /site.webmanifest   shared by every language
  /ar/, /fr/                    already correct
  bare "/"                      the language switcher and the brand link
  //host/...                    external
  anchors carrying hreflang      the language switcher, whose whole job is to leave the
                                language and land on the same page in the other one

Idempotent: a link that already carries the prefix is skipped by the rule above.
"""
import pathlib
import re

SKIP = ("/assets/", "/ar/", "/fr/", "/site.webmanifest", "//")
ATTR = re.compile(r'(href|action)="(/[^"]*)"')
LP = re.compile(r'<span class="b2-lgs">.*?</span>', re.S)
SW = re.compile(r'<a [^>]*hreflang="[^"]*"[^>]*>.*?</a>', re.S)
# The footer carries its own language switcher, and unlike the header's it has no hreflang
# attribute to recognise it by. Prefixing its hrefs turned the English link on /fr/search/
# into /fr/search/: the footer offered the page the visitor was already on. The language
# column is the only footer column with exactly three anchors, and the sections column next
# to it has six, so the count is what tells them apart.
FOOT = re.compile(r'<p class="foot-h">[^<]*</p>\s*(?:<a [^>]*>[^<]*</a>\s*){3}(?=\s*</div>)', re.S)


def fix(s, lang):
    keep = []

    def hide(m):
        keep.append(m.group(0))
        return "\x01%d\x01" % (len(keep) - 1)

    s = LP.sub(hide, s)
    s = SW.sub(hide, s)
    s = FOOT.sub(hide, s)

    count = [0]

    def rep(m):
        attr, url = m.group(1), m.group(2)
        if url == "/" or url.startswith(SKIP):
            return m.group(0)
        count[0] += 1
        return '%s="/%s%s"' % (attr, lang, url)

    s = ATTR.sub(rep, s)
    for i, orig in enumerate(keep):
        s = s.replace("\x01%d\x01" % i, orig)
    return s, count[0]


def main():
    pages = links = 0
    for lang in ("ar", "fr"):
        for p in sorted(pathlib.Path(lang).rglob("index.html")):
            s = p.read_text(encoding="utf-8")
            new, n = fix(s, lang)
            if new != s:
                pages += 1
                links += n
                p.write_text(new, encoding="utf-8")
    print("language links: pages rewritten %d, links prefixed %d" % (pages, links))


if __name__ == "__main__":
    main()
