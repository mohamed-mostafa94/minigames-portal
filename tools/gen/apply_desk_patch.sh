#!/usr/bin/env bash
# Apply a publishing-desk patch in the one order that keeps the tree consistent.
#
# A desk patch carries pages, tiles and catalogue rows. It does not carry the counts on
# the listing pages, and the counts it does carry are computed from the desk's partial
# checkout, so a patch applied bare left /games/ claiming 471 over a grid of 472 and
# computer-games claiming 25 over 27 (12 Dec). Every step below is idempotent.
#
#   tools/gen/apply_desk_patch.sh /downloads/<slug>.patch "Commit message"
#
# It stops at the first failure and leaves the tree for inspection; nothing is pushed.
set -euo pipefail
PATCH="${1:?usage: apply_desk_patch.sh <patch> \"commit message\"}"
MSG="${2:?usage: apply_desk_patch.sh <patch> \"commit message\"}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$ROOT"

[ -z "$(git status --porcelain)" ] || { echo "tree is not clean - commit or stash first"; exit 1; }
git apply --stat "$PATCH" | tail -3
git apply "$PATCH"
python3 tools/gen/fix_player_ux.py
python3 tools/gen/fix_kb_gate.py
python3 tools/gen/fix_theme_vars.py
python3 tools/gen/fix_chip_fade.py
python3 tools/gen/fix_icon_version_match.py
python3 tools/gen/fix_noscript_hrefs.py
python3 tools/gen/fix_dead_links.py
python3 tools/gen/add_listing_cards.py
python3 tools/gen/fix_game_counts.py
python3 tools/gen/fix_kb_badge.py
python3 tools/gen/make_cards.py
python3 tools/gen/og_cards.py
python3 tools/gen/make_sitemaps.py

git add -A
git commit -q -m "$MSG"
python3 tools/gen/stamp_build.py "$(git rev-parse HEAD)"
git add -A
git commit -q -m "build tag $(git rev-parse HEAD)"
echo "ready: $(git log --oneline -2 | tr '\n' ' ')"
echo "push: git pull --rebase git@github.com:mohamed-mostafa94/minigames-portal.git main && git push git@github.com:mohamed-mostafa94/minigames-portal.git HEAD:main"
