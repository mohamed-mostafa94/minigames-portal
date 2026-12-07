#!/usr/bin/env python3
"""The expanded panel: let the frame's own aspect ratio decide its height.

The page's Expand handler writes an inline width and height on the frame, sized
for the game's full frame (--gar). The expanded rule overrode the width with
!important but left the height inline, so the frame kept the handler's height
and the aspect ratio was ignored: 2048 at 390x844 measured 390x561, an 0.695
box around a 0.800 playfield, so the game letterboxed inside its own frame.

`height:auto !important` puts the height back on the aspect ratio: 390x488 at
390x844, 595x744 at 1280x800, the whole playfield inside the panel with no crop.

Idempotent: only the form without !important matches.
"""
import pathlib

OLD = ("body.expanded .stage-frame{aspect-ratio:var(--gpos,var(--gar,4/3)) !important;flex:0 1 auto;"
       "width:min(100%,calc((100dvh - 56px) * var(--gposr,0.75))) !important;max-width:none !important;"
       "height:auto;max-height:calc(100dvh - 56px);")
NEW = OLD.replace("height:auto;", "height:auto !important;")

changed = []
for p in sorted(pathlib.Path(".").rglob("*.html")):
    if ".git" in p.parts:
        continue
    s = p.read_text(encoding="utf-8")
    if OLD not in s:
        continue
    p.write_text(s.replace(OLD, NEW), encoding="utf-8")
    changed.append(str(p))

print("patched", len(changed), "files")
left = [str(p) for p in pathlib.Path(".").rglob("*.html")
        if ".git" not in p.parts and OLD in p.read_text(encoding="utf-8")]
print("still without the override:", len(left))
