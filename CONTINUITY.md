# boxgames.online: what this is and how to keep it running

Written 7 December 2026 so that someone who has never seen this repository can pick it up
cold. It describes the site as built, not as planned.

## What the site is

A static site. No server process, no database, no login, no admin panel. Every page is an
HTML file in this repository, and the host serves those files as they are. The only
JavaScript that matters is the one that swaps a poster for the game's iframe when a
visitor presses play.

Three languages, one set of pages each:

    /            English, at the root
    /ar/         Arabic
    /fr/         French

`/en/...` does not exist as a separate tree; it redirects to the root, and `_redirects`
holds that rule.

The games themselves are not ours. Each page embeds a game published by GamePix through
the wrapper at `play-ext/`, which takes the game's own URL, the declared frame size and the
language as query parameters. A page is a description of a game plus a frame that loads it.

## The tree

    index.html, games/, category/, search/, about/, faq/, terms/, privacy/, 404.html
        the site's own pages, English at the root
    ar/... fr/...
        the same pages in the other two languages
    game/<slug>/index.html
        one game page per game, English. ar/game/<slug>/, fr/game/<slug>/ are its twins
    assets/shots/<slug>-1-v1.webp
        the poster: one real frame of the game, captured at the game's own aspect
    assets/icons/<slug>-120.v2.webp, -240.v2.webp
        the small tile icons, the provider's own artwork since 8 December 2026. The .v2
        suffix is required, see "Replacing a tile" below. The pre-swap captured frames
        are still on disk at the unversioned names and nothing references them.
    assets/og/<slug>.jpg
        the 1200x630 share card
    assets/cards/<slug>-400.webp
        the card used in grids
    play-ext/
        the wrapper that hosts a game's iframe
    tools/gen/
        every generator, and the data they read
    tmpcopy/<slug>/en.txt, ar.txt, fr.txt
        the written copy for one game, one file per language
    catalogue.json (in tools/gen/)
        the list of every published game with its category and its h1 per language

`_headers`, `_redirects`, `robots.txt`, `ads.txt`, `site.webmanifest` and the three
sitemaps are part of the deployment, not decoration. `ads.txt` carries a three-line
GameMonetize block that must not be lost if the file is ever regenerated.

## Redirects: the host applies about the first hundred rules, and says nothing

`_redirects` is applied at the edge by Pages, and it is not applied in full. Measured on
9 December 2026: a 112-rule file had every rule listed on the deployment's own Redirects
tab, and the first 101 took effect, and nothing after that did. The tail behaved as if the
rule did not exist — a removed page answered 404, or a stale edge copy came back as 200 —
with no warning in the build log or the dashboard. It reads exactly like a caching fault.

So keep the file well under a hundred rules, and after any bulk addition check the rules at
the end of the file with curl, not just the first few. The way to stay small is one trailing
splat per source, which covers the bare and the trailing-slash form in a single rule:

    /game/some-dead-slug* /game/solitaire-master/ 301

Verify from outside and read the `Location` header, not the status code: a 301 to the wrong
place looks exactly like a 301 to the right one.

## The generators, and what each one owns

    tools/gen/build_gm.py <slug>
        Creates a new game page in all three languages from a spec plus tmpcopy.
        The spec holds the game's real name, its embed URL, the frame's declared size,
        the poster's real pixel size, a description of the poster in three languages,
        and the facts shown in the page's info card. It refuses to build when the poster
        is missing, when the frame aspect disagrees with the spec, or when the game has
        no explicit pass in game-verdicts.tsv.
    tools/gen/b2.py
        Reshapes the whole site into the current template: the home page, the category
        pages, the games index, search, 404 and every game page, in all three languages.
        It reads the pages it reshapes from a git commit, never from the working tree.
        See "the source-commit rule" below.
    tools/gen/make_cards.py
        Builds the grid cards from each poster.
    tools/gen/og_cards.py
        Points every page's share tags at its card. It must run after b2, which strips
        those tags.
    tools/gen/make_sitemaps.py
        Rebuilds the sitemaps from the pages that exist.
    tools/gen/add_ratings.py
        Writes the visitor rating placeholder and its script tag into every game page, in
        all three languages. See "the visitor rating control" below.
    tools/gen/stamp_build.py <content sha>
        Writes the build tag every page carries, so the served build can be identified.
    tools/gen/catalogue.json
        Not a generator: the list every count on the site is computed from. If a game is
        not in it, it is not on the site, however many files exist.

Three small data files decide what a page is allowed to claim:

    game-verdicts.tsv       pass, hold or drop per game. Only pass may be built.
    control-allowance.tsv   which inputs and devices a page may name, and whether the
                            game is portrait or landscape
    coldload-gate.tsv       a log of cold-load checks, not a gate

## The source-commit rule

b2 reshapes pages in place, so a page it has already reshaped cannot be read again: the
markers it looks for are gone. That is why it reads from a named commit (SRC) instead of
the working tree. Its source must be in the older page shape, with `<p class="lede">` in
the page.

As of 7 December 2026 the resolver in b2 tries a chain of commits and takes the first
version of each path that still has the old shape, and stops the build naming the path if
none does. If that chain is ever emptied, the fix is to restore the old-shape pages from
commit 986afcf rather than to point SRC at a newer commit.

Before pushing a reshape, prove it: run it into a copy of the tree, then compare against
the live tree. Pages that should not change must differ only in the build tag, or in the
list of neighbouring games at the foot of a game page when the catalogue grew.

## The game frame: one sizing rule

The owner's rule, 8 December 2026: opening a game goes straight into the full-viewport layout with
no tap and no chrome of ours around the frame. The fullscreen button is an extra that removes the
browser's own bar where the API exists; it is never what makes the layout work, and where the API is
missing or refused the page looks identical.

How that is implemented, and the only way it should be implemented:

- The stage is the whole viewport: top 0, width 100%, height written from `window.innerHeight` by
  the page script. `100dvh` is the first choice in CSS, but the number is the guarantee, because an
  Android browser older than dvh support ignores it and the stage falls back to the card's height.
- The frame's size is written in exactly one place, the page script: width = min(stage width,
  stage height x ratio), height = width / ratio, centred. The ratio is the playing ratio the player
  reports, never the poster's own size. Re-measure on resize and on orientation change.
- No card padding, no card width cap, no bar that eats height: the bar overlays the frame.
- The game itself still starts from its own play control. Filling the screen on open is the layout;
  starting the game is a separate gesture, and the provider may count a play on its own signal.
- The way out is a Close control that is always visible, and it returns the page to its normal
  layout. Opening the player pushes a history entry and popstate closes it, so the phone's back
  gesture closes the player instead of leaving the site.

Measured before this rule was applied, stage / frame, no button press:

    landscape game  390x844   364x301 / 364x242      landscape game  844x390   420x319 / 420x279
    landscape game  1280x800  864x575 / 864x575      portrait game   390x844   364x455 / 364x455
    portrait game   844x390   182x63  / 0x0          portrait game   1280x800  418x520 / 416x520

The 0x0 is the cover variant of the card hiding the frame, which is why a portrait game on a
landscape phone had no playfield at all.

## Replacing a tile

Every tile is `<slug>-120.v2.webp` and `<slug>-240.v2.webp`, referenced from the pages and
from the three image templates in `b2.py`. The version is not decoration. `/assets/*.webp`
is served with `Cache-Control: public, max-age=31536000, immutable` (`_headers`), so a file
replaced at the same path keeps showing the old picture in every browser that has already
loaded it, for up to a year, and the change looks like it never happened. Give new artwork
a new name (`.v3`, and so on) and rewrite the references with
`tools/gen/version_icons.py`, which updates the pages and the generator from one pattern.

`tools/gen/icon_tiles.py` builds both sizes from a 512 square icon: `--apply` writes them,
without it they are staged in `/tmp/icontiles`.

Three games keep their captured frames rather than the provider's icon, because the
provider ships one generic grey picture-placeholder for all of them and the frame is
better: duckling-rush-io, erase-the-extra-part, sands-of-anubis. Their `.v2` files hold the
old frame, so the paths stay uniform.

## Reading the feed before you trust a game

The feed's `scoreRanking` is the popularity signal the front block is ordered by, and it is
missing for some games. In the batch read on 8 December 2026 the games with no value were
exactly the ones whose icons were placeholders or plain text: spin-unlock,
erase-the-extra-part, sands-of-anubis, duckling-rush-io. A missing ranking is worth reading
as a sign the feed record is thin, so look at the icon and the embed before giving a new
game a place in the front block.

## Adding a game, end to end

1. Check the game's embed URL against the GamePix feed record, not against a supplied
   file: a slug in a spec file can be wrong and only the live frame proves it.
2. Capture a poster: one real frame of the game running, at the game's own aspect, with
   no consent overlay, no store panel, no pointer and no focus ring. Dismissing the
   game's own splash to get the frame is fine; keep a note that you did.
3. Put the poster in `assets/shots/`, then build the icons and cards.
4. Write the three copy files in `tmpcopy/<slug>/`. Every line must be true of the frame
   or of the publisher's own record. Do not invent a player count, a control scheme, a
   date or a rating. Where the publisher says nothing, say that.
5. Add the spec entry and the three rows to the gate files, then run
   `python3 tools/gen/build_gm.py <slug>`.
6. Add the game to `tools/gen/catalogue.json`, with its h1 per language matching the
   page it was just built from.
7. Run the reshape, the cards, the sitemaps, then deploy.

## Two clicks before a GamePix game runs (13 December 2026)

A GamePix frame puts two screens in front of the game: the GamePix welcome with
**OK, PLAY NOW!**, then the game's own title screen with its **Play**. A tester who clicks
once and screenshots gets a still frame and reads it as a dead button. Click again before
you call a game broken.

Measured on `/ar/game/crazy-chicken-jump/` on 13 December 2026: after our own play button,
`.poster` is `display:none`, `.poster-veil` is 0x0, and `document.elementFromPoint` at the
centre of the frame returns the iframe itself - there is no overlay, no `pointer-events`
rule and no z-index in our page or in the `play-ext` wrapper that stands between a click and
the game. Real coordinate clicks reached the game on desktop and on a 390x844 mobile
viewport, through both screens, into gameplay.

The one real trap is the tool, not the page: a click by element ref inside a cross-origin
iframe may not land, while a click by coordinates always does. Test with coordinates.

## Deploying, and rolling back

The host is Cloudflare Pages, connected to the GitHub repository. A normal deploy is a push
to `main`: Pages builds the pushed commit and the production alias moves to it, usually
within two to five minutes (a batch that touched a thousand files took five). Nothing is
uploaded by hand for a normal deploy.

`deploy.zip` is not the serving route. It exists so a known-good build can be redeployed
from its own commit. If the dashboard is ever used to deploy by hand:

1. Open the project's Create deployment form and confirm it is set to Production. The
   form defaults to Production and its Preview radio has been seen to accept a click
   without changing the target, so read the form's state rather than trusting the click.
2. Upload `deploy.zip` from the commit you mean to serve.
3. Verify what is actually served, not the dashboard's success page:

       curl -s https://boxgames.online/ | grep -o 'name="build" content="[0-9a-f]*"'

   The tag names the content commit. Check a game page too, and the sitemap count when
   pages were added.

To roll back, redeploy the `deploy.zip` attached to an earlier deploy commit:

    https://raw.githubusercontent.com/<owner>/<repo>/<deploy sha>/deploy.zip

## What a machine needs

Python 3 with Pillow, git, and a Chromium build for poster capture. Nothing else. The
generators run from the repository root and write into it.

## What stays manual, and why

The poster: a real browser, a real frame, and someone deciding the frame is clean. Four
of the games picked on 7 December could not be captured cleanly because their own welcome
and reward cards ignored a synthetic click.

The copy: Arabic and French are written, not translated from the English by machine. A
page whose Arabic reads like translated English is worse than no page.

The gates: whether a game responds to touch, whether it needs a keyboard, whether it is
worth publishing at all. These are recorded decisions, not settings.

## The visitor rating control (11 December 2026)

Every game page carries one hidden placeholder and one deferred script tag, and nothing else:

    <div class="rt-sig" id="rate" data-g="<slug>" hidden></div>
    <script src="/assets/site.rate.<hash>.js?v=<hash>" defer></script>

The control itself - its styles, the five stars, the counts and the copy in all three
languages - is built by that one script, so no page carries a second copy of it. The
placeholder stays hidden until /api/sig answers with real numbers: a page whose store is down
shows nothing at all rather than a dead control or a row of empty stars.

The store is `functions/api/sig.js`: one D1 table, one row per visitor per game per kind,
keyed `(game, visitor, kind)`, so a visitor has at most one star and one like/dislike per game
and every write is an atomic upsert. The visitor is a `bgv` cookie the endpoint sets on the
first vote, and a value of 0 removes that vote. Aggregates are cached at the edge for 60
seconds and carry no per-visitor data. The write rate limit is per isolate and in memory,
which stops scripted stuffing but is not a global quota.

`tools/gen/add_ratings.py` writes the placeholder and the tag into every game page and is
idempotent. When the script changes, rename it to the new content hash and run the generator
again: it replaces the old tag instead of leaving a second one behind.

Why the earlier attempt is not the model for this one: a widget shipped on 759 of 1407 pages,
drew its stars as the ★ character in a webfont some browsers do not have (so it painted as
empty boxes), and showed no numbers behind it. The stars here are inline SVG, so no font can
break them, and the counts come from the store or are not shown.

`tools/gen/add_signals.py` is retired. It still runs the rotate-cue gate, but it no longer
writes a widget: it only ever added one to a page that already carried `class="b2-sig"`, and
no page does. Do not point it at the new markup.

## Accounts

The domain is registered with Name.com and its DNS runs on Cloudflare. The code lives in
the GitHub repository `mohamed-mostafa94/minigames-portal`. The Cloudflare account holds
the Pages project that serves the site. Whoever holds those three accounts holds the site:
no part of it is regenerated anywhere else, and there is no second copy that goes live on
its own.

Anyone who takes this over needs all three: the Name.com login to keep the domain, the
Cloudflare login to deploy and to change DNS, and the GitHub account plus an access token
of their own to push. The workspace this was built in does not hand out a reusable
credential; the push credential belongs to the person, not to the repository. So the
handover is three logins and one token, in the owner's hands, with two-factor on the
accounts that offer it. Without them the site keeps serving, but nothing can be rebuilt,
changed or redeployed by anyone.

## Naming what is deployed

The `build` tag on a page names the CONTENT commit, and `tools/gen/stamp_build.py`
writes it. A push that edits pages by hand does not move the tag, so the host can
serve new pages under an old tag: on 8 December 2026 the new game-frame script went
live while every page still said `4a86a4be2b`. The tag check alone would have called
that "no change".

The sequence that keeps the tag honest: commit the content, run
`python3 tools/gen/stamp_build.py <content sha>`, then `git commit --amend` and push
with `--force-with-lease`. The deploy commit's tree is the content plus the tag, and
the tag names the commit whose pages are served. `deploy.zip` stays untracked; the
rollback artifact is rebuilt from the tracked file list when it is needed.

A docs-only commit after the deploy (this file) does not change a page, so the tag
stays correct.

## Device metadata (8 December 2026)

The publisher's `mobileFriendly` flag is not reliable: on 8 December three of the ten new
pages came back mobile-friendly from the GamePix API while the game's own controls are a
keyboard and mouse. The platform row follows the controls the game actually uses, so a
keyboard game is desktop whatever the publisher's flag says. Do not sweep those rows back
toward the publisher.

## The GamePix gate (8 December 2026)

A GamePix game does not always start on the poster tap. Some open the GamePix interstitial
first, a blurred screen with the game's icon and an "OK, PLAY NOW!" button, and on a browser
that has never seen GamePix that interstitial also carries GamePix's own vendor consent
banner ("Some personal data is processed and shared with third party vendors"). Which games
show the interstitial, and whether the consent banner rides along, depends on the game and on
what the browser has already accepted. A self-hosted page (the ones under /play/) starts the
game immediately with no gate and no vendor branding at all.

This is the vendor's behaviour inside its own frame, not ours. Do not suppress, restyle or
wrap it. What the pages owe the player is an honest description of the game behind it: a
poster of the frame that actually opens, and copy that describes a siege map as a siege map
rather than knights the screen never shows.

Counted in the tree on 8 December: of the 154 published games (462 pages with ar and fr), 145
games run the GamePix player, 6 run the GameMonetize player, and 3 are self-hosted. Eight
further game directories on disk (box-tower, connect-4, four-colors, master-chess, mini-golf,
moto-x3m, slope, spider-solitaire, all y8.com embeds) are not in the catalogue, not in the
sitemap and not served: they answer 404 live.

## Build step: run rebuild.py, never b2.py alone

b2.py regenerates every page from that page's frozen source, so it silently undoes
page-level fixes: running it alone brought the footer "Cards" link back on 435 pages
after fix_footer_cards.py had removed it (9 Dec). The fixes are a build step, not a
one-off repair. Always `python3 tools/gen/rebuild.py`, which runs b2 and then every
correction in order, ending with the sitemaps and the cards guard.

## Shelf order is quality, not arrival (owner's rule, 9 Dec)
The owner's instruction: "shelf order follows how good the game is, not when it arrived. New pages
should not default to the end. Put a game where its quality earns it - a clean, bright, well-playing
title near the front of its shelf, filler at the back - and the home page shows the best of each
shelf rather than the newest."

How it works in the build: tools/gen/front-group.json holds `games` (slug -> scoreRanking, 0..1).
Every scored game sorts into the front block of ORDER by score, which puts it at the top of its own
shelf and early on the home page; unscored games follow in catalogue order. So a new page is placed
by ADDING A SCORE to front-group.json, not by appending to catalogue.json and hoping. Filler gets no
score and stays at the back. Applied 9 Dec: jelly-mash 0.945 (owner: top twelve of the puzzle shelf
and the first two home rows), cerkio 0.925, tower-crush 0.925; bouncing-egg and tiny-boxes stay
unscored at the back of arcade because their art and puzzle are thin.

## Multiplayer rule (parent, 9 Dec 02:29)
- Multiplayer is off unless it is a private room code with no matchmaking.
- A game with open matchmaking stays off even when there is no chat.
- Decided on master-checkers-multiplayer: online is instant matchmaking against strangers with no chat and no moderation, so it was dropped and never built.

## When you say a set did not change, name the file you checked

A rendered page is evidence of what one page shows. It is never evidence about a set.
The set lives in the file that computes it: control-allowance.tsv for what a page may
claim about input and device, the batches under tools/gen/batches for copy, the string
tables for titles. Twice in one day two lanes reported "nothing touched the list" after
reading a page that renders from it, and both times the list had in fact changed. So a
report that a set is unchanged says which file was read and what its row count or hash
was, not which page looked right.

## A reference is not the thing it points at (second time today, 9 Dec)

fix_tile_versions only moved a page's tile reference when the file it asked for was missing, so
the framed tiles could sit on disk as v4 for hours while every page still pointed at the unframed
v3. The generator was wired in and the site still showed the publishers' raw artwork. The same
shape of mistake happened with the control-allowance list earlier the same day: a lane read the
rendered page and reported that a set had not changed.

The rule: when you report that something did or did not change, name the file that computes it and
what its state is, not the page that renders it. A page is evidence of one page. The set lives in
the allowance file, the batch files, the string tables, the version directory. If a reference
points at an older version of a thing, the thing is not shipped, however finished it looks on disk.

## Infrastructure: the Cloudflare cache rule for the engine (9 Dec)

Recorded so it can be undone cleanly. Zone boxgames.online, account
fe283904279170c4406de508cc52767f, rules at
https://dash.cloudflare.com/fe283904279170c4406de508cc52767f/boxgames.online/caching/rules

- Name "Engine brotli: wasm and pck", order 1, status Active. It is the only cache
  rule on the zone, and the zone had no cache rule of any kind before it.
- Expression:
  (starts_with(http.request.uri.path, "/shared/") and ends_with(http.request.uri.path, ".wasm.br"))
  or (starts_with(http.request.uri.path, "/play/") and ends_with(http.request.uri.path, ".pck.br"))
- Action: Eligible for cache, Edge TTL "Ignore cache-control header and use this TTL",
  one year (31536000 seconds).
- Undo: set it to inactive or delete it. Nothing else on the zone depends on it and
  there is no earlier rule to restore.
- Why: /shared/index.wasm.br is 7,889,576 bytes on the wire and /play/index.pck.br is
  184,667, and every engine game start pulled both from the origin.
- Effect, measured on plain URLs with no cache-buster: /shared/index.wasm.br MISS, MISS,
  HIT age 8; /play/index.pck.br MISS, HIT age 7, HIT age 14.

## Wasm optimisation: tried and closed (9 Dec)

Do not reopen this without new evidence.

- /shared/index.wasm.br is 39,514,754 bytes unpacked and 7,889,576 bytes on the wire.
  Sections: code 34,491,939; data 4,718,874; element 223,799; function 71,942; type
  5,690; import 2,321; export 105; custom sections 0 bytes. The engine build already
  drops names and debug info, so there is nothing left to strip.
- wasm-opt -O1 on the unpacked module produced 39,540,582 bytes, which is 25,828 bytes
  larger than the input.
- wasm-opt -Oz did not finish inside a 110-second window on the 39.5 MB module and was
  killed. By instruction it was not retried with a longer window.
- Conclusion: wasm-opt has no win here. The cache rule above is the whole fix for engine
  load time, and the three engine games share one wasm and one pck.

## Castle proto: drums.html removed (9 Dec)

The sound pack carried a dev page, proto/battle/drums.html: 574 bytes, it imported
./sound.js and exposed window.__drums.render(sec), which renders a drum WAV offline.
Nothing in the pack linked to it, so it was reachable only by typing the URL. Removed in
commit bb1d31fa3f; the served path now returns 404.

## Build rule: no clock in generated files

Nothing that writes a file the pipeline owns may read the clock (`datetime.now()`,
`date.today()`, `time.time()`, a wall-clock stamp). A timestamp makes the tree
impossible to rebuild to the same bytes: run it tomorrow and every stamped file
differs even though the site did not change. It only shows up when two runs are
compared, which is why it survived so long.

Dates come from `tools/gen/build_stamp.py` (the commit date being built) or from
the data itself. `add_games.py` and `build_articles.py` used `date.today()` for
sitemap `<lastmod>` and were fixed; `make_sitemaps.py` already carries no stamp.

## An unreferenced asset is not an unused one

Before deleting or ignoring a file because no page names it, remember that a page
can reach an asset without its filename ever appearing in the HTML: a CSS rule, a
script that builds a URL from a slug, a srcset, a manifest. On 11 Dec a set of 1,200
icon files was judged "not referenced by any page, so harmless to delete". Sixty of
them were the publisher's own artwork and the listing cards were meant to point at
them; the cards had been falling back to older generated tiles, which is why the art
looked wrong. The check that works is comparing what the live site actually serves
against what the tree would serve, not grepping for a filename.

## The game frame takes the game's own shape (player fit)

Every game page shipped the same inline geometry (`--gar:800/1150`, `--garp:0.69565`), so a
1280x720 game sat in a portrait frame and was cropped, and the expand button produced a box that
was neither the game's shape nor the screen's. `tools/gen/player_fit.py` injects one block
(`data-fx="playerfit"`) into the three language pages of a game: it reads the game's declared size
from its own embed URL, sets `--gar`/`--garr`/`--garp` from it, gives the card and the expanded
player the same ratio, and fits the player box to both edges of the screen. Run it on a named game,
with `--all`, or `--check` to fail on a stale page.

Two things worth keeping in mind:

- The player box is written by more than one script. `assets/site.816f07d822.js` writes the frame
  and the iframe with inline `!important`, which beats any stylesheet rule, `!important` included.
  Only a later inline `!important` wins, so the fit is re-asserted on a short timer after each state
  change; the CSS alone is not enough on the phone.
- On a phone the card deliberately shows the poster at 4/5 (`style data-fx="postermobile"`); the
  game's ratio applies once the poster is gone. Do not "fix" the card to the game's ratio while the
  poster is up.

Rollback for the wave-1 games (the 21 slugs are listed in `/tmp/wave1.json` plus goods-sort-puzzle;
`d18be6c5e` is the commit before the wave). Never `git reset --hard` to it: other sessions pushed
after it.

    for s in arrowmiz 1941-frozen-front 2-player-red-blue-pirates 8bit-classic-pingpong \
             arrow-escape-maze-puzzle basket-champs alnaji 10x10-block-puzzle-classic \
             2048-x2-merge-blocks archer-2023 ball-sort-puzzle-game big-donuts-mania bouncing-egg \
             bouncy-dunk boxing-hero-punch-champions breakit bricks-breaker-deluxe buba-jumpe \
             bubble-shooter-pop cerkio goods-sort-puzzle; do
      git checkout d18be6c5e -- game/$s ar/game/$s fr/game/$s
    done

`preflight.py` gained `TEMPLATE-ONLY PASS` for this work: for a published game it strips the
player-fit block and the frame geometry from both revisions and requires every other byte to be
identical. A changed word, figure, link or title fails it and sends the game back to the full
per-language checks, so the gate still guards content; it just no longer re-reads 700 words per
language to approve a stylesheet change.

## The game's size is stamped on the page, never guessed

The player fit reads the game's own width and height from `data-gw`/`data-gh` on the player
iframe, written at build time by `tools/gen/player_fit.py` from the embed URL's `w=`/`h=`.
The runtime script never reads the ratio back out of the DOM and never falls back to a
default: **no size means no fit**, and the page keeps its old behaviour. This is the rule that
came out of the wave-2 rollback (`c7c6e75e1`): ten games have no size in their embed URL, and
the old fallback of `16/9` turned `2048`, a portrait game, into a landscape frame on phones.

Nineteen games stay out of the batches until they are checked one by one: the ten with no size
(`2048`, `blocks`, `snake`, `snake-2026`, `curve-free-kick`, `nitrovenant-2`,
`roll-rush-ice-cream-tycoon`, `neo-traffic-rider-championship`, `box-games-sudoku`,
`box-games-jawahir`) and the nine whose recorded ratio is under 0.5 and looks like a phone
screen rather than a game (`390/844`, `780/1664`, `390/820`).

`tools/gen/preflight.py` gained two symmetric rules, both approved: the template-only fast path
now accepts the player-fit block being **removed** as well as added (the rollback needed it),
and `_strip_playerfit` also normalises the `data-gw`/`data-gh` stamps away. Both sides are
stripped before the byte comparison, so any change to article text, figures, titles or links
still fails the gate exactly as before.

## Two flags that are not faults (14 December 2026)

`tools/gen/preflight.py --all` reports "495 game(s) rejected, nothing should be pushed". That is
not a fault: `--all` sets no base revision, so every game already on the site is compared as a
new intake and rejected as a duplicate of itself (`DUP 2048 -> REJECT`, "already in
catalogue.json"). The invocations that mean something are `--changed`, `--range BASE HEAD`, or
named slugs.

`tools/gen/check_page_layers.py --all` fails all 1,485 game pages on one reason only: the build
tag on them was the 9-character `22a84204e`, not the 12-character content stamp
`stamp_build.py` writes. No page was missing anything (`missing: []` on all 1,485). The tag is
now renewed on every build: `build_and_check.sh` runs `stamp_build.py` after the last builder and
before the checks. Do not relax the gate to accept the old 9-character form; a tag that does not
name the content commit is a tag that hides a wrong deploy. Measured on `8ef31ba8`: 0 of 1,485
pages passed before stamping, 1,485 of 1,485 after, with 419 warnings, all of one kind
(`no name-dict-leak`).

The tag is rewritten on every build, so a diff that touches a thousand files and changes nothing
but `name="build" content="..."` is the stamp, not the content. Read such a diff by what changed
inside the files before calling it a mass edit: `git diff --stat` counts files, and the stamp
alone accounts for all of them.

## Pushing from a sandbox with no git token (14 December 2026)

There is no push credential in the agent sandbox: `git push` stops at "could not read Username".
Do not reach for the GitHub web UI to work around it. Its upload widget prefixes the staged file
name with a number, so an upload commit landed as `tools/gen/3-build_and_check.sh` and had to be
deleted in a follow-up commit; the mistake was only visible from `git fetch`, not from the page.

The route that works is a bundle handed to the desk, which holds a real push token:

    git bundle create /tmp/x.bundle origin/main..HEAD
    git bundle verify /tmp/x.bundle

The commit POST in the web UI also answers with a browser error page while the commit lands, so the
page is not evidence either way: `git fetch` and read `origin/main` is.

## Page word counts are not block word counts

A block's `p` words are not what preflight counts. The rendered page adds the figure captions,
so the page reads about **+38 words in English and +25 in French** above the block. A page that
must land inside 550-700 needs its block at roughly **660**, not 700. Checking the block and
assuming the page matches cost two rebuild cycles on merge-shapes (14 Dec 2026).

Arabic runs about a quarter fewer words for the same content, so its floor matters more than its
ceiling: keep Arabic at **560 or more** in the block before any trim, and measure the page, not
the block, before calling a page done.

## Hidden pages need evidence, not a missing test

The rule that governs `noindex_hold.json` and `fix_noindex.py`, restated by Main on 15 Dec 2026
from Mohamed's own instruction: a page is hidden only for evidence that the player cannot play
it — a loader that never reaches the game, a 404, the wrong game served, or a content problem.
"No play-test record yet" is not evidence and must not keep a page hidden. Testing is separate
work that follows, and a game that fails its test comes back as a hold with the evidence written
down. Twenty pages were released from noindex on that reading, each with its three language
pages and its own sitemap lines; `commando-force-2` stays hidden because it is off limits.

## Three holds released by decision, and none of them has a page yet

Following Mohamed's rulings of 15 Dec 2026, `chicago-mayhem`, `cold-iron-last-extraction` and
`help-me-brain-tricky-story` came out of `noindex_hold.json` (see `released_by_decision` there and
the violence section in RULES.md). None of the three has an `index.html` in any language: they were
held from generation, not hidden after being built. So nothing was flipped and nothing entered the
sitemap on that commit — the pages still have to be generated, three languages each, before the
ruling shows on the site. Do not read their absence from the sitemap as the hold still standing.

## 15 December 2026, 18:01 - roll-rush-ice-cream-tycoon is back

Retired at 07:15 the same day because a girl with a chef hat is in its own art. Mohamed
brought it back himself at 18:01 and the retirement record is gone from
`retired_games.json`; `restored_games.json` carries the date, who decided and what was
applied. The general rule - a woman in a game's own art takes the game off - is unchanged
for every other game; this is a decision about this one game.

What came back: the three pages (EN/AR/FR), the catalogue entry, the listing cards on the
home page, /games/, /category/arcade/ and the computer-games pages, the tag pages, the
search data, live-slugs, the sitemap entries, and the icon rails.

## trap-the-convoy is out of the GamePix batch

Main excluded `trap-the-convoy` from the six-game GamePix content batch on 16 Dec 2026 and called
it final: it is not to be counted in any counter, and no reason came with the decision. The Arabic
copy written for it that morning was deleted in the same commit, no page or catalogue record ever
existed, and the slug now sits in `noindex_hold.json` under `held` so no later build or publish run
can pick it up by name. The other five (billiards-on-ice, sumo-shove, jump-rally, funny-shooter-2,
racing-ball-3d) stand.
