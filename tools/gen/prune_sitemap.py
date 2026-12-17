#!/usr/bin/env python3
"""Keep noindex pages out of the sitemaps.

A page we ask search engines not to index must not be advertised in a sitemap: the
sitemap invites the crawl that the page then refuses. Every URL in every sitemap is
checked against its own file's robots meta, and the offending <url> blocks are removed.

    python3 tools/gen/prune_sitemap.py            # rewrite the sitemaps
    python3 tools/gen/prune_sitemap.py --check    # exit 1 if any noindex URL is listed
"""
import re
import sys
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[2]
SITEMAPS = ("sitemap-games.xml", "sitemap-pages.xml", "sitemap-categories.xml")
URL = re.compile(r"<url>(?:(?!</url>).)*?</url>\n?", re.S)
LOC = re.compile(r"<loc>([^<]+)</loc>")
ROBOTS = re.compile(r'<meta name="robots" content="([^"]*)"')


def local_path(url):
    path = urlsplit(url).path.strip("/")
    return (ROOT / path / "index.html") if path else (ROOT / "index.html")


def noindex(url):
    page = local_path(url)
    if not page.exists():
        return False
    m = ROBOTS.search(page.read_text(encoding="utf-8", errors="ignore"))
    return bool(m and "noindex" in m[1])


def offenders():
    out = []
    for name in SITEMAPS:
        path = ROOT / name
        if not path.exists():
            continue
        for block in URL.findall(path.read_text(encoding="utf-8")):
            loc = LOC.search(block)
            if loc and noindex(loc[1]):
                out.append((name, loc[1]))
    return out


def prune():
    removed = 0
    for name in SITEMAPS:
        path = ROOT / name
        if not path.exists():
            continue
        text = path.read_text(encoding="utf-8")

        def keep(match):
            nonlocal removed
            block = match.group(0)
            loc = LOC.search(block)
            if loc and noindex(loc[1]):
                removed += 1
                return ""
            return block

        path.write_text(URL.sub(keep, text), encoding="utf-8")
    return removed


if __name__ == "__main__":
    if "--check" in sys.argv:
        bad = offenders()
        for name, url in bad[:20]:
            print(f"noindex url in {name}: {url}")
        print(f"sitemap noindex gate: {'REJECTED' if bad else 'OK'} ({len(bad)} url(s))")
        raise SystemExit(bool(bad))
    print(f"sitemap: {prune()} noindex url(s) removed")
    left = offenders()
    print(f"sitemap noindex left: {len(left)}")
    # Main, 17 Dec 2026: inside a build this step must not stop the factory for one bad page.
    # It removes what it can, says what it could not, and the build continues; the hard failure
    # belongs to --check, which a person runs on purpose.
    if left:
        print("WARNING: %d noindex URL(s) still listed after the rewrite - run --check" % len(left))
    raise SystemExit(0)
