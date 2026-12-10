#!/usr/bin/env python3
"""Repair an asset reference that carries the fingerprint twice.

A page asked for assets/site.<hash>.js<hash> - the hash appended to a name that already had
one - which is a 404, so the drawer and language menu script never loaded on those pages.
The bundle itself is fine; only the reference is wrong. This rewrites the doubled tail back to
a single .js / .css and leaves every other character alone. Idempotent, and it runs after
fix_asset_refs so a rebuild cannot put the doubling back on the served pages.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAT = re.compile(r'(assets/[A-Za-z0-9_.\-]+\.(?:js|css))([0-9a-f]{6,})(?=["\'\s>])')


def main():
    n = files = 0
    for p in list(ROOT.glob("game/*/index.html")) + list(ROOT.glob("ar/game/*/index.html")) + list(ROOT.glob("fr/game/*/index.html")):
        t = p.read_text(encoding="utf-8")
        new, k = PAT.subn(r"\1", t)
        if k:
            p.write_text(new, encoding="utf-8")
            files += 1
            n += k
    print("doubled asset references repaired: %d on %d pages" % (n, files))


if __name__ == "__main__":
    main()
