#!/usr/bin/env python3
"""Give a page in a language its own card when that card exists.

The card for a game is one file per slug, so the Arabic page of a game and the
English page show the same picture. Where the cover itself is language-specific -
Saladin, 20 Dec 2026, one Arabic cover and one English cover - the page needs the
one in its own language.

The convention is the file name: assets/thumbs/v3/<slug>-<lang>.webp beside
<slug>.webp. A page under /<lang>/ uses the <slug>-<lang> file when it exists, and
the plain file when it does not. Nothing to register, nothing to keep in sync:
dropping the localised cover in the folder is the whole step.

    python3 tools/gen/apply_lang_cards.py            # write
    python3 tools/gen/apply_lang_cards.py --check    # report only
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
ASSET_DIR = "assets/thumbs/v3"
LANGS = ["ar", "fr", "en"]
REF = re.compile(r"(" + re.escape(ASSET_DIR) + r"/([A-Za-z0-9._-]+?)\.webp)(\?v=[0-9a-f]{6,40})?")
SKIP_DIRS = {".git", "node_modules"}


def page_files():
    for base, dirs, files in os.walk(ROOT):
        dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
        for f in files:
            if f.endswith(".html"):
                yield os.path.join(base, f)


def lang_of(rel_path):
    head = rel_path.split(os.sep)[0]
    return head if head in LANGS else "en"


def main():
    check = "--check" in sys.argv
    pages = 0
    swaps = 0
    cache = {}

    for path in page_files():
        rel = os.path.relpath(path, ROOT)
        lang = lang_of(rel)
        if lang == "en":
            continue
        with open(path, encoding="utf-8") as fh:
            html = fh.read()
        if ASSET_DIR + "/" not in html:
            continue

        def repl(m):
            nonlocal swaps
            full, slug, stamp = m.group(1), m.group(2), m.group(3) or ""
            if slug.endswith("-" + lang):
                return m.group(0)
            localised = ASSET_DIR + "/" + slug + "-" + lang + ".webp"
            if localised not in cache:
                cache[localised] = os.path.isfile(os.path.join(ROOT, localised))
            if not cache[localised]:
                return m.group(0)
            swaps += 1
            return localised + stamp

        new = REF.sub(repl, html)
        if new != html:
            pages += 1
            if not check:
                with open(path, "w", encoding="utf-8") as fh:
                    fh.write(new)

    verb = "would change" if check else "changed"
    print("lang-cards: %d page(s) %s, %d ref(s) swapped" % (pages, verb, swaps))
    return 0


if __name__ == "__main__":
    sys.exit(main())
