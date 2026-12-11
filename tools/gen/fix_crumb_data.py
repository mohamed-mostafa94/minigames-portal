"""Category names in structured data, in the language of the page.

The visible page was already Arabic; the JSON-LD was not. `genre` said "Puzzle",
the breadcrumb said "Puzzle", and on 44 Arabic pages it even said "Box Games".
A reader who never sees the page reads an English site.

One source: tools/gen/subtags.json holds every category label in three
languages, and the catalogue says which category a slug belongs to. Nothing
matches on a hardcoded English string, so a new game cannot bring it back.

Game names are left alone: "Flip Bird" is a title, not interface, and translating
it would make the game unfindable. Only the third crumb takes the catalogue's
own name for the page's language, which for most games is the same string.
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
BRAND = {"en": "Box Games", "ar": "بوكس جيمز", "fr": "Box Games"}
LANG_DIR = {"en": "", "ar": "ar/", "fr": "fr/"}
BLOCK = re.compile(r'(<script type="application/ld\+json">)(.*?)(</script>)', re.S)


def labels():
    cats = json.load(open(ROOT / "tools/gen/subtags.json", encoding="utf-8"))["cats"]
    return {v["label"]["en"]: v["label"] for v in cats.values()}


def games_by_slug():
    g = json.load(open(ROOT / "tools/gen/catalogue.json", encoding="utf-8"))["games"]
    return {x["slug"]: x for x in g}


def walk(node, fn):
    if isinstance(node, dict):
        fn(node)
        for v in node.values():
            walk(v, fn)
    elif isinstance(node, list):
        for v in node:
            walk(v, fn)


def main() -> int:
    by_en = labels()
    by_slug = games_by_slug()
    stats = {"genre": 0, "crumb": 0, "pages": 0}
    for lang, prefix in LANG_DIR.items():
        for p in sorted((ROOT / prefix).rglob("index.html")):
            slug = p.parent.name
            game = by_slug.get(slug) if p.parent.parent.name == "game" else None
            text = old = p.read_text(encoding="utf-8")

            def fix(m):
                try:
                    obj = json.loads(m.group(2))
                except ValueError:
                    return m.group(0)
                def visit(node):
                    g = node.get("genre")
                    if isinstance(g, str) and g in by_en and by_en[g][lang] != g:
                        node["genre"] = by_en[g][lang]
                        stats["genre"] += 1
                    if node.get("@type") == "BreadcrumbList":
                        items = node.get("itemListElement") or []
                        for i, it in enumerate(items):
                            name = it.get("name")
                            if not isinstance(name, str):
                                continue
                            new = name
                            if name in by_en:
                                new = by_en[name][lang]
                            elif name == BRAND["en"] and lang == "ar":
                                new = BRAND["ar"]
                            elif i == len(items) - 1 and game:
                                new = (game.get("name") or {}).get(lang) or name
                            if new != name:
                                it["name"] = new
                                stats["crumb"] += 1
                walk(obj, visit)
                return m.group(1) + json.dumps(obj, ensure_ascii=False) + m.group(3)

            text = BLOCK.sub(fix, text)
            if text != old:
                p.write_text(text, encoding="utf-8")
                stats["pages"] += 1
    print("crumb data: genre %d, breadcrumb names %d, pages %d"
          % (stats["genre"], stats["crumb"], stats["pages"]))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
