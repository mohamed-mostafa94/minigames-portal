#!/usr/bin/env python3
"""Close the unclosed `.b2-srch` rule on every rendered page.

The header search field's wrapper rule never got its closing brace, so the
browser swallowed the three following rules as an invalid nested block and the
`.b2-srch input.b2-sq` rule never applied. The input fell back to UA defaults:
21px high in LTR, 31px high in RTL where the Arabic font's line box is taller,
and it overflowed the 165px wrapper. Measured on the live pages: EN/FR 185x21,
AR 143x31.

This restores the declarations the rule was written with (border-radius,
padding, colour, font-size, min-width) and lets the input rule apply: 20px
high, 13px font, flex:1 so it fills the wrapper in every language.

Idempotent: only the broken form matches.
"""
import pathlib

BROKEN = (
    ".b2-srch{flex:1;display:flex;align-items:center;gap:7px;height:32px;"
    "background:var(--sf);border:1px solid var(--line);\n"
    ".b2-srch input.b2-sq{"
)
FIXED = (
    ".b2-srch{flex:1;display:flex;align-items:center;gap:7px;height:32px;"
    "background:var(--sf);border:1px solid var(--line);"
    "border-radius:4px;padding:0 9px;color:var(--mut);font-size:12px;min-width:0}\n"
    ".b2-srch input.b2-sq{"
)
ORPHAN = "\n border-radius:4px;padding:0 9px;color:var(--mut);font-size:12px;min-width:0}\n"

SKIP = {".git", "node_modules", "_probe.html"}

changed = []
for p in sorted(pathlib.Path(".").rglob("*.html")):
    if SKIP & set(p.parts):
        continue
    s = p.read_text(encoding="utf-8")
    if BROKEN not in s:
        continue
    t = s.replace(BROKEN, FIXED)
    if ORPHAN in t:
        t = t.replace(ORPHAN, "\n", 1)
    p.write_text(t, encoding="utf-8")
    changed.append(str(p))

print("patched", len(changed), "files")
bad = []
for f in changed:
    s = pathlib.Path(f).read_text(encoding="utf-8")
    if BROKEN in s or s.count(FIXED) != 1 or ORPHAN in s:
        bad.append(f)
print("verification failures:", len(bad))
for f in bad[:10]:
    print(" ", f)
left = [str(p) for p in pathlib.Path(".").rglob("*.html")
        if not (SKIP & set(p.parts)) and BROKEN in p.read_text(encoding="utf-8")]
print("still broken:", len(left))
