"""The pre-play poster carries a large image of the game, not its icon.

The icon belongs on the cards and the listing; behind the play button the frame wants the game
itself. For each published game page, if a real in-game shot exists under /assets/shots/ whose
aspect ratio is within 6% of the frame's own ratio, the poster-bg points at that shot, sized to
the shot's real pixels, and the veil drops to a light scrim so the picture reads while the play
circle and label stay legible. Games with no such shot keep the icon.

Idempotent. Run with --only <slug> to touch one game.
"""
import json
import pathlib
import re
import sys

from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("", "ar/", "fr/")
MARK = "postershot"
CSS = ('<style data-fx="' + MARK + '">'
       '.poster-bg{object-fit:cover!important;object-position:50% 50%!important;inset:0;'
       'width:100%;height:100%;padding:0;box-sizing:border-box}'
       '.poster-veil{background:linear-gradient(180deg,rgba(9,4,26,.10),rgba(9,4,26,.35) 55%,'
       'rgba(9,4,26,.78))!important}'
       '</style>')
OLD = re.compile(r'<style data-fx="posterlogo">.*?</style>', re.S)
IMG = re.compile(r'<img class="poster-bg"[^>]*>')
FRAME = re.compile(r'w=(\d+)&h=(\d+)')
TOL = 6.0


def shot_for(slug, frame_ar):
    best = None
    for f in sorted((ROOT / "assets" / "shots").glob(slug + "-*")):
        try:
            with Image.open(f) as im:
                w, h = im.size
        except Exception:
            continue
        delta = abs(w / h - frame_ar) / frame_ar * 100
        if delta <= TOL and (best is None or delta < best[0]):
            best = (delta, f, w, h)
    return best


def main():
    only = None
    if "--only" in sys.argv:
        only = sys.argv[sys.argv.index("--only") + 1]
    swapped = kept = 0
    missed = []
    for lang in LANGS:
        for p in sorted((ROOT / lang / "game").glob("*/index.html")):
            slug = p.parent.name
            if only and slug != only:
                continue
            s = p.read_text(encoding="utf-8")
            if 'class="poster-bg"' not in s:
                continue
            m = FRAME.search(s)
            if not m:
                missed.append(slug)
                continue
            fa = int(m.group(1)) / int(m.group(2))
            hit = shot_for(slug, fa)
            if not hit:
                kept += 1
                continue
            _, f, w, h = hit
            src = "/assets/shots/" + f.name
            new = IMG.sub('<img class="poster-bg" src="%s" width="%d" height="%d" alt="" '
                          'fetchpriority="high" decoding="async">' % (src, w, h), s, count=1)
            new = OLD.sub(CSS, new, count=1)
            if 'data-fx="%s"' % MARK not in new:
                new = new.replace("</body>", CSS + "</body>", 1)
            if new != s:
                p.write_text(new, encoding="utf-8")
            swapped += 1
    print("poster shot: %d pages show the game image, %d keep the icon%s"
          % (swapped, kept, (", %d without frame dims" % len(set(missed))) if missed else ""))


if __name__ == "__main__":
    main()
