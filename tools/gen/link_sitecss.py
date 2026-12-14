#!/usr/bin/env python3
"""Put one shared stylesheet on every page, so a CSS change is one file and not 1716.

Main, 14 Dec 2026: assets/site.css existed and no page linked it. Every page carries its own
inline <style>, so a shape tweak had to be written into every file.

The link goes FIRST in the head, before the page's own inline styles, on purpose. At equal
specificity the later rule wins, so a shared file placed last would outrank the inline rules
and restyle pages that already look right. Placed first, it only supplies what the page does not
set itself, and a rule that must beat an inline one is written with higher specificity.
"""
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SKIP = ("play/", "play-ext/", "arena/", "dist/", "proto/", "tmpcopy/", "test/", "tools/",
        "shared/", "functions/", "assets/", "downloads/")
LINK = '<link rel="stylesheet" href="/assets/overrides.css">\n'


def main(argv):
    n = 0
    for p in sorted(ROOT.rglob("*.html")):
        rel = p.relative_to(ROOT).as_posix()
        if rel.startswith(SKIP):
            continue
        s = p.read_text(encoding="utf-8")
        if "/assets/overrides.css" in s or "</head>" not in s:
            continue
        p.write_text(s.replace("</head>", LINK + "</head>", 1), encoding="utf-8")
        n += 1
    print("site.css linked on %d page(s)" % n)


if __name__ == "__main__":
    main(sys.argv[1:])
