#!/usr/bin/env python3
"""Point the pages at a new name for tiles that were recaptured.

/assets/*.webp is immutable for a year, so replacing the bytes at an old name never
reaches anyone who already loaded it. Every recaptured tile gets -v3 files and every
reference to the old name in the HTML is rewritten. Runs after the builders, so their
freshly written -v2 references are caught too. Idempotent: once rewritten, there is
nothing left to match.

One pass per page. The first version asked, for every page, one str.replace per slug and
size — some six hundred slugs times two sizes times four old names, over a string the size
of a rendered page. Measured 11 December 2026 on this tree: more than a hundred seconds,
which is longer than a single build window, so a full rebuild could not finish. The rule is
the same rule; it is now one regular expression over the page with a slug-to-version table
behind it, and pages with no old reference in them are skipped before any substitution.
"""
import pathlib
import re

SLUGS = ["combat-landing", "boxing-stars", "boxing-hero-punch-champions", "basketball-stars", "bomber-friends", "yenemy-io", "knockback-knights", "drunken-duel", "green-slaughter"]
# Tiles rebuilt from the publisher's cover art (tools/gen/cover_tiles.py) are named -v3, so
# the pages have to point at them. Read from the directory rather than a list that would go
# stale: whatever has a v3 tile is referenced as v3, and a game without one keeps its icon.
_icons = pathlib.Path(__file__).resolve().parents[2] / "assets" / "icons"
SLUGS += sorted({p.name[:-len("-240.v3.webp")] for p in _icons.glob("*-240.v3.webp")} - set(SLUGS))
# Tiles composed for games with no cover (tools/gen/name_tiles.py) are -v4, and v4 wins over
# v3 for a slug that has both, which is the order the two passes below ran in.
V4 = sorted({p.name[:-len("-240.v4.webp")] for p in _icons.glob("*-240.v4.webp")})

TARGET = {}
for _slug in SLUGS:
    TARGET[_slug] = "v3"
for _slug in V4:
    TARGET[_slug] = "v4"

REF = re.compile(r"/([a-z0-9][a-z0-9-]*)-(120|240)\.v[234]\.webp")


def _swap(m):
    slug, size = m.group(1), m.group(2)
    want = TARGET.get(slug)
    if not want:
        return m.group(0)
    return "/%s-%s.%s.webp" % (slug, size, want)


def main() -> int:
    changed = 0
    for p in sorted(pathlib.Path(".").rglob("*.html")):
        if ".git" in p.parts:
            continue
        s = p.read_text(encoding="utf-8")
        if ".v2.webp" not in s and ".v3.webp" not in s:
            continue
        new = REF.sub(_swap, s)
        if new != s:
            p.write_text(new, encoding="utf-8")
            changed += 1
    print("pages repointed:", changed)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
