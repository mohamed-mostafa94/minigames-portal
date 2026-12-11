"""Remove the rating widget (b2-sig: stars, average, like/dislike).

It shipped on 759 of 1,407 pages, so more than half the site has a rating block and
the rest does not; with no star font it paints as empty boxes. The owner asked for it
to come off. The CSS stays (unused rules cost nothing and removing them touches every
page for no gain); the markup and the script that unhides it go.
"""
import glob
import os
import re

ROOT = "/downloads/mp"
START = '<div class="b2-sig"'


def block_end(s, start):
    i = start
    depth = 0
    while i < len(s):
        if s.startswith("<div", i):
            depth += 1
            i += 4
        elif s.startswith("</div>", i):
            depth -= 1
            i += 6
            if depth == 0:
                return i
        else:
            i += 1
    return -1


def main():
    removed = 0
    for f in glob.glob(os.path.join(ROOT, "**/*.html"), recursive=True):
        if "/dist/" in f or "/tools/" in f or "/proto/" in f:
            continue
        s = old = open(f, encoding="utf-8", errors="replace").read()
        while True:
            at = s.find(START)
            if at < 0:
                break
            end = block_end(s, at)
            if end < 0:
                break
            s = s[:at] + s[end:]
            removed += 1
        if s != old:
            open(f, "w", encoding="utf-8").write(s)
    print("rating widget: %d blocks removed" % removed)


if __name__ == "__main__":
    main()
