"""Drop the visible breadcrumb nav from game pages.

The current game pages carry no visible crumb; the JSON-LD BreadcrumbList is what search
engines read and it stays. A page built from the older template still renders the nav, and
that nav shows the template's default category, which is not always the game's category.
This removes only the visible <nav class="crumbs"> element. Idempotent.

Run: python3 tools/gen/fix_no_crumbs.py
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("", "ar/", "fr/")
NAV = re.compile(r'\s*<nav class="crumbs"[^>]*>.*?</nav>', re.S)

removed = kept = 0
for lang in LANGS:
    for p in sorted((ROOT / lang / "game").glob("*/index.html")):
        s = p.read_text(encoding="utf-8")
        if '<nav class="crumbs"' not in s:
            kept += 1
            continue
        new = NAV.sub("", s, count=1)
        p.write_text(new, encoding="utf-8")
        removed += 1
        print("  removed", p.relative_to(ROOT))
print("fix_no_crumbs: %d pages lost the visible nav, %d had none" % (removed, kept))
