#!/usr/bin/env python3
"""On a phone the bar above the game took a full-width strip and pushed the game's own HUD
down, so the coin pill and the hearts sat behind its edge. The title goes, and the two
controls become small icons in the top corner over the game. Desktop keeps the bar."""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
FIX = ('<style id="stageBarFix">@media (max-width:820px){'
       'html body .b2-gcard .stage-bar{position:absolute!important;top:auto!important;bottom:6px!important;inset-inline-end:6px!important;'
       'inset-inline-start:auto!important;width:auto!important;height:auto!important;min-height:0!important;'
       'padding:6px!important;margin:0!important;display:flex!important;align-items:center!important;'
       'gap:6px!important;background:none!important;border:0!important;box-shadow:none!important;z-index:9!important}'
       'html body .b2-gcard .stage-bar .stage-title,html body .b2-gcard .stage-bar .chip,'
       'html body .b2-gcard .stage-bar .mute-btn{display:none!important}'
       'html body .b2-gcard .stage-bar .bar-btn{position:static!important;width:34px!important;height:34px!important;'
       'min-width:34px!important;padding:0!important;border-radius:10px!important;display:inline-flex!important;'
       'align-items:center!important;justify-content:center!important;background:rgba(9,14,26,.55)!important;'
       'border:1px solid rgba(255,255,255,.18)!important}'
       'html body .b2-gcard .stage-bar .bar-btn svg{width:17px!important;height:17px!important}'
       '}'
       '</style>')


def main() -> int:
    pages = hits = 0
    for p in sorted(ROOT.rglob("*.html")):
        rel = p.relative_to(ROOT)
        if rel.parts and rel.parts[0] in {"tools", "proto", "node_modules", "tmpcopy"}:
            continue
        t = p.read_text(encoding="utf-8", errors="ignore")
        if 'class="stage-bar"' not in t:
            continue
        pages += 1
        if 'id="stageBarFix"' in t:
            new = re.sub(r'<style id="stageBarFix">.*?</style>', FIX, t, flags=re.S)
            if new != t:
                p.write_text(new, encoding="utf-8")
                hits += 1
            continue
        p.write_text(t.replace("</head>", FIX + "</head>", 1), encoding="utf-8")
        hits += 1
    print("fix_stagebar: %d pages with a stage bar, %d now icon-only on a phone" % (pages, hits))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
