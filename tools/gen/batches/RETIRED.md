# Batch rows retired, with the reason

## device_claims_1.json: 10x10-block-puzzle-classic en, kind answer, question "Does it work on a phone?"
Retired 9 Dec by FAQ batch 1, which deletes that question in all three languages because a question
that could be pasted onto any other game is not worth the slot. The row rewrote the answer to a
question the page no longer asks, so it could never land again and stopped the build.

## openings.json: pull-the-thread-puzzle ar, the name added to the opening

Retired 9 Dec. Two rows rewrote the same opening in opposite directions: this one added
"Pull the Thread " to the bare phrase, and 43_copy_injection_mini_pull replaced the whole
paragraph with a version that already carries the name. Each build undid the other, so the
page changed on every pass. The copy row wins because it owns the whole paragraph.

## edge_twenty.json: pull-the-thread-puzzle ar (retired 17:30)
Superseded by the longer kept_followups_3 row for the same page and language. Its old text sits
inside that row's new text, so both rows matched on every build and the page grew a copy each
pass: check_applier_idempotent reported 3 pages changed on a second pass. The kept row carries
the same appended section plus the numbers section, so nothing is lost by dropping this one.

## edge_twenty.json: mad-racing-hill-climb en/ar/fr (retired 17:32)
This page already carries rows for the same paragraphs in 10_backfill_01/03, inventory_1,
openings, 35_mad_racing_hill_climb_ar and ar_retitle. The edge section is an append whose old
text another row rewrites, so each build applies one over the other and
check_applier_idempotent reports these three pages changed on a second pass. Retired until the
lane reconciles the rows for this page; the other 42 edge rows are unaffected.
