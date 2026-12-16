#!/usr/bin/env python3
"""A page whose rebuilt version is thinner than the live one is not published.

Main, 16 Dec 2026: the build must never replace a page with one that carries less text or
fewer internal links. Where a page's content source is incomplete, the page is left exactly
as it is and named in a list, instead of being regenerated from a thinner source.

This runs after the steps that write pages and before check_content_loss, which then has
nothing to report. It restores only from HEAD (git checkout HEAD -- <path>), never by editing
a page, so the result is byte-identical to what is committed.
"""
import subprocess
import sys

import check_content_loss as gate

ROOT = gate.ROOT
FLOOR = gate.FLOOR


def main():
    thin = []
    for path in gate.changed_pages():
        old = gate.head_text(path)
        if old is None:
            continue
        f = ROOT / path
        if not f.is_file():
            continue
        new = f.read_text(encoding="utf-8", errors="ignore")
        wo, wn = gate.words(old), gate.words(new)
        lo, ln = len(set(gate.LINK.findall(old))), len(set(gate.LINK.findall(new)))
        if (wo and wn < wo * FLOOR) or ln < lo:
            thin.append((path, wo, wn, lo, ln))
    if not thin:
        print("restore_thin_pages: nothing thinner than HEAD")
        return 0
    subprocess.run(["git", "checkout", "HEAD", "--"] + [p for p, *_ in thin], cwd=str(ROOT), check=True)
    print("restore_thin_pages: %d page(s) left as they are (source thinner than the live page)" % len(thin))
    for p, wo, wn, lo, ln in thin[:20]:
        print("  %s  words %d -> %d, internal links %d -> %d" % (p, wo, wn, lo, ln))
    return 0


if __name__ == "__main__":
    sys.exit(main())
