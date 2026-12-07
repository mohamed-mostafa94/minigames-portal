#!/usr/bin/env python3
"""Run check_page.py's checks over every game page on the site and summarise.

The geometry check is the one that matters most: the frame renders at
aspect-ratio:var(--gpos), so --gpos must be the poster file's own pixel aspect.
--gar is the embed's declared size and is allowed to differ (snake is --gar
800/700 against --gpos 800/600, and that page is correct).

  python3 tools/gen/audit_pages.py            # summary by issue text
  python3 tools/gen/audit_pages.py --list     # every issue, page by page
"""
import sys, pathlib, collections
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from check_page import check

ROOT = pathlib.Path(__file__).resolve().parents[2]
slugs = sorted(p.name for p in (ROOT / "game").iterdir() if (p / "index.html").exists())
issues, by_text = [], collections.Counter()
for slug in slugs:
    got = check(slug)
    issues += got
    for i in got:
        tail = i.split(": ", 1)[1] if ": " in i else i
        by_text[tail.split(" is not ")[0].split(" but ")[0][:70]] += 1
print("%d pages, %d issues" % (len(slugs), len(issues)))
for text, n in by_text.most_common():
    print("  %3d  %s" % (n, text))
if "--list" in sys.argv:
    for i in issues:
        print("   ", i)
sys.exit(1 if issues else 0)
