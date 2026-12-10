#!/usr/bin/env python3
"""Fail the build when a page's script or stylesheet URL is not a fingerprint of the file.

version_assets.py writes ?v=<sha1[:10] of the file's own bytes> on every local script and
stylesheet. This asserts it, so a push that changes a script and keeps its old URL stops
before it ships instead of showing visitors a cached old build.

A hand-incremented number is the fault: ?v=69 on battle-app.js survived several builds that
changed the script. The only query this accepts is the hash of the bytes it points at.
"""
import hashlib
import os
import pathlib
import re
import subprocess
import sys

ASSET_REF = re.compile(r'\b(?:src|href)="([^":]+?\.(?:js|css))(?:\?([^"]*))?"')
SKIP_PREFIXES = ("tools/", "tmpcopy/", "node_modules/", "dist/")


def html_files():
    out = subprocess.run(["git", "ls-files", "*.html"], capture_output=True, text=True, check=True).stdout
    return [f for f in out.split() if not f.startswith(SKIP_PREFIXES)]


def resolve(page, ref):
    if ref.startswith(("http://", "https://", "//", "data:", "mailto:")):
        return None
    if ref.startswith("/"):
        p = pathlib.Path(ref.lstrip("/"))
    else:
        p = pathlib.Path(os.path.normpath(os.path.join(os.path.dirname(page), ref)))
    s = str(p)
    if s.startswith("..") or s.startswith(SKIP_PREFIXES):
        return None
    return s


def main():
    checked = 0
    files = {}
    bad = []
    ANY_REF = re.compile(r'\b(?:src|href)="([^"]*)"')
    DOUBLED = re.compile(r'assets/site\.[0-9a-f]{10}\.js[0-9a-f]')
    for f in html_files():
        s = pathlib.Path(f).read_text(encoding="utf-8")
        # A reference this pass cannot parse is not a pass: a name the versioning step ran over
        # twice, like site.5e752432a1.jse752432a1, never reached the loop below and shipped.
        for m in ANY_REF.finditer(s):
            v = m.group(1)
            if not re.search(r"\.(?:js|css)", v) or v.startswith(("http://", "https://", "//", "data:", "mailto:")):
                continue
            if DOUBLED.search(v):
                bad.append("%s -> %s (the fingerprint is in the name twice)" % (f, v))
            elif ASSET_REF.match('src="%s"' % v) is None:
                bad.append("%s -> %s (not a readable script or stylesheet reference)" % (f, v))
        for m in ASSET_REF.finditer(s):
            ref, query = m.group(1), m.group(2)
            disk = resolve(f, ref)
            if disk is None:
                continue
            if not pathlib.Path(disk).is_file():
                bad.append("%s -> %s (no such file)" % (f, ref))
                continue
            want = hashlib.sha1(pathlib.Path(disk).read_bytes()).hexdigest()[:10]
            checked += 1
            files[disk] = want
            # the site bundle carries its fingerprint in the name (site.<hash>.js) and needs no
            # query; everything else carries it as ?v=<hash>. Accepting only the query form made
            # this check pass or fail on the order of the steps around it.
            named = re.search(r"site\.([0-9a-f]{10})\.js$", ref)
            if named and named.group(1) == want:
                continue
            if query != "v=" + want:
                bad.append("%s -> %s?%s (want v=%s)" % (f, ref, query or "", want))
    if bad:
        print("check_asset_fingerprints: %d bad of %d refs" % (len(bad), checked))
        for b in bad[:20]:
            print("  " + b)
        sys.exit(1)
    print("check_asset_fingerprints: %d refs across %d files, every query is the hash of the file"
          % (checked, len(files)))


if __name__ == "__main__":
    main()
