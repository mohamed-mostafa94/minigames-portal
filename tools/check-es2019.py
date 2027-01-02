#!/usr/bin/env python3
"""Fails when a file we serve to old WebViews uses JavaScript newer than ES2019.

Chrome 79 (the WebView on the user's Android 9 Huawei) parses ES2019 and nothing after it: optional
chaining (a?.b) and nullish coalescing (a ?? b) arrived in Chrome 80, so one of them in a script makes
the whole script fail to parse, and a page that shows its splash then freezes.
2 Jan 2027: the Modern Farm build's inline scripts and assets/box-privacy.v1.js were transpiled to
ES2019 because of this.

This is the dependency-free gate (the exact one is tools/check-es2019.mjs, which parses with acorn).
Run it before pushing a change to any file listed below:

    python3 tools/check-es2019.py
"""
import re, sys, pathlib

FILES = [
    'from-box-games/modern-farm/build/index.html',
    'assets/box-privacy.v1.js',
]
PATTERNS = {
    'optional chaining ?.': re.compile(r'\?\.[A-Za-z_$\[(]'),
    'nullish coalescing ??': re.compile(r'(?<!\?)\?\?(?![?=])'),
    'logical assignment ||=': re.compile(r'\|\|='),
    'logical assignment &&=': re.compile(r'&&='),
    'logical assignment ??=': re.compile(r'\?\?='),
    'Array.prototype.at': re.compile(r'\.at\(\s*-?\d'),
    'String.replaceAll': re.compile(r'\.replaceAll\('),
    'Object.hasOwn': re.compile(r'Object\.hasOwn\('),
    'structuredClone': re.compile(r'structuredClone\('),
}

def scripts(text, name):
    if name.endswith(('.html', '.htm')):
        for m in re.finditer(r'(?is)<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>', text):
            if m.group(1).strip():
                yield m.start(1), m.group(1)
    else:
        yield 0, text

bad = 0
for rel in (sys.argv[1:] or FILES):
    p = pathlib.Path(rel)
    if not p.exists():
        print(f'FAIL {rel}: missing'); bad += 1; continue
    text = p.read_text(encoding='utf-8', errors='replace')
    for offset, body in scripts(text, rel):
        for label, pat in PATTERNS.items():
            for m in pat.finditer(body):
                line = text.count('\n', 0, offset + m.start()) + 1
                ctx = body[max(0, m.start() - 50):m.start() + 50].replace('\n', ' ')
                print(f'FAIL {rel}:{line}  {label}  ...{ctx}...')
                bad += 1
if bad:
    print(f'\n{bad} hit(s): transpile to ES2019 (esbuild --target=chrome79) before shipping.')
    sys.exit(1)
print('OK: no post-ES2019 syntax in the guarded files.')
