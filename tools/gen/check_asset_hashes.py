#!/usr/bin/env python3
"""check_asset_hashes.py - every local .js/.css URL must carry the hash of the file on disk.

Why this exists (19 Dec 2026): assets/site.js had been edited for two days and no page ever
loaded the edit. The bundle was deployed as assets/site.c22f0cbcc425.js - a twelve-character
hash - while tools/gen/version_assets.py only recognised ten, so it never rewrote the
reference and every page kept pointing at the older bundle. The file on disk was new, the
URL was old, and nothing in the build noticed. A stale URL is invisible by nature: the page
looks fine, it is just running last week's script.

The rule, one line: a URL that names a local script or stylesheet must name it by the hash of
that file's own bytes, or the build is rejected.

Exit codes match build_and_check.sh: 0 pass, 1 reject, 2 could not verify.

  python3 tools/gen/check_asset_hashes.py            check every tracked page
  python3 tools/gen/check_asset_hashes.py --quiet    only print the verdict line
"""
import hashlib
import os
import pathlib
import re
import subprocess
import sys

SKIP_DIRS = ("dist/", "tools/", "node_modules/", "tmpcopy/", ".git/")
REF = re.compile(r'(?:src|href)="([^"]+?\.(?:js|css))(?:\?([^"]*))?"')
# assets/site.<hash>.js - the bundle is copied to a name that carries its fingerprint
BUNDLE = re.compile(r'^(?P<dir>.*/)?(?P<base>[^/]+?)\.(?P<hash>[0-9a-f]{8,40})\.(?P<ext>js|css)$')
MAX_PAGES = 20000


def sha1(path):
    return hashlib.sha1(pathlib.Path(path).read_bytes()).hexdigest()


def tracked_pages():
    out = subprocess.run(["git", "ls-files", "*.html"], capture_output=True, text=True)
    if out.returncode != 0:
        return None
    return [p for p in out.stdout.splitlines() if p and not p.startswith(SKIP_DIRS)]


def resolve(page, ref):
    if ref.startswith(("http://", "https://", "//", "data:", "mailto:", "#")):
        return None
    if ref.startswith("/"):
        return pathlib.Path(ref.lstrip("/"))
    return pathlib.Path(os.path.normpath(os.path.join(os.path.dirname(page), ref)))


def main():
    quiet = "--quiet" in sys.argv
    pages = tracked_pages()
    if pages is None:
        print("asset hashes: UNVERIFIED - not a git checkout, cannot tell which pages deploy")
        return 2
    if not pages:
        print("asset hashes: UNVERIFIED - git lists no pages")
        return 2
    if len(pages) > MAX_PAGES:
        print("asset hashes: UNVERIFIED - %d pages is more than this check expects" % len(pages))
        return 2

    bad = []          # (page, ref, why)
    cache = {}
    checked = 0
    for page in pages:
        try:
            html = pathlib.Path(page).read_text(encoding="utf-8", errors="replace")
        except OSError as e:
            bad.append((page, "-", "page could not be read: %s" % e))
            continue
        for ref, query in REF.findall(html):
            path = resolve(page, ref)
            if path is None:
                continue
            checked += 1
            if not path.is_file():
                bad.append((page, ref, "no such file on disk"))
                continue
            # 19 Dec 2026: version_assets.py writes a NEW bundle file (site.<sha1>.js) and every page
            # points at it, but 'git add -u' does not stage a new file - so two deploys shipped pages
            # that referenced a bundle the repo never had, and the edge answered those URLs with the
            # 404 page. The site then ran with no script at all. A referenced file that is not tracked
            # is a broken deploy waiting to happen.
            tracked = subprocess.run(["git", "ls-files", "--error-unmatch", str(path)],
                                     capture_output=True, text=True)
            if tracked.returncode != 0:
                bad.append((page, ref, "not committed: the deploy will answer 404 for it"))
                continue
            m = BUNDLE.match(str(path))
            if m and pathlib.Path(str(path).replace(".%s." % m.group("hash"), ".")).is_file():
                base = pathlib.Path(str(path).replace(".%s." % m.group("hash"), "."))
                want, got = sha1(base), m.group("hash")
            elif query and re.fullmatch(r"[0-9a-f]{8,40}", query.split("&")[0].replace("v=", "")):
                base = path
                want, got = sha1(path), query.split("&")[0].replace("v=", "")
            elif query:
                bad.append((page, ref, "?%s is not a content hash" % query))
                continue
            else:
                bad.append((page, ref, "no fingerprint in the URL"))
                continue
            if not want.startswith(got) or len(got) < 10:
                bad.append((page, ref, "URL says %s, disk is %s" % (got, want[:12])))
            elif len(got) > 12:
                bad.append((page, ref, "%d-character hash, the builder writes 10" % len(got)))

    if bad:
        print("asset hashes: REJECTED - %d of %d references do not match the file on disk"
              % (len(bad), checked))
        shown = 0
        for page, ref, why in bad:
            if shown >= 25:
                print("  ... %d more" % (len(bad) - shown))
                break
            print("  %s -> %s : %s" % (page, ref, why))
            shown += 1
        return 1
    if not quiet:
        print("asset hashes: ok - %d references over %d pages match their files" % (checked, len(pages)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
