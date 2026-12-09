# Starship SORADES 13K - bundle notes

- Author: Thiemo Mättig (https://maettig.com/)
- Licence: CC BY-SA 3.0 DE. Upstream file `LICENSE`, shipped here byte-identical as `LICENSE` (checked with cmp).
- Repository: https://github.com/maettig/starship-sorades-13k
- Fetched: 9 December 2026, default branch (HEAD).
- Entry point: `index.html`. Bundle root is served at /play/sorades/.
- Files in the bundle: index.html, jsfxr.js, starship-sorades-13k.js, starship-sorades.jpg.
- Runtime: static files only. No server code, no database, no login, no external network call of any kind. The credit strip in the page links out to the author, to the SFX author and to the licence deed, but a link is not a call.

## What was changed from upstream
Nothing. This bundle is the upstream page and files byte-for-byte, including the credit strip under the canvas.

The name is deliberately unchanged. A renamed game would become an Adaptation rather than a Collection under CC BY-SA 3.0, which would put the renamed files under the same licence and require the change to be marked. Keeping the name keeps the obligation at the game files.

## Licence obligations
See ATTRIBUTION.txt in this folder for the exact credit line, the HTML, and what the licence demands. In short: attribution (name, title, licence, link), the licence URI with every copy, no DRM, no implied endorsement. Share-alike does not reach our page or our site because this is a Collection, not an Adaptation, and section 4(a) says so.

## Verification
Served from http://127.0.0.1:8101/play/sorades/index.html with all external DNS blocked in the browser.

- Requests: 5, all local. Zero external requests. The credit strip links out to the author, the sound author and the licence deed, but a link is not a call.
- Input test: sent ArrowLeft x8, ArrowRight x8 and X x10 as real key events. 27.75% of the frame changed, bounding box (204,32) to (1228,800).
- Failed requests: none, no console errors.
- Frame captured for the page: screenshot.png
