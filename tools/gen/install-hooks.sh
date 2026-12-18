#!/bin/bash
# One command per machine: point git at the desk's hooks, so a push that does not come from
# tools/gen/push.sh is refused here too, not only on the machine where it was written.
set -e
cd "$(dirname "$0")/../.." || exit 1
chmod +x tools/gen/hooks/pre-push
git config core.hooksPath tools/gen/hooks
echo "hooks installed: core.hooksPath=$(git config core.hooksPath)"
