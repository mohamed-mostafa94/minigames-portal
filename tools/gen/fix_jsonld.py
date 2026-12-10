#!/usr/bin/env python3
"""The structured data on a game page has to say what the page says.

Three defects were live on every page built from this template:
- the description carried a Python dict where the game's name should be, so search results read
  "Play Queens online for free... {'en': 'Queens', 'ar': 'Queens', 'fr': 'Queens'} is a free...";
- genre was the literal "Arcade" on every game, puzzle pages included, contradicting the category
  chip the visitor sees;
- isFamilyFriendly was false, and the breadcrumb pointed at /category/arcade/ whatever the game was.

This rewrites the VideoGame node from the page itself: the name as a string, the genre and the
breadcrumb taken from the page's own category link, isFamilyFriendly true, and the double slash
that was in every url field removed. Pages without JSON-LD are left alone.
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
LD = re.compile(r'(<script type="application/ld\+json">)(.*?)(</script>)', re.S)
CAT = re.compile(r'<div><b>(?:Category|الفئة|Catégorie)</b><span>([^<]+)</span></div>')
CAT_LABEL = json.loads((ROOT / "tools" / "gen" / "category_labels.json").read_text())
CATALOGUE = json.loads((ROOT / "tools" / "gen" / "catalogue.json").read_text())
CAT_OF = {g["slug"]: g.get("cat") for g in CATALOGUE.get("games", [])}


def fix_page(s, slug, lang_pre):
    m = LD.search(s)
    if not m:
        return s, False
    real = CAT_OF.get(slug)
    # schema.org genre is a machine hint: the category's own short English name, the same in every
    # language, rather than a translated sentence
    cat_name = {"puzzle": "Puzzle", "action": "Action", "arcade": "Arcade", "racing": "Racing",
                "sports": "Sports", "shooter": "Shooter", "cards": "Card", "strategy": "Strategy",
                "casual": "Casual", "io": "IO"}.get(real, real.title() if real else None)
    cat_url = (lang_pre + "/category/%s/" % real) if real else None
    try:
        data = json.loads(m.group(2))
    except Exception:
        return s, False
    graph = data.get("@graph") or [data]
    name = None
    for node in graph:
        if node.get("@type") == "VideoGame":
            name = node.get("name")
            break
    if not name:
        return s, False
    changed = False
    for node in graph:
        t = node.get("@type")
        if t == "VideoGame":
            if isinstance(node.get("description"), str) and "{'" in node["description"]:
                node["description"] = re.sub(r"\{[^{}]*\}", name, node["description"])
                changed = True
            if cat_name and node.get("genre") != cat_name:
                node["genre"] = cat_name
                changed = True
            if node.get("isFamilyFriendly") is not True:
                node["isFamilyFriendly"] = True
                changed = True
            u = node.get("url")
            if isinstance(u, str) and "//game/" in u:
                node["url"] = u.replace("//game/", "/game/")
                changed = True
        elif t == "BreadcrumbList" and cat_url:
            for item in node.get("itemListElement", []):
                it = item.get("item")
                if isinstance(it, str) and "/category/" in it and it != "https://boxgames.online" + cat_url:
                    item["item"] = "https://boxgames.online" + cat_url
                    changed = True
                elif isinstance(it, dict) and "/category/" in str(it.get("item", it.get("@id", ""))):
                    key = "item" if "item" in it else "@id"
                    if it[key] != "https://boxgames.online" + cat_url:
                        it[key] = "https://boxgames.online" + cat_url
                        changed = True
                if isinstance(item.get("name"), str) and cat_name and "/category/" in str(item.get("item", "")):
                    item["name"] = cat_name
    if not changed:
        return s, False
    return s[:m.start(2)] + json.dumps(data, ensure_ascii=False) + s[m.end(2):], True


def main():
    n = 0
    for base in ("game", "ar/game", "fr/game"):
        for f in (ROOT / base).glob("*/index.html"):
            s = f.read_text(encoding="utf-8")
            pre = "" if base == "game" else "/" + base.split("/")[0]
            s2, ch = fix_page(s, f.parent.name, pre)
            if ch:
                f.write_text(s2, encoding="utf-8")
                n += 1
    print("fix_jsonld: %d pages" % n)


if __name__ == "__main__":
    main()
