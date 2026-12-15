#!/usr/bin/env python3
"""Two game pages may not say the same thing.

Main, 15 Dec 2026: a duplicate-content gate before publishing. Every game page in one language is
compared with every other by its 5-word shingles, and the Jaccard overlap of the two sets is the
number. Measured on the 35 published Arabic pages (15 Dec 2026): the highest pair is 0.073
(geometry-vibes-2-online x geometry-vibes-xarrow) and the median is 0.023, so the ceiling is set
at 0.15 - twice the worst real pair - and anything above it is refused for a rewrite, not hidden.

  python3 tools/gen/dup_gate.py            # exit 1 when a pair is over the ceiling
  python3 tools/gen/dup_gate.py --all      # every page on the site, not only the new ones
"""
import itertools
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from preflight import ArticleParser  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("game", "ar/game", "fr/game")
CEILING = 0.15
K = 5


def shingles(words):
    t = [w.strip('.,،؛:!؟"()').lower() for w in words]
    t = [w for w in t if w]
    return {tuple(t[i:i + K]) for i in range(max(0, len(t) - K + 1))}


def main():
    slugs = sorted({p.parent.name for p in (ROOT / "game").glob("*/index.html")})
    named = [s for s in sys.argv[1:] if not s.startswith("--")]
    if named:
        slugs = [s for s in slugs if s in named]
    over = []
    for lang_dir in LANGS:
        docs = {}
        for s in slugs:
            f = ROOT / lang_dir / s / "index.html"
            if not f.exists():
                continue
            a = ArticleParser()
            a.feed(f.read_text(encoding="utf-8", errors="ignore"))
            a.close()
            docs[s] = shingles(a.words)
        for x, y in itertools.combinations(sorted(docs), 2):
            A, B = docs[x], docs[y]
            if not A or not B:
                continue
            j = len(A & B) / len(A | B)
            if j >= CEILING:
                over.append((j, lang_dir, x, y))
    over.sort(reverse=True)
    for j, d, x, y in over[:15]:
        print("DUP %.3f  %-8s %s x %s" % (j, d, x, y))
    print("dup gate: %d pair(s) over %.2f" % (len(over), CEILING))
    return 1 if over else 0


if __name__ == "__main__":
    sys.exit(main())
