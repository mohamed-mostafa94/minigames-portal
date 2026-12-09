#!/usr/bin/env bash
# Build the deployable zip for the castle prototype from a commit.
# git deliberately does not carry models/ or sfx/ (licences live in ASSETS.md), so the artifact
# has to include them here. One command, one artifact, hashes printed at the end.
set -euo pipefail
REF=${1:-HEAD}
OUT=${2:-/downloads/proto-$REF.zip}
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

git archive --format=tar "$REF" | tar -x -C "$TMP"
# untracked assets live beside the served build; take them from there when the repo lacks them
SRC=${ASSETS_DIR:-/downloads/proto}
for d in models sfx; do
    if [ -d "$d" ]; then cp -r "$d" "$TMP"/; elif [ -d "$SRC/$d" ]; then cp -r "$SRC/$d" "$TMP"/; else echo "missing asset dir: $d" >&2; exit 1; fi
done
rm -f "$TMP"/*.py "$TMP"/units.bak.js "$TMP"/*NOTES.md "$TMP"/ASSETS.md "$TMP"/.gitignore 2>/dev/null || true
rm -f "$OUT"
( cd "$TMP" && zip -q -r "$OUT" . -x '*.DS_Store' )

echo "zip     $(basename "$OUT") $(stat -c%s "$OUT") bytes md5 $(md5sum "$OUT" | cut -d' ' -f1)"
for f in battle.html battle-app.js units.js; do
    echo "$f md5 $(md5sum "$TMP/$f" | cut -d' ' -f1)"
done
echo "files   $(unzip -l "$OUT" | tail -1 | awk '{print $2}')"
