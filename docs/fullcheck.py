#!/usr/bin/env python3
"""R13/R14/R1/R2b in one pass over every game page on the site (1950 pages, ~20s).

For each of the 650 games x 3 languages it records: HTTP status, <meta robots>, <title>, the review
body word count (div.article only) and whether the review holds a figure. Then it answers four
questions the daily report needs:
  R13 sitemap gap   - pages that say `index` but are missing from /sitemap-games.xml
  R14 wrong page    - a game URL whose <title> is a category page's title (the wrong page shipped)
  R1  review floor  - pages whose review body is under 550 words (boxgames floor)
  R2b no figure     - pages whose review has no figure at all
"""
import re, json, gzip, subprocess, urllib.request
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser

B = "https://boxgames.online"
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/122 Safari/537.36"}
FLOOR = 550

def get(u, t=25):
    r = urllib.request.Request(u, headers=dict(UA, **{"Accept-Encoding": "gzip"}))
    with urllib.request.urlopen(r, timeout=t) as x:
        b = x.read()
        if x.headers.get("Content-Encoding") == "gzip": b = gzip.decompress(b)
        return b.decode("utf-8", "replace")

class Art(HTMLParser):
    def __init__(s):
        super().__init__(convert_charrefs=True)
        s.d = 0; s.on = False; s.done = False; s.txt = []; s.img = 0; s.skip = 0
    def handle_starttag(s, tag, attrs):
        a = dict(attrs)
        if tag in ("script", "style"): s.skip += 1
        if not s.done and not s.on and tag == "div" and "article" in (a.get("class") or "").split():
            s.on = True; s.d = 1
        elif s.on and tag == "div": s.d += 1
        if s.on and tag == "img": s.img += 1
    def handle_endtag(s, tag):
        if tag in ("script", "style") and s.skip: s.skip -= 1
        if s.on and tag == "div":
            s.d -= 1
            if s.d <= 0: s.on = False; s.done = True
    def handle_data(s, d):
        if s.skip: return
        if s.on and not s.done: s.txt.append(d)

def one(u):
    rec = {"url": u}
    try:
        h = get(u)
        rec["status"] = 200
        t = re.search(r"<title>([^<]*)</title>", h)
        rec["title"] = re.sub(r"\s+", " ", t.group(1)).strip() if t else ""
        rob = re.search(r'<meta name="robots" content="([^"]*)"', h)
        rec["index"] = bool(rob and "noindex" not in rob.group(1))
        p = Art()
        try: p.feed(h[h.find("<body"):])
        except Exception: pass
        rec["words"] = len(" ".join(p.txt).split())
        rec["imgs"] = p.img
    except Exception as e:
        rec["status"] = getattr(e, "code", 0)
        rec["err"] = str(e)[:40]
    return rec

def main():
    tree = subprocess.run(["git", "-C", "/workspace/repo", "ls-tree", "-r", "--name-only", "origin/main"],
                          capture_output=True, text=True).stdout.splitlines()
    games = sorted({m.group(1) for m in (re.match(r"^game/([^/]+)/index\.html$", p) for p in tree) if m})
    sitemap = set(re.findall(r"<loc>([^<]+)</loc>", get(B + "/sitemap-games.xml")))
    cats = re.findall(r"<loc>([^<]+)</loc>", get(B + "/sitemap-categories.xml"))
    cat_titles = {}
    for c in cats:
        try:
            t = re.search(r"<title>([^<]*)</title>", get(c))
            if t: cat_titles[re.sub(r"\s+", " ", t.group(1)).strip()] = c.replace(B, "")
        except Exception: pass

    urls = [B + "/" + pre + "game/" + g + "/" for g in games for pre in ("", "ar/", "fr/")]
    with ThreadPoolExecutor(max_workers=12) as ex:
        res = list(ex.map(one, urls))
    json.dump(res, open("/workspace/audit/fullcheck.json", "w"), ensure_ascii=False)

    live = [r for r in res if r.get("status") == 200]
    bad = [r for r in res if r.get("status") != 200]
    gap = [r for r in live if r["index"] and r["url"] not in sitemap]
    clash = [r for r in live if r["title"] in cat_titles]
    thin = [r for r in live if r["words"] < FLOOR]
    nofig = [r for r in live if r["imgs"] == 0]

    print("pages: %d live, %d not 200 | sitemap game urls: %d" % (len(live), len(bad), len(sitemap)))
    print("R13 sitemap gap: %d index pages not in the sitemap (%d games)"
          % (len(gap), len({re.sub(r'^(.*?/game/)([^/]+)/.*', r'\2', r["url"]) for r in gap})))
    print("R14 game page serving a category title: %d" % len(clash))
    for r in clash: print("    %s -> %s" % (r["url"].replace(B, ""), cat_titles[r["title"]]))
    print("R1 review under %d words: %d" % (FLOOR, len(thin)))
    for r in thin: print("    %-4d %s" % (r["words"], r["url"].replace(B, "")))
    print("R2b review with no figure: %d pages" % len(nofig))
    for r in bad[:10]: print("    not 200:", r.get("status"), r["url"].replace(B, ""))

if __name__ == "__main__":
    main()
