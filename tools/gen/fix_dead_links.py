#!/usr/bin/env python3
"""Three kinds of link that go nowhere, removed at the source.

1. A "similar games" card whose game is not in catalogue.json. Nine slugs (27 URLs with
   ar/fr) were dropped from the catalogue but their cards stayed, so 50 pages linked to a
   404. Measured 12 Dec: 1,073 dead page-hits across 1,611 pages.
2. `/ar/shared/…` and `/fr/shared/…`: only /shared/ exists, so every ar/fr owned-game page
   sent a preload to a 404.
3. Legal source fragments under tools/gen/legal/ carry `../privacy/`, which resolves
   inside tools/gen/ once the fragment is read as a file. Made absolute.

Idempotent: a page with nothing to fix is not rewritten.
    python3 tools/gen/fix_dead_links.py
"""
import json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
CAT = json.loads((ROOT / "tools/gen/catalogue.json").read_text(encoding="utf-8"))
SLUGS = {g["slug"] for g in (CAT if isinstance(CAT, list) else CAT["games"])}

CARD = re.compile(r'<a href="(?:/(?:ar|fr))?/game/([a-z0-9-]+)/"[^>]*>.*?</a>', re.S)
SHARED = re.compile(r'"/?(?:ar|fr)/shared/([a-z0-9._-]+)"')
REL = re.compile(r'href="\.\./([a-z-]+/)"')
# `../..//assets/...` is a network-path reference to a host called "assets": it has to be
# absolute to resolve at all. Same for the icon extension the file does not have.
ASSET = re.compile(r'"(?:\.\./)+/assets/')
ICONEXT = re.compile(r'"/assets/icons/([a-z0-9-]+)-(\d+)\.v(\d+)\.png"')

removed = shared = legal = 0
pages_touched = 0
for p in sorted(ROOT.rglob("*.html")):
    if any(x in p.parts for x in (".git", "tmpcopy", "node_modules", "dist")):
        continue
    s = p.read_text(encoding="utf-8", errors="ignore")
    out = s

    def sub(m):
        global removed
        if m.group(1) in SLUGS:
            return m.group(0)
        removed += 1
        return ""

    out = CARD.sub(sub, out)
    out2, n = SHARED.subn(lambda m: '"/shared/%s"' % m.group(1), out)
    shared += n
    out = out2
    out, n3 = ASSET.subn('"/assets/', out)
    shared += n3

    def iconext(m):
        global removed
        png = ROOT / "assets" / "icons" / ("%s-%s.v%s.png" % (m.group(1), m.group(2), m.group(3)))
        if png.exists():
            return m.group(0)
        webp = ROOT / "assets" / "icons" / ("%s-%s.v%s.webp" % (m.group(1), m.group(2), m.group(3)))
        return '"/assets/icons/%s"' % webp.name if webp.exists() else m.group(0)

    out = ICONEXT.sub(iconext, out)
    if "tools/gen/legal" in p.as_posix():
        out3, n2 = REL.subn(lambda m: 'href="/%s"' % m.group(1), out)
        legal += n2
        out = out3
    if out != s:
        p.write_text(out, encoding="utf-8")
        pages_touched += 1

print("dead cards removed %d | lang shared refs %d | legal relative hrefs %d | pages changed %d"
      % (removed, shared, legal, pages_touched))
