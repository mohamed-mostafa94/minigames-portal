"""Two things the GameMonetize page template gets wrong on our pages.

1. The rating stars are painted rgba(255,255,255,.26), a colour picked for a dark card.
   On the light theme they are white on white and read as a broken image. They take the
   muted text colour instead, and the empty average ("-") is not shown at all.

2. The stage bar is a dark strip in both themes, and its title inherits the page text
   colour, so the game's name is dark on dark. It is light on the bar, like the chip.

Idempotent: the block is replaced in place.
"""
import glob
import os
import re

ROOT = "/downloads/mp"

CSS = ('<style data-fx="sigfix">'
       '.b2-star{color:var(--mut,#8A90A0)!important}'
       '.b2-star.on{color:#F5A623!important}'
       '.b2-sig .b2-avg{display:none!important}'
       '.stage-bar .stage-title,.stage-bar .chip{color:#F2EFFA!important}'
       '</style>')

RE = re.compile(r'<style data-fx="sigfix">.*?</style>', re.S)


def main():
    pages = 0
    for f in sorted(glob.glob(os.path.join(ROOT, "**", "index.html"), recursive=True)):
        rel = os.path.relpath(f, ROOT).split(os.sep)
        if rel[0] == "dist":
            continue
        s = old = open(f, encoding="utf-8", errors="replace").read()
        if 'class="b2-sig"' not in s and 'class="stage-bar"' not in s:
            continue
        if 'data-fx="sigfix"' in s:
            s = RE.sub(lambda m: CSS, s, count=1)
        elif "</head>" in s:
            s = s.replace("</head>", CSS + "</head>", 1)
        if s != old:
            open(f, "w", encoding="utf-8").write(s)
            pages += 1
    print("sig fix: %d pages" % pages)


if __name__ == "__main__":
    main()
