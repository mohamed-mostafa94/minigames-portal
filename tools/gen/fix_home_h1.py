#!/usr/bin/env python3
"""Make the home page's real heading visible instead of 1px.

The B2 home carries a real sentence as its h1 - "Free online games you can play
right in your browser" and its Arabic and French twins - but .b2-ph1 clips it to
a single pixel. The category pages carry the same sentence in the same tag with
the visible twin class, .b2-ph1 b2-ph1v, after 8687837d6 fixed them. This makes
the three home pages match: same heading, same text, visible.

    python3 tools/gen/fix_home_h1.py [--check]
"""
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
HOMES = ["index.html", "ar/index.html", "fr/index.html"]
OLD = '<h1 class="b2-ph1">'
NEW = '<h1 class="b2-ph1 b2-ph1v">'


def main():
    check = "--check" in sys.argv
    pending = 0
    for rel in HOMES:
        p = ROOT / rel
        s = p.read_text(encoding="utf-8")
        if OLD not in s:
            print("%-18s already visible, or no hidden h1" % rel)
            continue
        if s.count(OLD) != 1:
            raise SystemExit("%s: expected one hidden h1, found %d" % (rel, s.count(OLD)))
        pending += 1
        end = s.index("</h1>", s.index(OLD))
        print("%-18s would show: %s" % (rel, s[s.index(OLD) + len(OLD):end][:90]))
        if not check:
            p.write_text(s.replace(OLD, NEW), encoding="utf-8")
            print("%-18s changed" % rel)
    if check:
        sys.exit(1 if pending else 0)


if __name__ == "__main__":
    main()
