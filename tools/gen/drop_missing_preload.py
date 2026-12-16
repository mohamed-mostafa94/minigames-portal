#!/usr/bin/env python3
"""A preload for a file that is not there is a wasted request and a console error.

14 Dec 2026: 129 game pages preloaded /assets/posters/<slug>-l.webp, and that file is not in the
tree. The poster the page actually shows is /assets/shots/<slug>-1-v1.webp, which is present.
Removing the dead preload changes nothing the reader sees and stops the 404.

Idempotent: pages without a dead preload are left alone.
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LINK = re.compile(r'\s*<link rel="preload" as="image" href="([^"]+)"[^>]*>')


def main():
    check = "--check" in sys.argv
    changed = 0
    for p in sorted(ROOT.glob("**/index.html")):
        s = p.read_text(encoding="utf-8", errors="ignore")
        if 'rel="preload" as="image"' not in s:
            continue
        out = s
        for m in LINK.finditer(s):
            href = m.group(1)
            # 16 Dec 2026: the first version only resolved root-relative hrefs, so the pages that
            # preload ../../assets/... were never checked and kept 240 dead preloads alive.
            if href.startswith(("http://", "https://", "data:")):
                continue
            target = (ROOT / href.lstrip("/")) if href.startswith("/") else (p.parent / href).resolve()
            if not target.exists():
                out = out.replace(m.group(0), "", 1)
        if out != s:
            changed += 1
            if not check:
                p.write_text(out, encoding="utf-8")
    print("drop_missing_preload: %d page(s) %s" % (changed, "would change" if check else "changed"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
