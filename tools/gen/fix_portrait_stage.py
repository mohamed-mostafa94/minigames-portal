#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""A portrait game gets a playable stage on a desktop, and the empty space gets its own poster.

Main, 15 Dec 2026 22:17 (from Mohamed): on boxgames.online/ar/game/<portrait game> the frame was
about 240px wide in the middle of a 1280px page with white on both sides - it read as a defect,
not as a design. Two things, together:

  1) a portrait game (--gcardr < 1) takes width min(46vw, 520px) and at least 70vh tall, so it
     looks like a game being played rather than an icon. Landscape games keep their sizing.
  2) the space around it is filled with a blurred, scaled copy of the game's own poster instead
     of white.

Phone is untouched: the game already takes the screen there, and the rules live inside
@media (min-width:821px).

The page carries --gcardr on .b2-gcard; this script reads it and marks the play row with the
poster URL, so the CSS has something to blur.

  python3 tools/gen/fix_portrait_stage.py --dry
  python3 tools/gen/fix_portrait_stage.py
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
RATIO = re.compile(r'--gcardr:\s*([0-9.]+)')
GAME_RATIO = re.compile(r'--garr:\s*([0-9.]+)')


def poster(slug):
    for name in ('%s-l.webp' % slug, '%s-l-v2.webp' % slug):
        if (ROOT / 'assets' / 'posters' / name).exists():
            return '/assets/posters/' + name
    return None


def game_ratio(s):
    """The game's own ratio, from the stage's inline style (--garr), not from a CSS override.

    The page also carries a --garr!important inside a phone media query (the poster's 4:5), and
    reading the first match gave that one: the frame came out 551 wide for a 0.5625 game and left
    light strips down both sides inside the frame. The stage's inline value is the game.
    """
    i = s.find('<div class="stage')
    if i < 0:
        return None
    j = s.find('>', i)
    tag = s[i:j]
    m = re.search(r'--garr:\s*([0-9.]+)', tag)
    return m.group(1) if m else None


def patch(s, slug):
    r = game_ratio(s)
    if not r:
        return s, 'no-game-ratio'
    if 'data-por=' in s and '--pr:' in s:
        # already marked: refresh the ratio if it drifted, but only inside the play row's tag -
        # a plain re.sub(count=1) hit an earlier --pr: in a style block instead
        i = s.find('<div class="b2-play"')
        j = s.index('>', i)
        tag = s[i:j]
        cur = re.search(r'--pr:([0-9.]+)', tag)
        if cur and cur.group(1) == r:
            return s, 'already'
        tag2 = re.sub(r'--pr:[0-9.]+', '--pr:%s' % r, tag, count=1)
        return s[:i] + tag2 + s[j:], 'refreshed'
    if 'data-por=' in s:
        return s, 'no-pr'
    p = poster(slug)
    if not p:
        return s, 'no-poster'
    i = s.find('<div class="b2-play"')
    if i < 0:
        return s, 'no-play'
    j = s.index('>', i)
    tag = s[i:j]
    new = tag + ' data-por="1" style="--pb:url(\'%s\');--pr:%s"' % (p, r)
    return s[:i] + new + s[j:], 'ok'


def main(argv):
    dry = '--dry' in argv
    tally = {}
    for pre in ('', 'ar/', 'fr/'):
        base = ROOT / pre if pre else ROOT
        for f in sorted((base / 'game').glob('*/index.html')):
            s = f.read_text(encoding='utf-8')
            out, why = patch(s, f.parent.name)
            tally[why] = tally.get(why, 0) + 1
            if why in ('ok', 'refreshed') and not dry:
                f.write_text(out, encoding='utf-8')
    print(tally, 'dry' if dry else 'written')


if __name__ == '__main__':
    main(sys.argv[1:])
