#!/usr/bin/env python3
"""The writer's corrected meta titles, applied after every other step that writes a title.

Two batches arrived: Arabic titles for the pages that had none of their own, and English titles
trimmed to 60 characters. They live in meta_title_corrections.json as {slug: {en, ar, fr}} so a
rebuild cannot lose them, and this runs after fix_ar_titles.py and fix_title_en_name.py, the two
steps that would otherwise write a different title over the writer's.

French was added on 13 December 2026: the French pages had no table at all, so a title corrected
in the built HTML was the only copy and the next reshape took it back. The table now carries the
French title too, and the loop writes it.

Idempotent: a page already carrying the corrected title is not rewritten.
"""
import html
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
TABLE = ROOT / "tools" / "gen" / "meta_title_corrections.json"
PATH = {"en": "game/%s/index.html", "ar": "ar/game/%s/index.html",
        "fr": "fr/game/%s/index.html"}


def main():
    table = json.loads(TABLE.read_text(encoding="utf-8"))
    changed = 0
    for slug, pair in table.items():
        for lang in ("en", "ar", "fr"):
            title = pair.get(lang)
            if not title:
                continue
            p = ROOT / (PATH[lang] % slug)
            if not p.exists():
                # A slug that redirects (jumperbot -> jumper-bot) has no page of its own; the
                # table entry is stale. Name it and carry on so the other entries still land.
                print("SKIP %s has no %s page" % (slug, lang))
                continue
            s = p.read_text(encoding="utf-8")
            s2, n = re.subn(r"<title>.*?</title>",
                            "<title>%s</title>" % html.escape(title, quote=False),
                            s, count=1, flags=re.S)
            if n != 1:
                raise SystemExit("%s: title not found exactly once" % p)
            if s2 != s:
                p.write_text(s2, encoding="utf-8")
                changed += 1
    print("title corrections: %d pages in the table, %d changed" % (len(table), changed))


if __name__ == "__main__":
    main()
