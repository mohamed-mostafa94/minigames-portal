#!/usr/bin/env python3
"""Put the game's own square logo back on top of the pre-play poster.

The poster keeps what was agreed: the game's own artwork filling the frame at 130%
under the light veil. What it lost is the logo itself, so this adds it back as its own
element in the poster's stack, above the play button, contained and never cropped.

The logo file is the exact one the live page uses for that slug (read from main's copy
of the same page), so no slug gets a different mark than the one it shipped with.

Also stops the card grid from cropping the same square logo: the tile image is contained
instead of covered, so the whole mark shows with the card colour filling the rest.

Idempotent: running it twice leaves the tree unchanged.
"""
import pathlib
import re
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
MAIN = "929928ea546a8fac4d3ae55fada560b2e5effb2f"
LANGS = ("", "ar/", "fr/")

LOGO_IMG = re.compile(r'<img class="poster-logo"[^>]*>')
POSTER_OPEN = '<button class="poster"'
VEIL = '<span class="poster-veil" aria-hidden="true"></span>'
STYLE_MARK = '<style data-fx="posterlogo">'

LOGO_CSS = (
    '.poster .poster-logo{position:relative;z-index:2;flex:0 0 auto;margin:0 auto;'
    'width:clamp(46px,24%,76px);height:auto;aspect-ratio:1/1;object-fit:contain;'
    'border-radius:14px;box-shadow:0 8px 22px rgba(0,0,0,.42)}'
    '@container (max-width:420px){.poster .poster-logo{width:clamp(40px,20%,58px);border-radius:11px}}'
)

GCARD_OLD = re.compile(r'\.gcard img\{width:100%;aspect-ratio:16/10;height:auto;object-fit:cover;display:block\}')
GCARD_NEW = '.gcard img{width:100%;aspect-ratio:16/10;height:auto;object-fit:contain;background:var(--card);display:block}'
GCARD_OLD_SP = re.compile(r'\.gcard img \{ width:100%; aspect-ratio:16/10; height:auto; object-fit:cover; display:block; \}')
GCARD_NEW_SP = '.gcard img { width:100%; aspect-ratio:16/10; height:auto; object-fit:contain; background:var(--card); display:block; }'


def live_icon(rel):
    """The poster img src main ships for this page: the exact icon file live uses."""
    try:
        s = subprocess.run(["git", "show", "%s:%s" % (MAIN, rel)], cwd=str(ROOT),
                           capture_output=True, text=True, check=True).stdout
    except subprocess.CalledProcessError:
        return None
    m = re.search(r'<img class="poster-bg"[^>]*src="([^"]+)"', s)
    return m.group(1) if m else None


def fallback_icon(slug):
    best = None
    for p in (ROOT / "assets" / "icons").glob(slug + "-240*"):
        v = re.search(r'\.v(\d+)\.webp$', p.name)
        rank = int(v.group(1)) if v else 0
        if best is None or rank > best[0]:
            best = (rank, "/assets/icons/" + p.name)
    if best is None:
        for p in (ROOT / "assets" / "icons").glob(slug + "-*"):
            v = re.search(r'\.v(\d+)\.webp$', p.name)
            rank = int(v.group(1)) if v else 0
            if best is None or rank > best[0]:
                best = (rank, "/assets/icons/" + p.name)
    return best[1] if best else None


def main():
    changed = 0
    no_logo = []
    no_poster = []
    for lang in LANGS:
        for page in sorted((ROOT / "game").glob("*/index.html")):
            slug = page.parent.name
            rel = "%sgame/%s/index.html" % (lang, slug)
            target = ROOT / rel
            if not target.exists():
                continue
            s = target.read_text(encoding="utf-8")
            if POSTER_OPEN not in s:
                continue
            orig = s
            if LOGO_IMG.search(s) is None and VEIL in s:
                icon = live_icon(rel) or fallback_icon(slug)
                if icon:
                    tag = ('<img class="poster-logo" src="%s" alt="" width="240" height="240" '
                           'loading="eager" decoding="async">' % icon)
                    s = s.replace(VEIL, VEIL + tag, 1)
                else:
                    no_logo.append(rel)
            if STYLE_MARK in s and '.poster .poster-logo' not in s:
                s = s.replace('</style>', LOGO_CSS + '</style>', 1)
            bg = re.search(r'<img class="poster-bg"[^>]*src="([^"]+)"', s)
            if bg and '/assets/posters/' not in bg.group(1):
                no_poster.append(rel)
            if s != orig:
                target.write_text(s, encoding="utf-8")
                changed += 1

    cards = 0
    for p in ROOT.rglob("*.html"):
        s = p.read_text(encoding="utf-8", errors="ignore")
        n = GCARD_OLD.sub(GCARD_NEW, s)
        n = GCARD_OLD_SP.sub(GCARD_NEW_SP, n)
        if n != s:
            p.write_text(n, encoding="utf-8")
            cards += 1
    for css in (ROOT / "assets").glob("*.css"):
        s = css.read_text(encoding="utf-8", errors="ignore")
        n = GCARD_OLD.sub(GCARD_NEW, s)
        n = GCARD_OLD_SP.sub(GCARD_NEW_SP, n)
        if n != s:
            css.write_text(n, encoding="utf-8")
            cards += 1

    print("game pages changed:", changed)
    print("card pages changed:", cards)
    print("pages with no logo icon:", len(no_logo))
    for x in no_logo[:20]:
        print("  noicon", x)
    print("pages whose poster bg is not a poster (fallback):", len(no_poster))
    for x in no_poster[:30]:
        print("  fallback", x)


if __name__ == "__main__":
    main()
