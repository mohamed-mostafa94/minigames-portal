#!/usr/bin/env python3
"""Keep the footer legal line the same on every page, and add the cookie policy to it.

b2.py rebuilds each page from its own previous version, so the footer it keeps is whatever the
page already carried. That means a new legal page has to be added to the footer everywhere by a
step that runs after b2, or half the site keeps the old line.

The line is rebuilt from the page's own lang attribute and the page's own depth, so the relative
prefix is right whether the page sits at /, /game/<slug>/ or /ar/game/<slug>/.

    python3 tools/gen/fix_footer_legal.py
    python3 tools/gen/fix_footer_legal.py --check    # report, write nothing

Idempotent: a page already carrying the exact line is counted and left alone.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SKIP = {"dist", "node_modules", ".git", "__pycache__", "tmpcopy"}

# (path, label) per language, in the order they appear
LINKS = {
    "en": [("faq/", "FAQ"), ("about/", "About"), ("privacy/", "Privacy"),
           ("cookie-policy/", "Cookies"), ("terms/", "Terms")],
    "ar": [("faq/", "الأسئلة الشائعة"), ("about/", "عن الموقع"), ("privacy/", "الخصوصية"),
           ("cookie-policy/", "الكوكيز"), ("terms/", "الشروط")],
    "fr": [("faq/", "FAQ"), ("about/", "À propos"), ("privacy/", "Confidentialité"),
           ("cookie-policy/", "Cookies"), ("terms/", "Conditions")],
}
COPY = {"en": "© 2026 Box Games", "ar": "© 2026 بوكس جيمز", "fr": "© 2026 Box Games"}
FOOT = re.compile(r'<p class="foot-legal">.*?</p>', re.S)


def pages():
    for p in ROOT.rglob("*.html"):
        rel = p.relative_to(ROOT)
        if any(part in SKIP for part in rel.parts):
            continue
        yield p, rel


def line_for(rel):
    # The Arabic and French trees link to their own faq/, about/ and privacy/ pages, so their
    # prefix stops at the language root: /ar/game/x/ needs ../../, /ar/x/ needs ../, /ar/ none.
    parts = rel.parts
    lang_root = parts[0] in ("ar", "fr")
    depth = len(parts) - (2 if lang_root else 1)
    return depth, "../" * depth


def main():
    check = "--check" in sys.argv
    same = wrote = nofoot = 0
    for p, rel in pages():
        t = p.read_text(encoding="utf-8")
        m = FOOT.search(t)
        if not m:
            nofoot += 1
            continue
        lang = "en"
        ml = re.search(r'<html[^>]*\blang="(ar|fr|en)"', t)
        if ml:
            lang = ml.group(1)
        depth, up = line_for(rel)
        parts = ['<a href="%s%s">%s</a>' % (up, href, label) for href, label in LINKS[lang]]
        new = '<p class="foot-legal">%s · %s</p>' % (COPY[lang], " · ".join(parts))
        if m.group(0) == new:
            same += 1
            continue
        if not check:
            p.write_text(t[:m.start()] + new + t[m.end():], encoding="utf-8")
        wrote += 1
    print("already=%d %s=%d no-footer=%d" % (same, "would-change" if check else "changed", wrote, nofoot))


if __name__ == "__main__":
    main()
