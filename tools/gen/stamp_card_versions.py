#!/usr/bin/env python3
"""Put a content stamp on every card image URL.

The cards live at fixed paths (/assets/thumbs/v3/<slug>.webp) and _headers serves
/assets/*.webp as `max-age=31536000, immutable`. That is correct for a file whose
name changes when its bytes change, and wrong for these: replacing a card left
every browser that had already seen it showing the old picture for a year, with
no revalidation. Mohamed hit exactly that on 20 Dec 2026 - three new cards, no
visible change.

So the URL carries the content: ?v=<sha1 of the file, first 8 hex>. A new file is
a new URL, an unchanged file keeps its URL, and the cache is never wrong.

Run it after the builders and before the gate:

    python3 tools/gen/stamp_card_versions.py            # write
    python3 tools/gen/stamp_card_versions.py --check    # report only
"""
import hashlib
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ASSET_DIR = "assets/thumbs/v3"
# path, then an optional stamp we are replacing. Group 1 is the path.
REF = re.compile(r"(" + re.escape(ASSET_DIR) + r"/[A-Za-z0-9._-]+\.webp)(\?v=[0-9a-f]{6,40})?")
SKIP_DIRS = {".git", "node_modules"}


def page_files():
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for f in files:
            if f.endswith(".html"):
                yield os.path.join(base, f)


def main():
    check = "--check" in sys.argv
    stamps = {}
    missing = set()
    pages = 0
    refs = 0

    for path in page_files():
        with open(path, encoding="utf-8") as fh:
            html = fh.read()
        if ASSET_DIR + "/" not in html:
            continue

        def repl(m):
            nonlocal refs
            rel = m.group(1)
            if rel not in stamps:
                disk = os.path.join(ROOT, rel)
                if not os.path.isfile(disk):
                    missing.add(rel)
                    stamps[rel] = None
                else:
                    with open(disk, "rb") as f:
                        stamps[rel] = hashlib.sha1(f.read()).hexdigest()[:8]
            stamp = stamps[rel]
            if stamp is None:
                return m.group(0)
            refs += 1
            return rel + "?v=" + stamp

        new = REF.sub(repl, html)
        if new != html:
            pages += 1
            if not check:
                with open(path, "w", encoding="utf-8") as fh:
                    fh.write(new)

    verb = "would change" if check else "changed"
    print(
        "stamp-cards: %d page(s) %s, %d ref(s), %d asset(s), %d missing path(s)"
        % (pages, verb, refs, len([v for v in stamps.values() if v]), len(missing))
    )
    for rel in sorted(missing)[:10]:
        print("  missing: " + rel)
    return 0


if __name__ == "__main__":
    sys.exit(main())
