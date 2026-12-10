#!/usr/bin/env python3
"""Some game pages are stale builds: they carry an older stylesheet whose narrow-card rule
collapses the game frame to zero height, so the page shows no game at all on a phone.
This puts the frame back to the game's own aspect ratio without touching the rest of the page."""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
MARK = 'body.playing .stage{position:fixed!important'
FIX = ('<style id="stageFix">'
       '.b2-gcard .stage-frame,.b2-gcard.b2-gcard-narrow .stage-frame{'
       'aspect-ratio:var(--garp,var(--gar,4/3))!important;height:auto!important;'
       'min-height:0!important;flex:0 0 auto!important;width:100%!important;display:block!important}'
       '.b2-gcard .stage{height:auto!important;min-height:0!important}'
       '@media (min-width:900px){'
       '.b2-gcard .stage-frame,.b2-gcard.b2-gcard-cover .stage-frame,.b2-gcard.b2-gcard-narrow .stage-frame,'
       '.b2-gcard.b2-all .stage-frame{max-height:calc(100dvh - 140px)!important;'
       'max-width:calc((100dvh - 140px) * var(--garr,1.3333))!important;margin-inline:auto!important}}'
       '</style>')


def main() -> int:
    stale = fixed = 0
    for p in sorted(ROOT.rglob('game/*/index.html')):
        t = p.read_text(encoding='utf-8', errors='ignore')
        if MARK not in t:
            continue
        stale += 1
        if 'id="stageFix"' in t:
            new = re.sub(r'<style id="stageFix">.*?</style>', FIX, t, flags=re.S)
            if new != t:
                p.write_text(new, encoding="utf-8")
                fixed += 1
            continue
        p.write_text(t.replace('</head>', FIX + '</head>', 1), encoding='utf-8')
        fixed += 1
    print('fix_stale_stage: %d stale pages, %d repaired this build' % (stale, fixed))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
