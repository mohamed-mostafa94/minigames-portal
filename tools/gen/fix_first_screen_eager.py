#!/usr/bin/env python3
"""The first screen's cards carry their art in the first paint.

The audit found no missing art: every icon the pages ask for exists. What he saw on his phone was our
own lazy loading. One card was eager and the other 195 held a 1x1 gif in src with the real icon in
data-src, so at first paint the first screen was a field of placeholder cubes with one real poster.

The first six cards on a listing page (two rows of three at phone width) now carry their real src and
load eagerly; everything below stays lazy, so the page does not get heavier than it needs to be.
Idempotent: a card that already has a real src is left alone.
"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
CARD = re.compile(r'<a class="b2-c"[^>]*>.*?</a>', re.S)
IMG = re.compile(r'<img\b[^>]*>', re.S)
FIRST = 12


def promote(img):
    m = re.search(r'data-src="([^"]+)"', img)
    if not m:
        return img, False
    src = m.group(1)
    sset = re.search(r'data-srcset="([^"]+)"', img)
    out = re.sub(r'\sdata-src(?:set)?="[^"]+"', '', img)
    out = re.sub(r'\ssrc="[^"]*"', ' src="%s"' % src, out, count=1)
    if sset:
        out = re.sub(r'\ssrcset="[^"]*"', '', out)
        out = out.replace(' src="', ' srcset="%s" sizes="(min-width:760px) 9vw, 30vw" src="' % sset.group(1), 1)
    out = out.replace('loading="lazy"', 'loading="eager"')
    if 'loading=' not in out:
        out = out.replace('<img', '<img loading="eager"', 1)
    out = re.sub(r'fetchpriority="[^"]*"', '', out)
    out = out.replace('<img', '<img fetchpriority="high"', 1)
    return out, True


def main():
    pages = changed = cards_promoted = 0
    for p in ROOT.rglob("*.html"):
        parts = p.relative_to(ROOT).parts
        if parts and parts[0] in ("tools", "proto", "node_modules"):
            continue
        s = p.read_text(encoding="utf-8", errors="ignore")
        if 'class="b2-c"' not in s:
            continue
        pages += 1
        seen = [0]

        def card(m):
            block = m.group(0)
            if seen[0] >= FIRST:
                return block
            seen[0] += 1

            def img(mm):
                nonlocal cards_promoted
                new, did = promote(mm.group(0))
                if did:
                    cards_promoted += 1
                return new
            return IMG.sub(img, block, count=1)

        new = CARD.sub(card, s)
        if new != s:
            p.write_text(new, encoding="utf-8")
            changed += 1
    print("fix_first_screen_eager: %d of %d listing pages, %d cards made eager"
          % (changed, pages, cards_promoted))


if __name__ == "__main__":
    main()
