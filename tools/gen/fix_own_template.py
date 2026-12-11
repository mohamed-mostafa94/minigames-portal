"""The owned-game page (arrowmiz) is its own template: give it back what it is missing.

Three pages, three languages, one shape that no other page has: an `<aside class="side">`
with `.info-card` blocks instead of the `.b2-gcard` + `.b2-fx` + `.b2-info` set. Two things
follow from that, and both are visible on the live site:

  1. `add_info_table.py` gave it a `.b2-info` table on top of the info cards it already had,
     so every fact is printed twice.
  2. The icon styling the other pages carry inline (nav, header, theme buttons) never reached
     it, so every `<svg>` there paints as a solid black blob.

Idempotent: the table goes once, and the style block is replaced in place if its rules change.
"""
import glob
import os
import re

ROOT = "/downloads/mp"

STYLE_OWNDESK = (
    '<style data-fx="owndesk">'
    '@media (min-width:1024px){'
    # Same shape as every other game page: one centred column, the game first and as
    # large as the screen height allows, the info cards underneath it, then the games
    # that come next as rows. The wide two-column version is gone.
    'body:has(.side) .wrap{display:block!important}'
    'body:has(.side) .layout{display:block!important}'
    'body:has(.side) .layout .stage{'
    'width:min(calc(100% - 48px),calc(min(80vh,880px) * var(--gar,4/3) + 2px))!important;'
    'max-width:100%!important;margin:16px auto 0!important;position:relative!important;'
    'top:0!important;justify-self:auto!important}'
    'body:has(.side) .stage-frame{height:auto!important;width:100%!important;'
    'max-width:100%!important;aspect-ratio:var(--gar,4/3)!important;margin-inline:auto!important}'
    'body:has(.side) .side{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;'
    'gap:14px!important;margin:18px auto 0!important;'
    'width:min(calc(100% - 48px),1100px)!important}'
    'body:has(.side) .igrid{grid-template-columns:repeat(8,minmax(0,1fr))!important;'
    'width:min(calc(100% - 48px),1100px)!important;margin-inline:auto!important}'
    'body:has(.side) .igrid > :nth-child(n+17){display:none!important}'
    '}'
    '</style>'
)

STYLE_ICONS = (
    '<style data-fx="icons">'
    # these paths are drawn, not filled: without this every icon is a black shape
    '.bnav svg,.b2-gbar svg,.mnu-btn svg,.b2-lgb svg,.thm-b svg{fill:none!important;'
    'stroke:currentColor!important;stroke-width:1.8!important;stroke-linecap:round!important;'
    'stroke-linejoin:round!important}'
    '.bnav svg{width:20px!important;height:20px!important}'
    '.b2-gbar svg,.mnu-btn svg,.b2-lgb svg,.thm-b svg{width:18px!important;height:18px!important}'
    # the bar sits on a dark strip, so its buttons cannot inherit the page text colour
    '.stage-bar .bar-btn,.stage-bar .expand-btn,.stage-bar .mute-btn{color:#F2EFFA!important}'
    '</style>'
)

TABLE = re.compile(r'<table class="b2-info"[^>]*>.*?</table>', re.S)


def main():
    removed = added = 0
    for f in sorted(glob.glob(os.path.join(ROOT, "**", "index.html"), recursive=True)):
        rel = os.path.relpath(f, ROOT).split(os.sep)
        if rel[0] == "dist":
            continue
        s = old = open(f, encoding="utf-8", errors="replace").read()
        if 'class="info-card"' in s:
            # the page already states its facts in cards; the table is the duplicate
            s, n = TABLE.subn("", s, count=1)
            removed += n
        if 'class="side"' in s and "</head>" in s:
            if 'data-fx="owndesk"' in s:
                s = re.sub(r'<style data-fx="owndesk">.*?</style>', STYLE_OWNDESK, s, count=1, flags=re.S)
            else:
                s = s.replace("</head>", STYLE_OWNDESK + "</head>", 1)
        if "</head>" in s and 'data-fx="icons"' in s:
            s = re.sub(r'<style data-fx="icons">.*?</style>', STYLE_ICONS, s, count=1, flags=re.S)
        elif "</head>" in s and 'class="info-card"' in s:
            s = s.replace("</head>", STYLE_ICONS + "</head>", 1)
            added += 1
        if s != old:
            open(f, "w", encoding="utf-8").write(s)
    print("templates: %d duplicate fact tables removed, %d pages given icon styling"
          % (removed, added))


if __name__ == "__main__":
    main()
