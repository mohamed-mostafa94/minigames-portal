#!/usr/bin/env python3
"""Every icon path a page points at must be a file in the same commit.

Main, 18 Dec 2026: a batch of 82 pages went out pointing at 1084 icon files that were not in the
tree, and nothing stopped it - the push had been made with a plain `git push` and no gate looked at
the paths. A card that asks for a missing file draws nothing, and the page still returns 200, so no
uptime check would ever see it.

  python3 tools/gen/check_icon_paths.py            # every tracked page
  python3 tools/gen/check_icon_paths.py --changed  # only pages that differ from origin/main

Exit 0 when every path resolves, 1 when one does not (the push must stop).
"""
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
REF = re.compile(r'/?(assets/icons/[A-Za-z0-9._/-]+\.(?:webp|png|svg|jpg))')


def pages(changed_only):
    if changed_only:
        out = subprocess.run(["git", "diff", "--name-only", "origin/main", "--", "*.html"],
                             cwd=ROOT, capture_output=True, text=True).stdout
        names = [n for n in out.split() if n.endswith(".html")]
    else:
        out = subprocess.run(["git", "ls-files", "*.html"], cwd=ROOT, capture_output=True, text=True).stdout
        names = [n for n in out.split() if n.endswith(".html")]
    return [ROOT / n for n in names]


def main(argv):
    changed_only = "--changed" in argv
    missing = {}
    checked = 0
    for p in pages(changed_only):
        if not p.is_file():
            continue
        text = p.read_text(encoding="utf-8", errors="replace")
        for m in REF.finditer(text):
            checked += 1
            rel = m.group(1)
            if not (ROOT / rel).is_file():
                missing.setdefault(rel, []).append(str(p.relative_to(ROOT)))
    print("icon paths checked: %d | missing: %d" % (checked, len(missing)))
    if missing:
        for rel in sorted(missing)[:40]:
            print("MISSING %s  (referenced by %d page(s), e.g. %s)" % (rel, len(missing[rel]), missing[rel][0]))
        if len(missing) > 40:
            print("... and %d more" % (len(missing) - 40))
        print("BROKEN ICON PATHS: the push must stop - a page points at a file that is not in the tree.")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
