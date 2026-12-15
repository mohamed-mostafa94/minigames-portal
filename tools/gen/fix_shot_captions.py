#!/usr/bin/env python3
"""Rewrite the figure caption that called a publisher cover a screenshot.

Every page built by build_from_block.py put the publisher's cover image in the
article figure and captioned it "<game>, a screenshot from the game". The image
is a cover, not a screenshot, so the caption claimed something untrue on every
one of those pages.

This pass rewrites the caption only, and only where the figure's own image is the
publisher cover (/assets/shots/<slug>-1-v1.webp). A page whose figure is a real
screenshot keeps its caption.

  python3 tools/gen/fix_shot_captions.py --dry     # count, write nothing
  python3 tools/gen/fix_shot_captions.py           # rewrite in place
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAGES = ["game/*/index.html", "ar/game/*/index.html", "fr/game/*/index.html"]
OLD = [(", a screenshot from the game", ", cover image from the publisher"),
       ("، لقطة من اللعبة", "، صورة الغلاف من الناشر"),
       (", une capture du jeu", ", image de couverture de l'\u00e9diteur")]
FIG = re.compile(r'(?s)<figure class="kh-shot">.*?</figure>')
COVER = re.compile(r'/assets/shots/[^"\']+-1-v1\.webp')

def main():
    dry = "--dry" in sys.argv
    changed = kept = seen = 0
    for pat in PAGES:
        for page in sorted(ROOT.glob(pat)):
            h = page.read_text(encoding="utf-8")
            out = h
            for fig in FIG.findall(h):
                seen += 1
                if not COVER.search(fig):
                    continue                      # a real screenshot keeps its words
                new = fig
                for a, b in OLD:
                    new = new.replace(a, b)
                if new != fig:
                    out = out.replace(fig, new)
                    changed += 1
                else:
                    kept += 1
            if out != h and not dry:
                page.write_text(out, encoding="utf-8")
    print("figures seen: %d | captions rewritten: %d | left alone: %d" % (seen, changed, kept))

if __name__ == "__main__":
    main()
