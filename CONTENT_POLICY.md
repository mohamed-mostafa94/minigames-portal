# Content policy for the games portal

Every candidate game, and its thumbnail and poster art, is checked against this
list before it goes on the site. Rules come from Mohamed (relayed 2026-12-04).
When a game is borderline, it stays out and the reason is reported, not decided
silently.

## The seven rules

1. **No gambling.** Nothing built around betting, casino play, slots, roulette,
   or poker for money. Reason: the site is for casual free play, and gambling
   content carries legal and app-store problems in many countries.
2. **No dice.** No game whose core loop is a dice roll (ludo, backgammon, snakes
   and ladders, yahtzee-likes). Reason: it belongs to the gambling family and he
   asked for the whole family out.
3. **No music or rhythm games.** No piano tiles, guitar-hero or beat games,
   nothing whose whole premise is music or rhythm. Reason: his call, excluded
   outright.
4. **No sexualised or revealing imagery.** Applies to the game and to its
   thumbnail, poster and screenshots, not only the title. Reason: he wants the
   site clean for a general audience. Dress-up and girls' games are allowed on
   their own; each is judged on its art, so a dress-up game with ordinary
   clothing passes and one leaning on revealing art does not.
5. **No homosexual content or promotion.** Reason: his call for this site's
   audience.
6. **No theft, robbery or stealing presented as something to emulate.** Reason:
   his call; he does not want games that normalise stealing.
7. **No game tied to a religion other than Islam, or to another religion's
   occasion.** Nothing built on another religion's holiday or festival:
   Christmas, Easter, Santa, Diwali, Hanukkah and the like. Islamic occasions
   are allowed, and an Eid or Ramadan game is fine. Reason: his call (added
   2026-12-04, corrected the same day); the site is not a place to mark other
   religions' occasions. The rule covers the game, its title and its art, so a
   Christmas-themed endless runner is out even if the gameplay is ordinary.
   **Halloween is included** (added 2026-12-15, his words: "بلاش منها لو سمحت").
   A Halloween-themed game, a Halloween zombie game, or ghosts used as a festive
   theme is out even when the gameplay is ordinary. Ordinary horror is not a
   holiday theme: `the-tall-man` stays, and a plain zombie survival game stays.

8. **No frightening imagery, no blood, no weapon pointed at a person.** This
   covers every image on the site, not only the game: icon, cover/poster,
   screenshots and the og image. A close-up horror face, gore, or a gun aimed at
   a human being is out even when the game itself stays. Reason: his call, given
   directly on 2026-12-19 after a horror face reached the homepage
   (`dont-wake-grandpa`), and it applies to a new game's whole image set before
   anything is published, not to its icon alone. Replacing the art with a neutral
   card is a stopgap, not a pass: the game's own art still has to meet this rule
   before it is promoted anywhere.

## Cards and board games
Card games are off the site. Mohamed, 29 Dec 2026: «الورق ممنوع برضه». This replaces the earlier line on this page that allowed them (which
said the line was gambling and dice, not cards, and that Four Colors stays): cards are refused too.
Solitaire, poker, blackjack, rummy, klondike and freecell games are refused by slug in
`tools/gen/exclusions.py`. Mahjong is not a card game and is not covered by this.

## Already excluded for other reasons (not content)
- Games whose Y8 page shows no public iframe embed (no embed permission).
- Games that load an external redirect or an install prompt inside the shell.
- Mirroring the CrazyGames catalogue (his instruction).

## Not verified in the test environment (no article, stays noindex)
Rule, set by Mohamed 2026-12-13: a Unity or canvas game that renders but does not
respond to input in our headless test browser is **not verified in the test
environment**. That is not the same as broken, and it must never be written up as
"the game does not work". Our test browser runs without GPU/WebGL acceleration, so a
click that does nothing there says nothing about a real visitor's device. Such a game
gets no article and stays noindex until someone can verify it on a device with
acceleration. Only a game that never draws anything at all counts as not loading.

Held on 2026-12-13, each retested with 3+ minute waits, fresh loads, trusted clicks and
a source-link comparison:

- `bolts-and-nuts` (Unity WebGL). Loads and renders its level-select screen: locked
  levels, a coin counter, a LEVEL 1 button. Four clicks at the correct page
  coordinates did nothing. Not verified here, not broken.
- `fail-run-online`. Reaches its own title card; the progress bar stayed empty after 75
  seconds and a trusted click on PLAY NOW. Not verified here.
- `fish-evolution1`. The loader cycles through models, player, images and misc and never
  reaches gameplay in over four minutes across two sessions. Not verified here.

`play.gamepix.com/<slug>/` without `/embed` returns 404 on that host, so the embed URL
is the only build and there is no separate source page to compare against. Re-test any
of these when a browser with GPU acceleration is available.

## Live on the site, all checked against the six rules
Slope, 8 Ball Pool, Four Colors, Spider Solitaire, Mini Golf, Connect 4, Master Chess.
Artwork checked: none of the seven shows revealing imagery or suggestive content.

## Gate rules must be born with a debt list

A rule that blocks a site-wide fix because of a problem that existed before the fix is a rule
that stops the repair and punishes nothing. Every publishing condition added to
`tools/gen/preflight.py` ships with a debt list on the same day, not after a push has already
been blocked by it:

- `figure_debt.json` - pages short of their figures.
- `word_debt.json` - already-published pages with a body under 550 words. A page touched for a
  technical change (footer, header, CSS) passes and stays recorded; a new page or a conversion
  must reach the bar with no exception.
- `missing_lang_debt.json` - noindex pages with no written body in a language. They pass a
  technical change because nothing about them is indexed, and they stay content work: an Arabic
  visitor on an Arabic page with no Arabic text is an experience defect, not an SEO one.

Each list only shrinks. A page that no longer needs its entry comes out, and the next batch
reports the number it was and the number it is.
