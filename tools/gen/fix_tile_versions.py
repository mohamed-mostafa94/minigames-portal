#!/usr/bin/env python3
"""Point every tile reference at a version of the file that exists.

A tile is named <slug>-240.vN.webp, and the version moves when the art is rebuilt. A page that
asks for a version nobody wrote serves a 404 and the tile falls back to the placeholder, so this
rewrites each reference to the newest version on disk for that slug and size. Idempotent: a
reference that already points at the newest file is left alone.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
ICONS = ROOT / "assets" / "icons"
REF = re.compile(r"([a-z0-9-]+)-(120|240)\.v(\d)\.webp")


def newest(slug, size):
    best = None
    for p in ICONS.glob("%s-%s.v*.webp" % (slug, size)):
        m = re.search(r"\.v(\d)\.webp$", p.name)
        if m and (best is None or int(m.group(1)) > best):
            best = int(m.group(1))
    return best


def main():
    changed = fixed = 0
    cache = {}
    for f in ROOT.rglob("*.html"):
        if "node_modules" in f.parts:
            continue
        s = f.read_text(encoding="utf-8")
        def sub(m):
            slug, size, ver = m.group(1), m.group(2), int(m.group(3))
            key = (slug, size)
            # Point at the newest version even when the old file still exists: the newest tile is
            # the current art, and a page left on v3 kept serving the unframed icons after the
            # house frame shipped as v4. Only a slug with nothing on disk is left as it is.
            if key not in cache:
                cache[key] = newest(slug, size)
            n = cache[key]
            if n is None or n == ver:
                return m.group(0)
            nonlocal fixed
            fixed += 1
            return "%s-%s.v%d.webp" % (slug, size, n)
        new = REF.sub(sub, s)
        if new != s:
            changed += 1
            f.write_text(new, encoding="utf-8")
    print("tile versions: %d pages rewritten, %d references moved to an existing file" % (changed, fixed))


if __name__ == "__main__":
    main()
