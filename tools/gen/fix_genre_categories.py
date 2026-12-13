#!/usr/bin/env python3
"""Give the VideoGame structured data every category the catalogue gives the game.

A game can sit in more than one category - checkers-legend and tic-tac-toe-mania are both
Puzzle and Two player - but the JSON-LD named only the first, so Google read a game the
visitor sees on two shelves as belonging to one. The genre is now the list of all of them.

The labels are the site's own category names, read from each category page's active chip
through category_display.category_label, so nothing here is typed twice and a game added to a
second category comes out right without an edit. A game in one category is left alone: its
genre is already correct and rewriting 900 pages to say the same thing would be churn.

    python3 tools/gen/fix_genre_categories.py            # report
    python3 tools/gen/fix_genre_categories.py --write    # apply
"""
import argparse
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools" / "gen"))
from category_display import category_label  # noqa: E402

LANGS = {"en": "", "ar": "ar/", "fr": "fr/"}
LD = re.compile(r'(<script[^>]*type="application/ld\+json"[^>]*>)(.*?)(</script>)', re.S)


def categories():
    """slug -> the game's categories, its own first, in catalogue order, deduped."""
    games = json.loads((ROOT / "tools" / "gen" / "catalogue.json").read_text(encoding="utf-8"))
    out = {}
    for game in games["games"]:
        cats = []
        for cat in [game.get("cat")] + list(game.get("listed_in") or []):
            if cat and cat not in cats:
                cats.append(cat)
        out[game["slug"]] = cats
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--write", action="store_true")
    args = ap.parse_args()
    cats_of = categories()
    changed, checked, problems = [], 0, []

    for lang, prefix in LANGS.items():
        for page in sorted((ROOT / prefix / "game").glob("*/index.html")):
            slug = page.parent.name
            cats = cats_of.get(slug)
            if not cats or len(cats) < 2:
                continue
            labels = [category_label(lang, cat) for cat in cats]
            checked += 1
            text = page.read_text(encoding="utf-8")
            done = []

            def fix(match):
                try:
                    data = json.loads(match.group(2))
                except ValueError:
                    problems.append("%s: JSON-LD does not parse" % page)
                    return match.group(0)
                hit = False
                nodes = data if isinstance(data, list) else (data.get("@graph") or [data])
                for node in nodes:
                    if node.get("@type") == "VideoGame" and node.get("genre") != labels:
                        node["genre"] = labels
                        hit = True
                if not hit:
                    return match.group(0)
                done.append(1)
                return match.group(1) + json.dumps(data, ensure_ascii=False) + match.group(3)

            new = LD.sub(fix, text)
            if new != text:
                changed.append((page.relative_to(ROOT).as_posix(), labels))
                if args.write:
                    page.write_text(new, encoding="utf-8")

    for name, labels in changed:
        print("%-40s %s" % (name, json.dumps(labels, ensure_ascii=False)))
    print("genre: %d pages with two or more categories, %d %s, %d problems"
          % (checked, len(changed), "rewritten" if args.write else "to rewrite", len(problems)))
    for problem in problems:
        print("  " + problem)
    return 1 if problems else 0


if __name__ == "__main__":
    raise SystemExit(main())
