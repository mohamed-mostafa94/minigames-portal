# Rocket Car Champion live page fixes

The live loader page `from-box-games/rocket-car-champion/build/index.html` carries
four fixes that are not in the game's own build output:

1. the 4.4 MB intro film is only fetched with `?film=1`, not at startup;
2. phone lite mode also triggers on a coarse pointer with a small viewport;
3. the loader label says the game is ready and extras finish in the background;
4. a version gate clears the stale IndexedDB part cache, plus a private
   `?reset=1` route that clears IndexedDB, localStorage, sessionStorage and caches.

That page is produced by the game build, so **every new Rocket build push
overwrites all four fixes**. `tools/rcc-live-fix.py` puts them back and refreshes
the `rocket-car-champion` build stamp in `app/manifest.json`.
`.github/workflows/rcc-live-fix.yml` runs it automatically on the next push that
touches the page.

Run it by hand from the repository root after a build push:

    python3 tools/rcc-live-fix.py

It is idempotent, and it refuses to patch (non-zero exit) when the page no longer
contains the anchors it needs, which is the signal that the game's HTML template
changed and the patch needs updating by hand.

The previous live page is kept at
`from-box-games/rocket-car-champion/build/index-1.0.13-legacy.html` as a working
rollback copy.
