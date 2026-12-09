# UNDERRUN - bundle notes

- Author: Dominic Szablewski (https://phoboslab.org/)
- Licence: MIT. Upstream file `LICENSE.md`, shipped here byte-identical as `LICENSE` (checked with cmp).
- Repository: https://github.com/phoboslab/underrun
- Fetched: 9 December 2026, default branch (HEAD).
- Entry point: `index.html`. Bundle root is served at /play/underrun/.
- Files in the bundle: index.html plus the four map images in m/.
- Runtime: static files only. No server code, no database, no login, no external network call of any kind.

## What was changed from upstream
The upstream repository ships no index.html. It ships source/ and source/html-template.html, and build.sh concatenates eighteen source files in a fixed order and inlines the result at the GAME_SOURCE marker of the template. That is what was done here, minus the optional uglify pass. The concatenated JavaScript passes node --check and the built page reaches gameplay.

## Licence obligations
See ATTRIBUTION.txt in this folder for the exact credit line, the HTML, and what the licence demands.

## Verification
Served from http://127.0.0.1:8101/play/underrun/index.html with all external DNS blocked in the browser (Chrome `--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1`), so anything that tried to reach another host would have failed and shown up in the request log.

- Requests: 6, every one of them to the local server. Zero external requests.
- Input test: waited out the boot terminal, clicked once, then sent ArrowRight x8, ArrowUp x5 and ArrowDown x3 as real key events. 10.07% of the frame changed (74,360 pixels), bounding box (0,51) to (1280,577).
- Failed requests: none. The only 404s in the console were /favicon.ico, which the site supplies itself at the origin root.
- Frame captured for the page: screenshot.png
