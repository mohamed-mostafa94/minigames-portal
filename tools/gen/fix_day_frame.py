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
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]

CSS = ('<style data-fx="dayframe">'
 '/* day theme: the page is a tinted off-white so a white card reads as a card, and every tile and'
 '   stage carries a line heavy enough to survive a phone screen at arm\'s length */'
 'html[data-theme="light"]{--bg:#E6E9EF}'
 '[data-theme="light"] .stage{background:#fff;border-color:#AEB7C6;'
 'box-shadow:0 10px 28px rgba(16,24,40,.12)}'
 '[data-theme="light"] .stage-frame{background:#fff}'
 '[data-theme="light"] .b2-c .b2-art{background:#fff;border:2px solid #AEB7C6}'
 '/* text that was hardcoded for a dark card and went invisible on a white one: measured at a'
 '   contrast ratio of 1.59 on a game page and 1.69 on the active category chip */'
 '[data-theme="light"] .b2-ctl .ctrl{color:#2A2F3A}'
 '[data-theme="light"] .b2-ch.on b{color:inherit}'
 '/* the stage bar sits on a dark gradient in both themes, so its text is light in both */'
 '.stage-bar .stage-title,.stage-bar .chip{color:#F2EFFA}'
 '</style>')


def main() -> int:
    n = 0
    for f in ROOT.rglob("*.html"):
        # proto/ is the other side's runtime, built and routed by them: our shell
        # classes mean nothing there, so injecting them is noise in someone else's file.
        if ".git" in f.parts or "proto" in f.parts:
            continue
        s = f.read_text(encoding="utf-8")
        if "</head>" not in s:
            continue
        s = re.sub(r'<style data-fx="dayframe">.*?</style>', "", s, count=1, flags=re.S)
        f.write_text(s.replace("</head>", CSS + "</head>", 1), encoding="utf-8")
        n += 1
    print("fix_day_frame: %d pages" % n)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
