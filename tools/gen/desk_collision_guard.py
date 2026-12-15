#!/usr/bin/env python3
"""A desk may extend its own file. It may not overwrite another desk's file.

Four collisions on 15 Dec 2026 (obby-defence, battlecross, geometry-vibes-monster, and the
repeated rebase) had one shape: a file already existed on origin/main, a desk wrote the same
game from scratch, and the earlier desk's copy was gone. Nobody notices until the copy is
missing, because the file still exists.

So: for every block under tools/gen/ar_playgama/ and tools/gen/enfr_playgama/ that this push
changes, compare it with the version on origin/main. A small edit (a reworded field, a fixed
sentence) deletes little. A rewrite deletes most of it. Over DELETE_LIMIT of the file's lines
deleted means someone replaced work that was not theirs, and the push stops with the file named.

A rewrite is allowed when the commits that carry it say so. Every desk pushes as the same
identity, so an author rule cannot tell one desk from another; the token in the commit message
can. A commit that rewrites another desk's file on purpose writes [rewrite-ok] in its message:

  git commit -m "ar desk: rewrite <slug> on purpose [rewrite-ok]"

The guard reads the commit bodies of origin/main..HEAD for the path and passes the file when the
token is there. Without the token, a rewrite over the delete limit is refused, with the reason.

  python3 tools/gen/desk_collision_guard.py
  python3 tools/gen/desk_collision_guard.py --verbose
  python3 tools/gen/desk_collision_guard.py --selftest
"""
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
DIRS = ("tools/gen/ar_playgama", "tools/gen/enfr_playgama")
DELETE_LIMIT = 0.30


def git(*args):
    return subprocess.run(["git"] + list(args), cwd=ROOT, capture_output=True, text=True).stdout


REWRITE_TOKEN = "[rewrite-ok]"


def rewrite_ok(path):
    """True when a commit in this push says the rewrite of `path` is deliberate."""
    bodies = git("log", "origin/main..HEAD", "--format=%B", "--", path)
    return REWRITE_TOKEN in bodies


def _selftest():
    """The token is read from the commit body for that path, and nothing else."""
    global git
    real = git
    cases = []
    git = lambda *a: "ar desk: rewrite obby-defence [rewrite-ok]\n"
    cases.append(("must-pass: token in the commit body", rewrite_ok("x") is True))
    git = lambda *a: "ar desk: rewrite obby-defence\n"
    cases.append(("must-fire: no token", rewrite_ok("x") is False))
    git = lambda *a: ""
    cases.append(("must-fire: no commit for the path", rewrite_ok("x") is False))
    git = real
    bad = [n for n, ok in cases if not ok]
    for n, ok in cases:
        print("  %s %s" % ("PASS " if ok else "FAIL ", n))
    print("SELFTEST rewrite_token: %d/%d" % (len(cases) - len(bad), len(cases)))
    return 1 if bad else 0


def main():
    verbose = "--verbose" in sys.argv
    if "--selftest" in sys.argv:
        return _selftest()
    changed = git("diff", "--name-only", "origin/main", "--", *DIRS).split()
    bad, checked = [], 0
    for path in changed:
        full = ROOT / path
        if not full.exists():
            continue                      # a deletion is not a rewrite; block_keys_guard owns loss
        old = git("show", "origin/main:" + path)
        if not old:
            continue                      # a new file collides with nothing
        old_lines = len(old.splitlines())
        deleted = 0
        for line in git("diff", "-U0", "origin/main", "--", path).splitlines():
            if line.startswith("-") and not line.startswith("---"):
                deleted += 1
        ratio = deleted / max(old_lines, 1)
        checked += 1
        if ratio > DELETE_LIMIT and rewrite_ok(path):
            print("ok   %s %d/%d lines deleted (%.0f%%) - [rewrite-ok] in the commit body"
                  % (path, deleted, old_lines, ratio * 100))
        elif ratio > DELETE_LIMIT:
            bad.append((path, old_lines, deleted, ratio))
        elif verbose:
            print("ok   %s %d/%d lines deleted (%.0f%%)" % (path, deleted, old_lines, ratio * 100))
    for path, n, d, r in bad:
        print("DESK-COLLISION %s: this push deletes %d of %d lines (%.0f%%) of a file that already"
              " exists on origin/main." % (path, d, n, r * 100))
        print("  Another desk's copy of this game is what is being replaced. Read origin/main's"
              " version first: git show origin/main:%s" % path)
        print("  If the rewrite is deliberate, the commit that carries it must say so: put"
              " [rewrite-ok] in the commit message. Without it the push stops here.")
    print("DESK-COLLISION-GUARD: %d changed files compared, %d collisions" % (checked, len(bad)))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
