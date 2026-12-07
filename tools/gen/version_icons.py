#!/usr/bin/env python3
"""Point every tile reference at the versioned icon files.

/assets/*.webp is served with `Cache-Control: public, max-age=31536000, immutable`
(_headers), so a file replaced at the same path keeps showing the old picture in
every browser that already loaded it, for up to a year. The swap therefore needs
new file names: <slug>-240.v2.webp and <slug>-120.v2.webp.

This rewrites the references in the rendered pages and in the generator, so a
rebuild keeps them. Idempotent: a reference already carrying .v2 does not match.
"""
import pathlib
import re

PAT = re.compile(r"/assets/icons/([A-Za-z0-9._-]+?)-(120|240)\.webp")


def sub(m):
    name, size = m.group(1), m.group(2)
    return "/assets/icons/%s-%s.v2.webp" % (name, size)


changed = []
for p in sorted(pathlib.Path(".").rglob("*.html")):
    if ".git" in p.parts:
        continue
    s = p.read_text(encoding="utf-8")
    t = PAT.sub(sub, s)
    if t != s:
        p.write_text(t, encoding="utf-8")
        changed.append(str(p))

print("html files rewritten:", len(changed))

b = pathlib.Path("tools/gen/b2.py")
s = b.read_text(encoding="utf-8")
t = PAT.sub(sub, s)
print("b2.py references rewritten:", len(PAT.findall(s)))
if t != s:
    b.write_text(t, encoding="utf-8")

left = 0
for p in pathlib.Path(".").rglob("*.html"):
    if ".git" in p.parts:
        continue
    left += len(PAT.findall(p.read_text(encoding="utf-8")))
print("unversioned references left in html:", left)
