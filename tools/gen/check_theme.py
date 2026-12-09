#!/usr/bin/env python3
"""Fail the build if a page lost the theme.

On 9 Dec the 20:05 push shipped a tree whose pages had been built before
themeify.py ran: the theme and its switcher left the build entirely, and the
site served a page with no palette and no control at all. Nothing caught it,
because nothing checked that the theme was still there.

So: every page that carries the site header or the game bar must carry the
palette script and the switcher. This runs after themeify.py and before
stamp_build.py, so a theme-less tree never gets a build tag and cannot be
pushed as a deployable tree.

Exit 1 and name the pages, if any are missing it.
"""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]

HEADER = ('class="b2-hd"', 'class="b2-gbar"')


def main():
    headers = 0
    bad = []
    for p in sorted(ROOT.rglob("*.html")):
        if any(part in (".git", "node_modules") for part in p.parts):
            continue
        s = p.read_text(encoding="utf-8")
        if not any(h in s for h in HEADER):
            continue
        headers += 1
        missing = []
        if "bg_theme" not in s:
            missing.append("palette")
        if 'id="themeBtn"' not in s and 'id="themeSeg"' not in s:
            missing.append("control")
        if missing:
            bad.append((str(p.relative_to(ROOT)), ",".join(missing)))
    if headers == 0:
        print("check_theme: FAILED, no page carries a header at all")
        return 1
    if bad:
        print("check_theme: FAILED, %d of %d pages lost the theme" % (len(bad), headers))
        for name, what in bad[:20]:
            print("  %-60s %s" % (name, what))
        return 1
    print("check_theme: %d pages carry a header, every one carries the palette and the control" % headers)
    return 0


if __name__ == "__main__":
    sys.exit(main())
