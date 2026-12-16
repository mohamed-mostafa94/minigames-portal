#!/usr/bin/env python3
"""Every game in the catalogue carries a name and a title in all three languages.

Main, 16 Dec 2026: the build stopped three times on the same shape - a repair script
reading r["name"]["en"] or g["title"]["en"] and raising KeyError because one catalogue
row was missing the field. The missing row was the fault, not the reader, so this gate
fails first and names the game and the field. Nothing here rewrites anything.

Exit 0 when every row is complete; exit 1 with the list when one is not.
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
CATALOGUE = ROOT / "tools" / "gen" / "catalogue.json"
LANGS = ("en", "ar", "fr")


def main():
    data = json.loads(CATALOGUE.read_text(encoding="utf-8"))
    rows = data["games"] if isinstance(data, dict) else data
    bad = []
    for row in rows:
        slug = row.get("slug", "?")
        for field in ("name", "title"):
            value = row.get(field)
            if not isinstance(value, dict):
                bad.append("%s: %s missing" % (slug, field))
                continue
            for lang in LANGS:
                if not str(value.get(lang) or "").strip():
                    bad.append("%s: %s.%s empty" % (slug, field, lang))
    if bad:
        print("check_catalogue_fields: %d gap(s)" % len(bad))
        for b in bad[:20]:
            print("  " + b)
        return 1
    print("check_catalogue_fields: %d games, name and title in %s" % (len(rows), "/".join(LANGS)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
