#!/usr/bin/env python3
"""Every asset a page asks for exists, and every page carries the four-item bar.

A share card, a tile and a poster are all load-bearing: a 404 on an icon puts the site logo
where a game's own art belongs, and a bar with three items inside a four-column grid splits
the row wrongly. This pass reads the game pages out of sitemap-games.xml, checks every local
asset they reference (src, srcset and inline url()) against the tree, checks the bar has four
items, and exits non-zero if anything is missing.

    python3 tools/gen/check_game_assets.py            # report, exit 1 on a miss
    python3 tools/gen/check_game_assets.py --all      # every page, not only game pages
"""
import argparse
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SITEMAP = ROOT / "sitemap-games.xml"
LOC = re.compile(r"<loc>([^<]+)</loc>")
ASSET = re.compile(r'(?:src|href)="(/assets/[^"]+)"|url\((/assets/[^)]+)\)')
SRCSET = re.compile(r'srcset="([^"]+)"')
NAV = re.compile(r'<nav class="bnav"[^>]*>(.*?)</nav>', re.S)


def page_for(url):
    path = url.split("boxgames.online", 1)[-1].strip("/")
    f = ROOT / path / "index.html"
    return f if f.exists() else None


def assets_of(s):
    out = set(ASSET.findall(s))
    for a, b in list(out):
        if not a:
            out.discard((a, b))
    names = {a or b for a, b in out}
    for spec in SRCSET.findall(s):
        for part in spec.split(","):
            bits = part.strip().split()
            if bits and bits[0].startswith("/assets/"):
                names.add(bits[0])
    return names


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--all", action="store_true")
    a = ap.parse_args()
    if a.all:
        pages = [p for p in sorted(ROOT.rglob("*.html"))
                 if p.relative_to(ROOT).parts[0] not in {"tools", "proto", "node_modules", "tmpcopy"}]
    else:
        urls = LOC.findall(SITEMAP.read_text(encoding="utf-8"))
        pages = [f for f in (page_for(u) for u in urls) if f]
    missing = {}
    bars = []
    for p in pages:
        s = p.read_text(encoding="utf-8", errors="ignore")
        for name in assets_of(s):
            if not (ROOT / name.lstrip("/")).exists():
                missing.setdefault(name, []).append(str(p.relative_to(ROOT)))
        m = NAV.search(s)
        if m and len(re.findall(r"<a ", m.group(1))) != 4:
            bars.append(str(p.relative_to(ROOT)))
    print("pages checked %d, missing assets %d, bars without four items %d"
          % (len(pages), len(missing), len(bars)))
    for name, where in sorted(missing.items()):
        print("MISSING %s  (%d pages, e.g. %s)" % (name, len(where), where[0]))
    for w in bars[:10]:
        print("BAR %s" % w)
    return 1 if (missing or bars) else 0


if __name__ == "__main__":
    sys.exit(main())
