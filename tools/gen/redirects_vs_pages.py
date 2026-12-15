#!/usr/bin/env python3
"""A redirect must not point away from a page that exists.

basket-random shipped as a real page and still answered 301 to /games/ from an old retirement
rule in _redirects, so the visitor and Google both got the listing page - a soft 404 with the
page's own URL. This reads _redirects and fails when a rule's source is a page in the tree.

  python3 tools/gen/redirects_vs_pages.py
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
RULE = re.compile(r'^(\S+)\s+(\S+)\s+(\d+)')


def main():
    bad = []
    for line in (ROOT / "_redirects").read_text(encoding="utf-8").splitlines():
        m = RULE.match(line.strip())
        if not m:
            continue
        src = m.group(1)
        slug = None
        for prefix in ("/game/", "/ar/game/", "/fr/game/"):
            if src.startswith(prefix):
                slug = src[len(prefix):].split("/")[0].strip("*")
        if not slug:
            continue
        if (ROOT / "game" / slug / "index.html").exists():
            bad.append((line.strip(), slug))
    for line, slug in bad:
        print("REDIRECT %-60s page exists: game/%s/" % (line, slug))
    print("redirects vs pages: %d rule(s) hide a page that exists" % len(bad))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
