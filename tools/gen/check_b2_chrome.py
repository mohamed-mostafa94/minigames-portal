#!/usr/bin/env python3
"""Fail the build when a page is not carrying the site's chrome.

The branded top bar is built by the passes late in the run, so a page that reaches the end of a
build without it ships as a plain wordmark where every other page has the hamburger, the mark and
the globe. That happened twice today, and neither time did anything complain.

Three assertions, all cheap:
  - the old template shell (<header class="hdr">) must not appear in any built page;
  - every site page must carry the b2 top bar;
  - every site page must carry the mark image.

Pages that are not site pages (the player documents under play/ and play-ext/, the prototypes, the
template sources) are out of scope: they have no chrome on purpose.
"""
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SKIP = ("tools/", "tmpcopy/", "node_modules/", "dist/", "proto/", "play/", "play-ext/", "api/", "functions/")
# Page types that carry no site chrome on purpose: the player documents inside our own builds,
# the standalone privacy pages, the prototype, and the error page.
NO_CHROME = ("from-box-games/", "privacy/", "towam-privacy/", "arena/", "ar/towam-privacy/", "404.html", "ar/404.html")


def pages():
    out = subprocess.run(["git", "ls-files", "*.html"], cwd=str(ROOT), capture_output=True, text=True, check=True).stdout
    return [f for f in out.split() if not f.startswith(SKIP)]


def main():
    old_shell, no_bar, no_mark, no_menu = [], [], [], []
    files = pages()
    for f in files:
        s = (ROOT / f).read_text(encoding="utf-8")
        if '<header class="hdr"' in s:
            old_shell.append(f)
        has_bar = 'class="b2-hd"' in s or 'class="b2-gbar"' in s
        if not has_bar and not f.startswith(NO_CHROME):
            no_bar.append(f)
        if has_bar and "mark.svg" not in s:
            no_mark.append(f)
        # A drawer with no button to open it is a menu the visitor cannot reach. That shipped on
        # Arrow Maze and its download page on 10 Dec, on every page type but those.
        if 'id="navDrawer"' in s and 'id="menuBtn"' not in s:
            no_menu.append(f)
    bad = old_shell + no_bar + no_mark + no_menu
    if bad:
        print("check_b2_chrome: %d of %d pages are not carrying the chrome" % (len(bad), len(files)))
        for f in old_shell[:10]:
            print("  old template shell: %s" % f)
        for f in no_bar[:10]:
            print("  no b2 top bar:      %s" % f)
        for f in no_mark[:10]:
            print("  no mark.svg:        %s" % f)
        for f in no_menu[:10]:
            print("  drawer, no button:  %s" % f)
        sys.exit(1)
    print("check_b2_chrome: %d pages, every one carries the b2 top bar, the mark and a way into its drawer" % len(files))


if __name__ == "__main__":
    main()
