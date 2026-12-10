#!/usr/bin/env python3
"""In the day theme the picture has no edge: the frame around it takes the page's own colour, so a
poster or a tile melts into the page instead of reading as framed. The palette is right; what is
missing is a surface behind the image and a line around it.

Day mode only, and only where an image sits in a frame:
- the stage (the poster before play, the game once playing) gets a white surface and a visible line
- a category tile's art gets the same white surface and line, so the grid reads as framed pictures

Nothing here changes the dark theme, which already separates its images from the page.
"""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]

CSS = ('<style data-fx="dayframe">'
 '/* day theme: give the image a surface and an edge against a near-white page */'
 '[data-theme="light"] .stage{background:#fff;border-color:#D3D8E0;'
 'box-shadow:0 10px 28px rgba(16,24,40,.10)}'
 '[data-theme="light"] .stage-frame{background:#fff}'
 '[data-theme="light"] .b2-art{background:#fff;border:1px solid #D3D8E0}'
 '</style>')


def main() -> int:
    n = 0
    for f in ROOT.rglob("*.html"):
        if ".git" in f.parts:
            continue
        s = f.read_text(encoding="utf-8")
        if "</head>" not in s or 'data-fx="dayframe"' in s:
            continue
        f.write_text(s.replace("</head>", CSS + "</head>", 1), encoding="utf-8")
        n += 1
    print("fix_day_frame: %d pages" % n)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
