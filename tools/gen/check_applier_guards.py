#!/usr/bin/env python3
"""The applier's refusals, tested directly rather than inferred from a build.

Each case is a page string and a row, and the answer the guard must give. A guard that is only
exercised by whatever the batches happen to contain is not tested at all: today nothing in the
manifest is ambiguous, so a broken guard would look exactly like a working one.
"""
import sys
import pathlib

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import apply_content_batches as A

CASES = [
    ("anchor once", "<p>One tap.</p><p>Other.</p>", {"old": "One tap.", "new": "A tap."}, False),
    ("anchor twice", "<p>One tap.</p><p>One tap.</p>", {"old": "One tap.", "new": "A tap."}, True),
    ("anchor twice, occurrence named", "<p>One tap.</p><p>One tap.</p>",
     {"old": "One tap.", "new": "A tap.", "occurrence": 2}, False),
    ("no anchor", "<p>One tap.</p>", {"old": "", "new": "A tap."}, False),
]


def main():
    bad = 0
    for name, page, row, want in CASES:
        got = A.ambiguous_anchor(page, row)
        if got != want:
            bad += 1
            print("  FAIL %-32s expected %s got %s" % (name, want, got))
    print("check_applier_guards: %d cases, %d failed" % (len(CASES), bad))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
