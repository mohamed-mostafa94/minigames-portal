#!/bin/bash
# Build the pages that carry a number, then make the numbers prove themselves.
#
# Two builders write counts on these pages: b2.chips during a build and sync_counts.py after it.
# They read different sources, so a build can leave a page promising 491 games over a grid of
# 468. The guards below run after the build and check_counts.py is the last word: if any number
# on any page disagrees with the list under it, this script exits non-zero and the build must not
# publish. Run it from the repository root.
#
#   bash tools/gen/build_and_check.sh
set -e
cd "$(dirname "$0")/../.."

python3 tools/gen/build_subtags.py
python3 tools/gen/build_computer.py
python3 tools/gen/dedupe_article.py
python3 tools/gen/fix_playmode.py
python3 tools/gen/add_play_hint.py
python3 tools/gen/add_pre_roll_notice.py
python3 tools/gen/fix_home_grid.py
python3 tools/gen/fix_noindex.py
python3 tools/gen/fix_nodl_hreflang.py
python3 tools/gen/move_list_prose.py
python3 tools/gen/fix_fr_categorie_row.py
python3 tools/gen/make_sitemaps.py
python3 tools/gen/sync_counts.py
python3 tools/gen/sync_home_meta.py
python3 tools/gen/sync_listing_meta.py
python3 tools/gen/apply_list_page_bodies.py
python3 tools/gen/check_orphans.py
python3 tools/gen/check_counts.py
