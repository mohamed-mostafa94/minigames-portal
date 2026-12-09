"""Start the heavy fetch with the page, not after two more documents have loaded.

Measured on 2048 (9 Dec 2026): the page is 99KB and answers in 0.16s, but the game is a Godot
export whose wasm is 39.5MB raw and 7.9MB brotli, and the browser only asked for it after the page,
the /play/ iframe and shared/index.js had each loaded in turn. A phone visitor waited 11 to 14
seconds; the repeat is 300ms because /shared/* is immutable for a year.

So: on the pages that play our own three games, preload the wasm with the HTML. On the pages that
play a GamePix game, preconnect to the player's origin, which is the first thing that iframe needs.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
WASM = '<link rel="preload" as="fetch" href="/shared/index.wasm.br" crossorigin="anonymous">'
PRECONNECT = ('<link rel="preconnect" href="https://play.gamepix.com" crossorigin>'
              '<link rel="dns-prefetch" href="https://play.gamepix.com">'
              '<link rel="preconnect" href="https://cdn.iubenda.com">')


def main():
    own = ext = 0
    for p in sorted(ROOT.glob("**/game/*/index.html")):
        s = p.read_text(encoding="utf-8")
        m = re.search(r'<iframe[^>]*data-src="([^"]*)"', s)
        if not m:
            continue
        src = m.group(1)
        want = WASM if "/play/?g=" in src else (PRECONNECT if "play-ext" in src else None)
        if not want:
            continue
        key = "index.wasm.br" if want is WASM else "play.gamepix.com"
        if key in s.split("</head>")[0]:
            continue
        s = re.sub(r"(<head[^>]*>)", lambda mm: mm.group(1) + "\n" + want, s, count=1)
        p.write_text(s, encoding="utf-8")
        if want is WASM:
            own += 1
        else:
            ext += 1
    print("load hints: own-game pages %d, gamepix pages %d" % (own, ext))


if __name__ == "__main__":
    main()
