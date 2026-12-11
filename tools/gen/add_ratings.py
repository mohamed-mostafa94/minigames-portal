#!/usr/bin/env python3
"""The visitor rating control, on every game page, in all three languages.

Each game page gets two things and nothing else:

    <div class="rt-sig" id="rate" data-g="<slug>" hidden></div>   the placeholder
    <script src="/assets/site.rate.<hash>.js?v=<hash>" defer></script>

The control itself - its styles, the five stars, the counts and the copy per language - is
built by that one script, so no page carries a second copy of it. The placeholder is hidden
until /api/sig answers with real numbers: a page whose store is down shows nothing rather
than a dead control or a row of empty stars.

Where it lands, so it reads as part of the page rather than a thing dropped in it:
  * the newer game template: between the game head (h1, chips, share) and the description
  * the older template: under the game frame, above the facts grid

Idempotent: a page that already carries id="rate" is left alone, and a page that carries the
tag twice is reported rather than patched.

    python3 tools/gen/add_ratings.py            # write
    python3 tools/gen/add_ratings.py --check    # report only
"""
import argparse
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
ASSET = "site.rate.9a40945188.js"          # assets/<this>; rename when the script changes
TAG = '<script src="/assets/%s?v=%s" defer></script>'
# in priority order; the first one a page has is where the widget goes
ANCHORS = ('<p class="b2-glede"', '<div class="b2-fx"', '<h2 class="sec"', '<div class="layout"')


def pages():
    out = []
    for p in sorted(ROOT.rglob("index.html")):
        parts = p.relative_to(ROOT).parts
        if parts[0] == "dist" or "game" not in parts:
            continue
        out.append(p)
    return out


def slug_and_lang(p):
    rel = p.relative_to(ROOT).parts
    lang = rel[0] if rel[0] in ("ar", "fr") else "en"
    return rel[-2], lang


def insert_script(s):
    """The tag goes in the head, deferred, so it costs the parse nothing.

    Any earlier version of the tag is dropped first, so renaming the script (a new hash)
    moves the pages to it instead of leaving a second copy behind.
    """
    tag = TAG % (ASSET, ASSET.split(".")[2])
    had = "/assets/" + ASSET in s
    s = re.sub(r'<script src="/assets/site\.rate\.[0-9a-f]{10}\.js\?v=[0-9a-f]{10}" defer></script>\n?', "", s)
    i = s.find("</head>")
    if i < 0:
        return s, "no-head"
    return s[:i] + tag + "\n" + s[i:], ("script-present" if had else "script-added")


def insert_placeholder(s, slug):
    if 'id="rate"' in s:
        return s, "placeholder-present"
    for a in ANCHORS:
        i = s.find(a)
        if i >= 0:
            block = '<div class="rt-sig" id="rate" data-g="%s" hidden></div>\n' % slug
            return s[:i] + block + s[i:], "placeholder-added:" + a.split('"')[1]
    return s, "no-anchor"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    if not (ROOT / "assets" / ASSET).is_file():
        print("the script the pages point at is not in the tree: assets/%s" % ASSET)
        return 2
    counts = {}
    broken = []
    for p in pages():
        slug, _lang = slug_and_lang(p)
        s = p.read_text(encoding="utf-8")
        s, a = insert_script(s)
        s, b = insert_placeholder(s, slug)
        for k in (a, b):
            counts[k] = counts.get(k, 0) + 1
        if b == "no-anchor" or a == "no-head":
            broken.append(str(p.relative_to(ROOT)))
        if s.count('id="rate"') > 1:
            broken.append("twice: " + str(p.relative_to(ROOT)))
            continue
        if not args.check:
            p.write_text(s, encoding="utf-8")
    for k in sorted(counts):
        print("%-34s %d" % (k, counts[k]))
    print("game pages: %d" % len(pages()))
    if broken:
        print("needs a look (%d): %s" % (len(broken), ", ".join(broken[:8])))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
