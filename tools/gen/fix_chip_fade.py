#!/usr/bin/env python3
"""The chip fade is the page colour, not a fixed dark purple.

`.b2-chipwrap::after` draws a gradient over a scrollable chip row so the row reads as
"more to the side". The colours were typed for the old dark page: rgba(26,16,58,.97) is a
near-black purple, so on the light theme it paints a dark smudge over the chips - on 1,550
pages. The end colour is the page background now, so the fade disappears into whichever
theme is on. Idempotent.
"""
import pathlib

OLD = ("linear-gradient(to right,rgba(26,16,58,0),rgba(26,16,58,.97))",
       "linear-gradient(to left,rgba(26,16,58,0),rgba(26,16,58,.97))")
NEW = ("linear-gradient(to right,transparent,var(--bg))",
       "linear-gradient(to left,transparent,var(--bg))")

changed = 0
for p in sorted(pathlib.Path(".").rglob("*.html")):
    if any(x in p.parts for x in (".git", "tmpcopy", "node_modules", "dist", "tools")):
        continue
    s = p.read_text(encoding="utf-8", errors="ignore")
    out = s.replace(OLD[0], NEW[0]).replace(OLD[1], NEW[1])
    if out != s:
        p.write_text(out, encoding="utf-8")
        changed += 1
print("chip fade: %d pages changed" % changed)
