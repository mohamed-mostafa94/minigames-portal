#!/usr/bin/env python3
"""Assemble the published site into dist/ from the tracked file list.

The repo root holds more than the site: build scripts, working notes, the deploy
artifact and a few pages that are kept in git but deliberately not served. Cloudflare
Pages publishes everything in its output directory, so the published set is computed
here rather than left to the repo layout.

    python3 tools/gen/make_dist.py            # writes dist/
    python3 tools/gen/make_dist.py --list     # prints the file list, writes nothing

Excluded: tools/, tmpcopy/, root tmp_* scratch files, deploy.zip, and every path in
tools/gen/unpublished.txt.
"""
import pathlib
import shutil
import subprocess
import sys

ROOT = pathlib.Path(".")
OUT = ROOT / "dist"
# 22 Dec 2026: Cloudflare Pages takes at most 20,000 files in a deployment and the site reached 20,098.
# These trees are build inputs and notes, never fetched by a visitor (data/v3/ is read by the build; data/bo-latest.json, written by another bot, stays published and by the admin
# through the GitHub API; proto/ is redirected to the home page in _redirects): about 960 files left out.
SKIP_PREFIXES = ("tools/", "tmpcopy/", "data/v3/", "generator/", "docs/", "proto/", ".github/")
SKIP_EXACT = {"deploy.zip"}


def unpublished():
    p = ROOT / "tools/gen/unpublished.txt"
    if not p.exists():
        return set()
    return {line.strip() for line in p.read_text(encoding="utf-8").splitlines() if line.strip()}


def published():
    out = subprocess.run(["git", "-c", "core.quotepath=false", "ls-files"], capture_output=True, text=True, check=True).stdout
    skip = unpublished()
    files = []
    for f in out.splitlines():
        if not f or f in SKIP_EXACT or f in skip:
            continue
        if f.startswith(SKIP_PREFIXES):
            continue
        if "/" not in f and f.startswith("tmp_"):
            continue
        files.append(f)
    return files


def main():
    files = published()
    if "--list" in sys.argv:
        print("\n".join(files))
        print("total %d" % len(files), file=sys.stderr)
        return
    if OUT.exists():
        shutil.rmtree(OUT)
    for f in files:
        dest = OUT / f
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / f, dest)
    print("dist: %d files" % len(files))


if __name__ == "__main__":
    main()
