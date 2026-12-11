"""The stage frame takes the shape of what is actually in it.

The poster art on a game page is 1600x1200 (4:3), while the game itself is often
portrait (ALNAJI is 800x1150). A frame built from the game's ratio therefore showed
the poster letterboxed inside it: a third of the frame empty above and a third below,
and the same on the sides for a landscape game.

This writes --posr (the poster's real width/height, read from the file) onto the stage,
so the CSS can give the frame the poster's shape before play and the game's shape while
playing. Pages with no poster image are left alone and keep --gar.

Idempotent: an existing --posr is replaced, not appended.
"""
import glob
import os
import re

from PIL import Image

ROOT = "/downloads/mp"

POSTER = re.compile(r'<img class="poster-bg"([^>]*)>')
SRC = re.compile(r'src="([^"]+)"')
STAGE = re.compile(r'(<div class="stage[^"]*"[^>]*?)style="([^"]*)"')
POSR = re.compile(r'--posr:[^;"]*;?')


def poster_ratio(page_path, html):
    m = POSTER.search(html)
    if not m:
        return None
    s = SRC.search(m.group(1))
    if not s:
        return None
    src = s.group(1).split("?")[0]
    if src.startswith("data:") or "://" in src:
        return None
    if src.startswith("/"):
        path = os.path.join(ROOT, src.lstrip("/"))
    else:
        path = os.path.normpath(os.path.join(os.path.dirname(page_path), src))
    if not os.path.exists(path):
        return None
    try:
        w, h = Image.open(path).size
    except Exception:
        return None
    if not w or not h:
        return None
    return "%d/%d" % (w, h)


def main():
    done = skipped = 0
    for f in sorted(glob.glob(os.path.join(ROOT, "**", "index.html"), recursive=True)):
        rel = os.path.relpath(f, ROOT).split(os.sep)
        if rel[0] == "dist" or "game" not in rel[:-1]:
            continue
        html = open(f, encoding="utf-8", errors="replace").read()
        r = poster_ratio(f, html)
        if not r:
            skipped += 1
            continue
        m = STAGE.search(html)
        if not m:
            skipped += 1
            continue
        style = POSR.sub("", m.group(2))
        new = m.group(1) + 'style="--posr:%s;%s"' % (r, style)
        out = html[:m.start()] + new + html[m.end():]
        if out != html:
            open(f, "w", encoding="utf-8").write(out)
            done += 1
    print("poster ratio: %d pages measured, %d without a poster" % (done, skipped))


if __name__ == "__main__":
    main()
