#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Make the poster's width and height attributes the file's own pair.

The stage reserves the poster's box from these two numbers before the image arrives. On 707
pages the pair is the file's pair swapped - a portrait reservation for a landscape file - so
the box is the wrong shape until the bytes land and the page moves. The image itself is fine:
this changes two attributes and nothing else, and the rendered page is identical.

    python3 tools/gen/fix_poster_dims.py --dry
    python3 tools/gen/fix_poster_dims.py

Idempotent: a page whose attributes already match is left alone.
"""
import argparse
import pathlib
import re
import sys

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("game", "ar/game", "fr/game")
IMG = re.compile(r'(<img class="poster-bg" src="([^"]+)" width=")(\d+)(" height=")(\d+)(")')


def resolve_asset(page_dir, src):
    """The file a page's src points at, with the browser's own rule for excess "..".

    A browser clamps a relative path at the site root: /ar/game/x/../../../../assets/a.webp is
    /assets/a.webp, not an error. Resolving it as a filesystem path walks above the repository
    and reports a file that the visitor's browser loads without complaint (148 pages, 14 Dec).
    """
    src = src.split("?")[0]
    if src.startswith("/"):
        return (ROOT / src.lstrip("/")).resolve()
    stack = []
    for part in list(page_dir.relative_to(ROOT).parts) + src.split("/"):
        if part in ("", "."):
            continue
        if part == "..":
            if stack:
                stack.pop()
            continue
        stack.append(part)
    return ROOT.joinpath(*stack).resolve()


def fix(s, page_dir):
    m = IMG.search(s)
    if not m:
        return s, "no-poster"
    path = resolve_asset(page_dir, m.group(2))
    if not path.exists():
        return s, "missing-file"
    w, h = Image.open(path).size
    if (int(m.group(3)), int(m.group(5))) == (w, h):
        return s, "ok"
    new = '%s%d%s%d%s' % (m.group(1), w, m.group(4), h, m.group(6))
    return s[:m.start()] + new + s[m.end():], "fixed"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry", action="store_true")
    args = ap.parse_args()
    counts = {}
    changed = []
    for lang in LANGS:
        base = ROOT / lang
        if not base.is_dir():
            continue
        for d in sorted(base.iterdir()):
            f = d / "index.html"
            if not f.is_file():
                continue
            s = f.read_text(encoding="utf-8")
            new, status = fix(s, d)
            counts[status] = counts.get(status, 0) + 1
            if status == "fixed":
                changed.append(str(f.relative_to(ROOT)))
                if not args.dry:
                    f.write_text(new, encoding="utf-8")
    print(" | ".join("%s %d" % (k, v) for k, v in sorted(counts.items())))
    for c in changed[:5]:
        print("  ~", c)
    if len(changed) > 5:
        print("  ... %d more" % (len(changed) - 5))
    return 0


if __name__ == "__main__":
    sys.exit(main())
