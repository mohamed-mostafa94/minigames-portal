#!/usr/bin/env python3
"""Put the From Box Games entry in the bottom bar of every page.

The bar is written into each page rather than included, so the entry is added the same way
the rest of the bar was: one insertion per page, idempotent, and skipped on pages that
already carry it. Labels follow the page language; the link is relative to the page depth.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LBL = {"en": "From Box Games", "ar": "أعمالنا", "fr": "Par Box Games"}
ICON = ('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2 20 7.5v9L12 20.8 4 16.5v-9z"/>'
        '<path d="M4 7.5l8 4.3 8-4.3M12 11.8v9"/></svg>')


def lang_of(rel):
    head = rel.split("/")[0]
    return head if head in ("ar", "fr") else "en"


def main() -> int:
    n = 0
    for p in sorted(ROOT.rglob("index.html")):
        rel = str(p.relative_to(ROOT))
        if rel.startswith(("assets/", "proto/", "tools/", "node_modules/")):
            continue
        s = p.read_text(encoding="utf-8")
        if "nav-own" in s or 'class="bnav"' not in s:
            continue
        depth = rel.count("/")  # directories above the file
        up = "../" * depth
        lang = lang_of(rel)
        item = '<a class="nav-own" href="%sfrom-box-games/">%s%s</a>' % (up, ICON, LBL[lang])
        m = re.search(r'<nav class="bnav".*?</nav>', s, re.S)
        if not m:
            continue
        block = m.group(0)
        sm = re.search(r'<a href="[^"]*search/"', block)
        new = block[:sm.start()] + item + block[sm.start():] if sm else block.replace("</nav>", item + "</nav>")
        s = s[:m.start()] + new + s[m.end():]
        p.write_text(s, encoding="utf-8")
        n += 1
    print("add_nav_own: %d pages" % n)
    return 0


if __name__ == "__main__":
    sys.exit(main())
