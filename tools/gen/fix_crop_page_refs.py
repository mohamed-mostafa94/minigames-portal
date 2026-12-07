#!/usr/bin/env python3
"""Clear the crop-relative 'this page' lines from rotative-pipes-puzzle and
rope-bowing-puzzle (English), the same class we deleted from kaiten-sushi and
monster-go: the body may not talk about our picture, our crop or our captures.

Each replacement keeps the writer's description of what is on screen and drops the
pointer at the page itself. One whole paragraph in rotative is pure reviewer voice
about what "those captures prove", so it goes.
"""
import sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]

PAIRS = [
    # rotative-pipes-puzzle, EN
    ("game/rotative-pipes-puzzle/index.html",
     "There is no timer on the screens this page shows, and no score,",
     "There is no timer anywhere on screen, and no score,"),
    ("game/rotative-pipes-puzzle/index.html",
     "<p>It is worth being exact about what those captures prove. They prove the game loads, that it reaches a numbered level, that a tap turns a piece, and that the goal is stated on screen. They do not prove that the game recognises a solved board, because none of my taps finished one, and they do not show what happens on level two. Those are the two things I would want to see before calling the whole loop verified, and neither is a reason to doubt the game: it is a reason to be careful with the words on this page.</p>\n",
     ""),
    ("game/rotative-pipes-puzzle/index.html",
     "The picture on this page is the first level part-way through a solve. The background is a flat light grey and it fills the whole frame.",
     "The first level part-way through a solve looks like this. The background is a flat light grey and it fills the whole screen."),
    ("game/rotative-pipes-puzzle/index.html",
     "In the frame on this page there is a capped piece on the left edge,",
     "On the first level there is a capped piece on the left edge,"),
    # rope-bowing-puzzle, EN
    ("game/rope-bowing-puzzle/index.html",
     "The picture on this page is the moment before the cut. The background is a plain bright green with a soft gradient, and it fills the whole frame.",
     "The opening screen is the moment before the cut. The background is a plain bright green with a soft gradient, and it fills the whole screen."),
]

errors = []
for rel, old, new in PAIRS:
    p = ROOT / rel
    s = p.read_text(encoding="utf-8")
    if s.count(old) != 1:
        errors.append(f"{rel}: '{old[:60]}' appears {s.count(old)} times")
        continue
    p.write_text(s.replace(old, new), encoding="utf-8")

# nothing crop-relative may be left in these two files
import re
for rel in ["game/rotative-pipes-puzzle/index.html", "game/rope-bowing-puzzle/index.html"]:
    s = (ROOT / rel).read_text(encoding="utf-8")
    for pat in ["this page", "those captures", "the picture on", "in the frame on"]:
        if pat in s.lower():
            errors.append(f"{rel}: still contains '{pat}'")

if errors:
    print("REFUSED"); [print("  -", e) for e in errors]; sys.exit(1)
print("applied", len(PAIRS), "replacements; both files clean")
