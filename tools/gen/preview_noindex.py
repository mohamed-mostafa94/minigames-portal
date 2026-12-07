#!/usr/bin/env python3
"""Preview builds only: keep every page of a preview deployment out of the index.

The live site must never carry this. tools/gen/deploy_guard.py refuses a production
build that still has it, so the two are meant to be run as a pair.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
TAG = '<meta name="robots" content="noindex,nofollow">'
changed = 0
for p in ROOT.rglob("*.html"):
    if "/.git/" in str(p):
        continue
    s = p.read_text(encoding="utf-8")
    if TAG in s:
        continue
    if re.search(r'<meta name="robots" content="[^"]*">', s):
        s = re.sub(r'<meta name="robots" content="[^"]*">', TAG, s, count=1)
    elif "<head>" in s:
        s = s.replace("<head>", "<head>\n" + TAG, 1)
    else:
        continue
    p.write_text(s, encoding="utf-8")
    changed += 1
print("noindex added to", changed, "pages")
