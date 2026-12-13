# Copied content: what was checked, and what was found

Written 13 December 2026. Three separate places on this site carried copy that
belongs to `1941-frozen-front` (a Second World War strategy game). This file
records the checks so that a later reader does not have to run them again to
trust the answer, and can re-run them if the answer is doubted.

Method: exact string search over the page files themselves
(`game/`, `ar/game/`, `fr/game/` — 492 games x 3 languages = 1,476 pages), not
over rendered pages. Every count below is a count of files.

## 1. An article that describes a different game

Searched every article block for a mention of a world war
(`World War 2`, `World War II`, `الحرب العالمية`, `Seconde Guerre`).

Four games matched:

| game | languages | correct? |
| --- | --- | --- |
| `1941-frozen-front` | ar, fr | yes, it is a Second World War game |
| `ww1-battle-simulator` | ar | yes |
| `ww2-call-of-sniper` | ar, fr | yes |
| **`fish-rain`** | **en, ar, fr** | **no** |

`fish-rain` is a fishing game: the publisher's record describes casting in
different fishing spots around the world, with different fish per location. Its
article in all three languages is the 1941 Frozen Front article ("a snowy hex
battlefield and a Tiger tank ... a Second World War strategy game").

State: the page's **title and description were corrected on 13 December** to
describe a fishing game. **The article itself is still the wrong one in all
three languages and still needs writing from scratch.** Nothing else on the site
has this fault.

Re-run:

    grep -l -E "World War 2|World War II|الحرب العالمية|Seconde Guerre" game/*/index.html ar/game/*/index.html fr/game/*/index.html

## 2. A copied FAQ item

The item `Can I play both sides?` / `هل ألعب بالطرفين؟` / `Peut-on jouer les deux
camps ?` — answered with the German campaign, the Soviet defence and a pass-and-play
entry — belongs to `1941-frozen-front`. It had been copied onto **29 other games in
all three languages (87 pages)**. Removed from those 87 on 13 December; kept on
`1941-frozen-front`, where the claim is true.

## 3. A copied VideoGame description in JSON-LD

**183 pages** carried that same World War 2 sentence as their
`VideoGame.description` in JSON-LD — the text a search engine reads about the
game. Replaced on 13 December with the page's own meta description where that is
substantive, otherwise with the page's first true sentence. `1941-frozen-front`
and `4-games-for-2-player` keep theirs; both really are World War 2 games.

## What this file does not claim

It covers copy copied *between games*. It does not cover a page whose own copy is
thin, and it does not cover titles or descriptions, which were checked
separately (no indexable Arabic page is left with a Latin-only title).
