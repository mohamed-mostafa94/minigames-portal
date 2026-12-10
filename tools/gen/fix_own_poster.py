#!/usr/bin/env python3
"""The poster behind the play button on our own game pages is the game's own 9:16 frame art.

Alnaji's pack pages carried a screenshot there; the frame master is the image cut for that
box, so it replaces it in all three languages. The depth of the relative path differs
between /game/ and /ar/game/, so the prefix is kept as found.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
FRAME = {"alnaji": "assets/own/alnaji-frame-9x16.png", "arrowmiz": "assets/own/arrowmiz-frame-9x16.png"}
OLD = {"alnaji": r"assets/shots/alnaji-1-v1\.webp"}
changed = 0
for slug, new in FRAME.items():
    for lang in ("", "ar/", "fr/"):
        p = ROOT / lang / "game" / slug / "index.html"
        if not p.exists():
            continue
        s = p.read_text(encoding="utf-8")
        # the page's own depth to the site root, counted from where it sits, never guessed
        up = "../" * len(p.relative_to(ROOT).parts[:-1])
        pat = r"(?:\.\./)+assets/(?:shots/alnaji-1-v1\.webp|own/%s-frame-9x16\.png)" % slug
        if not re.search(pat, s):
            continue
        s2 = re.sub(pat, up + new, s)
        if s2 != s:
            p.write_text(s2, encoding="utf-8")
            changed += 1
print("fix_own_poster: %d pages now use the frame art" % changed)
