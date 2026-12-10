"""The tile frame is drawn by CSS, so a frameless cover still sits in a frame.

Every published cover has the cream frame baked into the image: about rgb(250,244,225),
roughly 5% of the tile wide, with a rounded outer corner. New covers are art to the edge, so
the moment one of them lands the tile loses its frame. This draws the same frame in CSS for
every card the site builds - grid, rails and the featured row are all .b2-c .b2-art - so the
frame no longer depends on what the artist exported.

The band is a percentage of the tile's own width (container units), so a 120 tile and a 480
tile look the same. Idempotent.
"""
import pathlib
import re

CSS = ('<style data-fx="tileframe">'
 '/* the frame belongs to the card, not to the artwork */'
 '.b2-c .b2-art{position:relative;container-type:inline-size}'
 '.b2-c .b2-art::after{content:"";position:absolute;inset:0;border-radius:inherit;'
 'box-shadow:inset 0 0 0 calc(4.6cqw) #FAF4E1;pointer-events:none;z-index:3}'
 '/* the art is cropped inside the card so a border a publisher painted into the image falls'
 '   outside the visible box: without this a GamePix cover shows its own white edge plus the'
 '   cream band and reads twice as thick as our full-bleed art */'
 '.b2-c .b2-art img{transform:scale(1.1);transform-origin:center}'
 '</style>')

OLD = re.compile(r'<style data-fx="tileframe">.*?</style>', re.S)


def main():
    added = replaced = 0
    for p in sorted(pathlib.Path('.').rglob('index.html')):
        if p.parts[0] in ('dist', 'proto'):
            continue
        s = p.read_text(encoding='utf-8')
        if 'b2-art' not in s:
            continue
        if OLD.search(s):
            new = OLD.sub(lambda m: CSS, s, count=1)
            if new != s:
                p.write_text(new, encoding='utf-8')
                replaced += 1
        else:
            p.write_text(s.replace('</body>', CSS + '</body>', 1), encoding='utf-8')
            added += 1
    print('tile frame rule added:', added, 'replaced:', replaced)


if __name__ == '__main__':
    main()
