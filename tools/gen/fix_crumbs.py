#!/usr/bin/env python3
"""Point a game page's breadcrumb at its real category.

b2 rebuilds every page from a frozen source commit, so a crumb that build_gm.py
rewrote comes back as the template's own category. This step runs after b2 and
rewrites the BreadcrumbList in the page's JSON-LD from the SPEC's crumb_href and
category, which is also what the visible crumb renders from.
"""
import json, re, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from build_gm import SPECS, LANGS

ROOT = pathlib.Path(__file__).resolve().parents[2]
PATHS = {"en": "game/%s/index.html", "ar": "ar/game/%s/index.html", "fr": "fr/game/%s/index.html"}
PAT = re.compile(r'(<script type="application/ld\+json">)(.*?)(</script>)', re.S)

changed = already = 0
for slug, spec in SPECS.items():
    href = spec.get("crumb_href")
    if not href:
        continue
    for i, lang in enumerate(LANGS):
        p = ROOT / (PATHS[lang] % slug)
        if not p.exists():
            continue
        s = p.read_text(encoding="utf-8")
        m = PAT.search(s)
        if not m:
            continue
        try:
            js = json.loads(m.group(2))
        except Exception:
            continue
        hit = False
        for node in js.get("@graph", []):
            if node.get("@type") != "BreadcrumbList":
                continue
            items = node.get("itemListElement") or []
            if len(items) < 2:
                continue
            want_name = spec.get("crumb_label", spec["category"])[i]
            want_item = "https://boxgames.online" + href.replace("../../", "/")
            if items[1].get("name") != want_name or items[1].get("item") != want_item:
                items[1]["name"] = want_name
                items[1]["item"] = want_item
                hit = True
        if hit:
            s = s[:m.start()] + m.group(1) + json.dumps(js, ensure_ascii=False) + m.group(3) + s[m.end():]
            p.write_text(s, encoding="utf-8")
            changed += 1
        else:
            already += 1
print("fix_crumbs.py          ok  crumbs changed: %d, already right: %d" % (changed, already))
