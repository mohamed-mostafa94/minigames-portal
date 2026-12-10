"""The stage takes the game's own shape on a phone.

A portrait game was rendering in a box that did not follow its aspect: measured at 390,
/game/queens/ (declared 600x800) and /game/counter-vs-terrorist-strike/ (declared 800x600)
both came back 388x485. The frame's aspect-ratio was already declared from the page's own
--gpos pair; a height left over from the flex chain was beating it. With the height released
the same two pages measure 388x517 and 388x291.

Portrait: full content width, height from the aspect, no gutters either side.
Landscape: full width at its own aspect, so it letterboxes like a game frame.
Scoped to phones; the desktop stage keeps the rules it already had.

Idempotent.
"""
import pathlib
import re

CSS = ('<style data-fx="stageori">'
 '/* the frame follows the game, not the flex chain: height comes from the aspect */'
 '@media (max-width:820px){'
 'html body .b2-gcard .stage-frame,html body .b2-gcard.b2-gcard-cover .stage-frame,'
 'html body .b2-gcard.b2-gcard-narrow .stage-frame,html body.playing .b2-gcard .stage-frame{'
 'height:auto!important;max-height:none!important;width:100%!important;'
 'aspect-ratio:var(--garp,var(--gar,4/3))!important}'
 '}'
 '</style>')

OLD = re.compile(r'<style data-fx="stageori">.*?</style>', re.S)


def slug_of(p):
    parts = p.parts
    if 'game' in parts:
        i = parts.index('game')
        if i + 1 < len(parts):
            return parts[i + 1]
    return None


def main():
    added = replaced = 0
    for p in sorted(pathlib.Path('.').rglob('index.html')):
        if p.parts[0] == 'dist':
            continue
        if slug_of(p) is None:
            continue
        s = p.read_text(encoding='utf-8')
        if 'class="stage-frame"' not in s:
            continue
        if OLD.search(s):
            new = OLD.sub(lambda m: CSS, s, count=1)
            if new != s:
                p.write_text(new, encoding='utf-8')
                replaced += 1
        else:
            p.write_text(s.replace('</body>', CSS + '</body>', 1), encoding='utf-8')
            added += 1
    print('stage orientation rule added:', added, 'replaced:', replaced)


if __name__ == '__main__':
    main()
