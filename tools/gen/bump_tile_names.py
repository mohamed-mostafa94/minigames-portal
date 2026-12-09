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
# Tiles rebuilt from the publisher's cover art (tools/gen/cover_tiles.py) are named -v3, so
# the pages have to point at them. Read from the directory rather than a list that would go
# stale: whatever has a v3 tile is referenced as v3, and a game without one keeps its icon.
_icons = pathlib.Path(__file__).resolve().parents[2] / "assets" / "icons"
SLUGS += sorted({p.name[:-len("-240.v3.webp")] for p in _icons.glob("*-240.v3.webp")} - set(SLUGS))
OLD = ".v2.webp"
NEW = ".v3.webp"
# Tiles composed for games with no cover (tools/gen/name_tiles.py) are -v4.
V4 = sorted({p.name[:-len("-240.v4.webp")] for p in _icons.glob("*-240.v4.webp")})

changed = 0
for p in sorted(pathlib.Path(".").rglob("*.html")):
    if ".git" in p.parts:
        continue
    s = p.read_text(encoding="utf-8")
    o = s
    for slug in SLUGS:
        for size in (120, 240):
            s = s.replace("%s-%d%s" % (slug, size, OLD), "%s-%d%s" % (slug, size, NEW))
    for slug in V4:
        for size in (120, 240):
            for old in (".v2.webp", ".v3.webp"):
                s = s.replace("%s-%d%s" % (slug, size, old), "%s-%d.v4.webp" % (slug, size))
    if s != o:
        p.write_text(s, encoding="utf-8")
        changed += 1
print("pages repointed:", changed)
