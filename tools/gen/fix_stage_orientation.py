#!/usr/bin/env python3
"""The stage's orientation and poster come from the game, not from the shell.

Main, 16 Dec 2026: Light Heist Laser Lab is a 960x600 landscape game and its page carried
data-por="1" with --pr:0.56250, both inherited from the page it was built on. The portrait card
is 88vh tall with a blurred poster behind it, so a landscape game got a tall empty card with a
blurred bar running down the page. The same page also pointed --pb at another game's poster.

Both are read from build_gm.SPECS for that slug:

    data-por   present only when the game is taller than it is wide
    --pr       width/height of the game
    --pb       that game's own poster

    python3 tools/gen/fix_stage_orientation.py            # every page with a spec
    python3 tools/gen/fix_stage_orientation.py --slug x
    python3 tools/gen/fix_stage_orientation.py --check     # exit 1 when a page is wrong
"""
import argparse
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools" / "gen"))
import build_gm  # noqa: E402

SPECS = build_gm.SPECS
LANGS = (("game", "en"), ("ar/game", "ar"), ("fr/game", "fr"))
PLAY = re.compile(r'<div class="b2-play"([^>]*)>')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--slug", default="")
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()

    changed, wrong, skipped = 0, [], 0
    for base, lang in LANGS:
        d = ROOT / base
        if not d.is_dir():
            continue
        for p in sorted(d.glob("*/index.html")):
            slug = p.parent.name
            if a.slug and slug != a.slug:
                continue
            spec = SPECS.get(slug)
            if not spec or not spec.get("w") or not spec.get("h"):
                skipped += 1
                continue
            w, h = int(spec["w"]), int(spec["h"])
            page = p.read_text(encoding="utf-8")
            m = PLAY.search(page)
            if not m:
                continue
            attrs = m.group(1)
            poster = "/assets/posters/%s-l.webp" % slug
            want_por = h > w
            pr = "%.5f" % (w / h)
            new = ' data-por="1"' if want_por else ""
            new += ' style="--pr:%s;--pb:url(\'%s\')"' % (pr, poster)
            have_por = 'data-por="1"' in attrs
            have_pr = ("--pr:%s" % pr) in attrs
            have_pb = poster in attrs
            if have_por == want_por and have_pr and have_pb:
                continue
            rel = str(p.relative_to(ROOT))
            if a.check:
                wrong.append(rel)
                continue
            page = page[:m.start()] + '<div class="b2-play"' + new + '>' + page[m.end():]
            p.write_text(page, encoding="utf-8")
            changed += 1

    print("fix_stage_orientation: %d page(s) corrected, %d wrong, %d skipped (no spec)"
          % (changed, len(wrong), skipped))
    for x in wrong[:20]:
        print("  " + x)
    if a.check and wrong:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
