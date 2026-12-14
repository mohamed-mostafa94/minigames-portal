# Capturing an in-game figure (play frame) for a game page

Written 14 Dec 2026 while doing the 166-game figure backlog. Everything here was
verified in a real session; nothing is guessed.

## What the picture has to be

- A real gameplay frame, taken from inside the game, not the site's poster art.
- At least 600 px wide after cropping. Capture big (1600x1900 viewport) and crop
  down. Never upscale a small shot.
- No female character in frame.
- No close buttons, collapse buttons or side bars from our own page.
- alt text and the caption describe only what is in the picture.
- If the input genuinely cannot reach the game, the fallback is the best frame
  that still shows the game itself (title/attract screen with the game's art),
  and the write-up must say the session could not enter gameplay and why.
  Always refused: loading bar, ad-consent screen, blank screen, cookie screen.

## Recipe that works

1. Acquire a browser lease. The default timeout fails with
   `daemon response timed out`; pass `--timeout 115`.
   There is a hard limit of 5 concurrent leases across all agents, so release
   the ones you are not using before acquiring.
2. Set the viewport to 1600x1900 (`set-viewport --width 1600 --height 1900`).
3. Open `https://boxgames.online/game/<slug>/`.
4. Click the site's own Play button on the poster.
5. GamePix games show an "OK, PLAY NOW!" splash. **A click by coordinates
   (`click-at`) is ignored here.** Use `find` to get the button's ref, then
   `click` by ref: it is a frame-local trusted click and the splash clears.
   Two attempts with `click-at` were both silently dropped on `arrow-legacy`.
6. Click the game's own start (PLAY, a level tile, or anywhere on the canvas)
   until real gameplay is on screen.
7. Click the enlarge button (circular icon top-right of the stage frame).
8. Hide our own controls:
   `document.querySelectorAll('.bar-btn').forEach(e=>e.style.display='none')`
   (the stage bar's Close and Collapse buttons).
9. `screenshot --save`. The saved PNG is 1600 wide.
10. Crop in the workspace box: scan a row for the dark page background
    (`r<40, g<60, b<80`) from both edges; the game canvas is everything between.
    Save as WEBP quality 90 method 6.
11. Look at the crop before using it. A crop that clips the HUD (score, "STAGE 1")
    is wrong even when it loads: the game canvas includes its own side gradient,
    so crop to the canvas edges, not to the visible playfield.
12. Put the file in `assets/play/<slug>-play-v1.webp` and add the `<figure>`
    to the Arabic page only.

## One image, three languages

`game/<slug>/` (English), `ar/game/<slug>/` and `fr/game/<slug>/` all point at
the same `assets/play/<slug>-play-v1.webp`. So one capture serves all three
languages; what differs per language is only the `<figure>` element and its
alt/caption, which has to be inserted into each language page separately.

## Verify before reporting

- Live image: `curl -o /tmp/x.webp -w '%{http_code} %{size_download}'` on
  `https://boxgames.online/assets/play/<slug>-play-v1.webp`, then compare
  `md5sum` with the local file. The CDN can lag a minute after the push.
- The page itself must contain the asset name.
- `python3 tools/gen/check_ar_dialect.py --slug <slug>` must report 0 confirmed.

## Multiplayer titles (Bomb'em / bomber-friends)
GamePix multiplayer games can hang on "Trying to join game…" forever when their game server is not reachable from the browser session. Waited 45s, then 75s after a reload, twice. No gameplay frame is possible in that state. Use the start screen (BOMB'EM title, name field, Play Now / Leaderboard) as the fallback figure, say in the caption that the session stopped at the join message, and log it in gestures.csv.
