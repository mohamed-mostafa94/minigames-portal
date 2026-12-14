#!/usr/bin/env python3
"""Merge the two "how to play" sections a game page carries into one.

Main, 14 Dec 2026: en pages carry "How it plays" and "How to play", ar "كيف تُلعب" and
"طريقة اللعب", fr "Comment ça se joue" and "Comment jouer". Same subject, two headings. Keep one
section under one name: the earlier heading takes the name "How to play", the later section's body
moves into it, the later heading goes.

    python3 tools/gen/merge_howto.py --dry          # report only
    python3 tools/gen/merge_howto.py --apply 2048   # named games
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LANGS = ("", "ar/", "fr/")

TITLES = {
    "": (["How it plays"], ["How to play"], "How to play"),
    "ar/": (["كيف تُلعب", "كيف تلعب"], ["طريقة اللعب"], "طريقة اللعب"),
    "fr/": (["Comment ça se joue"], ["Comment jouer"], "Comment jouer"),
}
H2 = re.compile(r'<h2[^>]*>(.*?)</h2>', re.S)


def plain(t):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", t)).strip()


def merge(html, first_titles, second_titles, new_title):
    marks = [(m.start(), m.end(), plain(m.group(1))) for m in H2.finditer(html)]
    first = next((i for i, (s, e, t) in enumerate(marks) if t in first_titles), None)
    second = next((i for i, (s, e, t) in enumerate(marks) if t in second_titles and i != first), None)
    if first is None or second is None:
        return html, "skip"
    if second < first:
        first, second = second, first

    def section(i):
        start = marks[i][0]
        end = marks[i + 1][0] if i + 1 < len(marks) else len(html)
        return start, end

    s1, e1 = section(first)
    s2, e2 = section(second)
    body1 = html[marks[first][1]:e1]
    body2 = html[marks[second][1]:e2]
    merged = "<h2>%s</h2>" % new_title + body1.rstrip() + "\n" + body2.lstrip()
    if s2 >= e1:
        out = html[:s2] + html[e2:]
        out = out[:s1] + merged + out[e1:]
    else:
        out = html[:s1] + merged + html[e2:]
    return out, "merged"


def main(argv):
    dry = "--dry" in argv
    names = [a for a in argv if not a.startswith("--")]
    n = merged = skipped = 0
    for lang in LANGS:
        first, second, new_title = TITLES[lang]
        if names:
            pages = [ROOT / lang / "game" / g / "index.html" for g in names]
        else:
            pages = sorted((ROOT / lang / "game").glob("*/index.html"))
        for p in pages:
            if not p.exists():
                continue
            s = p.read_text(encoding="utf-8")
            if not any(t in s for t in first) or not any(t in s for t in second):
                continue
            out, action = merge(s, first, second, new_title)
            n += 1
            if action == "merged":
                merged += 1
                if not dry:
                    p.write_text(out, encoding="utf-8")
            else:
                skipped += 1
    print("%s: %d page(s) carry both headings, %d merged, %d skipped"
          % ("DRY" if dry else "APPLIED", n, merged, skipped))


if __name__ == "__main__":
    main(sys.argv[1:])
