#!/usr/bin/env python3
"""The yellow rotate bar is a pre-play hint. During play it duplicated the publisher's own
rotate message, so the rule that re-showed it while playing is turned off everywhere it is baked."""
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OLD = 'body.playing.rot-play .turn-cue{display:flex !important'
NEW = 'body.playing.rot-play .turn-cue{display:none !important'
SKIP = {'.git', 'node_modules', 'tools', 'proto'}

def main() -> int:
    pages = hits = 0
    for p in ROOT.rglob('*.html'):
        if SKIP & set(p.relative_to(ROOT).parts):
            continue
        pages += 1
        t = p.read_text(encoding='utf-8', errors='ignore')
        if OLD in t:
            p.write_text(t.replace(OLD, NEW), encoding='utf-8')
            hits += 1
    print(f'fix_turn_cue: {hits} of {pages} pages carried the playing-state cue rule')
    if pages == 0:
        print('fix_turn_cue: no pages found', file=sys.stderr)
        return 1
    return 0

if __name__ == '__main__':
    raise SystemExit(main())
