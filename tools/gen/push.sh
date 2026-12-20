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
#   3. tile_gate --all      - no card may carry a cream or white band on its edge
#   4. title_gate --changed - a title may not be a cut-down copy of the page's own og:title
#
# Credentials come from the deploy vault, and the vault directory is read from the
# environment only: this file is in a public repo, so no path to the keys lives in
# it. Run it with BOXGAMES_VAULT set, and the push refuses without it.
set -uo pipefail

cd "$(dirname "$0")/../.." || { echo "PUSH BLOCKED: cannot find the repo root"; exit 1; }

# The gates below ask origin/$BRANCH what changed since it, so the remote has to answer first.
# Credentials are read from the same vault the push uses and handed to git through GIT_ASKPASS,
# so a desk running this script needs nothing exported but BOXGAMES_VAULT.
VAULT="${BOXGAMES_VAULT:-}"
if [ -z "$VAULT" ]; then
  echo "PUSH BLOCKED: BOXGAMES_VAULT not set (export it to the deploy vault directory)."
  exit 1
fi
if [ ! -r "$VAULT/username" ] || [ ! -r "$VAULT/password" ]; then
  echo "PUSH BLOCKED: no readable username/password under BOXGAMES_VAULT."
  exit 1
fi
# The production branch. This was main until the 20 Dec 2026 move, which put production on
# live-v3; a script that still pushes main would deploy to a branch nobody serves. The default
# is the branch Cloudflare Pages actually builds boxgames.online from.
BRANCH="${BOXGAMES_BRANCH:-live-v3}"

U=$(cat "$VAULT/username")
P=$(cat "$VAULT/password")
ASKPASS=$(mktemp)
cat > "$ASKPASS" <<'ASKEOF'
#!/bin/bash
case "$1" in
  *sername*) printf '%s\n' "$BOXGAMES_USER" ;;
  *)          printf '%s\n' "$BOXGAMES_PASS" ;;
esac
ASKEOF
chmod +x "$ASKPASS"
export BOXGAMES_USER="$U" BOXGAMES_PASS="$P" GIT_ASKPASS="$ASKPASS" GIT_TERMINAL_PROMPT=0
trap 'rm -f "$ASKPASS"' EXIT

# Main, 18 Dec 2026: an untracked file under assets/ is not in the add-list further down, so a push
# can carry the pages that point at it while leaving the file behind - the deploy succeeds, the site
# 404s, and nothing says so. Two pushes landed that way at 18:56 and 18:58. A new asset has to be
# staged before the push may carry it.
UNTRACKED_ASSETS=$(git ls-files --others --exclude-standard -- assets | head -20)
if [ -n "$UNTRACKED_ASSETS" ]; then
  echo "PUSH BLOCKED: untracked file(s) under assets/ - stage them (git add <path>) or remove them:"
  printf '%s\n' "$UNTRACKED_ASSETS"
  exit 1
fi

# Check proposed Arabic copy against the current remote before any generator writes.
git fetch -q origin "$BRANCH" || { echo "PUSH BLOCKED: could not read origin/$BRANCH"; exit 1; }
if ! python3 tools/gen/arabic_msa_gate.py --changed; then
  echo "PUSH BLOCKED: Arabic title or description needs review."
  exit 1
fi
msa_checked_base=$(git rev-parse origin/$BRANCH)
msa_checked_head=$(git rev-parse HEAD)
msa_checked_tree=dirty
if [ -z "$(git status --porcelain -- ar/game tools/gen/arabic_msa_backlog.json tools/gen/arabic_msa_gate.py)" ]; then
  msa_checked_tree=clean
fi

# The counters on every page come from the pages' own grids, and more than one desk writes at the
# same time: a number fixed by hand goes stale on the next push. Run it here, on the tree being
# pushed, and refuse to push a tree whose counters still disagree (Main, 16 Dec 2026).
if ! python3 tools/gen/fix_unpublished_cards.py || ! python3 tools/gen/fix_games_itemlist.py; then
  echo "PUSH BLOCKED: could not clean game listings."
  exit 1
fi

if ! python3 tools/gen/category_counts.py >/dev/null; then
  echo "PUSH BLOCKED: category_counts could not rewrite the category headings."
  exit 1
fi
if ! python3 tools/gen/sync_counts.py >/dev/null; then
  echo "PUSH BLOCKED: sync_counts could not rewrite the game counters."
  exit 1
fi
if ! python3 tools/gen/category_counts.py --check >/dev/null; then
  echo "PUSH BLOCKED: a category heading still disagrees with its own grid after the rewrite."
  exit 1
fi
if ! python3 tools/gen/sync_counts.py --check >/dev/null; then
  echo "PUSH BLOCKED: a game counter still disagrees with its own page after the rewrite."
  exit 1
fi

# registry.json's counts block is derived from its own games list, never typed (Main, 16 Dec 2026):
# the block sat one row behind the rows it described, so every report built on it was suspect.
# The rewrite is refused as a push: if the block was stale it is rewritten on disk and the push
# stops, so a stale count can never reach main - commit the rewritten file and push again.
if ! python3 tools/gen/sync_registry_counts.py >/dev/null; then
  echo "PUSH BLOCKED: registry counts could not be derived from the games list."
  exit 1
fi

# Main, 17 Dec 2026: a generator that writes files nobody commits is a generator that ships
# nothing. The counters were rewritten here on disk and the script pushed HEAD, so the push went
# out with 656 games against a grid holding 658 - the same defect as the missing listing cards.
# Order is now: generators run, what they wrote is committed, then the push, then the checks run
# against the tree that is actually pushed.
# A staged-but-uncommitted change is the same defect from the other side: `git diff` is
# empty when everything is staged, so this branch was skipped and the push reported
# "Everything up-to-date" while 666 modified pages sat in the index (17 Dec 2026).
# Main, 20 Dec 2026 02:44: the search reads assets/bx-index-<lang>.json and the file is written by the
# v3 builder only. 1-speed-click was published and on its pages but never in the index, so the search
# answered 650 games while the registry held 651. The index is rebuilt here and the push stops if it
# still disagrees with the registry.
python3 tools/gen/make_search_index.py >/dev/null || { echo "PUSH BLOCKED: could not rebuild the search index."; exit 1; }
if ! python3 tools/gen/search_index_gate.py; then
  echo "PUSH BLOCKED: the search index disagrees with the registry."
  exit 1
fi

if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "GENERATED FILES COMMITTED BEFORE PUSH:"
  { git diff --name-only; git diff --cached --name-only; } | sort -u | sed 's/^/  /'
  # Main, 18 Dec 2026: `git add -A` here is how another desk's half-finished work rode along into a
  # push - 2244 pages went out with broken comments that way, and on 18 Dec the tree held 852
  # unreviewed tiles and 515 rewritten pages that must never have been staged at all. Only the
  # paths a push is allowed to carry are added, by name, and anything else is printed and left alone.
  ALL_PATHS=$( { git diff --name-only; git diff --cached --name-only; } | sort -u )
  ADD_PATHS=$(printf '%s\n' "$ALL_PATHS" | grep -vE '^tmpcopy/' | grep -E '\.html$|^games/.*\.json$|^tools/gen/.*\.json$|^tools/gen/.*\.(py|sh|js)$|^tools/gen/hooks/.*$|^[^/]+\.xml$|^sitemap[^/]*\.xml$|^assets/.*\.(webp|png|svg|jpg)$|^assets/bx-index-[a-z]{2}\.json$|^registry\.json$' || true)
  SKIP_PATHS=$(printf '%s\n' "$ALL_PATHS" | grep -vE '\.html$|^games/.*\.json$|^tools/gen/.*\.json$|^tools/gen/.*\.(py|sh|js)$|^tools/gen/hooks/.*$|^tools/gen/.*\.(py|sh|js)$|^tools/gen/hooks/.*$|^[^/]+\.xml$|^sitemap[^/]*\.xml$|^assets/.*\.(webp|png|svg|jpg)$|^registry\.json$' || true)
  if [ -n "$SKIP_PATHS" ]; then
    echo "NOT COMMITTED (not a page, game json, sitemap, asset or registry):"
    printf '%s\n' "$SKIP_PATHS" | sed 's/^/  /'
  fi
  if [ -n "$ADD_PATHS" ]; then
    printf '%s\n' "$ADD_PATHS" | git add --pathspec-from-file=-
    git -c user.name="push.sh" -c user.email="desk@boxgames.online" \
        commit -q -m "counts: regenerate counters/registry on the tree being pushed (push.sh)"
  fi
fi
if ! git diff --quiet -- registry.json; then
  echo "PUSH BLOCKED: registry.json still differs after the generator commit."
  exit 1
fi
if ! python3 tools/gen/category_counts.py --check >/dev/null; then
  echo "PUSH BLOCKED: a category heading still disagrees with its own grid on the committed tree."
  exit 1
fi
if ! python3 tools/gen/sync_counts.py --check >/dev/null; then
  echo "PUSH BLOCKED: a game counter still disagrees with its own page on the committed tree."
  exit 1
fi

# 20 Dec 2026 (Main): --changed compares against origin/main, so on live-v3 it judged every page the
# branch has ever changed (688 paths) and the run was killed by the kernel for memory (measured:
# anon-rss 1.66 GB on a 1.99 GB box). Judged against the branch it actually pushes, the same gate
# reads 2 paths and finishes in 3.3 s.
if ! python3 tools/gen/preflight.py --range origin/$BRANCH HEAD; then
  echo "PUSH BLOCKED: preflight rejected one or more games (see report above)."
  exit 1
fi

if ! python3 tools/gen/redirects_vs_pages.py; then
  echo "PUSH BLOCKED: a redirect hides a page that exists (see the rules above)."
  exit 1
fi

if ! python3 tools/gen/dup_gate.py --sources --changed; then
  echo "PUSH BLOCKED: two desk files carry the same sentence (see SRC-DUP above)."
  exit 1
fi

if ! python3 tools/gen/dup_gate.py --changed; then
  echo "PUSH BLOCKED: a page in this push repeats another page (see the pairs and sentences above)."
  exit 1
fi

# A removed game must not have a page in the tree, and the built pages must match the catalogue.
# Main, 15 Dec 2026: for two minutes after the middleware came out, removed games answered 200
# with index,follow. This stops that at the push, not at the browser.
if ! python3 tools/gen/retired_guard.py; then
  echo "PUSH BLOCKED: a removed game has a page, or the page count does not match the catalogue."
  exit 1
fi

if ! python3 tools/gen/block_keys_guard.py; then
  echo "PUSH BLOCKED: a block lost a language (see the keys named above)."
  exit 1
fi

# A card that carries a cream or white band on its own edge reads as framed next to a full-bleed
# neighbour, and that is what the grid looked like before 18 Dec 2026. Main, 18 Dec 2026 02:11:
# every card passes the measurement or the push stops - one REJECT stops the push, not a warning.
# Main, 18 Dec 2026: a page that points at an icon file the commit does not carry draws an empty
# card and still answers 200. 82 such pages went out today with 1084 missing paths, because the push
# bypassed this script. This gate reads every icon path on every page and stops the push on one miss.
if ! python3 tools/gen/check_icon_paths.py; then
  echo "PUSH BLOCKED: a page points at an icon file that is not in this commit."
  exit 1
fi

# Main, 18 Dec 2026 21:20: no listing surface may link a game that is not published. /games/ was
# sending visitors and crawlers into 24 noindex pages, and the related-games blocks did it 858 times.
# The only way past the listing gate: KH_ALLOW_UNPUBLISHED_LINKS holds a reason, the gate prints what
# it bypassed and appends a line to tools/gen/listing_bypass.log. Empty by default.
if ! python3 tools/gen/check_listing_published.py ${KH_ALLOW_UNPUBLISHED_LINKS:+--allow-unpublished-links "$KH_ALLOW_UNPUBLISHED_LINKS"}; then
  echo "PUSH BLOCKED: a listing links a game that is not published (see UNPUBLISHED above)."
  exit 1
fi
if ! python3 tools/gen/tile_gate.py --changed; then
  echo "PUSH BLOCKED: a tile carries a cream or white band on its edge (see REJECT above)."
  exit 1
fi

# 20 Dec 2026 (Mohamed, via Main): a card is the game's square drawing whole, uncropped, in a
# 480x360 frame - the sides carry the picture's own colours. A card that is not 480x360, or whose
# centre block no longer matches the square source (i.e. it was cropped to fill the frame), blocks
# the push. tools/gen/card_art.py is the one place that builds a card that way.
if ! python3 tools/gen/card_gate.py --changed; then
  echo "PUSH BLOCKED: a game card is the wrong size or has been cropped (see CARD lines above)."
  exit 1
fi

# 19 Dec 2026 (Main): a title cut at 70 characters shipped on five pages - the sentence stopped
# mid-phrase while og:title held the rest. A title that is a strict prefix of the page's own
# og:title, or that ends on a dangling connector, is a cut title and blocks the push.
if ! python3 tools/gen/title_gate.py --changed; then
  echo "PUSH BLOCKED: a page title is cut mid-sentence (see TITLE lines above)."
  exit 1
fi

# The EN/FR desk's own source checks, run for every desk (Main, 15 Dec 2026).
if ! python3 tools/gen/enfr_gate.py --changed; then
  echo "PUSH BLOCKED: an EN/FR source file failed its own checks (see ENFR-GATE above)."
  exit 1
fi

# A file that already exists on origin/$BRANCH belongs to the desk that wrote it.
if ! python3 tools/gen/desk_collision_guard.py; then
  echo "PUSH BLOCKED: this push overwrites another desk's file (see DESK-COLLISION above)."
  exit 1
fi

# The URL is the version of an image. /assets/* is served immutable for a year, so an image
# replaced under the same name never reaches a browser that already has it: by 16 Dec 2026
# that had happened to 2476 files, and a reviewer kept seeing a figure the site had replaced.
# A push may add, delete or rename an image; it may not modify one in place (Main, 16 Dec 2026).
if ! python3 tools/gen/check_asset_names.py --changed; then
  echo "PUSH BLOCKED: an image changed in place - give it a new name with tools/gen/rehash_asset.py."
  exit 1
fi

# No poster goes out with its own title cut by the top edge (Main, 15 Dec 2026).
if ! python3 tools/gen/poster_gate.py --changed; then
  echo "PUSH BLOCKED: a poster has its title on the image's first row (see FLAG above)."
  exit 1
fi

# Evidence before hiding or un-hiding (Main, 15 Dec 2026): a hold needs a date and a written
# reason, and a page may not leave noindex without a recent play test that reached play.
# This is the gate that would have caught crown-guard going out on a wrong diagnosis.
# a preload for a file that is not in the tree is a wasted request on every visit: the build copies
# the template's poster preload into pages whose poster has another name (16 Dec 2026: 255 pages).
python3 tools/gen/drop_missing_preload.py >/dev/null || true

# Main, 17 Dec 2026: catalogue.json holds rows for games the site has decided not to show (four
# rejected or removed). The listing filters them, so nothing is broken, but a catalogue count that
# disagrees with the pages is how a stale number gets believed. Print the rows; never rewrite the
# catalogue and never block a push on it.
python3 tools/gen/catalogue_status_gate.py || true

if ! python3 tools/gen/body_attr_gate.py; then
  echo "PUSH BLOCKED: a <body> attribute the stylesheet keys on matches no page (dead layout)."
  exit 1
fi

if ! python3 tools/gen/noindex_evidence_gate.py; then
  echo "PUSH BLOCKED: noindex evidence gate (see the violations above)."
  exit 1
fi

# Main, 18 Dec 2026: a hold is a decision and it has to survive the generators. noindex_hold.json
# carried all 33 held games, and a registry rebuilt from the tree alone marked every one of them
# published in one push - the next build would have indexed them. This refuses a tree where the
# decision, the registry, the pages and the sitemap disagree.
if ! python3 tools/gen/holds_respected.py; then
  echo "PUSH BLOCKED: a held game is published, indexable, or in a sitemap (see HOLD VIOLATION)."
  exit 1
fi

# A push that is not a fast-forward is a rewrite of history someone else may be standing on.
# This refuses it here, so no script and no habit can force-update main.
git fetch -q origin "$BRANCH" || { echo "PUSH BLOCKED: could not read origin/$BRANCH"; exit 1; }
if ! git merge-base --is-ancestor origin/$BRANCH HEAD; then
  # The desks push to the same main every few seconds, so origin/$BRANCH can move while these gates
  # run and leave this branch one commit behind. Catch up with a plain merge (never --rebase, never
  # --force) and check again; if it is still not a fast-forward, someone rewrote history and the
  # push stops.
  echo "CATCHING UP: origin/$BRANCH moved during the gates - git pull (no --rebase)"
  git pull --no-rebase --no-edit -q origin "$BRANCH" || { echo "PUSH BLOCKED: git pull failed"; exit 1; }
  git fetch -q origin "$BRANCH"
  if ! git merge-base --is-ancestor origin/$BRANCH HEAD; then
    echo "PUSH BLOCKED: this branch is not a descendant of origin/$BRANCH - run git pull (no --rebase), never --force."
    exit 1
  fi
fi

# Reuse the initial check only if the remote base, release commit, and checked files
# are identical. A generator or remote catch-up that changes them requires a new check.
if [ "$msa_checked_tree" != clean ] || [ "$(git rev-parse origin/$BRANCH)" != "$msa_checked_base" ] ||
   [ "$(git rev-parse HEAD)" != "$msa_checked_head" ] ||
   [ -n "$(git status --porcelain -- ar/game tools/gen/arabic_msa_backlog.json tools/gen/arabic_msa_gate.py)" ]; then
  if ! python3 tools/gen/arabic_msa_gate.py --changed --check; then
    echo "PUSH BLOCKED: Arabic copy or its report changed during the gates."
    exit 1
  fi
else
  echo "Arabic gate: identical checked inputs at push; reusing the result."
fi

# The layout gate below has to know what the live page looked like before this push, or it will
# measure the previous deploy and call it a pass.
DEPLOY_FP_BEFORE=$(curl -s --max-time 20 "https://boxgames.online/ar/category/puzzle/?fp=$(date +%s)" | md5sum | cut -d' ' -f1)

# Main, 18 Dec 2026: a push that does not come through this script is how the site broke - a direct
# `git push` skipped every gate below. The token is written here and removed after the push; the
# pre-push hook refuses any push that does not carry it.
PUSH_TOKEN_FILE="$(git rev-parse --git-dir)/desk-push-token"
head -c 16 /dev/urandom | od -An -tx1 | tr -d ' \n' > "$PUSH_TOKEN_FILE"
trap 'rm -f "$PUSH_TOKEN_FILE"' EXIT

git push "https://${U}:${P}@github.com/mohamed-mostafa94/minigames-portal.git" HEAD:${BRANCH} 2>&1 | tail -5
rc=${PIPESTATUS[0]}

if [ "$rc" -ne 0 ]; then
  echo "PUSH FAILED: git exited $rc"
  exit "$rc"
fi
echo "PUSHED $(git rev-parse --short HEAD)"

# Main, 17 Dec 2026: a push is confirmed by the remote HEAD, never by the message the push
# printed. The same day `git diff --quiet` came back empty because every change was staged, so
# this script printed "Everything up-to-date" and pushed the old HEAD while 666 modified pages
# sat in the index. A silent push and a finished one look identical from here; only the remote
# can tell them apart.
LOCAL_HEAD=$(git rev-parse HEAD)
REMOTE_HEAD=$(git ls-remote "https://${U}:${P}@github.com/mohamed-mostafa94/minigames-portal.git" refs/heads/${BRANCH} | cut -f1)
if [ "$LOCAL_HEAD" != "$REMOTE_HEAD" ]; then
  echo "PUSH NOT CONFIRMED: local HEAD $LOCAL_HEAD, remote $BRANCH ${REMOTE_HEAD:-<none>} - the push did not land."
  exit 1
fi
echo "PUSH CONFIRMED: remote ${BRANCH} == HEAD ($(git rev-parse --short HEAD))"

# Main, 18 Dec 2026: the pre-push hook cannot be relied on - this environment runs git with
# core.hooksPath=/dev/null, so a gate that only lives in .git/hooks protects nothing. The pushed
# commit is therefore re-checked here, and a failure is taken back out of main automatically
# instead of waiting for someone to notice a broken page.
if ! python3 tools/gen/check_icon_paths.py || ! python3 tools/gen/tile_gate.py --changed; then
  echo "POST-PUSH GATE FAILED: the commit that just landed has a broken icon path or a rejected tile - reverting it"
  if git revert --no-edit HEAD; then
    git push "https://${U}:${P}@github.com/mohamed-mostafa94/minigames-portal.git" HEAD:${BRANCH} 2>&1 | tail -3
    echo "REVERTED: $(git rev-parse --short HEAD) - the bad commit is out of main"
  else
    echo "REVERT FAILED: revert by hand, the bad commit is still on main"
  fi
  exit 1
fi

# Main, 18 Dec 2026: every gate above reads the tree, and none of them looked at what the browser
# lays out. A density change that drew two 623px cards across a 1280 window passed all of them and
# stayed live until it was measured by hand. This one measures the live site after the deploy - the
# home page, a category and a tag at 1280, 768 and 390 - and a push whose grid is not the design
# goes back out as a revert instead of staying up until someone notices.
if command -v node >/dev/null 2>&1; then
  if ! node tools/gen/deploy_gate.js --since "$DEPLOY_FP_BEFORE"; then
    echo "DEPLOY GATE FAILED: the live layout is not the design - reverting $(git rev-parse --short HEAD)"
    if git revert --no-edit HEAD; then
      git push "https://${U}:${P}@github.com/mohamed-mostafa94/minigames-portal.git" HEAD:${BRANCH} 2>&1 | tail -3
      echo "REVERTED: $(git rev-parse --short HEAD) - the broken commit is out of main"
    else
      echo "REVERT FAILED: revert by hand, the broken commit is still on main"
    fi
    exit 1
  fi
else
  echo "DEPLOY GATE SKIPPED: node is not on this machine, so the live layout was not checked."
fi

# 16 Dec 2026 (Main): fifteen pages went live in one day and the registry recorded none of them,
# so every audit that reads it was reading a book that stopped at the last manual edit. This runs
# only after a successful push - a failed push exits above - and takes published_at from the commit
# that added the page, never from the clock. The change it makes rides along with the next commit.
python3 tools/gen/sync_registry_publish.py || echo "registry sync: failed (see above)"
