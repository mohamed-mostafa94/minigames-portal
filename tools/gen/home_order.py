#!/usr/bin/env python3
"""The home page's order: games, then the "what is this site" section, then the footer block.

14 Dec 2026 (Main): the page carried two introductions saying the same thing - <p class="b2-intro">
and the paragraph under the "What is Box Games?" heading - and the footer block sat between them.
The paragraph without a heading goes; the section with the h2 stays, and it moves above the
footer block. One introduction, and it has a heading a crawler can read.

Idempotent: a page already in this order is left alone.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAGES = ("index.html", "ar/index.html", "fr/index.html")
INTRO = re.compile(r'\s*<p class="b2-intro">.*?</p>', re.S)
FOOT = '<div class="homefoot"'


def main():
    check = "--check" in sys.argv
    for rel in PAGES:
        p = ROOT / rel
        if not p.exists():
            print("missing:", rel); continue
        s = p.read_text(encoding="utf-8")
        new = INTRO.sub("", s, count=1)
        i = new.find(FOOT)
        if i < 0:
            print("no homefoot:", rel); continue
        main_end = new.find("</main>")
        if main_end < 0:
            print("no </main>:", rel); continue
        # everything between the footer block and </main> belongs above the footer block
        depth = 0; end = None
        for m in re.finditer(r"<div\b|</div>", new[i:]):
            depth += -1 if m.group(0) == "</div>" else 1
            if depth == 0:
                end = i + m.end(); break
        if end is None:
            print("unclosed homefoot:", rel); continue
        tail = new[end:main_end].strip()
        if not tail:
            print("already ordered:", rel)
        else:
            new = new[:i] + tail + "\n" + new[i:end] + new[main_end:]
            print("moved %d word(s) above the footer block: %s" % (len(tail.split()), rel))
        if new != s and not check:
            p.write_text(new, encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
