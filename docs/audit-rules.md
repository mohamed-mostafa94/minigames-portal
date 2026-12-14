# Audit rules

## 0. The build never deletes content

The most important rule in this file. If a page had an article and the new build produces a page
with no article, the build **fails** and writes nothing. It does not continue, and it does not
publish an empty page that answers 200.

Measured 14 Dec 2026. Commit `98326118` (new game pages) removed `div.article` and `div.faq` from
six Arabic pages and put nothing in their place: `alien-blocks-online-game`, `vik-the-climber`,
`fast-finders-io`, `don-t-spill-the-water`, `save-the-galaxy-online-game`, `rootbeer-floater`. The
pages still answered 200 with `robots=index` and 0 words in the article.

The source for those articles was in the repository the whole time:
`tools/gen/writer-ar/<slug>.html` (all six present, 11-18 KB each). A rebuild must read the writer
file for the slug and put its content into the page. If the writer file is missing, stop and
report; do not build the page.

The gate runs **before** the write, not after it: compare the new page against the page it
replaces, and refuse when the article goes from words to zero.

Rules learned the hard way, each one written the day it cost us a wrong answer. They apply to
every page on Box Games and to any tool that touches one.

## 1. A CSS change is confirmed with getComputedStyle, never by reading the source

An element usually has more than one matching rule, and the most specific one wins. `!important`
does not change that order: a more specific rule with `!important` still beats a less specific
rule with `!important`.

Measured 14 Dec 2026 on `snake-2026`. The poster was cropped at the top, cutting the game's own
HUD row. Two edits to `.poster-bg{object-position:…}` changed nothing, because the rule that
actually applied was `.stage-port .poster-bg{object-position:50% 55%!important}`. Only
`getComputedStyle` showed it:

```
fit=cover  pos=50% 55%  img 388x629 natural in a 508x730 box
cover scales to 508x823 → 93 px of overflow → 55% of it (~51 px) cut from the top
```

Before changing a rule, read the computed value; after changing it, read it again. If the two
are the same, the rule you edited is not the rule that applies.

## 2. A poster is right when the whole source art sits inside it

The test is the picture, not a number: the game's own art must be complete inside the poster, title
included, with the frame full. Look at the built file and say so. A cut measurement can help you
find the candidates, but it never stands in for looking, and it does not describe every defect.

Measured 14 Dec 2026, and the lesson cost two wrong reports:

* `fish-rain`: the poster was a width-fit crop of the source, 68 px cut from the top and 64 from the
  bottom, which sliced the top off the "FISH" lettering. The cut number found it (68 -> 0).
* The other fifteen: the posters were free zooms on part of the source, not edge crops at all. The
  cut measurement reported "side crop" and described nothing, while the defect was plain to see.
  Counting sharp-gradient columns in the top 70 rows read 634 -> 364, an improvement for the wrong
  reason: the cut itself creates the hard edges.

So the proof quoted is "the whole source art is inside the poster", checked by eye on the built
file. Rebuild with `tools/gen/fix_poster_crop.py`: the art scaled to fit inside 1600x1200, and the
rest of the frame filled with the same art scaled to cover, blurred and darkened. Never an empty
border, never a crop that eats the title, and the background fill must be dark enough that it does
not read as an empty frame (a pale source leaves a pale band, so darken it).

## 3. A tool that reads one language and files the rest under "missing" invents work

Measured 14 Dec 2026 on the scheduled-post audit. The review line exists in three shapes
(`المحرر المسؤول: … — آخر تحديث …`, `last updated …`, `dernière mise à jour : …`). A detector that
knew only the Arabic one reported 41 of 131 posts as missing a review line; the true number was
zero, and every one of the 41 was English or French. A page in a language the detector does not
recognise goes to "unknown format", never to "missing".

## 4. Take the last match on the page, not the first

A post can quote an older update date inside its body. The real review line sits at the end of
the page, so a first-match read reports the wrong date. Read all matches and keep the last.

## 5. A patch is judged by its result, not by whether it applies

`patch --dry-run` answers "does this apply", not "is the output any good". Measured 14 Dec 2026: a
patch built from a four-hour-old working tree applied cleanly and would have put 85 pages back to
`noindex`, cut 112 pages' body text, and left one live file at zero bytes. Apply each file's diff
to a copy of the current tree first, then compare visible words, `name="robots"`, and file size
before keeping it.

## 6. A dedupe step keeps the block that has words, and stops when both have words

Measured 14 Dec 2026. A step that enforced "one article per page" found pages carrying two
`div.article` elements, one nested inside the other, and removed one of them. On six Arabic pages
it removed the one holding the text and left the empty one, so the page shipped with no article at
all and still answered 200 with `robots=index`.

Keep the block with the most words. When both carry text, change nothing and report the page: a
dedupe step that cannot tell which copy is the real one is not allowed to guess.

## 7. Count the article, not `<main>`

The six pages above still measure 686 and 679 words inside `<main>`, because the controls list,
the fact table and the next-up strip are all words. A counter that reads `<main>` calls a page
with no article healthy. The article is `div.article`, and on those pages it is zero.

## 8. Every schema datum is verified against the original source, never against our own file

A field in `tools/gen/*.json` is a claim, not a fact. Measured 14 Dec 2026 on the seven video
blocks: the durations in `tools/gen/videos.json` had never been checked against YouTube, and two
of them were wrong by one second (`block-puzzle-2026` 7:03 for a 7:04 video, `box-games-jawahir`
5:05 for a 5:06 video). A first read of the watch page reported 4:36 and 2:22:23 for those two,
because the number was taken from the wrong element on the page.

Read the value from the source's own metadata, not from a rendered string: on a YouTube watch
page that is `meta[itemprop=duration]` (`PT7M4S`) plus the `og:title`, read in a real browser with
the page loaded. Check the ID belongs to the game as well, by opening
`https://i.ytimg.com/vi/<id>/maxresdefault.jpg` and looking at it: a duration that matches a video
of another game is still wrong.

`upload_date` is checked the same way, against the video's publish date. Anything unverifiable is
reported as unverified, never filled in.

## 9. The content gate: 550 words in each of three languages, and at least one image

A page ships only when `div.article` carries at least 550 words in Arabic, English and French, and
the page carries at least one real image (poster, shot or figure). A page with no image is
`noindex`, whatever its word count. Count the article, not `<main>` (rule 7), and count each
language separately: one language short means the page does not pass.

## 10. The poster debt is 161 games, and the gate fails on the 162nd

Measured 14 Dec 2026 from main: **542 games have art** (`assets/shots/<slug>-1-v1.webp`) and **381
have a poster** (`assets/posters/<slug>-l.webp`). The other **161** show the game's raw capture where
a poster should be. That is not a new defect; it is the "the shape is not nice" that shows up on a
lot of pages, and it is open debt.

`tools/gen/check_posters.py` runs in `build_and_check.sh` and does not build anything. It prints
the debt count on every build, and it fails when a game has art and no poster and is not already in
`tools/gen/poster_missing_debt.txt`, naming the game. The debt file carries its own `# count:` line,
and a file whose size changed without that line changing fails the build too: debt moves on purpose,
one line and one count at a time. A poster is made by a person with
`tools/gen/fix_poster_crop.py --build <slug>`, never during a build.

**Updated 14 Dec 2026 (evening): the gate counts games with a page, not games with art.** The line
used to read `542 games with art, 539 posters, 3 missing`, and **30 of those 539 posters belonged to
games with no page in any language** (`10-blocks`, `box-tower`, `chocolate-block`, `clockhead`,
`crazy-chicken-jump`, `jumperbot` and 24 more). A visitor could reach 509 of the posters the gate
called coverage. It now prints `512 games with art and a page, 509 posters, 3 missing` and lists the
no-page games separately, uncounted: a poster for an unpublished game is a file waiting for a page,
not coverage. Nothing was deleted - the files stay for the day the pages are written.
