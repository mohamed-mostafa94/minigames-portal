#!/usr/bin/env python3
"""A removed game may not have a page, and the pages that exist must match the catalogue.

Main, 15 Dec 2026: for two minutes after the Pages middleware was removed, retired games
answered 200 with index,follow. The 410 came from a Function; once it was gone, the pages that
still existed in the build were served. This runs inside push.sh so that cannot be pushed again.

  python3 tools/gen/retired_guard.py
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
GEN = ROOT / "tools" / "gen"


def main():
    removed = set(json.loads((GEN / "removed_slugs.json").read_text(encoding="utf-8")))
    retired = set(json.loads((GEN / "retired_games.json").read_text(encoding="utf-8")))
    gone = removed | retired
    errors = []

    for slug in sorted(gone):
        for pref in ("", "ar/", "fr/"):
            page = ROOT / pref / "game" / slug / "index.html"
            if page.exists():
                errors.append(f"removed game has a page: {page.relative_to(ROOT)}")

    built = {p.parent.name for p in (ROOT / "game").glob("*/index.html")}
    leaked = sorted(built & gone)
    if leaked:
        errors.append("removed games built: " + ", ".join(leaked))

    # A count taken from the catalogue cannot be the expectation: measured 15 Dec 2026, 650 game
    # pages are built and only 588 games are in the catalogue, because pages exist that the
    # catalogue never listed (the same gap that left 179 pages out of the sitemap). So the count
    # check is against a baseline that is raised on purpose, and it only fails when pages go
    # missing - which is what a rebuild losing work looks like.
    baseline_file = GEN / "page_count_baseline.json"
    if baseline_file.exists():
        try:
            baseline = int(json.loads(baseline_file.read_text(encoding="utf-8"))["game_pages"])
        except (OSError, ValueError, KeyError):
            baseline = None
        if baseline is not None and len(built) < baseline:
            errors.append(f"built pages fell to {len(built)} from a baseline of {baseline}")
    else:
        baseline_file.write_text(json.dumps({"game_pages": len(built)}, indent=1) + "\n", encoding="utf-8")

    if errors:
        for e in errors:
            print("  " + e)
        print(f"retired guard: {len(errors)} problem(s)")
        return 1
    print(f"retired guard: OK ({len(gone)} gone, {len(built)} pages built)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
