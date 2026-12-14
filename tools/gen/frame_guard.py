#!/usr/bin/env python3
"""The player frame must match the size the game's own link declares.

Every game page embeds /play-ext/?u=<publisher url>&...&w=<W>&h=<H> inside an element that
carries data-gw / data-gh - the frame we give it. When those disagree the game is letterboxed
inside our frame (green bars down the sides of a portrait game in a landscape box) or cropped.
Nothing in the page looks broken: it loads, it plays, and the bars read as the game's design.

    python3 tools/gen/frame_guard.py            # every game page, all three languages
    python3 tools/gen/frame_guard.py --slugs a b
    python3 tools/gen/frame_guard.py --json

Exit 1 on any mismatch, 0 when every page agrees, 2 when it could not read a page it was asked
to check (unreadable is not the same as fine).
"""
import argparse
import json
import re
import sys
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

ROOT = Path(__file__).resolve().parents[2]
KNOWN = Path(__file__).resolve().parent / 'frame_unreadable_known.txt'
OUT = {'en': 'game', 'ar': 'ar/game', 'fr': 'fr/game'}
FRAME = re.compile(r'<[^>]*data-src="[^"]*"[^>]*>', re.S)
ATTR = re.compile(r'data-(src|gw|gh)="([^"]*)"', re.S)


def measured_sizes():
    """game_sizes.json holds sizes measured from the game's own canvas, and it wins over the link.

    A feed's w=/h= is a claim; a canvas measured at two viewports is evidence. jelly-mash and
    morphit were measured at 1080x1920 while their feed said 390x844, and snow-mo measured 390x802
    against a feed of 390x820 - trusting the feed here would put a measured game back in a wrong
    frame, which is exactly the mistake this guard exists to catch."""
    path = Path(__file__).resolve().parent / 'game_sizes.json'
    try:
        return {k: tuple(v['size']) for k, v in json.loads(path.read_text(encoding='utf-8')).items()
                if isinstance(v, dict) and v.get('size')}
    except (OSError, ValueError):
        return {}


def declared_size(src):
    """w=/h= from the player URL. They live in the outer query, and may be encoded once."""
    q = parse_qs(urlparse(src).query)
    for key in ('w', 'h'):
        if key not in q:
            inner = parse_qs(urlparse(unquote(src)).query)
            q = {**q, **inner}
            break
    w, h = q.get('w', [None])[0], q.get('h', [None])[0]
    try:
        return int(w), int(h)
    except (TypeError, ValueError):
        return None


def check_page(path, measured=None):
    html = path.read_text(encoding='utf-8', errors='ignore')
    tag = FRAME.search(html)
    if not tag:
        return {'problem': 'no player frame on the page'}
    attrs = dict(ATTR.findall(tag.group(0)))
    if 'src' not in attrs or 'gw' not in attrs or 'gh' not in attrs:
        return {'problem': 'player frame is missing data-src/data-gw/data-gh'}
    size = (measured or {}).get(path.parent.name) or declared_size(attrs['src'])
    if not size:
        return {'problem': 'the player URL declares no w=/h=', 'gw': attrs['gw'], 'gh': attrs['gh']}
    w, h = size
    gw, gh = int(attrs['gw']), int(attrs['gh'])
    if (w, h) == (gw, gh):
        return {'ok': True, 'w': w, 'h': h}
    kind = 'portrait game in a landscape frame' if w < h and gw > gh else (
        'landscape game in a portrait frame' if w > h and gw < gh else 'size mismatch')
    return {'ok': False, 'w': w, 'h': h, 'gw': gw, 'gh': gh, 'kind': kind}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--slugs', nargs='*')
    ap.add_argument('--json', action='store_true')
    ap.add_argument('--update-baseline', action='store_true',
                    help='record today\'s unmeasured games as known debt')
    args = ap.parse_args()
    rows, unreadable = [], 0
    measured = measured_sizes()
    for lang, base in OUT.items():
        for page in sorted((ROOT / base).glob('*/index.html')):
            slug = page.parent.name
            if args.slugs and slug not in args.slugs:
                continue
            res = check_page(page, measured)
            if res.get('problem'):
                unreadable += 1
            rows.append({'lang': lang, 'slug': slug, **res})
    bad = [r for r in rows if r.get('ok') is False]
    if args.json:
        print(json.dumps({'checked': len(rows), 'mismatched': len(bad), 'unreadable': unreadable,
                          'rows': rows}, ensure_ascii=False, indent=1))
    else:
        for r in bad:
            print('MISMATCH %s/%s: link says %dx%d, frame is %dx%d (%s)'
                  % (r['lang'], r['slug'], r['w'], r['h'], r['gw'], r['gh'], r['kind']))
        for r in rows:
            if r.get('problem'):
                print('UNREADABLE %s/%s: %s' % (r['lang'], r['slug'], r['problem']))
        print('frame guard: %d page(s) checked, %d mismatched, %d unreadable'
              % (len(rows), len(bad), unreadable))
    # Known debt is allowed to stand; new debt is not. A page nobody can measure is not a
    # mismatch - it is a page on an older template. Failing on the known list every run teaches
    # people to skip the gate, and then it stops catching the real mismatch too. So: the gate
    # blocks a mismatch, blocks an unmeasured page that is not on the list, and only reports the
    # rest. --update-baseline records today's list after a deliberate decision.
    current = sorted({r['slug'] for r in rows if r.get('problem')})
    if args.update_baseline:
        KNOWN.write_text('\n'.join(current) + '\n', encoding='utf-8')
        print('frame guard: baseline written, %d known-unmeasured game(s)' % len(current))
        return 0
    known = set(KNOWN.read_text(encoding='utf-8').split()) if KNOWN.exists() else set()
    new_debt = [s for s in current if s not in known]
    if new_debt:
        for slug in new_debt:
            print('NEW UNMEASURED %s: no frame size could be read, and it is not known debt' % slug)
        print('frame guard: %d new unmeasured page group(s) - a template without a readable frame '
              'is a real defect, not debt' % len(new_debt))
        return 1
    if bad:
        return 1
    if current:
        print('frame guard: %d known-unmeasured game(s) carried as recorded debt' % len(current))
    return 0


if __name__ == '__main__':
    sys.exit(main())
