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
python3 tools/gen/fix_footer_cards.py
# Pages applies only the first 100 rules of _redirects; a rule past that line is dead.
python3 tools/gen/check_redirects.py
python3 tools/gen/make_sitemaps.py
python3 tools/gen/sync_counts.py
python3 tools/gen/sync_home_meta.py
python3 tools/gen/sync_listing_meta.py
python3 tools/gen/apply_list_page_bodies.py
python3 tools/gen/apply_home_intro.py
# The build tag is the content stamp, so it is written last: check_page_layers.py fails a page
# whose tag is not the 12-character stamp this writes, and a tag that does not name the content
# commit hides a wrong deploy. Stamp after every builder, before the checks.
python3 tools/gen/stamp_build.py
# Every section a block writes must be the section the page shows, and the donor's own
# FAQ must never survive on another game's page. Repair first, then gate on the diff.
python3 tools/gen/fix_page_sections.py
python3 tools/gen/audit_sections.py
# Structured data describes the page: any field the visitor cannot see is removed.
# The CONTROLS cell in the fact strip holds a label, not a paragraph: on a phone a
# long value turns the column into one word per line.
python3 tools/gen/fix_controls_cell.py
python3 tools/gen/audit_schema.py --fix
python3 tools/gen/audit_schema.py
python3 tools/gen/check_orphans.py
python3 tools/gen/check_counts.py
# registry.json's counts are derived from the games list: a hand-written number drifts the moment a
# game publishes, and "how many games do we have" is asked every day.
python3 tools/gen/single_faq.py
python3 tools/gen/dedupe_faq.py

python3 tools/gen/sync_registry_counts.py

# Fit the player to the game's own declared size, then judge it: the guard must run after the fit,
# or it measures the state the build left behind instead of the state we ship.
python3 tools/gen/player_fit.py --all

# The player frame must match the size the game's own link declares. This runs last because it
# reads the built pages: a game that loads inside bars looks fine in every other check.
python3 tools/gen/frame_guard.py
