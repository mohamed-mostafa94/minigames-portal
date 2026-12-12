#!/usr/bin/env python3
"""Give the tag pages the breadcrumb their structured data already claims.

Each tag page carries a two-item BreadcrumbList in JSON-LD and shows the reader
nothing, so the page states a trail it never renders. This inserts the visible
crumb the JSON-LD describes, built from the same two names, so the two cannot
disagree.

Idempotent: a page that already has a visible crumb is left alone.
"""
import argparse, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("", "ar", "fr")
LD = re.compile(r'"@type":\s*"BreadcrumbList"\s*,\s*"itemListElement":\s*(\[.*?\])\s*\}', re.S)


def items(html):
    m = LD.search(html)
    if not m:
        return None
    try:
        return json.loads(m.group(1))
    except ValueError:
        return None


def nav(it):
    if not it or len(it) < 2:
        return None
    parts = []
    for i, x in enumerate(it):
        name = x.get("name", "")
        if i == len(it) - 1:
            parts.append("<span>%s</span>" % name)
        else:
            parts.append('<a href="%s">%s</a>' % (x.get("item", "/"), name))
    return '<nav class="crumbs" aria-label="breadcrumb">%s</nav>' % " \u203a ".join(parts)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--write", action="store_true")
    args = ap.parse_args()
    n = 0
    for lang in LANGS:
        base = ROOT / lang / "tag" if lang else ROOT / "tag"
        for p in sorted(base.glob("*/index.html")):
            html = p.read_text(encoding="utf-8")
            if 'class="crumbs"' in html:
                continue
            bar = nav(items(html))
            if not bar:
                continue
            # most pages open the crumb inside <main>; the rebuilt tag shell has no <main>
            # and puts the heading straight after the header, so that is the seam there.
            anchor = r"(<main[^>]*>)"
            if not re.search(anchor, html):
                anchor = r"(</header>)"
            new, k = re.subn(anchor, r"\1" + bar.replace("\\", "\\\\"), html, count=1)
            if not k:
                continue
            n += 1
            if args.write:
                p.write_text(new, encoding="utf-8")
            else:
                print("would fix", p.relative_to(ROOT))
    print("pages fixed:", n)


if __name__ == "__main__":
    main()
