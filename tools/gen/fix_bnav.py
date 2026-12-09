#!/usr/bin/env python3
"""The bottom bar must be one row of four at phone width, Arabic first: four equal columns,
no wrap, and shorter than the two-row bar it replaces. It runs last because the theme steps
re-emit the shell stylesheet, so an earlier edit to this rule does not survive."""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
FIX = ('<style id="bnavFix">'
       'html,body{overflow-x:clip!important;max-width:100%!important}'
       '.dw:not(.open){visibility:hidden}'
       '.dw-scrim:not(.on){visibility:hidden}'
       '.bnav{grid-template-columns:repeat(4,minmax(0,1fr))!important;flex-wrap:nowrap!important;'
       'padding:3px 2px calc(3px + env(safe-area-inset-bottom))!important}'
       '.bnav a,.bnav button{min-width:0!important;min-height:46px!important;padding:3px 0!important;'
       'font-size:10px!important;line-height:1.15!important;gap:1px!important;white-space:nowrap!important}'
       '.bnav .ic,.bnav svg{font-size:16px!important;width:17px!important;height:17px!important}'
       '</style>')


def main() -> int:
    pages = hits = 0
    for p in sorted(ROOT.rglob('*.html')):
        rel = p.relative_to(ROOT)
        if rel.parts and rel.parts[0] in {'tools', 'proto', 'node_modules'}:
            continue
        t = p.read_text(encoding='utf-8', errors='ignore')
        if 'class="bnav"' not in t:
            continue
        pages += 1
        if 'id="bnavFix"' in t:
            continue
        p.write_text(t.replace('</head>', FIX + '</head>', 1), encoding='utf-8')
        hits += 1
    print('fix_bnav: %d of %d pages with a bottom bar now hold four in one row' % (hits, pages))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
