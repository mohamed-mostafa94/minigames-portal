#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Say which catalogue rows are not published games. Never rewrites anything.

Main, 17 Dec 2026: catalogue.json holds 663 rows while 659 games are live. Four of the
difference are rejected or removed games that the listing correctly refuses to card, so the
catalogue describes games the site has decided not to show. The catalogue is an input to a dozen
generators, so it is not rewritten here: this prints the rows whose status is not `published`,
so the next person sees the gap instead of discovering it from a count that disagrees.

Exit code is always 0. This is a report, not a gate that can stop a push.

    python3 tools/gen/catalogue_status_gate.py
    python3 tools/gen/catalogue_status_gate.py --check   # exit 1 when rows are not published
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]


def main(argv):
    cat = json.loads((ROOT / "tools" / "gen" / "catalogue.json").read_text(encoding="utf-8"))
    games = cat["games"] if isinstance(cat, dict) else cat
    reg = json.loads((ROOT / "registry.json").read_text(encoding="utf-8"))
    rows = reg.get("games", reg) if isinstance(reg, dict) else reg
    if isinstance(rows, dict):
        rows = list(rows.values())
    status = {r["slug"]: r.get("status") for r in rows if isinstance(r, dict)}
    off = [(g["slug"], status.get(g["slug"], "no registry row")) for g in games
           if status.get(g["slug"]) != "published"]
    print("catalogue: %d rows, %d not published" % (len(games), len(off)))
    for slug, st in off:
        print("  %-40s %s" % (slug, st))
    if off and "--check" in argv:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
