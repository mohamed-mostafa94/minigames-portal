#!/usr/bin/env python3
"""The 28px strip of page background under the footer on long pages.

The page wrapper carries `padding:18px 16px 28px`; the footer is its last child, so on a
page taller than the viewport the document ends 28px of bare background below the last
footer line. The short-page fix already pins the footer to the bottom of the viewport;
this closes the same gap at the long end by removing the wrapper's bottom padding only.
The mobile bottom-nav reserve lives on `body` (padding-bottom:74px) and is untouched.

Run from the repo root: python3 tools/gen/fix_footer_tail.py
"""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
OLD = ".wrap{max-width:1060px;margin:0 auto;padding:18px 16px 28px}"
NEW = ".wrap{max-width:1060px;margin:0 auto;padding:18px 16px 0}"


def main():
    done = skipped = missing = 0
    for p in sorted(ROOT.rglob("index.html")):
        if "dist" in p.relative_to(ROOT).parts:
            continue
        t = p.read_text(encoding="utf-8")
        if NEW in t:
            skipped += 1
            continue
        if OLD not in t:
            missing += 1
            print("NO WRAP RULE: %s" % p.relative_to(ROOT))
            continue
        if t.count(OLD) != 1:
            print("MULTI WRAP RULE: %s (%d)" % (p.relative_to(ROOT), t.count(OLD)))
            continue
        p.write_text(t.replace(OLD, NEW), encoding="utf-8")
        done += 1
    print("pages changed: %d, already done: %d, no rule: %d" % (done, skipped, missing))


if __name__ == "__main__":
    main()
