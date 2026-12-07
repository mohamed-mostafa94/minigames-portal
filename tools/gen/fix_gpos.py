#!/usr/bin/env python3
"""Make --gpos/--gposr agree with --gar/--garp on the six newest games.

The stage sizes itself from --gpos, so a --gpos pair turned against --gar makes
the frame portrait for a landscape poster (or the reverse) and crops it badly.
--gpos must be the same pair as --gar, and --gposr its w/h decimal (--garp).

  python3 tools/gen/fix_gpos.py          # rewrite the 18 pages
  python3 tools/gen/fix_gpos.py check    # refuse if any page still disagrees
"""
import re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
SLUGS = ["spin-unlock", "erase-the-extra-part", "sands-of-anubis", "scampurr",
         "duckling-rush-io", "fruit-merge-reloaded"]
LANGS = ["game", "ar/game", "fr/game"]
G = "--"
PAT = {"gar": re.compile(G + r"gar:([0-9]+/[0-9]+)"),
       "garp": re.compile(G + r"garp:([0-9.]+)"),
       "gpos": re.compile(G + r"gpos:([0-9]+/[0-9]+)"),
       "gposr": re.compile(G + r"gposr:([0-9.]+)")}

def one(s, key, where):
    m = PAT[key].findall(s)
    if len(m) != 1:
        raise SystemExit("%s: %s%s appears %d times, refusing" % (where, G, key, len(m)))
    return m[0]

def fix(path):
    s = path.read_text(encoding="utf-8")
    gar, garp, gpos, gposr = (one(s, k, path) for k in ("gar", "garp", "gpos", "gposr"))
    if gpos == gar and gposr == garp:
        return None
    s = PAT["gpos"].sub(lambda m: G + "gpos:" + gar, s, count=1)
    s = PAT["gposr"].sub(lambda m: G + "gposr:" + garp, s, count=1)
    path.write_text(s, encoding="utf-8")
    return (gpos, gar, gposr, garp)

def agrees(path):
    s = path.read_text(encoding="utf-8")
    return one(s, "gar", path) == one(s, "gpos", path) and one(s, "garp", path) == one(s, "gposr", path)

if __name__ == "__main__":
    files = [ROOT / l / s / "index.html" for s in SLUGS for l in LANGS]
    if sys.argv[1:2] == ["check"]:
        bad = [p for p in files if p.exists() and not agrees(p)]
        print("checked %d pages, %d still disagree" % (len(files), len(bad)))
        for p in bad:
            print("  RED", p.relative_to(ROOT))
        sys.exit(1 if bad else 0)
    for p in files:
        if not p.exists():
            print("MISSING", p.relative_to(ROOT)); continue
        r = fix(p)
        print(("fixed %-50s gpos %s -> %s, gposr %s -> %s" % ((p.relative_to(ROOT),) + r)) if r
              else "ok    %s" % p.relative_to(ROOT))
