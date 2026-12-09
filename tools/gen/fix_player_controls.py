#!/usr/bin/env python3
"""The two player controls live inside the running player, not on the cover.

The close and fullscreen buttons sat in .stage-bar, which the b2 card floats over the poster, so on a
phone they appeared as two floating icons on the cover art before anything had started. He asked for
them inside the player, over the game, and only once it is running: the X is what exits the game from
inside. So both buttons move into .stage-ctl, a wrapper that is the last child of .stage-frame, and
.stage-ctl is display:none until body.playing.

Idempotent: a page that already carries .stage-ctl is left alone.
"""
import re, pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
MARK = 'data-fx="pctl"'

CSS = """<style data-fx="pctl">/* The two player controls belong to the running player: inside the frame, over the game. They do
   not exist on the cover, and Close is drawn on the game because that is what exits the game. */
.stage-ctl{display:none;position:absolute;top:calc(8px + env(safe-area-inset-top));inset-inline-end:calc(8px + env(safe-area-inset-right));z-index:9;gap:8px;align-items:center;pointer-events:none}
body.playing .stage-ctl{display:flex}
.stage-ctl .bar-btn{pointer-events:auto;width:44px;height:44px;min-width:44px;min-height:44px;display:grid;place-items:center;padding:0;margin:0;border-radius:50%;background:rgba(9,14,26,.72);border:1px solid rgba(255,255,255,.34);color:#fff;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);font-size:0;line-height:1;box-shadow:0 4px 16px rgba(0,0,0,.45)}
.stage-ctl .bar-btn svg{width:18px;height:18px;display:block}
.stage-ctl .expand-label{display:none!important}
.stage-ctl #closeBtn{background:rgba(9,14,26,.86);border-color:rgba(255,255,255,.46)}
.stage-ctl #closeBtn::before{content:"\\2715";font-size:19px;line-height:1;font-weight:600}
html body .stage-ctl .bar-btn{font-size:0!important}
html body .stage-ctl #closeBtn::before{font-size:19px!important}
</style>"""

BTN = r'<button\b[^>]*\bid="%s"[^>]*>.*?</button>'


def page_paths():
    for pat in ("game/*/index.html", "ar/game/*/index.html", "fr/game/*/index.html"):
        yield from sorted(ROOT.glob(pat))


def fix(path):
    s = path.read_text(encoding="utf-8")
    if MARK in s or 'class="stage-ctl"' in s:
        return "skip"
    if 'id="closeBtn"' not in s or 'class="stage-frame"' not in s:
        return "skip"
    m = re.search(r'<div class="stage-bar"[^>]*>(.*?)</div>', s, re.S)
    if not m:
        return "skip"
    bar = m.group(0)
    moved = []
    for bid in ("closeBtn", "expandBtn"):
        bm = re.search(BTN % bid, bar, re.S)
        if bm:
            moved.append(bm.group(0))
    if len(moved) != 2:
        return "skip"
    newbar = bar
    for b in moved:
        newbar = newbar.replace(b, "", 1)
    newbar = re.sub(r'\n\s*\n\s*\n', "\n    \n    ", newbar)
    s = s.replace(bar, newbar, 1)
    ctl = '\n      <div class="stage-ctl">\n        ' + "\n        ".join(moved) + "\n      </div>"
    # the wrapper goes last inside .stage-frame, so it paints over the game
    fm = re.search(r'(<div class="stage-frame">.*?)(\n\s*</div>)', s, re.S)
    if not fm:
        return "skip"
    s = s[:fm.end(1)] + ctl + s[fm.end(1):]
    if '</head>' in s and MARK not in s:
        s = s.replace('</head>', CSS + '</head>', 1)
    path.write_text(s, encoding="utf-8")
    return "fixed"


def main():
    tally = {"fixed": 0, "skip": 0}
    for p in page_paths():
        tally[fix(p)] += 1
    print("player controls: %d pages fixed, %d skipped" % (tally["fixed"], tally["skip"]))


if __name__ == "__main__":
    main()
