# Box Games — audit rules

Every defect found on the live site becomes a rule here, so the same defect gets caught by the
daily audit instead of being fixed and forgotten. Written by the audit agent (inspector only — it
does not fix or edit the site).

Format per rule: **العيب — إزاي يتلاقى — إزاي يتأكد إنه مش رجع**.

Audit scripts live outside the repo (the inspector has no push access): `/workspace/audit/sweep.py`
(all 1512 game pages: status, review text, game frame), `/workspace/audit/audit.py` (sample: images,
internal links, navs, stray text, latency), `/workspace/audit/daily.sh` (runs both).

---

## R1 — A language version of a game page has no review text

**العيب.** Game pages carry a review in `<div class="article">` (sometimes wrapped in
`<!-- writer:start -->`). Some pages ship that block empty: `<!-- writer:start --> <!-- writer:end -->`
with no article at all, so the reader gets the FAQ and then the footer. Found 2026-12-14 on six
Arabic pages while their English and French versions carry a full review:
`ar/game/vik-the-climber/`, `ar/game/rootbeer-floater/`, `ar/game/save-the-galaxy-online-game/`,
`ar/game/alien-blocks-online-game/`, `ar/game/don-t-spill-the-water/`, `ar/game/fast-finders-io/`.

**إزاي يتلاقى.** Fetch the page, parse the text of the first `<div class="article">` (do not look for
the writer comments — most pages do not have them). Under 60 words = flag. Then fetch the same slug
in the other two languages: if a sibling has 250+ words and this one has none, the page is missing
its review, not just thin.

**إزاي يتأكد إنه مش رجع.** `sweep.py` runs this over every slug × 3 languages. Pass condition:
`no/thin review = 0` and per-language `no-review=0`.

Ruling 2026-12-15 09:30: the only indexable page under the 550 floor was `/game/moto-x3m/` (435 words), and that page is the racing category's content — it is R14's consequence, not a separate defect, and it disappears when R14 is fixed. A second under-floor index page after that is a new defect.

Pages under `/from-box-games/` are the exception and are excluded: the five own games (alnaji,
arrowmiz, mushafi, nazim, towam) have no `div.article` in any of the three languages by design —
checked 2026-12-15, 15 of 15 pages. Flagging them would put one false line in every daily report. Any slug where one language is 0 and another is
250+ is a regression.

---

## R2 — Play-button background has a title or shape cut by its top edge

**العيب.** The poster behind the play button is cropped so the game's own title runs into the image's
first row and gets cut. Measured 2026-12-14 over all 497 game pages: 24 backgrounds have a title or
text block cut at the top edge — 16 of the 379 designed posters (`fish-rain`, `labyrinth`,
`geometry-maze-maps`, `kobadoo-shapes`, `kobadoo-flags`, `super-retro-ping-pong`, `galactic-pixel-storm`,
`supercars-zombie-driving`, `galaxy-bricks-neon-brick-breaker`, `zombie-fortress-defense-empire`,
`ropeway-master`, `rolling-going-balls`, `counter-vs-terrorist-strike`, `lasers-and-slimes`,
`run-gun-robots`, `block-puzzle-2026`) and 8 of the 118 pages still using the raw game frame
(`table-tennis-rivals`, `santa-vs-zomby-2`, `blocky-squirrel`, `fireboy-and-watergirl-online`,
`pothole-party`, `battle-space`, `landmine-cube`, `vik-the-climber`). It is the file, not the CSS:
poster ratio equals the stage ratio and `object-position` does not shift it.

**إزاي يتلاقى.** `posters.py`. For every game page it takes the `.poster-bg` image and counts the
columns in row 0 with a strong horizontal gradient (`|dI/dx| > 55`): a cut glyph leaves its own sides
running into row 0, a natural top edge (sky, margin, gradient) leaves none. Flag `top0 >= 5`.
Then look at the flagged bands (top 70px, one strip per row) and count the ones where text is cut —
40 flagged, 24 with cut text on 2026-12-14. The rule needs sharp edges: a soft, low-contrast cut can
score 0, so the count is a floor, not a ceiling.

**إزاي يتأكد إنه مش رجع.** `posters.py` again after a fix: the same slug must drop below 5, and the
top band must show the title with visible margin above it. Also record the split it prints: a page
whose background is `/assets/shots/` (raw game frame) instead of `/assets/posters/` is unfinished
work from the same template rule, 118 of 497 pages on 2026-12-14.

## R3 — A screenshot is not evidence of a missing image

**العيب (طريقة، مش عيب موقع).** Category and home cards lazy-load their logos: `src` is a 1×1
transparent GIF and the real file sits in `data-src`/`data-srcset`, swapped in by an
IntersectionObserver. A screenshot taken within a second of navigation shows the `.b2-art` fallback
cube for every card, which looks exactly like "all logos are missing". On 2026-12-14 this nearly
produced a false report on `/category/puzzle/`.

**إزاي يتلاقى / يتأكد.** Before calling any image missing: request the URL itself (HTTP status and
bytes), and/or run in the page
`Array.from(document.images).filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src)`.
Report an image only when its own URL fails or it stays 0-width after load.

---

## R4 — An "empty game frame" is not what it looks like in the HTML

**العيب (تعريف).** The game `<iframe id="gameFrame">` has no `src` by design: the game URL lives in
`data-src` and is applied on play. Two shapes are both correct: a GamePix wrapper
`/play-ext/?u=https%3A%2F%2Fplay.gamepix.com%2F...` and a local build `/play/?g=blocks` or
`/from-box-games/<slug>/build-v1/`.

**إزاي يتلاقى.** Flag only: no `#gameFrame` at all, or `data-src` empty. Do not flag a relative
`data-src`, and do not flag `src` being absent.

**إزاي يتأكد إنه مش رجع.** Click play on a sample and check `list-frames` shows a frame at depth 1–2
(the wrapper plus `play.gamepix.com`), and that the frame shows the game or its own play gate.

---

## R5 — Internal link that redirects (301/302) or 404s

**إزاي يتلاقى.** Collect every `href` starting with `/` from the sampled pages, request them without
following redirects, and flag any non-200 and any 3xx. 2026-12-14: 120 links sampled, 0 flagged.

**إزاي يتأكد إنه مش رجع.** Same sample each run; also check the final URL equals the requested path
(a redirect shows up as a different `Location`).

---

## R6 — Stray text above the header, empty or duplicated menus

**إزاي يتلاقى.** In the page body, look for a text node before the first element (that is content
escaping above the header strip). Count `<nav>` blocks with zero anchors, and flag two `<nav>` blocks
with an identical `href` sequence (a menu rendered twice). Also flag `undefined`, `NaN`, `{{`, `}}`,
`[object` in visible text.

**إزاي يتأكد إنه مش رجع.** Run over all 27 category pages and 112 static pages, not only the game
sample — the header/footer are shared, so one clean game page proves nothing about the rest.
2026-12-14: 139 pages checked, 0 flagged.

---

## R7 — Slow page

**إزاي يتلاقى.** Time each fetch; compare against the run's p50. 2026-12-14 p50 = 248 ms over 1512
pages. Two pages reported ~10 s in the sweep (`game/brick-frenzy`, `fr/game/class-run`) and came back
at 158–227 ms on three immediate retries.

**إزاي يتأكد إنه مش رجع.** A single slow fetch is not a defect: retry the page 3 times before
reporting, and report it only if it stays slow (that is a real server or asset problem, not a blip).

## R8 — the content team's own work wording in reader-facing copy

**العيب.** Copy written for the publishing routine reaches the page: "the eight pages written in this
batch", "الصفحات التي كتبتها في هذه الوردية", "huit pages écrites dans ce lot". Found and fixed on
2026-12-14 across 22 pages; the words alone are innocent (Shift is a key, وردية is pink, دفعة is a
nitro boost, "the lot" is a car park, "a batch of grubs" is game content), so the check has to read
the frame, not the word.

**إزاي يتلاقى.** `r8.py` over all 1654 pages, two paths, both anchored:
a demonstrative glued to the noun (`هذه|هذا|تلك|ذلك + دفعة|وردية`, `this|the batch`, `this|the fournée`,
`ce|cette|ces lot|fournée`, `this lot`), or a work verb inside the same sentence within 45 characters
(`كتبت · فحصت · رأينا · عيّنة · testé · screened · written · I have · we saw`) for `batch`, `fournée`
and `دفعة` only. `وردية` and `lot` are excluded from the verb path on purpose: "الحواجز الوردية …
وفي فحصنا" and "this time the lot is outlined" are real false positives it produced. A loose 60-char
window was tried first and flagged 34 pages, all innocent, so the frame is anchored.

**Second family — ranking this game against our own pages.** 2026-12-15, eleven live pages showed the
reader the publishing sheet instead of the game: "the highest in this batch" (gas-station en/ar/fr),
"أصغر عدد تقييمات في هذه الدفعة" (pocket-shot-masters ar), "أعلى عدد تقييمات في دفعة اليوم"
(bridge-builder ar), "a slightly lower score than most of the games around it" (parkourcraft en/fr),
"ذا وزن أكبر من صفحات الأربعة أصوات المجاورة" (tennis-1vs1 ar), "the largest sample of any page in this
queue" (castel-war-3d), "one of the largest vote counts in the catalogue" (slope-racing-3d), "the largest
sample among the pages written here" (off-the-track). The rule: one sentence that holds a superlative
(highest · lowest · largest · أكبر · أعلى …) on a review/rating word (rating · reviews · votes · تقييم ·
أصوات …) **and** a set cue (this batch · the catalogue · among the pages written here · this queue ·
around it · المجاورة · هذا الطابور · دفعة اليوم). All three in the same sentence, or it is not a hit —
"the most useful thing on the page" and "the box beside it marked BEST is the highest score this browser
recorded" are innocent and stay out. A comparison the reader benefits from ("how it differs from other
defence games", "other arcade games on the site are longer") has no stats superlative and does not match.

**إزاي يتأكد إنه مش رجع.** `r8-selftest.py` must print `positives caught: 30/30` and
`false positives: 0/17` — it holds the exact phrasings the desks published in both families plus every
innocent use of the same words found during calibration. A run that returns 0 on the site proves nothing without it. Live run 2026-12-14 after
the fix: 0 pages.

## R11 — a full scan must run in a window with no deploy

**العيب (في طريقة الفحص، مش في الموقع).** 2026-12-14, 19:07:30 → 19:08:48: a full scan of 1654 pages
saw 19 pages answer 404, and every one of them answered 200 on an immediate individual retry. In those
same 78 seconds four commits landed on `main` (19:07:23 · :26 · :47 · :56), and every commit on
Cloudflare Pages is a build and a deploy. Four deploys in 78 seconds means the site was mid-change
while the crawl ran, and a 404 inside that window is not evidence of anything.

**إزاي يتلاقى.** A full scan runs in a window with no publishing. The daily run is at 5:30 Cairo, when
nobody is pushing. Every run records the scan window, then re-fetches `main` and counts the commits
inside it: `git log origin/main --since=<start> --until=<end> --oneline | wc -l`. A non-zero count goes
into the report in one line — "المسح اتعمل وفيه X كوميت، النتائج مش نهائية" — and the findings from
that run are marked as provisional, not as defects.

**إزاي يتأكد إنه مش رجع.** A run whose window has 0 commits is the only run whose 404s and 5xx are
counted as real. Per-URL start times are recorded in `r8.json` so any cluster can be lined up against
the commit times.

## R12 — a new poster passes the top-edge gate before it is published

**العيب.** The daily audit finds a cut poster days after it went live, and by then it is in the repo and
nobody looks at it again. 2026-12-14 → 15: 24 cut posters on the first day, 16 on the next, and 14 of
them were the same files, untouched. Catching it after the publish is too late by definition.

**إزاي يتلاقى (وقبل النشر، مش بعده).** `poster-gate.py`. The builder runs it on the slugs it is about to
publish, before the push:

    python3 /workspace/audit/poster-gate.py <slug> [<slug> ...]
    python3 /workspace/audit/poster-gate.py --from-git --hours 24     # everything touched today

It prints one line per game — `PASS`/`FLAG`, the slug, `top0` and the image URL — and exits 1 if any
poster has content running into its top row (`top0 >= 5`). Same measure as R2, so the gate and the audit
can never disagree.

**إزاي يتأكد إنه مش رجع.** The gate is wired into `daily.sh` (`--from-git --hours 24`), so every poster
touched since the last run is measured again every morning, and a cut one appears in the report with its
URL. A `FLAG` line in the daily report means a poster got published without passing the gate.

## R13 — a game page that says `index` is missing from `/sitemap-games.xml`

**العيب.** The sitemap is supposed to list every page whose `<meta robots>` says `index`. Measured
2026-12-15 09:29 over the whole tree (1950 game pages = 650 games x 3 languages): 1826 pages say
`index`, the sitemap holds 1604 URLs, so **222 index pages across 76 games are absent** (73 games
missing all three languages, 3 missing one). Every sitemap URL is a real tree page and none of them is
`noindex`, so the sitemap is a strict subset — the gap is one-way, which is what makes it a defect and
not a crawl artefact. The parent's ruling (2026-12-15): this is a real defect and it stays in the daily
report until it is closed; do not accept the builder's own 1,794 / 1,652 numbers.

**إزاي يتلاقى.** `fullcheck.py` (one pass, ~20 s). It reads the page list from the repo tree
(`git ls-tree -r --name-only origin/main`, `game/<slug>/index.html`), fetches each of the 3 language
URLs, records `<meta robots>`, then fetches `/sitemap-games.xml` and prints
`R13 sitemap gap: N index pages not in the sitemap (M games)` plus the split by language prefix.
Two invariants must print before the gap number is trusted: `sitemap urls that are not a tree page: 0`
and `sitemap urls that are a tree page but noindex: 0`. If either is non-zero the sitemap and the site
disagree for another reason and the number is not reportable yet.

**إزاي يتأكد إنه مش رجع.** The daily run prints the gap number. It is closed when `R13 sitemap gap: 0`
and the two invariants are still 0. A gap that shrinks but is not zero is still reported, with its
number, every day.

## R14 — a game URL serves a category page's `<title>` and `<h1>`

**العيب.** `/game/moto-x3m/` answered 200 with `<title>Free Racing Games Online, No Download</title>`,
`<h1>Free racing games to play in your browser</h1>` and the category's 435-word body — byte-identical
in title and h1 to `/category/racing/`. It has no game `<iframe>` at all, so it is the category page
wearing a game URL, not a short review. Its `/ar/` and `/fr/` twins are correct Moto X3M pages. Found
2026-12-15 by comparing every game page's `<title>` against the titles of every category page
(`catclash.py`, then `fullcheck.py` over all 1950 pages): exactly 1 page on the site.

**إزاي يتلاقى.** `fullcheck.py` fetches `/sitemap-categories.xml`, reads each category page's `<title>`
into a set, then flags any game page whose `<title>` is in that set: `R14 game page serving a category
title: N` followed by `url -> category`. A companion check that costs nothing: an indexable game page
with `div.article` present but no `<iframe>` is suspect on its own.

**إزاي يتأكد إنه مش رجع.** `R14 ...: 0`. Re-checking the single URL by hand is not enough, because the
same build bug can hit any game; the rule is the site-wide title comparison, not the one page.

## R15 — a page marked `noindex` while its review is complete (status: عدد محتاج تفسير، مش عيب)

**العيب.** Measured 2026-12-15 09:29: 124 pages (42 games) carry `noindex,follow` and are absent from
the sitemap, and **113 of those pages (39 games) have a complete review** — 550+ words in `div.article`
with a figure, the same shape as the pages that are indexed. 11 pages (3 games) have no review at all,
which is what `noindex` looks like when it is deliberate. So the flag is landing on finished pages:
content is being written and then hidden from search. Cause not established (inspector, not builder).

**إزاي يتلاقى.** `fullcheck.py` cross-tabs `<meta robots>` against the review word count and figure
count and prints `noindex pages WITH a full review (>=550w): N games: M`. The 3-game remainder is the
innocent set: a `noindex` page with 0 review words and no figure is the intended case.

**التصنيف (قرار الأب 2026-12-15 09:30).** Not a confirmed defect and not confirmed deliberate: the
site has an "earns indexing" gate that refuses to index a page that has not met a condition the builder
has not spelled out, so a complete review under `noindex` may mean the page has not earned indexing yet.
It goes in the daily report as a number that needs an explanation, not as a defect. The number is
expected to fall over time. If the builder confirms that pages did earn indexing and stayed hidden, this
becomes a defect and is reported as one from that day on.

**إزاي يتأكد إنه مش رجع.** The pair of numbers, every day: `noindex pages: 124 games: 42` and
`noindex pages WITH a full review: 113 games: 39`. The defect is closed when the second number is 0
while the first stays non-zero, or when the first drops to 0 because the pages went back to `index`.
A review that is complete and `noindex` in the same run is a defect, whichever way the builder meant it.

## R16 — an entry that hides or removes a page must be traceable to Mohamed's own words

**العيب.** `tools/gen/noindex_hold.json`, `tools/gen/retired_games.json` and
`tools/gen/removed_slugs.json` are the files that keep a page out of the index or off the site, and an
entry can cite a rule nobody can trace. 2026-12-15: four card games were retired on a rule the builder
wrote as "Main, on the owner's decision: card games come off the site" — the owner never said it, the
builder attributed it to him, and Main confirmed it by mistake. `emoji-solitaire` is held on the same
invented rule and answers 410 in three languages.

**القاعدة.** Mohamed's banned list is known and written down: موسيقى/رقص · أفلام/مسلسلات · مشاهير · ربا ·
أبراج · أخبار تداول · نساء في الصور والفيديو · ضد الشريعة أو قواعد جوجل. A reason that applies one of those
items is valid and does not need a quote per case. A reason that leans on a rule that is **not** on that
list needs an origin in his own words (a `chatevent` id, or a dated quote of what he said), or the page's
status is «موقوف بانتظار قرار» — not «سليم بقرار», and not a defect of the page itself. A 410 or a 301
away from such a page carries the same status.

**إزاي يتلاقى.** `holds.py` reads the three files from `origin/main` and sorts every entry:
`ANCHORED` (carries one of his messages) · `ON-LIST` (applies a banned-list item: women in images,
celebrities, music/dance, films, riba, horoscopes, trading) · `OFF-LIST` (card games, holidays, religious
occasions — the rules that are not on the list) · `TECHNICAL` (a measured observation: the game does not
start, pre-roll ads, 404 at the publisher, duplicate slug). It prints the tally and every OFF-LIST entry.

Measured 2026-12-15 09:31 — 68 entries: `ON-LIST=29` (28 women in images + 1 celebrity) · `TECHNICAL=29` ·
`OFF-LIST=10 entries / 9 games`, which is the whole exposure:
- card games (5): `emoji-solitaire` (also held as noindex) · `solitaire-master` · `solitaire-the-collection` · `klondike-classic-1-or-3-cards` · `jigpic-solitaire` — all five answer 410 in en/ar/fr
- holiday content (3): `santa-runner-online` · `snaklaus` · `soccerlat-3d-football-online`
- religious occasions (1): `doodle-halloween-momo-cat-academy`

**إزاي يتأكد إنه مش رجع.** Every daily run prints `R16 ... OFF-LIST=N`. It is closed when that number is
0, and it does not go down by the builder rewording a reason — only by an anchor appearing in Mohamed's
own words or the page coming back. A new rule that is not on the list shows up as `UNMAPPED` and is
reported the same way as OFF-LIST.
