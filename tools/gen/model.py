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
    ("CHIP", r'<span class="chip">[^<]*</span>'),    ("STAGE_TITLE", r'<h2 class="stage-title">.*?</h2>'),
    ("FRAME", r"<iframe id=\"gameFrame\"[^>]*></iframe>"),
    ("POSTER", r'<button class="poster"[^>]*>.*?</button>'),
    ("CUE", r'<p class="up-cue"[^>]*>.*?</p>'),
    ("CTRL", r'<div class="ctrl">.*?</div>'),
    ("H1", r"<h1[^>]*>.*?</h1>"),
    ("LEDE", r'<p class="lede">.*?</p>'),
    ("JSONLD", r'<script type="application/ld\+json">.*?</script>'),
]

# The three regions of prose. Each is one field because it is written per game, not shared.
REGIONS = []

# The prose: everything from the first heading or article block down to the footer. One field,
# because the tree writes it three ways (h2.sec sections, one compact .article block, and a
# mixture) and a field per shape would leave a page's prose sitting in a skeleton that the
# canonical shell then throws away.
PROSE_START = re.compile(r'<h1[^>]*>|<h2 class="sec"|<div class="article"')
PROSE_END = '<footer class="foot">'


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
    end = tpl.find(PROSE_END)
    if end > 0:
        start = None
        for m in PROSE_START.finditer(tpl[:end]):
            start = m.start()
            break
        if start is not None:
            row["PROSE"] = tpl[start:end]
            tpl = tpl[:start] + "@@PROSE@@" + tpl[end:]
    # The stage: the shelf chip, the title, the frame, the poster and its labels, the controls
    # line. Every page writes it its own way (the poster labels and the platform facts differ
    # per game), so it is one field and it is the page's own, not shell.
    stage_at = tpl.find('<div class="stage-bar">')
    if stage_at >= 0:
        stop = tpl.find("@@PROSE@@", stage_at)
        if stop < 0:
            stop = tpl.find(PROSE_END, stage_at)
        if stop > stage_at:
            row["STAGE"] = tpl[stage_at:stop]
            tpl = tpl[:stage_at] + "@@STAGE@@" + tpl[stop:]
    return tpl, row


def render(tpl, row):
    """Fill the template. Runs more than once because a field's text can itself hold a
    placeholder captured earlier (the stage contains the cue), so one pass can leave a
    literal @@NAME@@ behind."""
    out = tpl
    for _ in range(4):
        before = out
        for k, v in row.items():
            out = out.replace("@@%s@@" % k, v)
        if out == before:
            break
    return out


# Fields that describe the page's own content, which must survive any unification byte for
# byte. Everything not listed here is shell and may be taken from the canonical template.
CONTENT = (
    "TITLE", "DESC", "CANONICAL", "HREFLANG", "OG_TITLE", "OG_DESC", "OG_URL", "OG_IMAGE",
    "OG_IMAGE_ALT", "TW_TITLE", "TW_DESC", "TW_IMAGE", "TW_IMAGE_ALT", "CHIP", "STAGE_TITLE",
    "FRAME", "POSTER", "CUE", "CTRL", "H1", "LEDE", "JSONLD", "PROSE", "STAGE",
    "ASPECT", "ASPECT2", "ASPECT3", "ASPECT4", "ASPECT_WIDE", "PLATFORM",
)


TAG = re.compile(r"<[^>]+>")
WS = re.compile(r"\s+")
NON_TEXT = re.compile(r"<(script|style|svg)\b.*?</\1>", re.S | re.I)
COMMENT = re.compile(r"<!--.*?-->", re.S)


def visible(s):
    """The words a reader sees. Styles, scripts and comments are not words."""
    s = NON_TEXT.sub(" ", s)
    s = COMMENT.sub(" ", s)
    s = s.replace("&nbsp;", " ").replace("&amp;", "&")
    return WS.sub(" ", TAG.sub(" ", s)).strip()


def unify(canonical_tpl, page):
    """Rebuild a page on the canonical shell, keeping its own content fields verbatim.

    Returns (out, keep, lost). `lost` is the number of words of the page's own visible text
    that the rebuilt page does not have. A page with lost text is a page whose prose lives
    somewhere this model does not name yet: rebuilding it on the canonical shell would throw
    that prose away, so the caller must refuse it rather than ship it.
    """
    _tpl, row = split(page)
    keep = {k: v for k, v in row.items() if k in CONTENT}
    out = render(canonical_tpl, keep)
    before = visible(page).split()
    after = set(visible(out).split())
    lost = sum(1 for w in before if w not in after)
    return out, keep, row, lost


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
    if mode == "--unify":
        canon = open(args[0], encoding="utf-8").read()
        ctpl, _ = split(canon)
        for p in args[1:]:
            page = open(p, encoding="utf-8").read()
            out, keep, row, lost = unify(ctpl, page)
            have = [k for k in CONTENT if k in row]
            same = all(row.get(k) == keep.get(k) for k in have)
            print("%-44s %7d -> %7d  fields %d  fields kept: %-5s  words lost: %d  %s"
                  % (p, len(page), len(out), len(have), same, lost,
                     "SAFE" if lost == 0 and same else "REFUSED"))
        return 0
    print(__doc__)
    return 2


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
