#!/usr/bin/env python3
"""Every URL in a sitemap must answer 200 on the live site. A 3xx is a failure.

check_sitemaps.py proves a page exists in the built tree. That is not the same promise: a
redirect rule at the edge can take a page that exists and send the visitor somewhere else.
On 16 Dec 2026 /game/moto-x3m/ was in sitemap-games.xml, existed in the tree, and answered
301 to /category/racing/ from a Cloudflare redirect rule the repo never mentioned. A crawler
sees the shelf, not the game, and the page is wasted.

So this reads the sitemaps and asks the host. Anything but 200 fails: 301/302/307/308 (the
page is gone even though a file exists), 404/410, 5xx, and a timeout. A redirect is reported
with its Location so the rule can be found by name.

    python3 tools/gen/check_live_status.py                # every URL in every sitemap
    python3 tools/gen/check_live_status.py --sample 200   # a spread of N urls, for a quick run
    python3 tools/gen/check_live_status.py --only game    # just sitemap-games.xml

Run it after a deploy has settled, not in rebuild.py: it needs the network and the push.
"""
import argparse
import pathlib
import re
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parents[2]
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")
LOC = re.compile(r"<loc>\s*([^<\s]+)\s*</loc>")


class NoRedirect(urllib.request.HTTPRedirectHandler):
    """Report the 3xx itself instead of following it - the redirect is the defect."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def urls(only):
    out = []
    for p in sorted(ROOT.glob("sitemap*.xml")):
        if only and only not in p.name:
            continue
        out += LOC.findall(p.read_text(encoding="utf-8"))
    seen, uniq = set(), []
    for u in out:
        if u not in seen:
            seen.add(u)
            uniq.append(u)
    return uniq


def ask(url, timeout):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept": "text/html"})
    opener = urllib.request.build_opener(NoRedirect)
    try:
        with opener.open(req, timeout=timeout) as r:
            return url, r.status, ""
    except urllib.error.HTTPError as e:
        loc = e.headers.get("Location", "") if e.code in (301, 302, 303, 307, 308) else ""
        return url, e.code, loc
    except Exception as e:  # timeout, DNS, TLS - all failures for this gate
        return url, 0, type(e).__name__


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", default="", help="substring of the sitemap filename")
    ap.add_argument("--sample", type=int, default=0, help="check only N evenly spaced urls")
    ap.add_argument("--workers", type=int, default=32)
    ap.add_argument("--timeout", type=int, default=15)
    a = ap.parse_args()

    all_urls = urls(a.only)
    if not all_urls:
        print("check_live_status: no sitemap urls found")
        return 1
    todo = all_urls
    if a.sample and a.sample < len(all_urls):
        step = len(all_urls) / float(a.sample)
        todo = [all_urls[int(i * step)] for i in range(a.sample)]

    bad = []
    with ThreadPoolExecutor(max_workers=a.workers) as ex:
        for url, code, extra in ex.map(lambda u: ask(u, a.timeout), todo):
            if code != 200:
                bad.append((code, url, extra))

    print("check_live_status: %d url(s) checked, %d not 200" % (len(todo), len(bad)))
    for code, url, extra in sorted(bad)[:60]:
        print("  %s  %s  %s" % (code, url.replace("https://boxgames.online", ""), extra))
    if len(bad) > 60:
        print("  ... and %d more" % (len(bad) - 60))
    return 0 if not bad else 1


if __name__ == "__main__":
    sys.exit(main())
