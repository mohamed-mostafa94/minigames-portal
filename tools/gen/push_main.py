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
    auth = base64.b64encode((user + ":" + token).encode()).decode()

    # Desks push all day, so main can move between the read and the patch. force=false refuses
    # instead of overwriting (that is the point), and the retry rebuilds on the new base.
    for attempt in range(1, 4):
        try:
            return _push_once(args, files, auth, attempt)
        except SystemExit as exc:
            if attempt == 3 or "not a fast forward" not in str(exc):
                raise
            print("main moved while pushing, rebuilding on the new base (attempt %d)" % (attempt + 1))
            if subprocess.run(["git", "-C", ROOT, "fetch", "--quiet", "origin", "main"],
                              capture_output=True, text=True).returncode != 0:
                sys.exit("STOP: fetch failed on retry")
    return 1


def _push_once(args, files, auth, attempt):
    # 4. build the tree on the base we just read, never on the local checkout
    base = api("GET", "/git/ref/heads/main", None, auth)["object"]["sha"]
    tree_sha = api("GET", "/git/commits/" + base, None, auth)["tree"]["sha"]
    entries = []
    for path in files:
        with open(os.path.join(ROOT, path), "rb") as fh:
            blob = api("POST", "/git/blobs",
                       {"content": base64.b64encode(fh.read()).decode(), "encoding": "base64"}, auth)
        entries.append({"path": path, "mode": "100755" if path.endswith(".sh") else "100644",
                        "type": "blob", "sha": blob["sha"]})
    tree = api("POST", "/git/trees", {"base_tree": tree_sha, "tree": entries}, auth)
    with open(args.message_file, encoding="utf-8") as fh:
        message = fh.read().strip()
    commit = api("POST", "/git/commits", {"message": message, "tree": tree["sha"], "parents": [base]}, auth)
    api("PATCH", "/git/refs/heads/main", {"sha": commit["sha"], "force": False}, auth)
    print("pushed %s %s" % (commit["sha"][:8], commit["html_url"]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
