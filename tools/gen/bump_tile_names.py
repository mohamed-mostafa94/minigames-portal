#!/usr/bin/env python3
"""Point the pages at a new name for tiles that were recaptured.

/assets/*.webp is immutable for a year, so replacing the bytes at an old name never
reaches anyone who already loaded it. Every recaptured tile gets -v3 files and every
reference to the old name in the HTML is rewritten. Runs after the builders, so their
freshly written -v2 references are caught too. Idempotent: once rewritten, there is
nothing left to match.
"""
import pathlib

SLUGS = ["combat-landing", "boxing-stars", "boxing-hero-punch-champions", "basketball-stars", "bomber-friends", "yenemy-io", "knockback-knights", "drunken-duel", "green-slaughter"]
OLD = ".v2.webp"
NEW = ".v3.webp"

changed = 0
for p in sorted(pathlib.Path(".").rglob("*.html")):
    if ".git" in p.parts:
        continue
    s = p.read_text(encoding="utf-8")
    o = s
    for slug in SLUGS:
        for size in (120, 240):
            s = s.replace("%s-%d%s" % (slug, size, OLD), "%s-%d%s" % (slug, size, NEW))
    if s != o:
        p.write_text(s, encoding="utf-8")
        changed += 1
print("pages repointed:", changed)
