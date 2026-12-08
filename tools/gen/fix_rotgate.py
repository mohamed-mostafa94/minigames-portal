#!/usr/bin/env python3
"""The rotate gate on underwater: Play waits for the turn instead of loading a blank box.

underwater is a landscape game and its page already tells a phone held upright to turn.
This marks the three language pages so the player script holds the poster and the cue
until the phone is sideways, then starts the game by itself. Idempotent.
"""
import pathlib

PAGES = ["game/underwater/index.html", "ar/game/underwater/index.html", "fr/game/underwater/index.html"]
changed = 0
for rel in PAGES:
    p = pathlib.Path(rel)
    if not p.exists():
        print("missing:", rel)
        continue
    s = p.read_text(encoding="utf-8")
    if 'data-rotgate' in s:
        continue
    i = s.find("<html")
    if i < 0:
        print("no html tag:", rel)
        continue
    j = s.find(">", i)
    p.write_text(s[:j] + " data-rotgate" + s[j:], encoding="utf-8")
    changed += 1
print("rotgate marked:", changed)
