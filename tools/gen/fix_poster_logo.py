"""The pre-play poster shows the game's own icon, not a screenshot of it.

The poster used to be a frame from inside the game behind a scrim, so a page showed a screenshot
where the game's logo should be. The poster now carries the game's own icon, centred on the dark
surface the button already has, with the play circle and label over it. A game with no icon of
its own keeps the screenshot, because a blank poster is worse than a picture of the game.

Idempotent.
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("", "ar/", "fr/")
CSS = ('<style data-fx="posterlogo">'
       '.poster-bg{object-fit:contain!important;object-position:50% 50%!important;'
       'inset:0;width:100%;height:100%;padding:6% 8%;box-sizing:border-box}'
       '.poster-veil{background:none!important}'
       '</style>')
MARK = '<style data-fx="posterlogo">'
IMG = re.compile(r'<img class="poster-bg"[^>]*>')


def icons():
    """slug -> the 240px icon the grid shows: the newest version that exists on disk."""
    out = {}
    best = {}
    for f in (ROOT / "assets" / "icons").glob("*-240*.webp"):
        m = re.match(r"(.+)-240(?:\.v(\d+))?\.webp$", f.name)
        if not m:
            continue
        slug, ver = m.group(1), int(m.group(2) or 0)
        if slug not in best or ver > best[slug]:
            best[slug] = ver
            out[slug] = "/assets/icons/" + f.name
    return out


def main():
    ic = icons()
    swapped = kept = 0
    for lang in LANGS:
        for p in sorted((ROOT / lang / "game").glob("*/index.html")):
            slug = p.parent.name
            s = p.read_text(encoding="utf-8")
            if 'class="poster-bg"' not in s:
                continue
            new = s
            if slug in ic:
                src = ic[slug]
                new = IMG.sub('<img class="poster-bg" src="%s" width="240" height="240" alt="" '
                              'fetchpriority="high" decoding="async">' % src, s, count=1)
                swapped += 1
            else:
                kept += 1
            i = new.find(MARK)
            if i >= 0:
                j = new.find("</style>", i) + len("</style>")
                new = new[:i] + CSS + new[j:]
            else:
                new = new.replace("</body>", CSS + "</body>", 1)
            if new != s:
                p.write_text(new, encoding="utf-8")
    print("poster logo: %d pages show the game icon, %d keep the screenshot" % (swapped, kept))


if __name__ == "__main__":
    main()
