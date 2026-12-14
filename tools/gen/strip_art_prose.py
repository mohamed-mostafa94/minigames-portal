#!/usr/bin/env python3
"""Take the category prose out of the b2-art sections.

Main, 14 Dec 2026 10:42: the generator printed `<p class="b2-catprose">` inside every
`<section class="b2-art">` while it looped the cards, so a page carried its own intro once
per card: ten times on /tag/box-games/, nine on /category/puzzle/. The prose belongs once,
under the <h2> in the b2-body section. This removes the copies and leaves the section out
when it ends up empty.

A paragraph is only removed when the identical text still appears elsewhere on the page, so
this can never delete the only copy of anything.

  python3 tools/gen/strip_art_prose.py           # apply
  python3 tools/gen/strip_art_prose.py --check   # report only, exit 1 if any page has one
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SECTION = re.compile(r'<section class="b2-art">.*?</section>', re.S)
PARA = re.compile(r'<p class="b2-catprose">.*?</p>\s*', re.S)


def norm(t):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", "", t)).strip()


def main(argv):
    check_only = "--check" in argv
    pages = 0
    removed = 0
    kept = 0
    for p in sorted(ROOT.rglob("index.html")):
        rel = str(p.relative_to(ROOT))
        if rel.startswith(".git/") or rel.startswith("_deprecated/"):
            continue
        s = p.read_text(encoding="utf-8")
        if "b2-catprose" not in s:
            continue
        sections = SECTION.findall(s)
        if not any("b2-catprose" in sec for sec in sections):
            continue
        pages += 1
        outside = s
        for sec in sections:
            outside = outside.replace(sec, "")
        outside_text = {norm(m) for m in PARA.findall(outside)}
        new_s = s
        for sec in sections:
            if "b2-catprose" not in sec:
                continue
            inner = PARA.findall(sec)
            drop = [t for t in inner if norm(t) in outside_text]
            if not drop:
                # the only copy on the page: keep the words, move the section to the body
                # class so the prose is not inside a card-shaped section any more
                kept += 1
                moved = sec.replace('<section class="b2-art">',
                                    '<section class="b2-body">', 1)
                new_s = new_s.replace(sec, moved, 1)
                continue
            body = sec
            for t in drop:
                body = body.replace(t, "")
                removed += 1
            body = re.sub(r'<div class="article">\s*</div>', "", body)
            if re.fullmatch(r'<section class="b2-art">\s*</section>', body):
                body = ""
            new_s = new_s.replace(sec, body, 1)
        # empty card-shaped shells are left behind by the removed copies
        new_s = re.sub(r'<section class="b2-art">\s*</section>', "", new_s)
        if not check_only and new_s != s:
            p.write_text(new_s, encoding="utf-8")
    if check_only:
        print("strip_art_prose --check: %d page(s) carry the prose inside a b2-art section" % pages)
        return 1 if pages else 0
    print("strip_art_prose: %d page(s) touched, %d copy(ies) removed, %d kept (no other copy)"
          % (pages, removed, kept))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
