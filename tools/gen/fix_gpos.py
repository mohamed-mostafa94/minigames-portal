#!/usr/bin/env python3
"""Check the six pages the old geometry pass touched. This no longer rewrites anything.

The old version forced --gpos to equal --gar, which is wrong: the two are different
facts. --gar/--garp is the embed's declared size, --gpos/--gposr is the poster's
own pixel pair, and .stage-frame renders at aspect-ratio:var(--gpos). They are
allowed to differ (snake is --gar 800/700 against --gpos 800/600, and that page is
correct). The invariant that is true is that --gpos must match the poster file.

  python3 tools/gen/fix_gpos.py        # check these slugs, exit 1 on any issue
  python3 tools/gen/audit_pages.py     # the same check over every page on the site
"""
import sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from check_page import check

SLUGS = ["spin-unlock", "erase-the-extra-part", "sands-of-anubis", "scampurr",
         "duckling-rush-io", "fruit-merge-reloaded"]

if __name__ == "__main__":
    bad = []
    for slug in SLUGS:
        for i in check(slug):
            bad.append(i)
    print("%d issues across %d slugs" % (len(bad), len(SLUGS)))
    for i in bad:
        print(" ", i)
    sys.exit(1 if bad else 0)
