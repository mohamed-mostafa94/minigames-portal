"""Category names in structured data, in the language of the page.

The visible page was already Arabic; the JSON-LD was not. `genre` said "Puzzle"
and the breadcrumb said "Puzzle" and even "Box Games" on 44 Arabic pages, so a
reader who never sees the page still reads an English site.

One source: tools/gen/subtags.json holds the category labels in all three
languages, and the catalogue says which category a slug belongs to. Nothing here
matches on the English string, so a new game cannot bring the problem back.
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
BRAND = {"en": "Box Games", "ar": "بوكس جيمز", "fr": "Box Games"}
LANG_DIR = {"en": "", "ar": "ar/", "fr": "fr/"}


def load():
    cats = json.load(open(ROOT / "tools/gen/subtags.json", encoding="utf-8"))["cats"]
    labels = {slug: v["label"] for slug, v in cats.items()}
    games = json.load(open(ROOT / "tools/gen/catalogue.json", encoding="utf-8"))["games"]
    by_slug = {g["slug"]: g for g in games}
    return labels, by_slug


def fix_block(block, lang, cat_label, game_name):
    """Rewrite the names inside one BreadcrumbList node, leaving formatting alone."""
    def name_sub(m):
        old = m.group(1)
        new = old
        if lang == "ar" and old.strip() == "Box Games":
            new = BRAND["ar"]
        elif cat_label and old.strip().lower() == cat_label["en"].lower():
            new = cat_label[lang]
        elif game_name and old.strip() != game_name and m.start() > block.find('"position": 3'):
            new = game_name
        return '"name": "%s"' % new if new != old else m.group(0)
    return re.sub(r'"name":\s*"([^"]*)"', name_sub, block)


def main() -> int:
    labels, by_slug = load()
    changed = {"genre": 0, "breadcrumb": 0, "pages": 0}
    for lang, prefix in LANG_DIR.items():
        for p in sorted((ROOT / prefix / "game").glob("*/index.html")):
            slug = p.parent.name
            g = by_slug.get(slug)
            if not g:
                continue
            cat_label = labels.get(g.get("cat"))
            if not cat_label:
                continue
            s = old = p.read_text(encoding="utf-8")
            # genre
            def genre_sub(m):
                if m.group(1).strip().lower() == cat_label["en"].lower() and m.group(1) != cat_label[lang]:
                    changed["genre"] += 1
                    return '"genre": "%s"' % cat_label[lang]
                return m.group(0)
            s = re.sub(r'"genre":\s*"([^"]*)"', genre_sub, s)
            # breadcrumb nodes
            game_name = (g.get("name") or {}).get(lang) or (g.get("name") or {}).get("en")
            def blk_sub(m):
                return fix_block(m.group(0), lang, cat_label, game_name)
            s2 = re.sub(r'"@type":\s*"BreadcrumbList".*?\]\s*\}', blk_sub, s, flags=re.S)
            if s2 != s:
                changed["breadcrumb"] += 1
            if s2 != old:
                p.write_text(s2, encoding="utf-8")
                changed["pages"] += 1
    print("crumb data: genre names %d, breadcrumb blocks %d, pages rewritten %d"
          % (changed["genre"], changed["breadcrumb"], changed["pages"]))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
