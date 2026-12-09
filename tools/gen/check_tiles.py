#!/usr/bin/env python3
"""Fail the build if any tile a page asks for is not on disk.

A 404 tile shows the BOX GAMES placeholder, which is worse than a plain missing image because it
looks deliberate. This walks every built page, resolves each tile reference against assets/icons
and stops the build on the first missing file.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
ICONS = ROOT / "assets" / "icons"
REF = re.compile(r"/assets/icons/([a-z0-9-]+-\d+\.v\d+\.webp)")


def main():
    missing = []
    seen = 0
    for f in ROOT.rglob("*.html"):
        if "node_modules" in f.parts:
            continue
        for name in set(REF.findall(f.read_text(encoding="utf-8"))):
            seen += 1
            if not (ICONS / name).exists():
                missing.append((str(f.relative_to(ROOT)), name))
    if missing:
        for f, n in missing[:20]:
            print("MISSING %s -> %s" % (f, n))
        raise SystemExit("check_tiles: %d tile references with no file" % len(missing))
    print("check_tiles: %d tile references, all present" % seen)


if __name__ == "__main__":
    main()
