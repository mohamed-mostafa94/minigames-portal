#!/usr/bin/env python3
"""No page links to /category/cards/ any more: that shelf became a 301 to /games/.

The article breadcrumbs still named it, and a breadcrumb that redirects is a link the visitor
pays for twice. The Cards crumb now points at the shelf the redirect lands on.

    python3 tools/gen/fix_cards_link.py
"""
import pathlib
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[2]
OLD = 'category/cards/'
NEW = 'games/'


def main():
    files = subprocess.run(["git", "ls-files", "*.html"], cwd=str(ROOT),
                           capture_output=True, text=True, check=True).stdout.split()
    n = 0
    for f in files:
        p = ROOT / f
        s = p.read_text(encoding="utf-8")
        if OLD not in s:
            continue
        # keep the language prefix: ar/category/cards/ -> ar/games/
        s2 = s.replace("ar/" + OLD, "ar/" + NEW).replace("fr/" + OLD, "fr/" + NEW)
        s2 = s2.replace(OLD, NEW)
        if s2 != s:
            p.write_text(s2, encoding="utf-8")
            n += 1
    print("cards breadcrumb repointed on %d pages" % n)


main()
