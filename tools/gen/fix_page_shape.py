#!/usr/bin/env python3
"""Three page-level fixes the owner asked for, applied to every page the build writes.

1. The game's own art as a fixed page backdrop. `.b2-pagebg` painted the game's artwork behind the
   whole document at half opacity, so body copy sat on a photograph and read badly. The art stays
   where it belongs, in the hero and the poster; nothing sits behind the article any more.
2. A figure's caption that is just the image's alt text, printed again for the visitor to read. The
   alt attribute is the only place that text belongs.
3. A portrait game in a landscape stage. The stage defaults to 4:3; a game whose own art is taller
   than it is wide gets a stage with its own ratio, so it is not letterboxed sideways.

    python3 tools/gen/fix_page_shape.py [--check]
"""
import re
import pathlib
import sys
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
CHECK = "--check" in sys.argv
PAGES = sorted(p for p in ROOT.glob("*/index.html"))
PAGES += sorted(p for p in ROOT.glob("*/*/index.html"))
PAGES += sorted(p for p in ROOT.glob("*/*/*/index.html"))
PAGES = [p for p in PAGES if "assets" not in p.parts]

BG_RULE = re.compile(r"\.b2-pagebg\{[^}]*\}", re.S)
BG_IMG = re.compile(r'<img class="b2-pagebg"[^>]*>', re.S)
CAP = re.compile(r"(<figure>(?:(?!</figure>).)*?</figure>)", re.S)


def stage_ratio(slug):
    """The poster's own shape, which is the only true reference for the game's orientation."""
    for name in ("%s-1-v1.webp", "%s-1.webp"):
        p = ROOT / "assets" / "shots" / (name % slug)
        if p.exists():
            try:
                w, h = Image.open(p).size
            except Exception:
                return None
            if h > w:
                return "%d/%d" % (w, h)
            return None
    return None


def main():
    bg_css = bg_img = caps = ratios = 0
    for p in PAGES:
        s = p.read_text(encoding="utf-8", errors="ignore")
        orig = s
        s, n = BG_RULE.subn("", s)
        bg_css += n
        s, n = BG_IMG.subn("", s)
        bg_img += n
        for fig in CAP.findall(s):
            m = re.search(r'<img[^>]*alt="([^"]*)"[^>]*>', fig, re.S)
            c = re.search(r"<figcaption>(.*?)</figcaption>", fig, re.S)
            if not (m and c):
                continue
            alt = m.group(1).strip()
            cap = re.sub(r"<[^>]+>", "", c.group(1)).strip().rstrip(".")
            if alt and alt == cap:
                s = s.replace(fig, re.sub(r"<figcaption>.*?</figcaption>", "", fig, flags=re.S))
                caps += 1
        if p.parent.parent.name == "game" or (p.parts[-3:-1] and p.parts[-3] == "game"):
            slug = p.parent.name
            r = stage_ratio(slug)
            if r and "--gar:800/600" in s:
                s = s.replace("--gar:800/600", "--gar:%s" % r)
                ratios += 1
        if s != orig and not CHECK:
            p.write_text(s, encoding="utf-8")
    print("fix_page_shape: backdrop rules %d, backdrop images %d, alt-as-caption %d, stage ratios %d"
          % (bg_css, bg_img, caps, ratios))


if __name__ == "__main__":
    main()
