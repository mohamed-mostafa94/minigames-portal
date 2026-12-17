#!/usr/bin/env python3
"""Derive every icon from assets/mark.svg, the single logo source.

Renders each size with headless Chrome so the output is the same geometry as the
source file, then writes assets/favicons.json with the source and derived hashes
so a change to mark.svg without re-running this script is visible.
"""
import hashlib, json, os, subprocess, sys, tempfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'assets', 'mark.svg')
PNGS = [('assets/favicon-48.png', 48, False), ('assets/favicon-96.png', 96, False),
        ('assets/favicon-192.png', 192, False), ('assets/favicon-512.png', 512, False),
        ('assets/apple-touch-icon-180.png', 180, True)]

def md5(p):
    return hashlib.md5(open(p, 'rb').read()).hexdigest()

def render(size, opaque, out):
    bg = '#F4F5F7' if opaque else 'transparent'
    html = ('<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;padding:0;background:%s}'
            'img{display:block;width:%dpx;height:%dpx}</style></head><body>'
            '<img src="mark.svg"></body></html>') % (bg, size, size)
    with tempfile.NamedTemporaryFile('w', suffix='.html', dir=os.path.dirname(SRC), delete=False) as f:
        f.write(html); page = f.name
    args = ['google-chrome', '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
            '--force-device-scale-factor=1', '--virtual-time-budget=3000',
            '--window-size=%d,%d' % (size, size), '--screenshot=' + out]
    if not opaque:
        args.append('--default-background-color=00000000')
    args.append('file://' + page)
    subprocess.run(args, check=True, capture_output=True)
    os.unlink(page)

def main():
    src = md5(SRC)
    # the svg favicon is the source file itself, byte for byte
    open(os.path.join(ROOT, 'assets', 'favicon.svg'), 'wb').write(open(SRC, 'rb').read())
    out = {'source': 'assets/mark.svg', 'source_md5': src, 'derived': {}}
    out['derived']['assets/favicon.svg'] = md5(os.path.join(ROOT, 'assets', 'favicon.svg'))
    for rel, size, opaque in PNGS:
        p = os.path.join(ROOT, rel)
        render(size, opaque, p)
        out['derived'][rel] = md5(p)
    json.dump(out, open(os.path.join(ROOT, 'assets', 'favicons.json'), 'w'), indent=1)
    print(json.dumps(out, indent=1))

if __name__ == '__main__':
    main()
