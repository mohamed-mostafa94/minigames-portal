"""The frame takes its shape from the game, not from the picture.

The stage frame used to be sized from --gpos, the poster file's own pixel pair, so on a desktop
a landscape game with a portrait capture sat in a portrait box, and on a phone the same page was
sized from --garp, the embed's ratio. Two breakpoints, two different sources, and 101 of the 373
game pages had a poster ratio more than 2% away from the game's.

Every rule that sets the frame's shape now reads the embed's ratio: --garp for aspect-ratio and
--garr (its reciprocal) for the width multipliers. --gpos stays on the page because the poster is
still placed by it, and a poster is a picture: it may be cropped, it may never decide the box.

The templates and the generators were changed too, but existing pages are not regenerated from a
template on every build, so this pass is what reaches them. Idempotent.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
SUBS = [
    ('aspect-ratio:var(--gpos,4/3)', 'aspect-ratio:var(--garp,4/3)'),
    ('aspect-ratio:var(--gpos,3/4)', 'aspect-ratio:var(--garp,3/4)'),
    ('aspect-ratio:var(--gpos,var(--gar,4/3))', 'aspect-ratio:var(--garp,var(--gar,4/3))'),
    ('var(--gposr,0.75)', 'var(--garr,0.75)'),
]


def main():
    pages = changed = 0
    for p in sorted(ROOT.rglob('index.html')):
        parts = p.relative_to(ROOT).parts
        if parts[0] in ('dist', 'proto', '.git'):
            continue
        s = p.read_text(encoding='utf-8', errors='ignore')
        new = s
        for a, b in SUBS:
            new = new.replace(a, b)
        if new != s:
            p.write_text(new, encoding='utf-8')
            pages += 1
            changed += sum(s.count(a) for a, _ in SUBS)
    print('fix_frame_ratio: %d references on %d pages now read the embed ratio' % (changed, pages))


if __name__ == '__main__':
    main()
