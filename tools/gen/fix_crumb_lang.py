#!/usr/bin/env python3
"""Breadcrumb item 2 on every game page keeps the page's language, and never points at a 301.

The Arabic and French pages carried English category URLs in the JSON-LD (/category/x/ instead of
/ar/category/x/), and one game still pointed at the taken-down /category/cards/. Runs after fix_crumbs.
"""
import json, pathlib, re
ROOT = pathlib.Path(__file__).resolve().parents[2]
CAT = json.loads((ROOT / "tools/gen/catalogue.json").read_text(encoding="utf-8"))
CATOF = {g["slug"]: g["cat"] for g in CAT["games"]}
LIVE = {"action", "arcade", "puzzle", "racing", "shooting", "sports", "strategy"}
SRC = {"en": ("game", ""), "ar": ("ar/game", "/ar"), "fr": ("fr/game", "/fr")}
PAT = re.compile(r'(<script type="application/ld\+json">)(.*?)(</script>)', re.S)
B = "https://boxgames.online"
names = {}
for lang, (d, pre) in SRC.items():          # the category name each language already uses
    for p in (ROOT / d).glob("*/index.html"):
        m = PAT.search(p.read_text(encoding="utf-8"))
        try:
            for n in json.loads(m.group(2))["@graph"]:
                if n.get("@type") == "BreadcrumbList" and len(n["itemListElement"]) > 1:
                    it = n["itemListElement"][1]
                    mm = re.search(r"/category/([a-z-]+)/", it.get("item", ""))
                    if mm and mm.group(1) in LIVE:
                        names.setdefault((lang, mm.group(1)), it["name"])
        except Exception:
            pass
changed = 0
for lang, (d, pre) in SRC.items():
    for p in sorted((ROOT / d).glob("*/index.html")):
        s = p.read_text(encoding="utf-8")
        m = PAT.search(s)
        if not m:
            continue
        try:
            js = json.loads(m.group(2))
        except Exception:
            continue
        hit = False
        for n in js.get("@graph", []):
            if n.get("@type") != "BreadcrumbList" or len(n["itemListElement"]) < 2:
                continue
            it = n["itemListElement"][1]
            path = it.get("item", "").replace(B, "")
            for pfx in ("/ar", "/fr"):
                if path.startswith(pfx + "/"):
                    path = path[len(pfx):]
            mm = re.match(r"/category/([a-z-]+)/", path)
            if mm and mm.group(1) not in LIVE:
                cat = CATOF.get(p.parent.name)
                if cat in LIVE:
                    path = "/category/%s/" % cat
                    it["name"] = names.get((lang, cat), it["name"])
            want = B + pre + path
            if it.get("item") != want:
                it["item"] = want
                hit = True
        if hit:
            p.write_text(s[:m.start(2)] + json.dumps(js, ensure_ascii=False) + s[m.end(2):], encoding="utf-8")
            changed += 1
print("fix_crumb_lang.py      ok  crumb items corrected: %d" % changed)
