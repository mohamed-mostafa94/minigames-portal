#!/usr/bin/env python3
"""Reviewer defects 4 and 5.

4. A portrait game at 1280x800 without Expand left the stage 558px wide around a
   416px playfield: the frame is capped by (72vh - 56px) * --gcardr while the
   stage took its width from a separate 84vh formula, so 71px of stage
   background showed on each side. The stage now uses the frame's own formula
   plus its 1px border, so the panel hugs the playfield. Landscape cards carry
   no --gcardr cap and are untouched (864x575 before and after).

5. On a short page the footer sat straight under the content with the rest of
   the viewport empty (/search/ with no results at 1280x1400 left 791px under
   it). Body becomes a column at least as tall as the viewport and the footer
   takes the space above it: gap under the footer 0 at 1280x1400, and the
   footer's own 26px gap above it is unchanged on long pages.

Idempotent: files already carrying the marker are skipped.
"""
import pathlib

MARK = '<style data-fx="fit">'
CSS = (
    '<style data-fx="fit">'
    ".b2-gcard.b2-gcard-narrow .stage{"
    "width:min(100%,calc((72vh - 56px) * var(--gcardr,1) + 2px));max-width:100%}"
    "body:has(>.homefoot){display:flex;flex-direction:column;min-height:100dvh}"
    "body:has(>.homefoot)>.homefoot{margin-top:auto}"
    "</style>"
)

changed = []
for p in sorted(pathlib.Path(".").rglob("*.html")):
    if ".git" in p.parts or p.parts[0] == "proto":
        continue
    s = p.read_text(encoding="utf-8")
    if MARK in s:
        continue
    if "</head>" not in s:
        print("no head:", p)
        continue
    p.write_text(s.replace("</head>", CSS + "</head>", 1), encoding="utf-8")
    changed.append(str(p))

print("patched", len(changed), "files")
left = [str(p) for p in pathlib.Path(".").rglob("*.html")
        if ".git" not in p.parts and p.parts[0] != "proto" and MARK not in p.read_text(encoding="utf-8")]
print("missing marker after run:", len(left))
