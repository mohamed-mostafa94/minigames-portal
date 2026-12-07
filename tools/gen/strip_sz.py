#!/usr/bin/env python3
"""Remove the cache-size badge from every page and stop the CSS rendering it.

The badge was a <span class="sz"> under a card's name, carrying "10 MB first
time" for the three self-hosted games. It rendered on listing cards, category
pages, search results and the related-game rails, so a card could promise a
download on a page where nothing downloads.

Two changes, both idempotent:
  1. every <span class="sz" ...>...</span> is removed from the markup;
  2. the per-page rule .icard .sz{display:block;...} becomes
     .sz{display:none !important}, so a badge reintroduced by a generator
     still cannot render.

Run with --check to verify without writing.
"""
import re, subprocess, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
SPAN = re.compile(r'<span class="sz"[^>]*>.*?</span>\n?', re.S)
RULE = re.compile(r"\.icard \.sz\{[^}]*\}")
GUARD = ".sz{display:none !important}"


def pages():
    out = subprocess.run(["git", "ls-files", "*.html"], cwd=ROOT,
                         capture_output=True, text=True, check=True).stdout
    return [p for p in out.split() if not p.startswith(("tools/", "tmpcopy/", "node_modules/"))]


def main():
    check = "--check" in sys.argv
    spans = rules = files = 0
    for rel in pages():
        path = ROOT / rel
        src = path.read_text(encoding="utf-8")
        new, n = SPAN.subn("", src)
        new, r = RULE.subn(GUARD, new)
        if n or r:
            spans += n
            rules += r
            files += 1
            if not check:
                path.write_text(new, encoding="utf-8")
    print("%s: spans=%d css_rules=%d files=%d" % ("would change" if check else "ok", spans, rules, files))
    left = 0
    for rel in pages():
        if '<span class="sz"' in (ROOT / rel).read_text(encoding="utf-8"):
            left += 1
    print("pages still carrying a badge span: %d" % left)
    if left:
        sys.exit(1)


if __name__ == "__main__":
    main()
