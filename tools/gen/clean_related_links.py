#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""clean_related_links.py — remove related-game links that point at a game nobody can publish.

Main, 18 Dec 2026 21:20: no listing surface may link an unpublished game. fix_unpublished_cards.py
covers the home page, /games/ and the category grids; the related-game strip inside every game page
is a different shape and was left behind (858 links after the grids were cleaned).

The published set is registry.json, the same set the sitemap and the listing gate use.

    python3 tools/gen/clean_related_links.py [--check]
"""
import json, pathlib, re, sys

VERSION = "v1.0-2026-12-18"
ROOT = pathlib.Path(__file__).resolve().parents[2]
LINK = re.compile(r'<a\b[^>]*href="(?:https://boxgames\.online)?/(?:ar/|fr/)?game/([a-z0-9-]+)/"[^>]*>.*?</a\s*>',
                  re.S)
HREF = re.compile(r'href="(?:https://boxgames\.online)?/(?:ar/|fr/)?game/([a-z0-9-]+)/"')


def published():
    reg = json.loads((ROOT / "registry.json").read_text(encoding="utf-8"))
    return {g["slug"] for g in reg.get("games", []) if g.get("status") == "published"}


def self_slug(p):
    """A page's own slug: its language switcher and footer link to itself, and that is navigation,
    not a listing of another game. Never removed."""
    return p.parent.name


def pages():
    for lang in ("", "ar/", "fr/"):
        yield from sorted((ROOT / lang / "game").glob("*/index.html"))


def main(argv):
    check = "--check" in argv
    pub = published()
    removed, touched, slugs = 0, 0, set()
    for p in pages():
        old = p.read_text(encoding="utf-8")
        me = self_slug(p)
        hits = [m.group(1) for m in LINK.finditer(old) if m.group(1) not in pub and m.group(1) != me]
        if not hits:
            continue
        new = LINK.sub(lambda m: "" if (m.group(1) not in pub and m.group(1) != me) else m.group(0), old)
        left = [m.group(1) for m in HREF.finditer(new) if m.group(1) not in pub and m.group(1) != me]
        if left:
            print("REFUSED: %s still links %s after cleaning - stopping rather than leaving it half done"
                  % (p.relative_to(ROOT), ", ".join(sorted(set(left))[:5])))
            return 2
        removed += len(hits)
        touched += 1
        slugs.update(hits)
        if not check:
            p.write_text(new, encoding="utf-8")
    print("related links %s | %d link(s) removed from %d page(s) | %d slug(s)"
          % (VERSION + (" (--check)" if check else ""), removed, touched, len(slugs)))
    if slugs:
        print(" ".join(sorted(slugs)))
    return 1 if (check and removed) else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
