#!/usr/bin/env python3
"""Defect 6: the tile grid at landscape-phone width.

Above 760px the grid is a fixed ten columns. At 844px wide, a landscape phone,
that gives 69px tiles with 51px of usable name width, and 66 of the 83 names on
/category/puzzle/ overflow into fragments. The count is now derived from the
width in the 760-960px band: at 844 that is six columns of about 122px, the
same tile size the phone layout uses, where no name overflows. Wider and
narrower viewports are untouched: 1280 still lays out ten columns of 112px.

Idempotent: files already carrying the marker are skipped.
"""
import pathlib

MARK = '<style data-fx="grid">'
CSS = ('<style data-fx="grid">'
       "@media(min-width:760px) and (max-width:960px){"
       ".b2-g{grid-template-columns:repeat(auto-fill,minmax(110px,1fr))}}"
       "</style>")

changed = []
for p in sorted(pathlib.Path(".").rglob("*.html")):
    if ".git" in p.parts:
        continue
    s = p.read_text(encoding="utf-8")
    if MARK in s or 'class="b2-g"' not in s:
        continue
    p.write_text(s.replace("</head>", CSS + "</head>", 1), encoding="utf-8")
    changed.append(str(p))

print("patched", len(changed), "files")
