"""The tile frame is gone from the CSS as well as from the images.

It used to be drawn twice: once baked into every tile by make_tiles.framed(), and once here as an
inset box-shadow on .b2-art, with a 1.1 scale on the image to hide a publisher's own edge. The two
never lined up - 4.5% of the file against 4.6% of the card, on top of the scale - so some tiles read
as framed, some as full-bleed, and some showed a frame inside a frame. make_tiles.framed() now writes
the art to the edge, and this block only clips the tile to the card radius. Idempotent.
"""
import os
import pathlib
import re

CSS = ('<style data-fx="tileframe">'
 '/* the card edge is the site\'s. No frame is painted on the artwork: the tile is clipped'
 '   to the card radius and nothing else. A cream band here sat on top of the same band'
 '   baked into the image, and the two never lined up, so some tiles read as framed and'
 '   some as full-bleed. */'
 '.b2-c .b2-art{position:relative;overflow:hidden}'
 '</style>')

ROOT = pathlib.Path(__file__).resolve().parents[2]
OLD = re.compile(r'<style data-fx="tileframe">.*?</style>', re.S)


def pages():
    """every tracked index.html, from the index - walking the tree on this repo takes minutes"""
    import subprocess
    out = subprocess.run(["git", "ls-files", "*.html"], cwd=ROOT, capture_output=True, text=True, check=True)
    for line in out.stdout.splitlines():
        if line.startswith(("dist/", "proto/", "tools/")):
            continue
        path = ROOT / line
        if path.is_file():          # a tracked page can be deleted in a desk's working tree
            yield path



def main():
    added = replaced = 0
    for p in sorted(pages()):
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
