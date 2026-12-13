#!/usr/bin/env python3
"""Assemble dist/ - exactly the files the site serves, and nothing else.

A git-connected Pages build publishes the repository root by default, which would also
publish tools/, the tmp scripts and the notes. This copies the file list production
already serves (tools/gen/dist-manifest.txt) into dist/ so a build from the repo is the
same shape as the artifact that is deployed by hand.

    python3 tools/gen/build_dist.py            # into dist/
    python3 tools/gen/build_dist.py --check    # verify only, write nothing
"""
import argparse
import pathlib
import shutil
import sys
from retire_games import check as check_retired

ROOT = pathlib.Path(__file__).resolve().parents[2]
MANIFEST = ROOT / "tools/gen/dist-manifest.txt"


def wanted():
    out = []
    for line in MANIFEST.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#"):
            out.append(line)
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    ap.add_argument("--out", default="dist")
    ap.add_argument("--stamp", help="write this build sha into every page's build tag")
    args = ap.parse_args()
    errors = check_retired()
    if errors:
        raise SystemExit("Retired games gate: " + "; ".join(errors))
    names = wanted()
    missing = [n for n in names if not (ROOT / n).is_file()]
    if missing:
        print("missing from the tree (%d): %s" % (len(missing), ", ".join(missing[:10])))
        return 1
    if args.check:
        print("manifest %d files, all present" % len(names))
        return 0
    out = ROOT / args.out
    if out.exists():
        shutil.rmtree(out)
    total = 0
    for n in names:
        dst = out / n
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / n, dst)
        total += dst.stat().st_size
    if args.stamp:
        import re
        tag = re.compile(r'<meta name="build" content="[^"]*">')
        n = 0
        for page in out.rglob("*.html"):
            src = page.read_text(encoding="utf-8")
            new, hits = tag.subn('<meta name="build" content="%s">' % args.stamp, src, count=1)
            if hits:
                page.write_text(new, encoding="utf-8")
                n += 1
        print("stamped %d pages with build %s" % (n, args.stamp))
    print("dist/: %d files, %.1f MB" % (len(names), total / 1048576))
    return 0


if __name__ == "__main__":
    sys.exit(main())
