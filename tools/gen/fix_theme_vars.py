#!/usr/bin/env python3
"""Give every page the theme variables, so light and dark are both a real choice.

The palette lives in one block in index.html: :root for light, a prefers-color-scheme:dark
override, and :root[data-theme="light"] / [data-theme="dark"] for the visitor's own
choice. The game pages never carried that block, so every var(--bg,#0d0b1e) fell back to
the dark value and the page was dark in both themes - which is what "the old version looks
broken" was: on a phone in dark mode the fixed bottom bar sat over dark content with no
light palette behind it.

The block is copied from index.html, so there is one definition on the site. Idempotent.
"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
SKIP = (".git", "tmpcopy", "node_modules", "dist", "tools")

src = (ROOT / "index.html").read_text(encoding="utf-8")
start = src.index(":root{--bg1:")
end = src.index("html,body{background:var(--bg)}")
BLOCK = src[start:end].strip()

OWNED = [l.strip() for l in (ROOT / "tools/gen/owned-slugs.txt").read_text().split() if l.strip()]

changed = []
for p in sorted(ROOT.rglob("*.html")):
    if any(x in p.parts for x in SKIP):
        continue
    s = p.read_text(encoding="utf-8", errors="ignore")
    if "</head>" not in s or 'data-fx="themevars"' in s:
        continue
    # A page that already defines its own colours keeps them; it only gets the block when it
    # is one of the owner's own games, where the older palette is what reads as "a different
    # template". Placed last in head so it wins over the older :root.
    owned = p.parent.name in OWNED and p.parts[-3] == "game" or (len(p.parts) >= 4 and p.parts[-3] == "game" and p.parts[-2] in OWNED)
    if "--bg:" in s and not owned:
        continue
    p.write_text(s.replace("</head>", '<style data-fx="themevars">%s</style></head>' % BLOCK, 1),
                 encoding="utf-8")
    changed.append(p.relative_to(ROOT).as_posix())

for t in ("en", "ar", "fr"):
    tp = ROOT / "tools/gen/template" / ("%s.tpl" % t)
    if tp.exists():
        s = tp.read_text(encoding="utf-8")
        if "--bg:" not in s:
            tp.write_text(s.replace("</head>", '<style data-fx="themevars">%s</style></head>' % BLOCK, 1),
                          encoding="utf-8")
            changed.append(tp.relative_to(ROOT).as_posix())

print("theme vars: %d files changed (block %d bytes)" % (len(changed), len(BLOCK)))
for c in changed[:5]:
    print("  " + c)
