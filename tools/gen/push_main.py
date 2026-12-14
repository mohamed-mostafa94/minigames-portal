#!/usr/bin/env python3
"""Push the working tree to main through the GitHub API, safely.

The failure this exists for happened three times in one day: a push built from a clone that was
behind `main` publishes the local copy of every path in the diff - including files nobody touched -
and quietly deletes another desk's work. The push reports success. Nothing else notices.

Rules, in order, and every one of them stops the push:
  1. `git fetch origin` must succeed. A push from a tree we could not refresh is a guess.
  2. The clone must not be behind origin/main. Behind means the diff contains other people's files.
  3. Every path in the diff must be a path this branch actually changed. If a path is in the diff
     but was last changed by a commit that is not ours, the tree is stale - stop.
  4. The ref is patched with force=false, so a concurrent push is refused, never overwritten.

    python3 tools/gen/push_main.py --message-file /tmp/msg.txt [--dry-run]

Credential: KH_GH_USER + KH_GH_TOKEN in the environment (vault item boxgames-deploy), or
KH_GH_USER_FILE / KH_GH_TOKEN_FILE pointing at files.
"""
import argparse
import base64
import json
import os
import subprocess
import sys
import shutil
import tempfile
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
REPO = "https://api.github.com/repos/mohamed-mostafa94/minigames-portal"


def git(*args, check=True):
    done = subprocess.run(["git", "-C", ROOT] + list(args), capture_output=True, text=True)
    if check and done.returncode != 0:
        sys.exit("STOP: git %s failed: %s" % (" ".join(args), (done.stderr or done.stdout).strip()[:300]))
    return done.stdout


def creds():
    user = os.environ.get("KH_GH_USER") or _read(os.environ.get("KH_GH_USER_FILE"))
    token = os.environ.get("KH_GH_TOKEN") or _read(os.environ.get("KH_GH_TOKEN_FILE"))
    if not user or not token:
        sys.exit("STOP: no credential (KH_GH_USER/KH_GH_TOKEN or their _FILE forms)")
    return user, token


def _read(path):
    if not path:
        return ""
    try:
        with open(path, encoding="utf-8") as fh:
            return fh.read().strip()
    except OSError:
        return ""


def api(method, path, payload, auth):
    data = json.dumps(payload).encode() if payload is not None else None
    req = urllib.request.Request(REPO + path, data=data, method=method, headers={
        "Authorization": "Basic " + auth, "Accept": "application/vnd.github+json",
        "Content-Type": "application/json", "User-Agent": "khafqa-builder"})
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            return json.loads(resp.read())
    except urllib.error.HTTPError as exc:
        sys.exit("STOP: %s %s -> %d %s" % (method, path, exc.code, exc.read()[:300].decode("utf-8", "replace")))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--message-file", required=True)
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    # 1. the remote must be reachable, or nothing below is true
    fetched = subprocess.run(["git", "-C", ROOT, "fetch", "--quiet", "origin", "main"],
                             capture_output=True, text=True, timeout=120)
    if fetched.returncode != 0:
        sys.exit("STOP: git fetch failed, so the base is unknown: %s"
                 % (fetched.stderr or fetched.stdout).strip()[:300])

    # 2. behind main means the diff carries other people's files
    behind = int((git("rev-list", "--count", "HEAD..origin/main").strip() or "0"))
    if behind:
        sys.exit("STOP: this clone is %d commit(s) behind origin/main. Run git pull --rebase, then "
                 "push again. Pushing now would republish old copies of files you never touched." % behind)

    files = [f for f in git("diff", "--name-only", "origin/main..HEAD").split() if f]
    if not files:
        sys.exit("nothing to push: origin/main already has everything in this branch")

    # 3. every path must belong to this branch's own work
    mine = {f for f in git("log", "--name-only", "--pretty=format:", "origin/main..HEAD").split() if f}
    foreign = [f for f in files if f not in mine]
    if foreign:
        sys.exit("STOP: these paths are in the diff but no commit of ours changed them, which means "
                 "the tree is stale:\n  " + "\n  ".join(foreign))

    print("pushing %d file(s):" % len(files))
    for f in files:
        print("  " + f)
    if args.dry_run:
        print("dry run: nothing pushed")
        return 0

    user, token = creds()

    # git push, not the contents API: one operation instead of two API calls per file (50 files
    # timed out at 118 seconds), and the commit keeps its author and message. The safety checks
    # above still run first, and a plain push refuses a non-fast-forward rather than overwriting.
    helper = os.path.join(tempfile.mkdtemp(prefix="kh-push-"), "askpass.sh")
    with open(helper, "w", encoding="utf-8") as fh:
        fh.write('#!/bin/sh\ncase "$1" in *[Uu]sername*) printf %s "$KH_GH_USER";; *) printf %s "$KH_GH_TOKEN";; esac\n')
    os.chmod(helper, 0o700)
    env = dict(os.environ, GIT_ASKPASS=helper, GIT_TERMINAL_PROMPT="0",
               KH_GH_USER=user, KH_GH_TOKEN=token)
    if args.dry_run:
        print("dry run: nothing pushed")
        return 0
    done = subprocess.run(["git", "-C", ROOT, "push", "origin", "HEAD:main"],
                          capture_output=True, text=True, env=env, timeout=300)
    shutil.rmtree(os.path.dirname(helper), ignore_errors=True)
    if done.returncode != 0:
        err = (done.stderr or done.stdout).strip()
        if "non-fast-forward" in err or "fetch first" in err or "rejected" in err:
            sys.exit("STOP: main moved while pushing. Run git pull --rebase and push again.\n" + err[:300])
        sys.exit("STOP: git push failed: " + err[:400])
    print((done.stderr or done.stdout).strip())
    print("pushed HEAD -> main")
    return 0


if __name__ == "__main__":
    sys.exit(main())
