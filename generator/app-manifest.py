#!/usr/bin/env python3
"""Write app/manifest.json, the update manifest the Box Games app reads.

Usage: python3 generator/app-manifest.py [SITE_ROOT]   (default: the repo root)

Each game's "build" is a 12-character content hash of exactly the files the app
bundles for that game (see bundle-manifest for the same file sets), so it changes
whenever those bytes change and never depends on someone remembering to bump a
version string. The shared Godot engine files hash once and serve 2048, blocks
and snake together. Ads stay disabled until real AdMob ids are approved.
"""
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent)

ENGINE = [
    'play/index.html', 'play/index.pck.br', 'shared/index.js', 'shared/index.wasm.br',
    'shared/index.audio.worklet.js', 'shared/index.audio.position.worklet.js',
]
GAMES = [
    ('2048', ENGINE),
    ('arrowmiz', ['from-box-games/arrowmiz/build/arrowmaze-9869707f8df7.html']),
    ('blocks', ENGINE),
    ('box-games-jawahir', ['from-box-games/jawahir/build-v1']),
    ('modern-farm', ['from-box-games/modern-farm/build']),
    ('rocket-car-champion', ['from-box-games/rocket-car-champion/build']),
    ('snake', ENGINE),
    ('snake-2026', ['from-box-games/snake-classic/build']),
    ('stronghold-saladin', ['play/saladin']),
    ('box-games-sudoku', ['from-box-games/owned-sudoku/build-v1']),
    ('alnaji', ['from-box-games/alnaji-street/build']),
]


def files_of(entries):
    out = []
    for e in entries:
        p = ROOT / e
        if p.is_dir():
            out.extend(sorted(f for f in p.rglob('*') if f.is_file()))
        elif p.is_file():
            out.append(p)
        else:
            raise SystemExit(f'app-manifest: missing {p}')
    return out


def build_stamp(entries):
    h = hashlib.sha256()
    for f in files_of(entries):
        rel = f.relative_to(ROOT).as_posix().encode()
        h.update(rel + b'\0')
        h.update(str(f.stat().st_size).encode() + b'\0')
        with f.open('rb') as fh:
            for chunk in iter(lambda: fh.read(1 << 20), b''):
                h.update(chunk)
    return h.hexdigest()[:12]


def main():
    data = {
        'version': 1,
        'games': {slug: {'build': build_stamp(entries)} for slug, entries in GAMES},
        'ads': {'enabled': False, 'banner': '', 'interstitial': ''},
    }
    dest = ROOT / 'app' / 'manifest.json'
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    print(f'wrote {dest.relative_to(ROOT)} ({len(data["games"])} games)')


if __name__ == '__main__':
    main()
