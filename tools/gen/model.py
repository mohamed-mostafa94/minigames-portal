#!/usr/bin/env python3
"""A game page is a shared skeleton plus named fields.

The old build read its pages out of a content commit that no longer exists, so a rebuild
replaced the tree with a four-day-old shape. This reads the pages in the tree and proves
they can be produced from a skeleton plus a row of named fields.

Every field is named for what it is: TITLE, DESC, CANONICAL, HREFLANG, the Open Graph and
Twitter tags, the build tags, the shelf chip, the stage title, the frame, the poster, the
controls line, the H1, the lede, the article copy, the how-to-play block, the FAQ, the
structured data. A page splits into a template (the skeleton, with each field's text
replaced by @@NAME@@) and a row (the field texts). Rendering the template with the row must
give the page back byte for byte.

The proof is not that one page round-trips through its own row: that is copying. The proof
is that a template built from one page renders ANOTHER page, using only that other page's
row, byte for byte. So the number that matters is how many pages share one template.

    python3 tools/gen/model.py --split game/2048/index.html      # print slots and sizes
    python3 tools/gen/model.py --share game/2048/index.html ...  # how many share one skeleton
"""
import re
import sys

# (name, regex). Order matters only in that a field is cut out before anything inside it.
SLOTS = [
    ("BUILD", r'<meta name="build" content="[^"]*">'),
    ("DEPLOY", r'<meta name="deploy-commit" content="[^"]*">'),
    ("PRELOAD_IMAGE", r'<link rel="preload" as="image" href="[^"]*"[^>]*>'),
    # The line that starts the game: our own engine games preload the wasm, the GamePix games
    # preconnect to the player instead. Same slot, different platform.
    ("PLATFORM", r'<link rel="(?:preload|preconnect|dns-prefetch)"[^>]*>(?:\s*<link rel="(?:preload|preconnect|dns-prefetch)"[^>]*>)*'),
    # The stage's aspect comes from the poster, so it is one line of CSS per game.
    ("ASPECT", r'\.stage-frame\{aspect-ratio:var\(--gar,[^)]*\)\}'),
    ("ASPECT_WIDE", r'width:min\(100%,calc\(min\(84vh,1000px\) \* [0-9.]+\)\)'),
    ("ASPECT2", r'aspect-ratio:var\(--gar,[^)]*\)'),
    ("ASPECT3", r'aspect-ratio:var\(--gar,[^)]*\)'),
    ("ASPECT4", r'aspect-ratio:var\(--gar,[^)]*\)'),
    ("VIEWPORT", r'<meta name="viewport" content="[^"]*">'),
    # The two head shapes in the tree: the older pages write lang before dir on one line, the
    # newer ones put a blank line after the doctype and write dir first.
    ("HEAD", r'<!DOCTYPE html>\s*<html[^>]*>'),
    ("THEME_COLOR", r'<meta name="theme-color" content="[^"]*">'),
    ("TITLE", r"<title>.*?</title>"),
    ("DESC", r'<meta name="description" content=".*?">'),
    ("CANONICAL", r'<link rel="canonical" href="[^"]*">'),
    ("HREFLANG", r'<link rel="alternate" hreflang="[^"]*" href="[^"]*">\s*'
                 r'<link rel="alternate" hreflang="[^"]*" href="[^"]*">\s*'
                 r'<link rel="alternate" hreflang="[^"]*" href="[^"]*">\s*'
                 r'<link rel="alternate" hreflang="[^"]*" href="[^"]*">'),
    ("OG_TITLE", r'<meta property="og:title" content=".*?">'),
    ("OG_DESC", r'<meta property="og:description" content=".*?">'),
    ("OG_URL", r'<meta property="og:url" content="[^"]*">'),
    ("OG_IMAGE", r'<meta property="og:image" content="[^"]*">'),
    ("OG_IMAGE_ALT", r'<meta property="og:image:alt" content=".*?">'),
    ("TW_TITLE", r'<meta name="twitter:title" content=".*?">'),
    ("TW_DESC", r'<meta name="twitter:description" content=".*?">'),
    ("TW_IMAGE", r'<meta name="twitter:image" content="[^"]*">'),
    ("TW_IMAGE_ALT", r'<meta name="twitter:image:alt" content=".*?">'),
    ("CHIP", r'<span class="chip">[^<]*</span>'),
    ("STAGE_TITLE", r'<h2 class="stage-title">.*?</h2>'),
    ("FRAME", r"<iframe id=\"gameFrame\"[^>]*></iframe>"),
    ("POSTER", r'<button class="poster"[^>]*>.*?</button>'),
    ("CUE", r'<p class="up-cue"[^>]*>.*?</p>'),
    ("CTRL", r'<div class="ctrl">.*?</div>'),
    ("H1", r"<h1[^>]*>.*?</h1>"),
    ("LEDE", r'<p class="lede">.*?</p>'),
    ("JSONLD", r'<script type="application/ld\+json">.*?</script>'),
]

# The three regions of prose. Each is one field because it is written per game, not shared.
REGIONS = [
    ("COPY", r'<h2 class="sec">.*?(?=<h2 class="sec">How to play</h2>)'),
    ("HOWTO", r'<h2 class="sec">How to play</h2>.*?(?=<h2 class="sec">Frequently asked)'),
    ("FAQ", r'<h2 class="sec">Frequently asked questions</h2>.*?(?=<footer class="foot">)'),
]


def split(page):
    """Page -> (template, row). A field that is not on the page is simply absent."""
    tpl = page
    row = {}
    for name, pat in SLOTS + REGIONS:
        m = re.search(pat, tpl, re.S)
        if not m:
            continue
        row[name] = m.group(0)
        tpl = tpl[:m.start()] + "@@%s@@" % name + tpl[m.end():]
    return tpl, row


def render(tpl, row):
    out = tpl
    for k, v in row.items():
        out = out.replace("@@%s@@" % k, v)
    return out


def main(argv):
    args = [a for a in argv[1:] if a.endswith(".html")]
    mode = argv[1] if len(argv) > 1 else ""
    if mode == "--split":
        page = open(args[0], encoding="utf-8").read()
        tpl, row = split(page)
        print("page %d bytes" % len(page))
        print("skeleton %d bytes, %d fields, variable %d bytes (%.0f%% of the page is skeleton)"
              % (len(tpl), len(row), len(page) - len(tpl), 100.0 * len(tpl) / len(page)))
        for k, v in sorted(row.items(), key=lambda kv: -len(kv[1])):
            print("  %-14s %6d bytes" % (k, len(v)))
        print("round trip:", render(tpl, row) == page)
        return 0
    if mode == "--share":
        first = None
        ok = 0
        for p in args:
            page = open(p, encoding="utf-8").read()
            tpl, row = split(page)
            if first is None:
                first = tpl
                print("template from %s: %d bytes, %d fields" % (p, len(tpl), len(row)))
            if tpl == first:
                ok += 1
            else:
                d = next((i for i in range(min(len(tpl), len(first))) if tpl[i] != first[i]), None)
                print("  differs:", p, "at byte", d)
        print("share one skeleton: %d / %d" % (ok, len(args)))
        return 0
    print(__doc__)
    return 2


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
