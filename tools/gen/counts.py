#!/usr/bin/env python3
"""One honest count of the games: what is published, what is held by a written decision, what was
rejected, and what is on disk but in none of those buckets.

Why this exists (Main, 19 Dec 2026 07:28): the audit reported "39 game blocks in the tree against 650
published" as if all 39 were rejected or converted games. 38 of them were held by written decisions in
noindex_hold.json - pages deliberately left live with indexing closed until Mohamed decides - so the
number looked like a defect when it was a decision. A count that mixes published, held and rejected
will keep producing that mistake, so this prints the buckets apart.

    python3 tools/gen/counts.py [--json]
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
GEN = ROOT / "tools" / "gen"


def load(p, default):
    p = pathlib.Path(p)
    return json.loads(p.read_text(encoding="utf-8")) if p.exists() else default


def main():
    reg = load(ROOT / "registry.json", {"games": []})
    hold = load(GEN / "noindex_hold.json", {})
    held = set(hold.get("held") or {}) | set(hold.get("content_holds") or {})
    status = {g["slug"]: g.get("status") for g in reg.get("games") or []}
    on_disk = sorted(p.name for p in (ROOT / "game").iterdir() if p.is_dir())

    buckets = {"published": [], "held": [], "rejected": [], "removed": [], "redirect": [],
               "available": [], "other": [], "not-in-registry": []}
    for slug in on_disk:
        st = status.get(slug)
        if slug in held:
            buckets["held"].append(slug)
        elif st in ("published", "rejected", "removed", "redirect", "available"):
            buckets[st].append(slug)
        elif st is None:
            buckets["not-in-registry"].append(slug)
        else:
            buckets["other"].append(slug)

    published_off_disk = [s for s, st in status.items() if st == "published" and s not in set(on_disk)]

    if "--json" in sys.argv:
        print(json.dumps({k: {"count": len(v), "slugs": v} for k, v in buckets.items()}
                         | {"on_disk": len(on_disk), "published_missing_page": published_off_disk},
                         ensure_ascii=False, indent=1))
        return 0

    print("game directories on disk : %d" % len(on_disk))
    for k in ("published", "held", "rejected", "removed", "redirect", "available", "other", "not-in-registry"):
        print("  %-14s: %d" % (k, len(buckets[k])))
    if published_off_disk:
        print("  published rows with no page on disk: %d %s" % (len(published_off_disk), published_off_disk[:10]))
    print("held = a written decision in tools/gen/noindex_hold.json: page live, indexing closed.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
