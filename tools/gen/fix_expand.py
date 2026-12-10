#!/usr/bin/env python3
"""Keep the whole playfield inside the stage when a game page is expanded.

The expanded rule used to throw the game's aspect ratio away (aspect-ratio:auto) and let the
frame fill whatever space was left. On a phone that made the frame taller than the game, so
the playfield was cropped at both edges, and on a desktop portrait game the page's own card
cap held the frame to a 416px strip with black on both sides. The frame now keeps the game's
own play ratio (--gpos), fits the height left under the stage bar, and ignores the card cap,
which also keeps the Close button on screen.
"""
import glob, pathlib

VARIANTS = [
    "body.expanded .stage-frame{aspect-ratio:auto !important;flex:1 1 auto;min-height:0;margin:auto;background:transparent}",
    "body.expanded .stage-frame{aspect-ratio:var(--gpos,var(--gar,4/3)) !important;flex:0 1 auto;"
    "width:min(100%,calc((100dvh - 56px) * var(--gposr,0.75)));height:auto !important;max-height:calc(100dvh - 56px);"
    "min-height:0;margin:auto;background:transparent}",
    "body.expanded .stage-frame{aspect-ratio:var(--gpos,var(--gar,4/3)) !important;flex:0 1 auto;"
    "width:min(100%,calc((100dvh - 56px) * var(--gposr,0.75)));max-width:none;height:auto;"
    "max-height:calc(100dvh - 56px);min-height:0;margin:auto;background:transparent}",
]
# the installed shape, kept as a variant so a page carrying it is rewritten to the embed ratio
VARIANTS.append("body.expanded .stage-frame{aspect-ratio:var(--gpos,var(--gar,4/3)) !important;flex:0 1 auto;"
                "width:min(100%,calc((100dvh - 56px) * var(--gposr,0.75))) !important;max-width:none !important;"
                "height:auto !important;max-height:calc(100dvh - 56px);min-height:0;margin:auto;background:transparent}")
NEW = ("body.expanded .stage-frame{aspect-ratio:var(--garp,var(--gar,4/3)) !important;flex:0 1 auto;"
       "width:min(100%,calc((100dvh - 56px) * var(--garr,0.75))) !important;max-width:none !important;"
       "height:auto !important;max-height:calc(100dvh - 56px);min-height:0;margin:auto;background:transparent}")

files = sorted(glob.glob('game/*/index.html') + glob.glob('ar/game/*/index.html') + glob.glob('fr/game/*/index.html'))
changed = already = 0
missing = []
for f in files:
    p = pathlib.Path(f)
    s = p.read_text(encoding='utf-8')
    if NEW in s:
        already += 1
        continue
    for old in VARIANTS:
        if old in s:
            p.write_text(s.replace(old, NEW), encoding='utf-8')
            changed += 1
            break
    else:
        missing.append(f)
print("game pages:", len(files), "changed:", changed, "already:", already, "no rule:", len(missing))
for m in missing[:5]:
    print("   ", m)
