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
import os
import re
import subprocess
import sys

SKIP_PREFIXES = ("tools/", "tmpcopy/", "node_modules/", "assets/", "proto/", "play/")
TAG = '<meta name="build" content="%s">'
TAG_RE = re.compile(r'^<meta name="build" content="[^"]*">\n', re.M)
# The fingerprint above answers "did the pages change". This one answers "did the deploy happen":
# it names the commit the page was built from, which is a different question and the one nobody
# could answer from outside when a fingerprint stayed the same across two deploys.
COMMIT_TAG = '<meta name="deploy-commit" content="%s">'
COMMIT_RE = re.compile(r'^<meta name="deploy-commit" content="[^"]*">\n', re.M)
CHARSET_RE = re.compile(r'^<meta charset="[^"]*">\n', re.M)
# A vendor build can carry <head> on its own line with no charset meta. Two of the
# from-box-games pages do, and refusing the whole deploy over them left every other page
# unstamped. The tag goes right after <head> there instead.
HEAD_RE = re.compile(r'^[ \t]*<head[^>]*>\n', re.M)


def html_files():
    out = subprocess.run(["git", "ls-files", "*.html"], capture_output=True, text=True, check=True).stdout
    return [f for f in out.split() if not f.startswith(SKIP_PREFIXES)]


def head_sha():
    return subprocess.run(["git", "rev-parse", "HEAD"], capture_output=True, text=True, check=True).stdout.strip()


def content_digest():
    """A tag that changes whenever the built pages change.

    The tag used to name a commit, so two deploys with different content could carry the same
    tag: the tag was written before the commit that contained it existed. This hashes the built
    output itself - every page with its own tag line removed - so the tag is a fingerprint of what
    a visitor actually receives.
    """
    import hashlib
    h = hashlib.sha256()
    for path in sorted(html_files()):
        with open(path, encoding="utf-8") as fh:
            body = COMMIT_RE.sub("", TAG_RE.sub("", fh.read(), count=1), count=1)
        h.update(path.encode("utf-8") + b"\0" + body.encode("utf-8") + b"\0")
    return h.hexdigest()[:12]


def _put(src, pattern, line, anchor):
    """Set one meta line, adding it after the anchor line when it is not there yet."""
    if pattern.search(src):
        return ("updated" if line + "\n" not in src else "unchanged"), pattern.sub(line + "\n", src, count=1)
    m = anchor.search(src)
    if not m:
        return "no anchor line", None
    return "added", src[:m.end()] + line + "\n" + src[m.end():]


def stamp(path, sha, commit):
    with open(path, encoding="utf-8") as fh:
        src = fh.read()
    anchor = CHARSET_RE if CHARSET_RE.search(src) else HEAD_RE
    state, src = _put(src, TAG_RE, TAG % sha, anchor)
    if src is None:
        return state, None
    state2, src = _put(src, COMMIT_RE, COMMIT_TAG % commit, TAG_RE)
    if src is None:
        return state2, None
    return ("updated" if "updated" in (state, state2) else
            "added" if "added" in (state, state2) else "unchanged"), src


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("sha", nargs="?", help="build sha; defaults to HEAD")
    ap.add_argument("--commit", help="commit this build came from; defaults to CF_PAGES_COMMIT_SHA, then HEAD")
    ap.add_argument("--check", action="store_true", help="verify only, write nothing")
    args = ap.parse_args()
    sha = (args.sha or content_digest()).strip()
    if not re.fullmatch(r"[0-9a-f]{7,40}", sha):
        sys.exit("not a hex sha: %r" % sha)
    commit = (args.commit or os.environ.get("CF_PAGES_COMMIT_SHA")
              or subprocess.run(["git", "rev-parse", "HEAD"], capture_output=True, text=True).stdout.strip()
              or "unknown").strip()[:12]
    if not re.fullmatch(r"[0-9a-f]{7,40}|unknown", commit):
        sys.exit("not a hex commit: %r" % commit)
    counts = {}
    bad = []
    for path in html_files():
        state, new = stamp(path, sha, commit)
        counts[state] = counts.get(state, 0) + 1
        if new is None:
            bad.append(path)
            continue
        if not args.check:
            with open(path, "w", encoding="utf-8") as fh:
                fh.write(new)
    print("build %s from commit %s: %s" % (sha, commit, ", ".join("%s %d" % kv for kv in sorted(counts.items()))))
    if bad:
        print("no <head> charset line in: %s" % ", ".join(bad))
        sys.exit(1)
    if args.check:
        ok = counts.get("unchanged", 0)
        total = sum(counts.values())
        print("checked %d pages, %d carry both tags" % (total, ok))
        sys.exit(0 if ok == total else 1)


if __name__ == "__main__":
    main()
