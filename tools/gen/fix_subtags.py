#!/usr/bin/env python3
"""Insert the sub-tag chips row under the category chips on every category page.

A category page already carries one chips row (All games / Action / Arcade / ...). This
step adds a second, quieter row underneath it: the types inside that shelf, each one a
real /tag/<slug>/ page, with the count of games behind it. Nothing about the header,
the shell or the shelf's own grid changes.

Data: subtags.json (category -> tags -> game slugs, labels in en/ar/fr). The row is
inserted before <div class="b2-lead"> and the old single "b2-taglink" line is removed
when the tag it pointed at now sits in the row. Idempotent: a page that already carries
the row is left alone. Honours BG_ROOT so it can run against a copy of the live pages.
"""
import json
import os
import re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.environ.get("BG_ROOT") or os.path.abspath(os.path.join(HERE, "..", ".."))
DATA = json.load(open(os.path.join(HERE, "subtags.json"), encoding="utf-8"))
LANGS = ("en", "ar", "fr")

CSS = ('<style data-fx="subtags">'
       '.b2-subwrap{padding:0}'
       '.b2-subs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;'
       'padding:8px 12px;border-bottom:1px solid var(--line);background:var(--bg)}'
       '.b2-subs::-webkit-scrollbar{display:none}'
       '.b2-subs .b2-sl{flex:0 0 auto;align-self:center;font-size:12px;font-weight:700;'
       'color:var(--dim);padding-inline-end:4px;white-space:nowrap}'
       '.b2-subs .b2-ch{font-size:12.5px;padding-block:5px;border-style:dashed}'
       '.b2-subs .b2-ch.on{border-style:solid}'
       '@media (min-width:760px){.b2-subs{padding:8px 24px}}'
       '</style>')

ARIA = {"en": "types inside this category", "ar": "أنواع داخل القسم", "fr": "types de cette catégorie"}


def path(lang, cat):
    if lang == "en":
        return os.path.join(ROOT, "category", cat, "index.html")
    return os.path.join(ROOT, lang, "category", cat, "index.html")


def href(lang, slug):
    return "/tag/%s/" % slug if lang == "en" else "/%s/tag/%s/" % (lang, slug)


def cat_href(lang, cat):
    return "/category/%s/" % cat if lang == "en" else "/%s/category/%s/" % (lang, cat)


def row(lang, cat, spec, total):
    t = spec["label"][lang]
    parts = ['<a class="b2-ch on" href="%s"><span>%s</span><b>%d</b></a>'
             % (cat_href(lang, cat), t, total)]
    for tag in spec["tags"]:
        parts.append('<a class="b2-ch" href="%s"><span>%s</span><b>%d</b></a>'
                     % (href(lang, tag["slug"]), tag["label"][lang], len(tag["games"])))
    return ('<div class="b2-subwrap"><nav class="b2-subs" aria-label="%s"><span class="b2-sl">%s:</span>%s'
            '</nav></div>' % (ARIA[lang], t, "".join(parts)))


def apply(lang, cat, spec):
    p = path(lang, cat)
    if not os.path.exists(p):
        return ("missing", p)
    s = open(p, encoding="utf-8").read()
    have = re.search(r'<div class="b2-subwrap">.*?</nav></div>', s, re.S)
    if have:
        # the row is regenerated from the data, so a count that changed in subtags.json reaches
        # a page that already carries a row. Unchanged data leaves the file untouched.
        total = int(re.search(r'<div class="b2-lead"><p><b>(\d+)</b>', s).group(1))
        fresh = row(lang, cat, spec, total)
        if fresh == have.group(0):
            return ("already", p)
        s = s.replace(have.group(0), fresh, 1)
        open(p, "w", encoding="utf-8").write(s)
        return ("updated", p)
    anchor = '<div class="b2-lead">'
    i = s.find(anchor)
    if i < 0:
        return ("no-anchor", p)
    total = int(re.search(r'<div class="b2-lead"><p><b>(\d+)</b>', s[i:i + 120]).group(1))
    slugs = {t["slug"] for t in spec["tags"]}
    # the old lone tag link is redundant once the tag is a chip in the row
    def strip(m):
        para = m.group(0)
        for sl in slugs:
            para = re.sub(r'<a href="(?:/[a-z]{2})?/tag/%s/">[^<]*</a>' % re.escape(sl), "", para)
        para = re.sub(r'(\s*\u00b7\s*)+', " \u00b7 ", para)
        para = re.sub(r'^\s*(\u00b7\s*)+|(\s*\u00b7)+\s*$', "", para)
        para = re.sub(r'(<p class="b2-taglink">)\s*\u00b7\s*', r'\1', para)
        para = re.sub(r'\s*\u00b7\s*(</p>)', r'\1', para)
        if not re.search(r'<a ', para):
            return ""
        return para
    s = re.sub(r'<p class="b2-taglink">.*?</p>', strip, s, count=1)
    s = s[:i] + row(lang, cat, spec, total) + s[i:]
    if 'data-fx="subtags"' not in s:
        s = s.replace("</head>", CSS + "</head>", 1)
    open(p, "w", encoding="utf-8").write(s)
    return ("ok", p)


def main():
    counts = {}
    for cat, spec in DATA["cats"].items():
        for lang in LANGS:
            st, p = apply(lang, cat, spec)
            counts[st] = counts.get(st, 0) + 1
            if st not in ("ok", "already"):
                print("%-10s %s" % (st, p))
    print("done:", counts)


if __name__ == "__main__":
    main()
