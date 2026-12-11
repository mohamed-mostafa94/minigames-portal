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
    # this page was capped at 1060px and its frame came out phone-sized on a desktop
    'body:has(.side) .wrap{max-width:1280px}'
    'body:has(.side) .layout{grid-template-columns:minmax(0,7fr) minmax(320px,4fr)!important;'
    'gap:22px!important;align-items:start!important}'
    'body:has(.side) .stage-frame{height:min(74vh,720px)!important;width:auto!important;'
    'max-width:100%!important;aspect-ratio:var(--gar,4/3)!important;margin-inline:auto!important}'
    'body:has(.side) .stage-frame iframe{width:100%!important;height:100%!important}'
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
