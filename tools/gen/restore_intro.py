#!/usr/bin/env python3
"""Put the category's own intro back as the first paragraph of every listing page.

Main, 14 Dec 2026: removing the repeated paragraphs left a game description as the first
paragraph on /category/action/. The page must open with the text that describes the page.
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools/gen"))
import b2  # noqa: E402
import build_subtags as bs  # noqa: E402

LANGS = (("", "en"), ("ar/", "ar"), ("fr/", "fr"))
P = re.compile(r'<p class="b2-catprose">.*?</p>', re.S)


def tag_cat(slug):
    for cat, spec in bs.DATA["cats"].items():
        for t in spec.get("tags", []):
            if t["slug"] == slug:
                return cat
    return None


def one(path, intro, apply):
    s = path.read_text(encoding="utf-8")
    para = '<p class="b2-catprose">%s</p>' % intro
    m = P.search(s)
    if m:
        if m.group(0) == para:
            return 0
        out = s[:m.start()] + para + s[m.end():]
    else:
        g = re.search(r'<div class="b2-g"', s)
        if not g:
            return 0
        out = s[:g.start()] + para + s[g.start():]
    if apply:
        path.write_text(out, encoding="utf-8")
    return 1


def main(argv):
    apply = "--apply" in argv
    fixed = 0
    for lang, key in LANGS:
        for cat in b2.PROSE:
            p = ROOT / lang / "category" / cat / "index.html"
            if p.exists():
                fixed += one(p, b2.PROSE[cat][key], apply)
        # Tag pages are owned by tag_intro_from_body.py: a tag page opens with its own
        # paragraph, not with the parent category's intro. Writing both here made the two
        # passes undo each other on every build.
        del lang, key
    print("%s: %d page(s) with the intro restored" % ("APPLIED" if apply else "REPORT", fixed))


if __name__ == "__main__":
    main(sys.argv[1:])
