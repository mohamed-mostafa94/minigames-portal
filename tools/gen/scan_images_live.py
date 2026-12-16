#!/usr/bin/env python3
"""Scan every image a live page asks for, and say which ones do not come back 200.

Main, 16 Dec 2026: four different broken images in half an hour, each with its own cause -
home icons 404, an old logo on the home page, a missing poster, a broken card. Checking one
page at a time was not working, so this walks the sitemap once.

What it reads on each page: every <img> src, data-src and every candidate in srcset, plus
url(...) inside a style attribute or a <style> block. Then it asks the host for each one.

A URL passes only when it answers 200, is served as an image, and has bytes. A 200 with an
empty body or a text/html content type is the "file exists but is broken" case, which a code
check alone would miss.

Resumable: pages are cached in /tmp/imgscan/pages.json, findings append to /tmp/imgscan/bad.jsonl,
so a run that hits the time limit can be continued instead of restarted.

    python3 tools/gen/scan_images_live.py --workers 5
    python3 tools/gen/scan_images_live.py --report      # print what the last run found
"""
import argparse
import json
import pathlib
import re
import sys
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor

ROOT = pathlib.Path(__file__).resolve().parents[2]
HOST = "https://boxgames.online"
UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
                    "(KHTML, like Gecko) Chrome/124.0 Safari/537.36"}
CACHE = pathlib.Path("/tmp/imgscan")
LOC = re.compile(r"<loc>\s*([^<\s]+)\s*</loc>")
IMG = re.compile(r"<img\b[^>]*>", re.I)
ATTR = re.compile(r'(?:data-)?src(?:set)?\s*=\s*"([^"]*)"', re.I)
CSSURL = re.compile(r"url\((?:'|\")?(/assets/[^)'\"]+)")


def sitemap_urls():
    out = []
    for p in sorted(ROOT.glob("sitemap*.xml")):
        out += LOC.findall(p.read_text(encoding="utf-8"))
    seen, uniq = set(), []
    for u in out:
        if u not in seen:
            seen.add(u)
            uniq.append(u)
    return uniq


SKIP_EXT = (".woff2", ".woff", ".ttf", ".otf", ".css", ".js")


def images_on(page_html):
    found = []
    for tag in IMG.findall(page_html):
        for val in ATTR.findall(tag):
            if "," in val or " " in val and "w" in val:
                for part in val.split(","):
                    cand = part.strip().split(" ")[0]
                    if cand.startswith("/assets/") or cand.startswith("http"):
                        found.append(cand)
            elif val.startswith("/assets/") or val.startswith("http"):
                found.append(val)
    found += CSSURL.findall(page_html)
    found = [f for f in found if not f.lower().split("?")[0].endswith(SKIP_EXT)]
    return found


def fetch(url, timeout=25):
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout) as r:
            return r.status, r.headers.get("Content-Type", ""), len(r.read(2048))
    except urllib.error.HTTPError as e:
        return e.code, e.headers.get("Content-Type", "") if e.headers else "", 0
    except Exception:
        return 0, "", 0


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--workers", type=int, default=5)
    ap.add_argument("--report", action="store_true")
    ap.add_argument("--limit", type=int, default=0)
    a = ap.parse_args()
    CACHE.mkdir(parents=True, exist_ok=True)
    pages_f = CACHE / "pages.json"
    bad_f = CACHE / "bad.jsonl"

    if a.report:
        rows = [json.loads(l) for l in bad_f.read_text().splitlines()] if bad_f.exists() else []
        print("scan_images_live: %d finding(s)" % len(rows))
        for r in rows:
            print("  %s | %s | %s" % (r["page"], r["img"], r["code"] or "0/empty"))
        return 0 if not rows else 1

    pages = json.loads(pages_f.read_text()) if pages_f.exists() else {}
    todo = [u for u in sitemap_urls() if u not in pages]
    if a.limit:
        todo = todo[:a.limit]
    if todo:
        def read_page(url):
            try:
                with urllib.request.urlopen(urllib.request.Request(url, headers=UA),
                                            timeout=25) as r:
                    return url, images_on(r.read().decode("utf-8", "replace"))
            except Exception:
                return url, []
        done_n = 0
        with ThreadPoolExecutor(max_workers=a.workers) as ex:
            for url, imgs in ex.map(read_page, todo):
                pages[url] = imgs
                done_n += 1
                if done_n % 100 == 0:
                    pages_f.write_text(json.dumps(pages))
        pages_f.write_text(json.dumps(pages))
        print("pages read: %d (cached total %d of %d)" % (len(todo), len(pages), len(sitemap_urls())))

    # one request per image, not per page: the same rail icon appears on hundreds of pages and
    # asking for it hundreds of times is what would flood the host.
    # resolve every reference against the page that carries it: "../../../assets/x" is correct
    # from /ar/game/<slug>/ and a 404 from /game/<slug>/, so the raw string proves nothing.
    from urllib.parse import urljoin
    first_page = {}
    for page, imgs in pages.items():
        for img in (imgs or []):
            first_page.setdefault(img, page)
    pairs = []
    for img, page in sorted(first_page.items()):
        if img.lower().split("?")[0].endswith(SKIP_EXT):
            continue
        base = page if page.endswith("/") else page + "/"
        pairs.append((page.replace(HOST, ""), urljoin(base, img)))
    if a.limit:
        pairs = pairs[:a.limit]
    print("image references: %d" % len(pairs))

    checked = {}
    done = set()
    if bad_f.exists():
        for l in bad_f.read_text().splitlines():
            try:
                d = json.loads(l)
                done.add((d["page"], d["img"]))
            except Exception:
                pass
    with open(bad_f, "a") as out:
        def one(pair):
            page, img = pair
            url = img if img.startswith("http") else HOST + img
            code, ctype, n = fetch(url)
            ok = code == 200 and n > 0 and (ctype.startswith("image/") or ctype == "")
            return page, img, code, ctype, n, ok
        with ThreadPoolExecutor(max_workers=a.workers) as ex:
            for page, img, code, ctype, n, ok in ex.map(one, pairs):
                checked[(page, img)] = ok
                if not ok:
                    out.write(json.dumps({"page": page.replace(HOST, ""), "img": img,
                                          "code": code, "ctype": ctype, "bytes": n}) + "\n")
    bad = sum(1 for v in checked.values() if not v)
    print("scan_images_live: %d reference(s) checked, %d not a usable image" % (len(checked), bad))
    return 0 if not bad else 1


if __name__ == "__main__":
    sys.exit(main())
