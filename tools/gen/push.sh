#!/bin/bash
# The one way to push this repo.
#
# Main, 14 Dec 2026: the script used to live in /tmp, so a sandbox restart wiped it
# and every gate it ran disappeared without anyone noticing. It lives in the repo
# now, and it refuses the push when a gate fails instead of printing a warning.
#
# Gates, in order:
#   1. preflight --changed  - the publish checks for the pages that changed
#   2. block_keys_guard     - a block may add a language, never lose one
#
# Credentials are read from the deploy vault at run time; nothing secret is stored
# here. Set BOXGAMES_VAULT to point at a different vault directory.
set -uo pipefail

cd "$(dirname "$0")/../.." || { echo "PUSH BLOCKED: cannot find the repo root"; exit 1; }

if ! python3 tools/gen/preflight.py --changed; then
  echo "PUSH BLOCKED: preflight rejected one or more games (see report above)."
  exit 1
fi

if ! python3 tools/gen/block_keys_guard.py; then
  echo "PUSH BLOCKED: a block lost a language (see the keys named above)."
  exit 1
fi

VAULT="${BOXGAMES_VAULT:-/home/sandbox/.vault/boxgames-deploy-d0cf7b}"
if [ -r "$VAULT/username" ] && [ -r "$VAULT/password" ]; then
  U=$(cat "$VAULT/username")
  P=$(cat "$VAULT/password")
  git push "https://${U}:${P}@github.com/mohamed-mostafa94/minigames-portal.git" HEAD:main 2>&1 | tail -5
  rc=${PIPESTATUS[0]}
else
  echo "push: no vault at $VAULT, falling back to the configured remote"
  git push origin HEAD:main 2>&1 | tail -5
  rc=${PIPESTATUS[0]}
fi

if [ "$rc" -ne 0 ]; then
  echo "PUSH FAILED: git exited $rc"
  exit "$rc"
fi
echo "PUSHED $(git rev-parse --short HEAD)"
