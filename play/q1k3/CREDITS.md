# Q1K3 - bundle notes

- Author: Dominic Szablewski (https://phoboslab.org/)
- Licence: MIT. Upstream file `LICENSE.md`, shipped here byte-identical as `LICENSE` (checked with cmp).
- Repository: https://github.com/phoboslab/q1k3
- Fetched: 9 December 2026, default branch (HEAD).
- Entry point: `index.html`. Bundle root is served at /play/q1k3/.
- Files in the bundle: index.html, plus the two packed data files `l` (maps, 4,548 bytes) and `m` (models, 1,599 bytes) that the page fetches at runtime..
- Runtime: static files only. No server code, no database, no login, no external network call of any kind.

## What was changed from upstream
The upstream repository's index.html is a development entry: it loads source/*.js and then fetches two packed data files, build/l and build/m, which are not in the repository and are produced by build.sh using gcc and php. Served as-is it 404s and the renderer throws. This bundle therefore uses the author's own published single-file build, his js13k release, fetched from https://phoboslab.org/q1k3/ (12,096 bytes). The code, the textures and the music are inlined in that page; the map and the models are not, and the page fetches them as `l` and `m` from its own folder. Both were downloaded from the same published build (https://phoboslab.org/q1k3/l and /m) and are in this bundle. Without them the title screen appears and the game never starts, which is worth knowing before anyone moves files around. The repository source is not included because nothing in it is needed to play.

## Licence obligations
See ATTRIBUTION.txt in this folder for the exact credit line, the HTML, and what the licence demands.

## Verification
Served from http://127.0.0.1:8101/play/q1k3/index.html with all external DNS blocked in the browser.

- Requests: 5, all local: index.html, the two packed data files l and m, and the page favicon. Zero external requests.
- Input test: clicked the title screen, which engaged pointer lock and loaded the map, then sent W x5 and ArrowLeft x4. 59.89% of the frame changed (442,311 pixels), bounding box (127,0) to (1153,577).
- Failed requests: none, no console errors.
- Frame captured for the page: screenshot.png

Note on the first attempt: served without the two data files, the title screen rendered but clicking did nothing, because the map fetch failed silently in the promise. That is exactly the failure this test is for. Both files are now in the bundle and the click works.
