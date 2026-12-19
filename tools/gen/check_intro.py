#!/usr/bin/env python3
"""check_intro.py - every game page must open with a sentence that introduces the game.

Main, 19 Dec: 640 of 2067 pages carry no intro (229 en, 205 ar, 206 fr). A page with no opening line
is a page that never says what the game is, and it is the line a search result shows. The build must
refuse to produce one - but the check cannot go live while 640 pages still lack it, or it stops the
whole site from building.

So it has two modes, and the difference is one flag:

  python3 tools/gen/check_intro.py             report: print the count, exit 0 (default today)
  python3 tools/gen/check_intro.py --enforce   refuse: exit 1 and name the pages

Flip the call in build_and_check.sh to --enforce once the last page has its intro.

Exit codes: 0 pass (or report mode) - 1 pages without an intro (enforce) - 2 could not verify.
"""
import argparse
import pathlib
import re
import subprocess
import sys

LEDE = re.compile(r'<p class="b2-glede"[^>]*>(.*?)</p>', re.S)
SKIP = ("dist/", "tools/", "node_modules/", "tmpcopy/", "v3/", "assets/")


def pages():
    out = subprocess.run(["git", "ls-files", "*game/*/index.html"], capture_output=True, text=True)
    if out.returncode != 0:
        return None
    # game pages only: game/<slug>/, ar/game/<slug>/, fr/game/<slug>/. Not /computer-games/ (a listing)
    # and not /embed/<slug>/ (an embed shell).
    keep = []
    for p in out.stdout.splitlines():
        if not p or p.startswith(SKIP):
            continue
        parts = p.split("/")
        if len(parts) == 3 and parts[0] == "game":
            keep.append(p)
        elif len(parts) == 4 and parts[0] in ("ar", "fr") and parts[1] == "game":
            keep.append(p)
    return keep


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--enforce", action="store_true")
    ap.add_argument("--list", default="")
    a = ap.parse_args()
    ps = pages()
    if ps is None:
        print("intro: UNVERIFIED - not a git checkout")
        return 2
    missing = []
    for p in ps:
        try:
            h = pathlib.Path(p).read_text(encoding="utf-8", errors="replace")
        except OSError:
            missing.append(p)
            continue
        m = LEDE.search(h)
        if not m or len(re.sub(r"<[^>]+>", "", m.group(1)).strip()) < 40:
            missing.append(p)
    if a.list and missing:
        pathlib.Path(a.list).write_text("\n".join(missing) + "\n", encoding="utf-8")
    if not missing:
        print("intro: ok - %d pages, every one opens with a sentence" % len(ps))
        return 0
    head = "intro: %d of %d pages have no intro" % (len(missing), len(ps))
    if a.enforce:
        print(head + " - REJECTED (--enforce)")
        for p in missing[:25]:
            print("  ", p)
        if len(missing) > 25:
            print("   ... %d more" % (len(missing) - 25))
        return 1
    print(head + " - REPORT ONLY, not enforced yet (the 640 are being written; flip --enforce after)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
