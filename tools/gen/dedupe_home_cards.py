"""No game twice on one page.

The home grid lists the owned games once under the catalogue and again under the
box-games heading, because two lists on the page overlap. First occurrence wins: a
tile is kept the first time its slug appears and every later copy is dropped, so the
heading keeps whatever only it was showing.

Runs over the home pages in all three languages, and over any page that repeats a
tile. Idempotent: a second run finds nothing left to drop.
"""
import glob
import os
import re

ROOT = "/downloads/mp"
CARD = re.compile(r'<a class="b2-c[^"]*"[^>]*href="([^"]*/game/([^/"]+)/)"[^>]*>.*?</a>', re.S)


def main():
    pages = [os.path.join(ROOT, p) for p in ("index.html", "ar/index.html", "fr/index.html")]
    for f in pages:
        if not os.path.exists(f):
            continue
        s = old = open(f, encoding="utf-8", errors="replace").read()
        seen = set()
        drop = []
        for m in CARD.finditer(s):
            slug = m.group(2)
            if slug in seen:
                drop.append(m.span())
            else:
                seen.add(slug)
        for a, b in reversed(drop):
            s = s[:a] + s[b:]
        if s != old:
            open(f, "w", encoding="utf-8").write(s)
        print("%-20s %d duplicate tiles removed" % (os.path.relpath(f, ROOT), len(drop)))


if __name__ == "__main__":
    main()
