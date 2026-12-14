#!/usr/bin/env python3
"""Refuse a built page that repeats a sentence.

Main, 14 Dec 2026: 40 listing pages shipped the same paragraph inside every section (1,394 copies,
one sentence 36 times). Google reads that as duplicate content, so this runs as a build gate.

    python3 tools/gen/catprose_guard.py            # every built page; exit 1 on any repeat
    python3 tools/gen/catprose_guard.py --fix      # remove the repeats first, then report
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
MIN_LEN = 60


def sentences(html):
    txt = re.sub(r"<script.*?</script>|<style.*?</style>", " ", html, flags=re.S)
    txt = re.sub(r"<[^>]+>", " ", txt)
    txt = re.sub(r"\s+", " ", txt)
    return [s.strip() for s in re.split(r"(?<=[.!?])\s+", txt) if len(s.strip()) > MIN_LEN]


def main(argv):
    if "--fix" in argv:
        sys.path.insert(0, str(Path(__file__).resolve().parent))
        from dedupe_catprose import dedupe
        fixed = 0
        for p in sorted(ROOT.glob("**/index.html")):
            s = p.read_text(encoding="utf-8")
            if "b2-catprose" not in s:
                continue
            out, removed = dedupe(s)
            if removed:
                p.write_text(out, encoding="utf-8")
                fixed += removed
        print("catprose_guard: removed %d duplicate paragraph(s)" % fixed)

    bad = 0
    worst = []
    listing = []
    for p in sorted(ROOT.glob("**/index.html")):
        rel = str(p.relative_to(ROOT))
        if "/game/" in rel or rel.startswith("game/"):
            continue
        if not (rel.startswith(("category/", "tag/", "games/", "computer-games/"))
                or rel.startswith(("ar/category/", "ar/tag/", "ar/games/", "ar/computer-games/"))
                or rel.startswith(("fr/category/", "fr/tag/", "fr/games/", "fr/computer-games/"))):
            continue
        listing.append(p)
    for p in listing:
        s = p.read_text(encoding="utf-8")
        if "<p" not in s:
            continue
        sents = sentences(s)
        seen = {}
        for t in sents:
            seen[t] = seen.get(t, 0) + 1
        repeats = {t: n for t, n in seen.items() if n > 1}
        if repeats:
            bad += 1
            top = max(repeats.values())
            worst.append((top, str(p.relative_to(ROOT)), sorted(repeats)[0][:90]))
    worst.sort(reverse=True)
    for top, name, sample in worst[:10]:
        print("  %2dx  %s  |  %s" % (top, name, sample))
    print("catprose_guard: %d page(s) repeat a sentence" % bad)
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
