#!/usr/bin/env python3
"""Put the site's name and mark on the pre-play poster, and the game's name under it.

Mohamed (19 Dec 2026): the poster must carry the site name with the Box Games logo beside it,
and the game's own name. The mark is the site's existing icon file - nothing is drawn, and the
game's own logo element is left exactly where it is.

Idempotent: a poster that already has the brand line is left alone.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
ICON = "/assets/apple-touch-icon-180.png"
MARK = 'class="poster-brand"'

def game_pages():
    for p in sorted(ROOT.glob("game/*/index.html")) + sorted(ROOT.glob("ar/game/*/index.html")):
        yield p

def name_of(html):
    m = re.search(r'<h1[^>]*>(.*?)</h1>', html, re.S)
    if not m:
        m = re.search(r'<h2 class="stage-title"[^>]*>(.*?)</h2>', html, re.S)
    if not m:
        return None
    t = re.sub(r'<[^>]+>', '', m.group(1))
    t = re.sub(r'\s+', ' ', t).strip()
    return t or None

def main():
    changed = 0
    for p in game_pages():
        html = p.read_text(encoding="utf-8")
        if MARK in html or 'class="poster"' not in html:
            continue
        name = name_of(html)
        if not name:
            continue
        brand = ('<span class="poster-brand"><img src="%s" alt="" width="28" height="28" '
                 'loading="lazy" decoding="async">Box Games</span><span class="poster-name">%s</span>'
                 % (ICON, name))
        new = re.sub(r'(<button class="poster"[^>]*>)', r'\1' + brand, html, count=1)
        if new == html:
            continue
        p.write_text(new, encoding="utf-8")
        changed += 1
    print("poster brand: %d pages" % changed)

if __name__ == "__main__":
    sys.exit(main())
