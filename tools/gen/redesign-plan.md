# Template redesign: "Cabinet wall"

Source: design reviewer's measurements of the live build c9562887 at 390x844, 844x390 and 1280x1400, relayed by main on 7 Dec 2026. Nothing here is live: this branch is the preview line, and the live site keeps building from main until the user says otherwise.

## What the CSS actually is (checked 7 Dec)

- No page links `assets/site.css`. Every page carries an inline `<style>` block (28,073 bytes minified) and `site.css` is a readable copy that has drifted from it.
- There are 7 distinct inline style blocks across 476 pages: one shared by 441 pages, one shared by 30, and five singletons (home, category, search, game and one more). So a CSS-only change has to be applied per family, not once.
- Font sizes currently in the inline CSS: 10.5, 11, 11.5, 12, 12.5, 13, 13.5, 14, 15, 15.5, 16, 17, 18, 20, 24, 34px.
- Radii currently in use: 3, 7, 8, 10, 12, 14, 16, 18, 20, 999px.

## The plan, in the order main set

1. Design tokens, CSS only: five type steps (12 label, 15 body, 17 sub, 22 section, 26 page title at 390), one background, one raised surface, one accent (orange 255,122,69) plus one muted text, teal only on category tags, three radii (art 16, panels 16, pills 999).
2. Tiles: label 13px, delete the "10 MB saved" badge.
3. Category pages: the home chip row goes above the grid.
4. Mobile tab bar: four items, Categories added, linking to /games/.
5. Home: h1 26px above the hero, three named rows of 12 tiles ("New this week", "Most played", "Two-player"), "See all 136 games" pill, row labels as h2.
6. Search: nothing under the field until two characters, then "N games match <query>", and an empty state.
7. Spacing: one section gap, 32px at 390 and 48px desktop, replacing the 38/28/20/18px margins and the 20x12 grid gaps.

Hard limits: no URL, page title, h1 text, article prose or sitemap change. If a step needs one, stop at that step and say so.

## Delivery

Preview only. Cloudflare Pages "Create deployment" has a Production/Preview toggle; a Preview deployment gets its own `<hash>.boxgames.pages.dev` host and does not replace production. Screenshots for main: home, a category page, search and a game page, at 390x844 and at 1280 wide, taken from the preview.
