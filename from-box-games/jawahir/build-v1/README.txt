Jawahir | Standalone Web candidate

Original Games Box 0.9.4 Jawahir scene, match-3 logic and gem artwork. New web
entry point and French strings. No ads, third-party SDK, or external requests.

Extract and serve the root over HTTP locally (python3 -m http.server 8000) or
HTTPS for deployment, with application/wasm for index.wasm. Keep the package
files together. WebGL 2 required: single-threaded Godot 4.7.2; no isolation
headers or service worker. Display at a portrait aspect ratio where practical.

Use ?lang=ar, ?lang=en, or ?lang=fr (also l=). English is the default. Tap two
neighboring gems, swipe one toward a neighbor, or click on desktop. A swap must
make a row or column of at least three matching gems to score. This is an endless
score/progression game, not a fixed level campaign. Sound and New Game are in
Settings. High score saves in the current browser; a new load starts a fresh run.

Box Games integration can use its existing shared compressed engine. The packaged
WASM matches the decompressed live Brotli and gzip variants byte-for-byte. Use a
local title-only loader pointed at this PCK. No shared file changes are required.
