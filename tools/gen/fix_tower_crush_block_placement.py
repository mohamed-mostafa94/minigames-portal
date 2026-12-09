#!/usr/bin/env python3
"""Tower Crush: put the eight paragraphs back inside the article.

The block was inserted against an anchor that sits between the game bar and the game card, so the
text rendered above the game and outside the article container. The page read 416 words with the
text on it. This moves the block, it does not copy it: if the paragraphs are already inside the
article, the step does nothing.
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PAGES = ("game/tower-crush/index.html", "fr/game/tower-crush/index.html")


def fix(path):
    p = ROOT / path
    s = p.read_text(encoding="utf-8")
    body = s.find("<body")
    gcard = s.find('<div class="b2-gcard', body)
    gbar = s.find('<div class="b2-gbar"', body)
    if gcard < 0 or gbar < 0:
        return "no game card"
    bar_end = s.find("</div>", gbar) + len("</div>")
    stray = s[bar_end:gcard]
    if "<p>" not in stray:
        return "already inside"
    faq = s.find('<div class="faq"')
    if faq < 0:
        return "no faq"
    close = s.rfind("</div>", 0, faq)
    moved = s[:bar_end] + s[gcard:]
    close = moved.rfind("</div>", 0, moved.find('<div class="faq"'))
    out = moved[:close] + stray.lstrip("\n") + moved[close:]
    p.write_text(out, encoding="utf-8")
    return "moved %d paragraphs" % stray.count("<p>")


def main():
    for path in PAGES:
        print("fix_tower_crush_block_placement: %s %s" % (path, fix(path)))


if __name__ == "__main__":
    main()
