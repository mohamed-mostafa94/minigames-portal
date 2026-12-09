#!/usr/bin/env python3
"""On a landscape game played in portrait, Play used to do nothing visible: site.js set a
rot-gate class that no stylesheet ever styled, so the tap looked dead. The rotate hint now
comes up in the middle of the frame over the poster, which is the visible response to the tap."""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
FIX = ('<style id="rotGateFix">'
       'body.rot-gate .stage{position:relative}'
       'body.rot-gate .stage .turn-cue{display:flex!important;position:absolute!important;'
       'top:50%!important;left:12px!important;right:12px!important;transform:translateY(-50%)!important;'
       'z-index:8!important;justify-content:center!important;text-align:center!important;'
       'background:rgba(5,6,10,.88)!important;border:1px solid rgba(255,255,255,.22)!important;'
       'border-radius:14px!important;padding:14px 16px!important;margin:0!important;'
       'font-size:16px!important;line-height:1.5!important;color:#fff!important}'
       'body.rot-gate .poster{opacity:.9}'
       '</style>')


def main() -> int:
    pages = hits = 0
    for p in sorted(ROOT.rglob("*.html")):
        rel = p.relative_to(ROOT)
        if rel.parts and rel.parts[0] in {"tools", "proto", "node_modules", "tmpcopy"}:
            continue
        t = p.read_text(encoding="utf-8", errors="ignore")
        if 'class="turn-cue"' not in t:
            continue
        pages += 1
        if 'id="rotGateFix"' in t:
            continue
        p.write_text(t.replace("</head>", FIX + "</head>", 1), encoding="utf-8")
        hits += 1
    print("fix_rotgate: %d pages carry a rotate cue, %d now show it when Play is tapped in portrait" % (pages, hits))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
