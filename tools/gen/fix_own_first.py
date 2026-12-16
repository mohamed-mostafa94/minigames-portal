#!/usr/bin/env python3
"""Our own games lead every list built from the catalogue.

The catalogue is refreshed from the publisher feed, which knows nothing about our own games and
would put them wherever the feed happens to place them. This keeps them at the front in Mohamed's
order: Stronghold Saladin, then Alnaji (Zombie War 2026), then Arrow Maze, then everything else in
the order it arrived.
"""
import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
P = ROOT / "tools" / "gen" / "catalogue.json"
# Main, 16 Dec 2026 10:11: Mohamed's order is Saladin first, then Zombie War (alnaji), then
# Arrow Maze (arrowmiz) - "ارو ميز وزومبي وير دي العبنا رجعها تاني بعد صلاح الدين". The old
# LEAD put alnaji/arrowmiz at the very front, so any catalogue rebuild would have reversed it.
LEAD = ["stronghold-saladin-online", "alnaji", "arrowmiz"]
cat = json.loads(P.read_text(encoding="utf-8"))
rows = cat if isinstance(cat, list) else cat["games"]
front = [r for slug in LEAD for r in rows if r["slug"] == slug]
rest = [r for r in rows if r["slug"] not in LEAD]
if [r["slug"] for r in rows[:len(front)]] != [r["slug"] for r in front]:
    new = front + rest
    if isinstance(cat, list):
        cat = new
    else:
        cat["games"] = new
    P.write_text(json.dumps(cat, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print("fix_own_first: our games moved to the front (%s)" % ", ".join(r["slug"] for r in front))
else:
    print("fix_own_first: already first (%s)" % ", ".join(r["slug"] for r in front))
