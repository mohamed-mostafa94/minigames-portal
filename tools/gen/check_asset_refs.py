#!/usr/bin/env python3
"""Fail the build when a page asks for an asset that is not on disk.

This is the half of the image check that can run before a push. The other half - does the
live host answer 200 - can only run after the deploy, and lives in scan_images_live.py.

Main, 16 Dec 2026: a poster and five social preview images were referenced by pages and did
not exist. Nothing in the build looked at the tree for that, so they shipped and a visitor
saw a broken background on the first screen.

    python3 tools/gen/check_asset_refs.py        # exit 1 and list every missing reference
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
REF = re.compile(r'/assets/[A-Za-z0-9._/+-]+\.(?:webp|png|jpg|jpeg|svg|gif|woff2?|mp4|webm)')
SKIP_DIRS = ("dist", "node_modules", ".git")


def main() -> int:
    missing = {}
    pages = 0
    for p in ROOT.rglob("index.html"):
        if p.parts[0] in SKIP_DIRS:
            continue
        pages += 1
        text = p.read_text(encoding="utf-8", errors="replace")
        for ref in set(REF.findall(text)):
            if not (ROOT / ref.lstrip("/")).exists():
                missing.setdefault(ref, []).append(str(p.relative_to(ROOT)))

    print("check_asset_refs: %d page(s) read, %d asset(s) referenced but not on disk"
          % (pages, len(missing)))
    for ref, where in sorted(missing.items())[:40]:
        print("  %s  (%d page(s), first: %s)" % (ref, len(where), where[0]))
    return 0 if not missing else 1


if __name__ == "__main__":
    sys.exit(main())
