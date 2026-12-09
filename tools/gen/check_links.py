#!/usr/bin/env python3
"""Every internal link must lead to a page that exists.

Two modes:
  python3 tools/gen/check_links.py           # resolve against the tree, no network
  python3 tools/gen/check_links.py --live    # fetch every internal page URL, demand 200

The tree mode runs in the build. The live mode belongs to the daily open-check: it is
the only one that sees a page the edge serves differently from the tree, and it costs a
few minutes of fetches. Neither mode follows a redirect: a 301 to a live page is a
finding, not a pass, because the link itself is still wrong.

A retired game leaves three kinds of debris behind: the page, the sitemap entry and a
link or a JSON-LD entry somewhere that still promises it. guard_cards.py covers one
family of retirements; this covers the links themselves.
"""
import concurrent.futures
import pathlib
import re
import sys
import urllib.error
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
SKIP = {"tools", "proto", "node_modules", ".git", "tmpcopy", "dist", "assets", "downloads"}
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")
NOT_PAGES = ("/assets/", "/downloads/", "/api/", "/_", "/cdn-cgi/")
REL = re.compile(r'href="(/[^"#?]*)')
ABS = re.compile(r'https://boxgames\.online(/[^"\'\\\s<>]*)')


def collect():
    links = {}
    for p in sorted(ROOT.rglob("*.html")):
        rel = p.relative_to(ROOT)
        if rel.parts and rel.parts[0] in SKIP:
            continue
        s = p.read_text(encoding="utf-8", errors="ignore")
        for rx in (REL, ABS):
            for m in rx.finditer(s):
                u = m.group(1).split("?")[0].split("#")[0]
                if not u or u.startswith(NOT_PAGES):
                    continue
                links.setdefault(u, set()).add(str(rel))
    return links


def on_disk(u: str) -> bool:
    if u in ("", "/"):
        return (ROOT / "index.html").exists()
    c = ROOT / u.lstrip("/")
    return c.is_file() or (c.is_dir() and (c / "index.html").exists())


class _NoFollow(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


OPENER = urllib.request.build_opener(_NoFollow)


def status(u: str) -> int:
    req = urllib.request.Request("https://boxgames.online" + u, headers={"User-Agent": UA})
    try:
        with OPENER.open(req, timeout=20) as r:
            return r.status
    except urllib.error.HTTPError as e:
        return e.code
    except Exception:
        return 0


def main() -> int:
    links = collect()
    live = "--live" in sys.argv
    if not live:
        bad = {u: src for u, src in links.items() if not on_disk(u)}
        if bad:
            print("check_links: FAIL  %d internal links to a path that is not in the tree" % len(bad))
            for u in sorted(bad)[:40]:
                print("  %-52s from %s" % (u[:52], sorted(bad[u])[0]))
            return 1
        print("check_links: ok  %d internal links, every one resolves in the tree" % len(links))
        return 0
    bad = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=16) as ex:
        for u, code in zip(links, ex.map(status, links)):
            if code != 200:
                bad[u] = code
    if bad:
        print("check_links --live: FAIL  %d internal links did not return 200" % len(bad))
        for u, code in sorted(bad.items())[:40]:
            print("  %-52s %s" % (u[:52], code))
        return 1
    print("check_links --live: ok  %d internal links, every one returns 200" % len(links))
    return 0


if __name__ == "__main__":
    sys.exit(main())
