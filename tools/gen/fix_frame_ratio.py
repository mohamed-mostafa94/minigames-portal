"""The frame takes its shape from the game, not from the picture.

The stage frame used to be sized from --gpos, the poster file's own pixel pair, so on a desktop a
landscape game with a portrait capture sat in a portrait box while on a phone the same page was
sized from the embed. Two breakpoints, two sources, and 101 of 373 pages had a poster ratio more
than 2% away from the game's.

--gar is the only one of the five geometry variables whose meaning is the same on every page: it
is the embed's declared size as the literal pair "1280/720". --garr and --garp are not reliable
sources: they hold w/h on some pages and h/w on others (ghost-float --gar 600/800 has --garp
1.33333, strike-galaxy-attack --gar 1280/720 has --garp 1.77778), which is how a rule that looked
right still painted the wrong box. So the aspect-ratio reads --gar, and the width multipliers get
the ratio worked out from --gar and written as a number.

The card's width multiplier matters as much as the aspect-ratio: when the frame's width and height
are both constrained, the box follows the width and aspect-ratio has nothing to say. Idempotent.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
GAR = re.compile(r"--gar:(\d+)/(\d+);")
ASPECT = re.compile(r"aspect-ratio:var\(--(?:gpos|garp)(?::[^)]*)?,([^)]*)\)")
WIDTH = re.compile(r"var\(--(?:gposr|garr),[0-9.]+\)")
# the nested form: var(--gposr,var(--garr,1.3333)) used as a width multiplier
WIDTH_NESTED = re.compile(r"var\(--gposr,var\(--garr,[0-9.]+\)\)")
CARD = re.compile(r"--gcardr:[0-9.]+")


def main():
    pages = asp = wid = cards = 0
    for p in sorted(ROOT.rglob('index.html')):
        parts = p.relative_to(ROOT).parts
        if parts[0] in ('dist', 'proto', '.git'):
            continue
        s = p.read_text(encoding='utf-8', errors='ignore')
        m = GAR.search(s)
        if not m:
            continue
        w, h = int(m.group(1)), int(m.group(2))
        ratio = '%.5f' % (w / h)
        new = s
        new, n1 = ASPECT.subn('aspect-ratio:var(--gar,%s)' % ratio, new)
        new, n4 = WIDTH_NESTED.subn(ratio, new)
        new, n2 = WIDTH.subn(ratio, new)
        n2 += n4
        n3 = 0
        want = '--gcardr:' + ratio
        if CARD.search(new) and want not in new:
            new, n3 = CARD.subn(want, new)
        if new != s:
            p.write_text(new, encoding='utf-8')
            pages += 1
            asp += n1
            wid += n2
            cards += n3
    print('fix_frame_ratio: %d aspect rules, %d width multipliers, %d card widths on %d pages'
          % (asp, wid, cards, pages))


if __name__ == '__main__':
    main()
