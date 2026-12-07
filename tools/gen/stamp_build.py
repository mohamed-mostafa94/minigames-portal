#!/usr/bin/env python3
"""Write <meta name="build" content="SHA"> into every tracked HTML page.

The tag lets someone outside name the build a page came from, instead of
quoting byte lengths. Run it after the content commit exists, then amend that
commit so the deployed tree carries the tag:

    python3 tools/gen/stamp_build.py            # sha of HEAD
    python3 tools/gen/stamp_build.py <sha>      # explicit
    python3 tools/gen/stamp_build.py --check    # verify only, no writes

The tag names the CONTENT commit: the pages plus the tag make up the deploy
commit, which is that content commit amended.
"""
import argparse
import re
import subprocess
import sys

SKIP_PREFIXES = ("tools/", "tmpcopy/", "node_modules/", "assets/")
TAG = '<meta name="build" content="%s">'
TAG_RE = re.compile(r'^<meta name="build" content="[^"]*">\n', re.M)
CHARSET_RE = re.compile(r'^<meta charset="[^"]*">\n', re.M)


def html_files():
    out = subprocess.run(["git", "ls-files", "*.html"], capture_output=True, text=True, check=True).stdout
    return [f for f in out.split() if not f.startswith(SKIP_PREFIXES)]


def head_sha():
    return subprocess.run(["git", "rev-parse", "HEAD"], capture_output=True, text=True, check=True).stdout.strip()


def stamp(path, sha):
    with open(path, encoding="utf-8") as fh:
        src = fh.read()
    line = TAG % sha
    if TAG_RE.search(src):
        return "updated" if line not in src else "unchanged", TAG_RE.sub(line + "\n", src, count=1)
    m = CHARSET_RE.search(src)
    if not m:
        return "no charset line", None
    return "added", src[:m.end()] + line + "\n" + src[m.end():]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("sha", nargs="?", help="build sha; defaults to HEAD")
    ap.add_argument("--check", action="store_true", help="verify only, write nothing")
    args = ap.parse_args()
    sha = (args.sha or head_sha()).strip()
    if not re.fullmatch(r"[0-9a-f]{7,40}", sha):
        sys.exit("not a hex sha: %r" % sha)
    counts = {}
    bad = []
    for path in html_files():
        state, new = stamp(path, sha)
        counts[state] = counts.get(state, 0) + 1
        if new is None:
            bad.append(path)
            continue
        if not args.check:
            with open(path, "w", encoding="utf-8") as fh:
                fh.write(new)
    print("build %s: %s" % (sha, ", ".join("%s %d" % kv for kv in sorted(counts.items()))))
    if bad:
        print("no <head> charset line in: %s" % ", ".join(bad))
        sys.exit(1)
    if args.check:
        ok = counts.get("unchanged", 0)
        total = sum(counts.values())
        print("checked %d pages, %d carry the tag" % (total, ok))
        sys.exit(0 if ok == total else 1)


if __name__ == "__main__":
    main()
