#!/usr/bin/env python3
"""Every URL in a sitemap must be a page the build actually produced.

A sitemap is a promise to Google, and a promise the build cannot keep is worse than no sitemap:
the URLs that do not exist drag down the ones that do. This gate reads every sitemap*.xml at the
root of the built tree and fails the build if a single <loc> has no page behind it.

A <loc> maps to a file the same way the host does: a path ending in "/" is that directory's
index.html, a path with an extension is that file, and anything else may be a directory index.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
HOST = "https://boxgames.online"


def resolves(path):
    p = pathlib.Path(ROOT, path.strip("/"))
    if path.endswith("/") or path == "/":
        return (p / "index.html").exists()
    if p.is_file():
        return True
    if (p / "index.html").exists():
        return True
    return p.with_suffix(".html").exists()


def main() -> int:
    files = sorted(ROOT.glob("sitemap*.xml"))
    if not files:
        print("check_sitemaps: no sitemaps in the tree")
        return 1
    bad, total = [], 0
    for f in files:
        locs = re.findall(r"<loc>([^<]+)</loc>", f.read_text(encoding="utf-8"))
        missing = [u for u in locs if not resolves(u.replace(HOST, "") or "/")]
        total += len(locs)
        print("check_sitemaps: %-24s %4d urls, %d without a page" % (f.name, len(locs), len(missing)))
        bad += [(f.name, u) for u in missing]
    if bad:
        for name, u in bad[:20]:
            print("  MISSING %s %s" % (name, u))
        print("check_sitemaps: FAILED, %d of %d urls have no page" % (len(bad), total))
        return 1
    print("check_sitemaps: %d urls across %d sitemaps, every one has a page" % (total, len(files)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
