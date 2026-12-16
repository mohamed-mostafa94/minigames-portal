# Order of the game cards

The order of the game cards **is the DOM order of the `<a class="b2-c">` blocks in the rendered HTML**.
There is no live generator for it.

Where the order lives (three languages each):

- home page: `index.html`, `ar/index.html`, `fr/index.html`
- all games: `games/index.html`, `ar/games/index.html`, `fr/games/index.html`
- a category: `category/<cat>/index.html`, `ar/category/<cat>/index.html`, `fr/category/<cat>/index.html`

`tools/gen/rebuild.py` does **not** sort or re-insert a card:

- `add_listing_cards.py` only adds a slug that is missing from a listing.
- `dedupe_home_cards.py` only drops later duplicates (first occurrence wins).

One pipeline step does reorder a data file: `fix_own_first.py` moves `alnaji` and `arrowmiz` to the
front of `tools/gen/catalogue.json` on every rebuild. It touches the data file, not the pages.

`tools/gen/b2.py` is the only code that ever computed an order (front group from `front-group.json`
by `scoreRanking`, then the category interleave, then `OWN_LEAD`). It is marked **RETIRED** at the top
of the file and nothing runs it. If it is ever re-enabled, every hand pin below is wiped, and the
durable place for a pin becomes `front-group.json` plus `catalogue.json`.

## Pins made by hand

- 2026-12-15 `stronghold-saladin-online`: first card on the home page, first in the all-games listing
  and first in `category/strategy`, in all three languages (owner's request).
