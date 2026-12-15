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

# A rule may point away from a page that stays in the tree only when that is the recorded decision.
# 15 Dec 2026: grass-cutting-puzzle showed a game the provider no longer serves under that slug; the
# three page files stay (nothing deleted, they answer noindex,follow) and the URL goes to
# lawn-mower-puzzle in the same language. Main approved the 301 for these three paths only.
KEEPS_PAGE = {
    "/game/grass-cutting-puzzle*": "moved to lawn-mower-puzzle; page kept and noindex (Main, 15 Dec 2026)",
    "/ar/game/grass-cutting-puzzle*": "moved to lawn-mower-puzzle; page kept and noindex (Main, 15 Dec 2026)",
    "/fr/game/grass-cutting-puzzle*": "moved to lawn-mower-puzzle; page kept and noindex (Main, 15 Dec 2026)",
}


def main():
    bad = []
    deliberate = []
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
            if src in KEEPS_PAGE:
                deliberate.append((src, KEEPS_PAGE[src]))
            else:
                bad.append((line.strip(), slug))
    for src, reason in deliberate:
        print("DELIBERATE %-52s page stays: %s" % (src, reason))
    for line, slug in bad:
        print("REDIRECT %-60s page exists: game/%s/" % (line, slug))
    print("redirects vs pages: %d rule(s) hide a page that exists" % len(bad))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
