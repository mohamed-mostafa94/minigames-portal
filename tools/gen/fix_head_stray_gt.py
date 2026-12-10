#!/usr/bin/env python3
"""Remove a doubled ">" after the description meta on every page.

build_pack_pages.py wrote `<meta name="description" content="...">>`: the pattern ended
before the tag's own ">", and the replacement added another one. The extra ">" closes the
head early, so the canonical and hreflang <link> elements after it are parsed into the body
and a lone ">" is drawn at the top right of the page, pushing the header sideways.

Idempotent: a page without the doubled ">" is left untouched.
"""
import pathlib
import re
import subprocess

BAD = re.compile(r'(<meta name="description" content="[^"]*")>>')


def main():
    out = subprocess.run(["git", "ls-files", "*.html"], capture_output=True, text=True, check=True).stdout
    fixed = 0
    for f in out.split():
        if f.startswith(("tools/", "tmpcopy/", "node_modules/")):
            continue
        p = pathlib.Path(f)
        if not p.is_file():
            continue
        s = p.read_text(encoding="utf-8")
        new = BAD.sub(r'\1>', s)
        if new != s:
            p.write_text(new, encoding="utf-8")
            fixed += 1
    print("doubled '>' removed on %d pages" % fixed)


main()
