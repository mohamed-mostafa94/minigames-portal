#!/usr/bin/env python3
"""Arrow Maze's game page, built from the writer's copy like every other game page."""
import sys
import pathlib

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_gm  # noqa: E402

made = 0
for lang in ("en", "ar", "fr"):
    out = build_gm.build("arrowmiz", lang)
    if out:
        made += 1
print("build_arrowmiz_page: %d pages built" % made)
