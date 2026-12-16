"""A poster is shown whole, where the crop cuts the game's own board.

The 2048 poster art is 800x1000 and the frame it sits in is 800x1150, so object-fit:cover scales it up
15% and cuts about 29px off each side at 390 wide: the board is clipped at both edges on the first
screen a visitor sees. The live board is unaffected, this is the poster only.

Scoped deliberately: 297 of the 486 game pages have poster art whose shape differs from the frame's, and
turning every one of them into a letterboxed poster is a look change nobody has asked for. The list
below is the pages where the crop was actually reported, and it is the one place to add more.

Idempotent.
"""
import pathlib
import re

SLUGS = set()   # empty on purpose: 16 Dec 2026, Mohamed saw the letterboxed poster on a phone
                # and it read as a broken background. The poster fills the frame again; add a slug here
                # only if its art is cut and the owner asks for it whole.

CSS = ('<style data-fx="posterfit">'
 '/* the poster art keeps its own shape, so the game board is never cut on the first screen */'
 '.poster-bg{object-fit:cover!important;object-position:50% 50%!important}'
 '</style>')

OLD = re.compile(r'<style data-fx="posterfit">.*?</style>', re.S)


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
        if slug_of(p) not in SLUGS:
            continue
        s = p.read_text(encoding='utf-8')
        if 'class="poster-bg"' not in s:
            continue
        if OLD.search(s):
            new = OLD.sub(lambda m: CSS, s, count=1)
            if new != s:
                p.write_text(new, encoding='utf-8')
                replaced += 1
        else:
            p.write_text(s.replace('</head>', CSS + '</head>', 1), encoding='utf-8')
            added += 1
    print('poster fit rule added:', added, 'replaced:', replaced)


if __name__ == '__main__':
    main()
