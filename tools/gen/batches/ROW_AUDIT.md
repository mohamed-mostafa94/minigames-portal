# Row-by-row audit of the manifest against the served pages

Walk: `python3 tools/gen/check_row_presence.py`. It loads the effective manifest from
apply_content_batches.rows(), fetches the served page for each row's slug and language, and tests
whether the row's new text is on the page. 539 rows, every page fetched.

Result 9 Dec 17:50 (build 97d1a9a6f0f9): 65 rows have their new text absent. 21 of those also still
have their old text on the page.

## What the 21 break down into

Landing was confirmed for five of them: a later row deliberately rewrote the same paragraph, so the
old text of the earlier row is still visible while its new text is gone. These are not defects:
mad-racing-hill-climb en and fr (10_backfill_03), mad-racing-hill-climb ar
(35_mad_racing_hill_climb_ar), pull-the-thread-puzzle ar (kept_followups_3), and the
mad-racing-hill-climb ar heading row (a heading row, unverified by this test).

## Rows that really did not land, from the per-row check

- jelly-mash en/ar/fr and snow-mo-cannon-shooting-game en/ar/fr, 10_backfill_07: the old paragraph
  is on the page and the 2.2KB expansion is not. These rows are appends whose new text carries the
  old text at its head, so the applier's fingerprint (first 120 characters of the new text) matched
  the untouched page and filed them as already applied. This is the same shape as the
  pull-the-thread row fixed on 9 Dec, but here the fingerprint still lands on unchanged text, so the
  fix has to be per row: re-anchor them or drop them.
- war-of-tanks-3d ar, 10_backfill_01: old paragraph present, 1785-character expansion absent.
- cut-the-rope-magic en, device_claims_2: old present, new absent.
- drop-planets en, device_claims_2: old present, new absent.
- color-blocks en and connect-3 en, device_claims_2: the old phrase "On a phone and on a desktop" is
  still on the page and "The frame" is present, so the row replaced one occurrence and left another.
  That is a partial application the applier counted as done.

## Rows the walk flags that are actually fine

arrow-escape-maze-puzzle en, beach-bowling-3d en, draw-save-puzzle en, colony-flow en and
strike-galaxy-attack ar have their new text on the page in a form the exact-string test misses
(entities or whitespace inside the markup). The walk needs a second test that compares the block's
text with its whitespace collapsed and entities decoded before calling a row missing.

## Next

1. Tighten check_row_presence.py with that second test, then re-run: the count should be the real
   one, not 21.
2. Re-anchor the six 10_backfill_07 rows, the war-of-tanks-3d ar row, cut-the-rope-magic,
   drop-planets, and the two partial device_claims_2 rows.
3. Confirm archer-2023 ar and big-donuts-mania ar, which the walk does not flag at all.
