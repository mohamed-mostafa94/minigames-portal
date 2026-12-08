#!/usr/bin/env python3
"""Drop the footer "Cards" link.

The cards category was deleted by instruction, so a footer link labelled Cards (ورق,
Cartes) that lands on the whole catalogue is a leftover. The link is removed from every
rendered page; the rule is a line of the footer and nothing else, so a rerun finds
nothing left to match.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAT = re.compile(r'^[ \t]*<a href="[^"]*category/cards/">[^<]*</a>[ \t]*\n', re.M)

changed = 0
for p in sorted(ROOT.rglob("*.html")):
    if ".git" in p.parts:
        continue
    s = p.read_text(encoding="utf-8")
    new, n = PAT.subn("", s)
    if n:
        p.write_text(new, encoding="utf-8")
        changed += 1
print("pages with the footer Cards link removed: %d" % changed)
