#!/usr/bin/env python3
"""The frame keeps its box in fullscreen.

Entering fullscreen adds body.expanded. `body.expanded .stage-frame` asked for height:auto!important with
aspect-ratio:var(--gpos), while `body.playing .b2-gcard .stage-frame` (higher specificity) sets
aspect-ratio:auto!important. With the ratio off and the iframe absolutely positioned, the frame has no
content to size from: it collapsed to 0px tall and the game had nothing to draw in. Measured on a phone
viewport: the frame read 390x844 before Expand and 390x0 in fullscreen. The script's inline height cannot
win against !important, so the box is given in CSS for that state.
"""
import pathlib

RULE = ('<style data-fx="fsframe">'
 '/* fullscreen: the frame fills what the bar leaves, in both directions, and never collapses */'
 'body.playing.expanded .b2-gcard .stage-frame,body.playing .stage:fullscreen .stage-frame,'
 'body.playing.expanded .stage-frame{flex:1 1 auto!important;height:100%!important;width:100%!important;'
 'aspect-ratio:auto!important;max-height:none!important;min-height:0!important;margin:0!important;'
 'display:block!important}'
 '</style>')

def main():
    n = 0
    for p in sorted(pathlib.Path('.').rglob('index.html')):
        if p.parts[0] == 'dist':
            continue
        s = p.read_text(encoding='utf-8')
        if 'id="closeBtn"' not in s or 'data-fx="fsframe"' in s:
            continue
        s = s.replace('</head>', RULE + '</head>', 1)
        p.write_text(s, encoding='utf-8')
        n += 1
    print('pages given the fullscreen frame rule:', n)

if __name__ == '__main__':
    main()
