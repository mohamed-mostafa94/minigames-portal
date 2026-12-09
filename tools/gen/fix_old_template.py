#!/usr/bin/env python3
"""The old-template pages (they carry the pre-theme palette #0A0A0B/#141518/#EDEEF0) diverge
from the new template in ways a visitor can see: the intro and footer copy is hardcoded
#B9BEC7 on the light background (about 1.7:1), and on a desktop the stage is unconstrained,
so a portrait game renders 2770px tall at 1280 wide. Both are fixed here; the palette moves
to the new template's dark values so the two families stop looking like two sites."""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
COLOURS = (
    ("--bg:#0A0A0B", "--bg:#0B1220"),
    ("--card:#141518", "--card:#141C31"),
    ("--sf:#141518", "--sf:#141C31"),
    ("--txt:#EDEEF0", "--txt:#E8ECF5"),
    ("#B9BEC7", "var(--dim)"),
)
CAP = ('<style id="oldFix">@media (min-width:900px){'
       '.stage-frame{max-height:calc(100dvh - 140px)!important;'
       'max-width:calc((100dvh - 140px) * var(--garr,1.3333))!important;margin-inline:auto!important}}'
       '</style>')


def main() -> int:
    pages = hits = 0
    for p in sorted(ROOT.rglob("*.html")):
        rel = p.relative_to(ROOT)
        if rel.parts and rel.parts[0] in {"tools", "proto", "node_modules", "tmpcopy"}:
            continue
        t = p.read_text(encoding="utf-8", errors="ignore")
        if "--bg:#0A0A0B" not in t:
            continue
        pages += 1
        new = t
        for a, b in COLOURS:
            new = new.replace(a, b)
        if 'id="oldFix"' not in new:
            new = new.replace("</head>", CAP + "</head>", 1)
        if new != t:
            p.write_text(new, encoding="utf-8")
            hits += 1
    print("fix_old_template: %d pages on the old palette, %d brought to the new template" % (pages, hits))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
