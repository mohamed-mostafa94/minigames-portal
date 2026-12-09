#!/usr/bin/env python3
"""The game's name, written twice in a row at the start of the article's first paragraph.

The Arabic openings are built as "<name> لعبة ...", and on some pages the name landed twice
before the first Arabic word, which reads as a stutter. It is the opening sentence, not the
junk paragraph the build removed earlier: that paragraph repeated the name dozens of times
between other words, this is the same name twice at the very start.

The fix collapses a name repeated immediately after itself, however many times, to one copy.
Nothing else in the paragraph is touched, and a paragraph that mentions the name again later
(the page title, a second sentence) is left alone because the copies there are not adjacent.

    python3 tools/gen/name_doubling.py           # fix, and report what was fixed
    python3 tools/gen/name_doubling.py --check   # fail if any page still carries it
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = {"en": "game", "ar": "ar/game", "fr": "fr/game"}


def game_name(s):
    m = re.search(r'"@type": ?"VideoGame", ?"name": ?"([^"]+)"', s)
    if m:
        return m.group(1)
    m = re.search(r"<title>(.*?)</title>", s, re.S)
    if not m:
        return None
    return re.split(r"\s+—\s+|\s+\|\s+", m.group(1))[0].strip() or None


def first_paragraph(s):
    """(start, end) of the first <p> inside the article, or None."""
    i = s.find('<div class="article">')
    if i < 0:
        return None
    m = re.search(r"<p(\s[^>]*)?>(.*?)</p>", s[i:], re.S)
    if not m:
        return None
    return i + m.start(), i + m.end(), m.group(2)


def collapse(inner, name):
    """The paragraph text with a name repeated immediately after itself reduced to one."""
    pat = re.compile(r"^(\s*)%s(\s*[,،\-–—:]?\s*)%s(?=[\s<,،\-–—:]|$)" % (re.escape(name), re.escape(name)))
    out = inner
    n = 0
    while True:
        new = pat.sub(lambda m: m.group(1) + name + m.group(2), out, count=1)
        if new == out:
            break
        out, n = new, n + 1
    return out, n


def pages():
    for lang, base in LANGS.items():
        d = ROOT / base
        if d.is_dir():
            for p in sorted(d.glob("*/index.html")):
                yield lang, p


def main():
    check = "--check" in sys.argv
    fixed, bad = [], []
    for lang, p in pages():
        s = p.read_text(encoding="utf-8")
        name = game_name(s)
        if not name:
            continue
        fp = first_paragraph(s)
        if not fp:
            continue
        start, end, inner = fp
        out, n = collapse(inner, name)
        if n:
            fixed.append((lang, p.parent.name, n))
            if not check:
                s = s[:start] + "<p>" + out + "</p>" + s[end:]
                p.write_text(s, encoding="utf-8")
    if check:
        if fixed:
            print("check_name_doubling: %d pages still open with the name twice" % len(fixed))
            for lang, slug, n in fixed[:20]:
                print("  %s/%s (%d)" % (lang, slug, n))
            raise SystemExit("check_name_doubling: the name is doubled in the opening paragraph")
        print("check_name_doubling: no page opens with the name written twice")
        return
    print("fix_name_doubling: %d pages collapsed%s"
          % (len(fixed), "" if not fixed else " (" + ", ".join("%s/%s" % (l, s) for l, s, _ in fixed[:6]) + ")"))


if __name__ == "__main__":
    main()
