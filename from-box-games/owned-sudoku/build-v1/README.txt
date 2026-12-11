Sudoku | Standalone website build

Private release candidate. The owned scene, board art, and puzzle bank come from
Games Box 0.9.4. This export is independent of the Games Box Android app and of
the existing third-party web listings. No ads or third-party SDKs are included.

To test locally, extract the zip, run `python3 -m http.server 8000` from its root,
and open http://localhost:8000/ . Do not open index.html as a file:// URL.

For deployment, serve the whole ZIP root together over HTTPS, with MIME
application/wasm for index.wasm. No cross-origin-isolation headers, external CDN,
or service worker are needed in this single-threaded Godot build. Enable normal
server compression for .wasm and .js if available. Use a portrait play container
where practical; landscape is letterboxed. Language: ?lang=ar, ?lang=en, ?lang=fr
(or l= in place of lang=); default English.

Touch: pick a difficulty, tap a cell, then a number. Notes, Erase and Hint appear
above the number row. Keyboard: 1-4 picks difficulty, arrows move, 1-9 enters,
N toggles notes, Delete/Backspace/0 erases, H hints, Escape returns to the level
menu, and Enter returns to that menu after a completed or lost game.
