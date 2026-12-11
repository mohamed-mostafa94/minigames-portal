#!/usr/bin/env python3
"""Build the site from the tree it is in.

This replaces the old rebuild, which regenerated every page from a content commit named in
b2.py. That commit (1d6ea839) was never pushed and exists nowhere: the repository could not
rebuild itself at all, and a rebuild replaced the tree with a four-day-old page shape. b2.py
is retired and is not run by anything.

What runs now:

    unify_all.py    reads the pages in the tree, splits each into a named-field row plus one
                    canonical skeleton, and writes the page back on that skeleton. The
                    drawer's category counts come from catalogue.json, so a new game moves
                    them everywhere at once. A page that would lose a word of its own text is
                    refused and left alone, and the run says so.
    add_bottom_bar.py  the five-item bar on the pages that never had a site shell.
    fix_bnav.py     one bottom bar, five items, on every page that has one.

    python3 tools/gen/rebuild.py            # run the pipeline
    python3 tools/gen/rebuild.py --list     # print the step list, run nothing

Acceptance: running it twice leaves the tree byte-identical. The model step is the only one
that writes pages, and a second pass over an already-unified page produces the same bytes,
because the skeleton it reads is the one it wrote.
"""
import subprocess
import sys
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
STEPS = [
    "unify_all.py",
    "add_bottom_bar.py",
    "fix_bnav.py",
]


def main():
    if "--list" in sys.argv:
        print("\n".join(STEPS))
        return
    for name in STEPS:
        argv = [sys.executable, str(ROOT / "tools" / "gen" / name)]
        if name == "unify_all.py":
            argv.append("--apply")
        r = subprocess.run(argv, capture_output=True, text=True, cwd=str(ROOT))
        tail = [l for l in (r.stdout or "").strip().splitlines() if l.strip()]
        last = tail[-1] if tail else ""
        if r.returncode != 0:
            print("%-26s FAILED rc=%d" % (name, r.returncode))
            print((r.stderr or r.stdout)[-1500:])
            raise SystemExit(1)
        print("%-26s ok  %s" % (name, last[:110]))


if __name__ == "__main__":
    main()
