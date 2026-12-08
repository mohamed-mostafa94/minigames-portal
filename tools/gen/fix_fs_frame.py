#!/usr/bin/env python3
"""The frame keeps its box in fullscreen, and it is placed, not flexed.

History, because this has now broken twice:

1. Entering fullscreen adds body.expanded. `body.expanded .stage-frame` asked for height:auto!important
   with aspect-ratio:var(--gpos), while `body.playing .b2-gcard .stage-frame` set aspect-ratio:auto.
   With the ratio off and the iframe absolutely positioned, the frame had nothing to size from and read
   390x0 in fullscreen.
2. Giving it height:100% fixed the playing case but not Expand before Play, and it still leaned on the
   flex chain: `.b2-gcard` is a block whose height comes from its own content, so a child asking for
   100% of it resolves against an indefinite height. Measured on build f9021af7c, expanding /game/2048/
   without starting the game: .b2-gcard 390x0, .stage-frame 390x0, iframe 390x0, black at 390x844 and
   595x0 at 1280x800. A landscape game at 390x844 kept only its ratio box, 390x219 in 844 of black.

So the frame is no longer sized by flex or by percentages. In the expanded or fullscreen state it is
absolutely placed inside `.stage` (which is position:fixed in that state, so it is the containing
block) with all four insets given. Its height is then definite whatever the ancestors do, and it fills
what the stage bar leaves: the bar overlays the frame while playing, and takes its 60px when it is
showing.

Idempotent: the existing block is replaced in place, and added where it is missing.
"""
import pathlib
import re

RULE = ('<style data-fx="fsframe">'
 '/* fullscreen and Expand: the frame is placed inside the stage, so its height never depends on the '
 'flex chain or on a percentage of an auto-height parent */'
 'body.expanded .stage-frame,body.playing .stage:fullscreen .stage-frame{'
 'position:absolute!important;top:60px!important;left:0!important;right:0!important;bottom:0!important;'
 'width:auto!important;height:auto!important;max-width:none!important;max-height:none!important;'
 'min-height:0!important;aspect-ratio:auto!important;margin:0!important;flex:none!important;'
 'display:block!important;border:0!important;border-radius:0!important}'
 'body.playing.expanded .stage-frame,body.playing .stage:fullscreen .stage-frame{top:0!important}'
 'body.expanded .stage-frame iframe,body.playing .stage:fullscreen .stage-frame iframe{'
 'position:absolute!important;top:0!important;left:0!important;width:100%!important;height:100%!important;'
 'display:block!important}'
 'body.playing .stage:fullscreen,body.playing.expanded .stage{'
 'padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) '
 'env(safe-area-inset-left)!important}'
 '</style>')

OLD = re.compile(r'<style data-fx="fsframe">.*?</style>', re.S)


def main():
    replaced = added = 0
    for p in sorted(pathlib.Path('.').rglob('index.html')):
        if p.parts[0] == 'dist':
            continue
        s = p.read_text(encoding='utf-8')
        if 'id="closeBtn"' not in s:
            continue
        if OLD.search(s):
            new = OLD.sub(lambda m: RULE, s, count=1)
            if new != s:
                p.write_text(new, encoding='utf-8')
                replaced += 1
        else:
            p.write_text(s.replace('</head>', RULE + '</head>', 1), encoding='utf-8')
            added += 1
    print('fullscreen frame rule replaced:', replaced, 'added:', added)


if __name__ == '__main__':
    main()
