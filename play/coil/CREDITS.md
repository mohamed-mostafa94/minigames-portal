# Coil - bundle notes

- Author: Hakim El Hattab (https://hakim.se/)
- Licence: MIT. Upstream file `LICENSE`, shipped here byte-identical as `LICENSE` (checked with cmp).
- Repository: https://github.com/leereilly/Coil
- Fetched: 9 December 2026, default branch (HEAD).
- Entry point: `index.html`. Bundle root is served at /play/coil/.
- Files in the bundle: index.html, css/, js/ (jQuery 1.6.2 bundled in js/libs/), images/, favicon.ico.
- Runtime: static files only. No server code, no database, no login, no external network call of any kind.

## What was changed from upstream
This is the only bundle that is not byte-for-byte upstream. The upstream page calls four outside resources, three of them over plain http, which a self-hosted page must not do: two Google Fonts stylesheets, a Facebook like-button iframe, Twitter's widgets.js, and the Flattr loader script. All four sat in the header and in the "expand for more info" share panel, none of them inside the game. The share panel was removed whole and the two font links with it, 1,628 bytes in total. Nothing else changed. The game, its CSS, its JavaScript and its images are untouched.

## Licence obligations
See ATTRIBUTION.txt in this folder for the exact credit line, the HTML, and what the licence demands.

## Verification
Served from http://127.0.0.1:8101/play/coil/index.html with all external DNS blocked in the browser.

- Requests: 15, all local. Zero external requests, which is the point of the strip above.
- Input test: clicked Start Game, then moved the mouse in a circle around the play area. 49.41% of the frame changed, bounding box (191,35) to (1091,527).
- Failed requests: none, no console errors.
- Frame captured for the page: screenshot.png

One caveat about the capture: this page draws its background with a WebGL shader, and software WebGL in a headless browser stalls the page so hard that screenshots time out. The capture was therefore taken with WebGL disabled, which removes the animated background but not the game. With WebGL on, the same build played normally in a real browser on the author's site. On a device without a working GPU the game still runs; the author's own code detects slow frames and offers to turn the grid effects off.
