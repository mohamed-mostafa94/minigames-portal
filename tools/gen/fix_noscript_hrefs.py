#!/usr/bin/env python3
"""A game link inside <noscript> has to be absolute, or it points inside the shelf.

On category/puzzle the fallback list carried href="game/block-puzzle-2026/", which a
browser without JavaScript resolves to /category/puzzle/game/block-puzzle-2026/ - a 404
for the one audience that list exists for. Every game href in a noscript list is made
absolute. Idempotent.
"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAT = re.compile(r'(<li><a href=")(?:\.\./)*(game/[a-z0-9-]+/)(")')

changed = []
for p in sorted(ROOT.rglob("index.html")):
    if any(x in p.parts for x in (".git", "node_modules", "tmpcopy")):
        continue
    s = p.read_text(encoding="utf-8", errors="ignore")
    if "<noscript>" not in s:
        continue
    out = PAT.sub(lambda m: m.group(1) + "/" + m.group(2) + m.group(3), s)
    if out != s:
        p.write_text(out, encoding="utf-8")
        changed.append(p.relative_to(ROOT).as_posix())
print("noscript hrefs: %d files changed" % len(changed))
for c in changed[:5]:
    print("  " + c)
