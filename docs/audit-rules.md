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

## 2. A cropped poster or frame is measured from the element, not from the code

To judge a crop, read three things from the live element: `object-fit`, `object-position`, and the
image's natural size against the element's box. A crop is not a defect when the overflow is
horizontal (the sides of a wide screenshot); it is a defect when it eats the top or bottom of a
portrait image, because that is where the title and the HUD live.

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