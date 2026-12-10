#!/usr/bin/env python3
"""A drag on a game board must not become the browser's pull-to-refresh.

He lost a level on a phone while dragging through the maze: the page reloaded under the drag. While a
player is on the page the document does not rubber-band, and a touch inside the player belongs to the
game: overscroll-behavior-y:contain on the scroll container, touch-action:none inside the frame.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
MARK = 'data-fx="oscroll"'
# Before the game starts the stage must not swallow a drag: a visitor who swipes over the poster
# is trying to scroll the page, and the poster is the biggest thing on a phone screen. Once the game
# is running the frame keeps every touch for itself, which is what a game needs.
CSS = ('<style data-fx="oscroll">html,body{overscroll-behavior-y:contain;overscroll-behavior-x:contain}'
       '.stage-frame,.pp-frame{touch-action:pan-y;-ms-touch-action:pan-y}'
       '.stage-frame>iframe,.pp-frame>iframe{touch-action:none;-ms-touch-action:none}'
       'body.playing .stage-frame,body.playing .pp-frame{touch-action:none;-ms-touch-action:none}'
       'body.playing{overflow:hidden;overscroll-behavior:none}</style>')


def main():
    n = 0
    for pat in ("game/*/index.html", "ar/game/*/index.html", "fr/game/*/index.html",
                "from-box-games/*/index.html"):
        for p in ROOT.glob(pat):
            t = p.read_text(encoding="utf-8", errors="ignore")
            if 'class="stage-frame"' not in t and 'class="pp-frame"' not in t:
                continue
            if MARK in t:
                # replace its own block, so a corrected rule reaches pages built earlier
                t = re.sub(r'<style data-fx="oscroll">.*?</style>', CSS, t, count=1, flags=re.S)
            else:
                t = t.replace('</head>', CSS + '</head>', 1)
            p.write_text(t, encoding="utf-8")
            n += 1
    print("fix_overscroll: %d pages" % n)


if __name__ == "__main__":
    main()
