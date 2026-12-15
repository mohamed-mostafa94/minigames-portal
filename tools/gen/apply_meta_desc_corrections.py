#!/usr/bin/env python3
"""The writer's corrected meta descriptions, applied after fix_pack_descriptions.

That step derives every pack page's description from the game's title in catalogue.json, so a
game whose ar/fr title is still the English name gets one identical description on all three
pages. This table holds the writer's per-language description for those games and writes it over
the generated one, so a rebuild cannot lose it. Idempotent: a page already carrying the corrected
description is not rewritten.
"""
import html
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
TABLE = ROOT / "tools" / "gen" / "meta_desc_corrections.json"
PATH = {"en": "game/%s/index.html", "ar": "ar/game/%s/index.html",
        "fr": "fr/game/%s/index.html"}


def main():
    table = json.loads(TABLE.read_text(encoding="utf-8"))
    changed = 0
    for slug, per_lang in table.items():
        for lang in ("en", "ar", "fr"):
            desc = per_lang.get(lang)
            if not desc:
                continue
            p = ROOT / (PATH[lang] % slug)
            if not p.exists():
                print("SKIP %s has no %s page" % (slug, lang))
                continue
            s = p.read_text(encoding="utf-8")
            v = html.escape(desc, quote=True)
            s2 = re.sub(r'(<meta name="description" content=")[^"]*(")',
                        lambda m: m.group(1) + v + m.group(2), s, count=1)
            s2 = re.sub(r'(<meta property="og:description" content=")[^"]*(")',
                        lambda m: m.group(1) + v + m.group(2), s2, count=1)
            if s2 != s:
                p.write_text(s2, encoding="utf-8")
                changed += 1
    print("description corrections: %d games in the table, %d pages changed" % (len(table), changed))


if __name__ == "__main__":
    main()
