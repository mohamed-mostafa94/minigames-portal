# Expansion batch recipe (53 slugs)

Source of truth for what to add: /downloads/catalogue-handoff-cab09efa.md.
Why it matters: every games-like page is blocked until its games are live, because
build_articles.py refuses a GAME: slug that is not in tools/gen/catalogue.json.

Batch A (unlocks the five pages that are nearly ready): subway-sprint-3d,
danger-dash, temple-runner, run-destiny-choice (subway-surfers, temple-run);
gulper-io, little-big-snake, wormate-io (slither); 10x10, block-blast-game,
hex-frvr, tentrix-blast (tetris); 8-ball-billiards-classic, 8-ball-online,
billiard-blitz-challenge (8-ball-pool).

## What one game needs, in order

1. **Record.** `https://api.gamepix.com/v3/games/ns/<slug>/player` returns title,
   gameId, description, mobileFriendly, desktopFriendly, orientation, version.
   Batch A records are cached at /tmp/batchA-records.json (refetch if gone; 2s).
   `mobileFriendly` null means not marked for phones: the copy says "not marked
   as phone-friendly, treat it as a desktop game", and only the six flagged
   desktop-only are called desktop outright.
2. **Capture.** Open the game in the cloud browser and take a mid-play
   screenshot. Posters and icons are cropped from that capture, never from the
   vendor's art: see any tools/gen/crop_batch*.py for the pattern
   (poster = crop to the game's w/h, icon = square crop of the play area,
   saved as assets/shots/<slug>-1-v1.webp, assets/icons/<slug>-240.webp and
   <slug>-120.webp). PIL is in the workspace box.
3. **Figure text.** `fig` in the SPEC is a trilingual description of what the
   poster actually shows, written from the capture, not from the description
   field. This is the slow part and it cannot be guessed.
4. **SPEC.** One entry in tools/gen/build_gm.py SPECS: title, alt, category,
   embed (https://play.gamepix.com/<slug>/embed?sid=99N79, never namespace=,
   never the h5 form), w, h, poster, fig, genre_en, players, platform, price,
   control, control2 - the last five are (en, ar, fr) tuples.
5. **Catalogue.** Entry in tools/gen/catalogue.json: slug, cat, label,
   title{en,ar,fr}, listed_in, name{en,ar,fr}. Title casing follows the
   publisher's exact English casing.
6. **Tiles, listing cards, counts.** `python3 tools/gen/new_game_tiles.py <slug>`
   writes the two tile files from the provider icon when the game has none yet,
   `python3 tools/gen/add_listing_cards.py` puts the card on every listing page and
   in the three search indexes (idempotent: a page that already links the slug is
   left alone), and `python3 tools/gen/fix_game_counts.py` recounts every lead and
   chip number from the grid under it. `add_games.py` is retired: it looked for the
   old icard markup and crashed.
7. **Sitemaps.** `python3 tools/gen/make_sitemaps.py` regenerates
   sitemap-games.xml from the catalogue.
8. **Check.** tools/gen/check_page.py enforces the 550-word floor and bans
   "this page"/"cette page"/"هذه الصفحة"/"essai".

## Rules that bite here

- No invented description, date, play count or phone flag. Everything comes
  from the record read in the same session, or from the capture.
- Do not touch the 144-game taxonomy, URLs, titles, h1, prose or sitemap of
  existing games; this batch only adds.
- Music: background music is fine. Excluded are games that teach music or make
  rhythm the mechanic (piano keys, note matching, jump-on-the-beat). Only that
  smaller set needs a check; the 154-game sweep was cancelled.
- Push once per batch, then verify with a cache-busting query and report the
  tag, the failures and the URLs.
