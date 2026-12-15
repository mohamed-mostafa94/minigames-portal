#!/usr/bin/env python3
"""A poster may not go out with its own title running into the image's first row.

Measured on the live site on 15 Dec 2026: 16 of 543 play-button backgrounds had the game's title
cut at the top edge. The check belongs before the publish, not only in the next morning's audit.

The measurement (R12): the first row of the image, columns whose horizontal gradient exceeds 55.
Five or more such columns means text or hard art sits on row 0 and the container's top edge cuts it.

This reads the poster the LOCAL page points at, not the live one: a gate that ran before the push
would otherwise always measure yesterday's file.

  python3 tools/gen/poster_gate.py <slug> [<slug> ...]
  python3 tools/gen/poster_gate.py --changed     # the game pages this push touches
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
THRESHOLD = 5
LANGS = ("", "ar/", "fr/")


def changed_slugs():
    import subprocess
    out = subprocess.run(["git", "diff", "--name-only", "origin/main...HEAD"], cwd=str(ROOT),
                         capture_output=True, text=True).stdout
    slugs = set()
    for line in out.splitlines():
        m = re.match(r"(?:ar/|fr/)?game/([^/]+)/", line.strip())
        if m:
            slugs.add(m.group(1))
    return sorted(slugs)


def poster_path(slug):
    for lang in LANGS:
        page = ROOT / lang / "game" / slug / "index.html"
        if not page.exists():
            continue
        m = re.search(r'<img class="poster-bg" src="([^"]+)"',
                      page.read_text(encoding="utf-8"))
        if not m:
            continue
        src = m.group(1)
        if src.startswith("http"):
            return None                       # a remote poster cannot be checked before the push
        p = (ROOT / src.lstrip("/")) if src.startswith("/") else (page.parent / src).resolve()
        return p if p.exists() else None
    return None


def score(p):
    import numpy as np
    from PIL import Image
    a = np.asarray(Image.open(p).convert("L"), dtype=np.int16)
    return int((np.abs(np.diff(a, axis=1))[0] > 55).sum())


def main():
    args = sys.argv[1:]
    slugs = changed_slugs() if args[:1] == ["--changed"] else args
    if not slugs:
        print("poster-gate: no game page in this push")
        return 0
    bad = 0
    for slug in slugs:
        p = poster_path(slug)
        if p is None:
            print("SKIP  %-42s no local poster-bg" % slug)
            continue
        try:
            n = score(p)
        except Exception as e:
            print("FLAG  %-42s could not read: %s" % (slug, str(e)[:50]))
            bad += 1
            continue
        verdict = "FLAG" if n >= THRESHOLD else "PASS"
        print("%s  %-42s top0=%3d  %s" % (verdict, slug, n, p.relative_to(ROOT)))
        bad += verdict == "FLAG"
    print("poster-gate: %d of %d flagged" % (bad, len(slugs)))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
