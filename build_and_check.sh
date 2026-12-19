#!/bin/sh
# Build the site, then run every gate that can reject it. This file lives in the repo because a
# gate that only exists on one machine is a habit, not a gate: nobody else can run it, and its
# result cannot be checked by anyone.
#
# Exit codes: 0 everything passed - 1 a gate rejected the build - 2 a gate could not verify
# (the base was stale, a page could not be read). 2 is not a rejection: fix the cause and rerun.
#
#   ./build_and_check.sh            build, then check
#   ./build_and_check.sh --no-build check only
set -u
CHECK_ONLY=0
[ "${1:-}" = "--no-build" ] && CHECK_ONLY=1

status=0
unverified=0

run() {
    name="$1"; shift
    echo "--- $name"
    "$@"
    code=$?
    if [ "$code" -eq 2 ]; then
        echo "--- $name: UNVERIFIED (exit 2)"
        unverified=1
    elif [ "$code" -ne 0 ]; then
        echo "--- $name: REJECTED (exit $code)"
        status=1
    fi
    return 0
}

if [ "$CHECK_ONLY" -eq 0 ]; then
    if [ -f build-all.sh ]; then
        run "build" sh build-all.sh || exit 1
    else
        echo "--- build: no build-all.sh in the repo, skipping"
    fi
fi

# 14 Dec 2026: the builder copies the share bar from a donor page, so a wording fix
# applied to the output alone comes back with the next build. The source is fixed too;
# this step is the belt, and it reports zero when the source is right.
run "share labels" python3 tools/gen/fix_share_labels.py
run "frame guard" python3 tools/gen/frame_guard.py
# 14 Dec 2026: a game page whose two tile files are missing looks fine on its own
# page and blank on every list. The step generates what it can from the game's own
# capture and fails when there is no capture to build from, so a game cannot publish
# with a blank square in the lists.
run "game icons"  python3 tools/gen/make_game_icons.py --check
# 19 Dec 2026: assets/site.js was edited for two days and no page loaded the edit - the bundle
# was deployed as site.c22f0cbcc425.js (twelve hex) while the versioner only rewrote ten, so every
# page kept the older URL. A stale URL is invisible: the page looks right and runs old code. Any
# local .js/.css URL that does not carry the hash of the file on disk is now a rejection.
run "asset hashes" python3 tools/gen/check_asset_hashes.py
# 19 Dec 2026: 619 of 2067 game pages open with no sentence that says what the game is. The gate is
# written and runs here, but it is REPORT ONLY until the last page has its intro - enforcing it today
# would stop the site from building at all. Flip this call to --enforce when the count reaches zero.
run "intro" python3 tools/gen/check_intro.py


# 14 Dec 2026: a debt entry is written once and then read as if it were still true.
# 44 of 116 entries described pages that had long since earned the gate. This measures
# every entry and removes the ones that are no longer true, and says so in the log.
run "debt"        python3 tools/gen/debt_check.py
run "preflight"   python3 tools/gen/preflight.py --changed
# 14 Dec 2026 (Main 12:37): a page that has earned index must not stay hidden.
run "noindex" python3 tools/gen/noindex_gate.py
# 14 Dec 2026 (Main 19:04): a poster is made on purpose, never during a build, because a picture
# that changes because someone ran the build is a change nobody asked for. This only checks: a game
# with art and no poster fails the build, and the game is named. Known misses live in
# tools/gen/poster_missing_debt.txt - debt, not an exception - and the gate prints that count on
# every build and refuses a debt file whose size changed without its own count line changing.
run "posters"     python3 tools/gen/check_posters.py

# 14 Dec 2026 (Main 19:28): a list page printed its intro twice - once above the grid and again as
# the first block of the body - and a heading whose paragraph had been dropped stayed behind on its
# own. The cause was in apply_list_page_bodies.py and is fixed there; this reads the built pages so
# a repeat cannot ship again.
run "list prose"  python3 tools/gen/check_list_prose.py
# 14 Dec 2026 (Main 19:10): the poster fix was confirmed on desktop and still cropped on a 390px
# phone, because a phone rule outranked it. Any visual fix is checked at 390 and at 1280. This pass
# states the poster's position at every breakpoint, last in the head, so no earlier rule can win.
run "poster position" python3 tools/gen/fix_poster_position.py

if [ -f tools/gen/verify.py ]; then
    run "verify" python3 tools/gen/verify.py
fi

if [ "$status" -ne 0 ]; then
    echo "build_and_check: REJECTED"
    exit 1
fi
if [ "$unverified" -ne 0 ]; then
    echo "build_and_check: UNVERIFIED - at least one gate could not see the state it judges"
    exit 2
fi
echo "build_and_check: all gates passed"
exit 0
