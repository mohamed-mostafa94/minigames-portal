#!/usr/bin/env python3
"""A portrait game on a wide screen gets the playfield its height allows.

The reviewer's fix (fix_fit.py) made the stage hug the frame, which was right,
but it sized that frame from 72vh and the poster's ratio: on a 1280x720 window a
0.667-ratio game got a 264x396 playfield inside a 560px card while 590px of
height sat unused. This step gives desktop the real height budget - viewport
minus the page header, the player bar and a small margin - and the game's own
play ratio, so the frame fills it. Phones keep the old rule untouched.
"""
import pathlib

MARK = '<style data-fx="fit">'
OLD_RULE = (".b2-gcard.b2-gcard-narrow .stage{"
            "width:min(100%,calc((72vh - 56px) * var(--gcardr,1) + 2px));max-width:100%}")
CSS = (
    MARK
    + OLD_RULE
    + "body:has(>.homefoot){display:flex;flex-direction:column;min-height:100dvh}"
    + "body:has(>.homefoot)>.homefoot{margin-top:auto}"
    + "@media (min-width:821px){"
    + ".b2-gcard.b2-gcard-narrow{width:fit-content;max-width:calc(100% - 48px);margin-inline:auto}"
    + ".b2-gcard.b2-gcard-narrow .stage{"
    + "width:calc((100dvh - 150px) * var(--garp, var(--gcardr,1)) + 2px);"
    + "max-width:calc(100vw - 48px);margin-inline:auto}"
    + ".b2-gcard.b2-gcard-narrow .stage-frame{max-width:none;margin-inline:auto}"
    + "}"
    + "</style>"
)

changed = 0
for p in sorted(pathlib.Path(".").rglob("*.html")):
    if ".git" in p.parts:
        continue
    s = p.read_text(encoding="utf-8")
    i = s.find(MARK)
    if i < 0:
        continue
    j = s.find("</style>", i)
    if j < 0:
        continue
    old = s[i:j + 8]
    if old == CSS:
        continue
    p.write_text(s[:i] + CSS + s[j + 8:], encoding="utf-8")
    changed += 1
print("fit blocks updated:", changed)
