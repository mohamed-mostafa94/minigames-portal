#!/usr/bin/env python3
"""Rewrite the Arabic embed-panel hint into MSA, on every page that carries the old sentence.

The hint under the embed code was written in Egyptian dialect and is injected by
add_share_row.py into every Arabic game page, so one sentence repeated across the site.
This replaces it in place, idempotently, and reports how many files changed.

    python3 tools/gen/fix_embed_hint_ar.py [--check]
"""
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OLD = "الصق الكود في المكان اللي عايز اللعبة تظهر فيه. اللعبة بتشتغل من بوكس جيمز."
NEW = "الصق الكود في المكان الذي تريد أن تظهر فيه اللعبة. اللعبة تعمل من بوكس جيمز."

def main() -> int:
    check = "--check" in sys.argv
    changed = 0
    stale = 0
    for p in sorted(ROOT.glob("ar/game/*/index.html")):
        s = p.read_text(encoding="utf-8")
        if OLD not in s:
            if NEW in s:
                continue
            stale += 1
            continue
        if not check:
            p.write_text(s.replace(OLD, NEW), encoding="utf-8")
        changed += 1
    print("pages with the old hint: %d | rewritten: %d | pages with neither sentence: %d"
          % (changed, 0 if check else changed, stale))
    if check and changed:
        print("--check: nothing written")
        return 1
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
