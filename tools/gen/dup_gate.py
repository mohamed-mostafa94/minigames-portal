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
import re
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


def changed_slugs():
    """The pages this push touches, so an unrelated commit is not blocked by an old pair."""
    import subprocess
    out = subprocess.run(["git", "diff", "--name-only", "origin/main...HEAD"], cwd=str(ROOT),
                         capture_output=True, text=True).stdout
    slugs = set()
    for line in out.splitlines():
        m = re.match(r"(?:ar/|fr/)?game/([^/]+)/index\.html$", line)
        if m:
            slugs.add(m.group(1))
    return slugs


def main():
    import exclusions
    slugs = sorted({p.parent.name for p in (ROOT / "game").glob("*/index.html")})
    # a page being taken out of the index is not a page being published
    slugs = [s for s in slugs if not exclusions.blocked(s)[0]]
    if "--changed" in sys.argv:
        touched = changed_slugs()
        if not touched:
            print("dup gate: no game page changed")
            return 0
        slugs = [s for s in slugs if s in touched]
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
    # a sentence of six words or more, identical on two pages, is a failure in its own right
    import collections
    owners = collections.defaultdict(set)
    for lang_dir in LANGS:
        for s in slugs:
            f = ROOT / lang_dir / s / "index.html"
            if not f.exists():
                continue
            a = ArticleParser()
            a.feed(f.read_text(encoding="utf-8", errors="ignore"))
            a.close()
            txt = " ".join(a.words)
            for part in re.split(r"(?<=[.!؟])\s+", txt):
                part = re.sub(r"\s+", " ", part.strip().lower())
                if len(part.split()) >= 6:
                    owners[part].add((lang_dir, s))
    shared = {k: v for k, v in owners.items() if len({s for _, s in v}) > 1}
    for k, v in sorted(shared.items(), key=lambda kv: -len(kv[1]))[:15]:
        print("SENT %-8s %s -> %s" % (len(v), k[:70], sorted({s for _, s in v})[:6]))
    for k, v in shared.items():
        over.append((1.0, "sentence", k[:60], str(sorted({s for _, s in v})[:5])))

    over.sort(reverse=True)
    for j, d, x, y in over[:15]:
        print("DUP %.3f  %-8s %s x %s" % (j, d, x, y))
    print("dup gate: %d pair(s) over %.2f" % (len(over), CEILING))
    return 1 if over else 0


if __name__ == "__main__":
    sys.exit(main())
