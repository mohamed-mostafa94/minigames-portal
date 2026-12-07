#!/usr/bin/env python3
"""Replace the article block and poster alt on the six corrected game pages.

Source of the text: tools/content/article-fix/<slug>-*.md, one fenced html block
per language under "## EN", "## AR", "## FR". The block replaces the inside of
that page's <div class="article">. Nothing else in the page is touched.

The blocks come with bare <h2>; every article heading on the site is
<h2 class="sec">, so the class is added here to keep the page's own markup.
Idempotent: a page already carrying the block is left alone.
"""
import re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / "tools/content/article-fix"
LANGS = (("EN", "", "en"), ("AR", "ar/", "ar"), ("FR", "fr/", "fr"))
SLUGS = ("jewel-blocks", "ocean-crash", "princess-rescue-fruit-connect",
         "super-candy-jewels", "tiny-tomb", "underwater")


def blocks(md_path):
    text = md_path.read_text(encoding="utf-8")
    out = {}
    for lang in ("EN", "AR", "FR"):
        m = re.search(r"^## %s\s*$\n```html\n(.*?)\n```" % lang, text, re.M | re.S)
        if not m:
            sys.exit("no %s block in %s" % (lang, md_path.name))
        out[lang] = m.group(1).strip()
    return out


def article_span(page):
    k = page.find('<div class="article">')
    if k < 0:
        return None
    depth = 0
    for m in re.finditer(r"<div\b|</div>", page[k:]):
        depth += 1 if m.group(0) == "<div" else -1
        if depth == 0:
            return k + len('<div class="article">'), k + m.start()
    return None


def webp_dims(path):
    d = path.read_bytes()[:40]
    if d[:4] != b"RIFF" or d[8:12] != b"WEBP":
        return None
    chunk = d[12:16]
    if chunk == b"VP8X":
        w = int.from_bytes(d[24:27], "little") + 1
        h = int.from_bytes(d[27:30], "little") + 1
        return w, h
    if chunk == b"VP8 ":
        return (int.from_bytes(d[26:28], "little") & 0x3FFF,
                int.from_bytes(d[28:30], "little") & 0x3FFF)
    if chunk == b"VP8L":
        v = int.from_bytes(d[21:25], "little")
        return (v & 0x3FFF) + 1, ((v >> 14) & 0x3FFF) + 1
    return None


def main():
    check = "--check" in sys.argv
    bad = []
    for slug in SLUGS:
        md = next(SRC.glob(slug + "-*.md"), None)
        if md is None:
            sys.exit("missing source for " + slug)
        bl = blocks(md)
        for lang, prefix, _ in LANGS:
            rel = "%sgame/%s/index.html" % (prefix, slug)
            page_path = ROOT / rel
            page = page_path.read_text(encoding="utf-8")
            block = re.sub(r"<h2>", '<h2 class="sec">', bl[lang])
            # the figure must point at the poster the page already shows
            src = re.search(r'<img src="([^"]+)"', block)
            dims = re.search(r'width="(\d+)" height="(\d+)"', block)
            if not src or not dims:
                bad.append("%s: block has no figure img with dimensions" % rel)
                continue
            target = (page_path.parent / src.group(1)).resolve()
            if not target.is_file():
                bad.append("%s: figure src does not resolve: %s" % (rel, src.group(1)))
                continue
            real = webp_dims(target)
            if real and real != (int(dims.group(1)), int(dims.group(2))):
                bad.append("%s: figure says %sx%s, file is %dx%d"
                           % (rel, dims.group(1), dims.group(2), real[0], real[1]))
                continue
            poster = re.search(r'<img class="poster-bg" src="([^"]+)"', page)
            if poster and pathlib.PurePosixPath(poster.group(1)).name != pathlib.PurePosixPath(src.group(1)).name:
                bad.append("%s: figure is %s but the page poster is %s"
                           % (rel, src.group(1), poster.group(1)))
                continue
            span = article_span(page)
            if span is None:
                bad.append("%s: no <div class=\"article\">" % rel)
                continue
            start, end = span
            if page[start:end].strip() == block.strip():
                continue
            if check:
                bad.append("%s: would change" % rel)
                continue
            page_path.write_text(page[:start] + "\n" + block + "\n" + page[end:], encoding="utf-8")
    if bad:
        print("\n".join(bad))
        sys.exit(1)
    print("ok: %d pages" % (len(SLUGS) * len(LANGS)))


if __name__ == "__main__":
    main()
