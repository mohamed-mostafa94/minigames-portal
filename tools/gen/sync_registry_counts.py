#!/usr/bin/env python3
"""registry.json's counts block is derived from the games list, never typed.

The block said published: 502 while 507 games were live, because the number was written by hand and
the five published today never reached it. A stale count is not a cosmetic bug: "how many games do
we have" is asked every day, and anyone reading the registry builds on it.

    python3 tools/gen/sync_registry_counts.py           # rewrite the block
    python3 tools/gen/sync_registry_counts.py --check   # exit 1 when it disagrees, change nothing

Statuses come from the games themselves, so a status nobody uses any more disappears instead of
sitting at a number from months ago.
"""
import argparse
import json
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
REG = ROOT / "registry.json"


def derived(games):
    counts = Counter((g.get("status") or "unknown") for g in games)
    return dict(sorted(counts.items()))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    data = json.loads(REG.read_text(encoding="utf-8"))
    games = data.get("games") or []
    want = derived(games)
    have = data.get("counts") or {}
    if have == want:
        print("registry counts: %s (matches %d games)" % (want, len(games)))
        return 0
    if args.check:
        print("registry counts: STALE")
        print("  recorded: %s" % json.dumps(have, sort_keys=True, ensure_ascii=False))
        print("  actual:   %s" % json.dumps(want, sort_keys=True, ensure_ascii=False))
        print("  fix: python3 tools/gen/sync_registry_counts.py")
        return 1
    data["counts"] = want
    REG.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("registry counts: %s -> %s" % (json.dumps(have, sort_keys=True), json.dumps(want, sort_keys=True)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
