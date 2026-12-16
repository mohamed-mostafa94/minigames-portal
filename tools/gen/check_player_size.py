"""The player box must be the size the page's own embed URL asks for.

data-gw/data-gh and --gar/--garr/--garp are written at build time. When they disagree with the
w=/h= in play-ext the frame is the wrong shape: a landscape game sits in a portrait box, the poster
is cropped and the turn cue never appears. Fifteen pages shipped that way because an override file
outranked the URL. This fails a build that lets it happen again.
"""
import glob
import re
import sys

SRC = re.compile(r'play-ext/\?u=[^"]*?[?&]w=(\d+)[^"]*?[?&]h=(\d+)')
STAMP = re.compile(r'data-gw="(\d+)" data-gh="(\d+)"')
GEOM = re.compile(r'--gar:(\d+)/(\d+)')


def main():
    bad = []
    checked = 0
    for p in glob.glob('game/*/index.html'):
        s = open(p, encoding='utf-8', errors='ignore').read()
        m, st = SRC.search(s), STAMP.search(s)
        if not m or not st:
            continue
        want = (int(m[1]), int(m[2]))
        # a provider can declare a shape no game has (w=1&h=6); that page is judged by its override
        if want[0] < 200 or want[1] < 200 or not (0.25 <= want[0] / want[1] <= 4):
            continue
        checked += 1
        got = (int(st[1]), int(st[2]))
        g = GEOM.search(s)
        if got != want or (g and (int(g[1]), int(g[2])) != want):
            bad.append('%s: stamp %dx%d, embed says %dx%d' % (p, got[0], got[1], want[0], want[1]))
    print('check_player_size: %d page(s) checked, %d wrong' % (checked, len(bad)))
    for x in bad[:20]:
        print('  ' + x)
    return 0 if not bad else 1


if __name__ == '__main__':
    sys.exit(main())
