#!/usr/bin/env python3
"""A drag on a game board must not become the browser's pull-to-refresh.

He lost a level on a phone while dragging through the maze: the page reloaded under the drag. While a
player is on the page the document does not rubber-band, and a touch inside the player belongs to the
game: overscroll-behavior-y:contain on the scroll container, touch-action:none inside the frame.
"""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
MARK = 'data-fx="oscroll"'
CSS = ('<style data-fx="oscroll">html,body{overscroll-behavior-y:contain;overscroll-behavior-x:contain}'
       '.stage-frame>iframe,.pp-frame>iframe,.stage-frame,.pp-frame{touch-action:none;-ms-touch-action:none}'
       'body.playing{overflow:hidden;overscroll-behavior:none}</style>')


def main():
    n = 0
    for pat in ("game/*/index.html", "ar/game/*/index.html", "fr/game/*/index.html",
                "from-box-games/*/index.html"):
        for p in ROOT.glob(pat):
            t = p.read_text(encoding="utf-8", errors="ignore")
            if MARK in t or 'class="stage-frame"' not in t and 'class="pp-frame"' not in t:
                continue
            t = t.replace('</head>', CSS + '</head>', 1)
            p.write_text(t, encoding="utf-8")
            n += 1
    print("fix_overscroll: %d pages" % n)


if __name__ == "__main__":
    main()
