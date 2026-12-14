#!/usr/bin/env python3
"""Measure every catalogue page in all three languages and list the short ones.

Writes tools/gen/queue_under_550.tsv with one row per game that has a language
under MIN_WORDS: slug, word count per language, and whether the page is indexed
or held back by noindex_hold.json. Re-run it whenever pages change; the numbers
in the file are a snapshot, not a standing fact.
"""
import json, pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from preflight import ArticleParser, MIN_WORDS, page_path, word_debt, missing_lang_debt

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("en", "ar", "fr")


def words(lang, slug):
    p = page_path(lang, slug)
    if not p.exists():
        return 0
    a = ArticleParser()
    a.feed(p.read_text(encoding="utf-8"))
    a.close()
    return len(a.words)


def main():
    games = json.loads((ROOT / "tools/gen/catalogue.json").read_text(encoding="utf-8"))["games"]
    held = set(json.loads((ROOT / "tools/gen/noindex_hold.json").read_text(encoding="utf-8"))["held"]) \
        if (ROOT / "tools/gen/noindex_hold.json").exists() else set()
    debt, mdebt = word_debt(), missing_lang_debt()
    rows = []
    for g in games:
        slug = g["slug"]
        w = {lang: words(lang, slug) for lang in LANGS}
        short = [lang for lang in LANGS if w[lang] < MIN_WORDS
                 and lang not in (mdebt.get(slug) or [])]
        if not short:
            continue
        rows.append((slug, w["en"], w["ar"], w["fr"],
                     "held" if slug in held else "indexed", ",".join(short)))
    rows.sort(key=lambda r: (r[4] != "indexed", r[1] + r[2] + r[3]))
    out = ["\t".join(("slug", "en", "ar", "fr", "status", "short"))]
    out += ["\t".join(map(str, r)) for r in rows]
    (ROOT / "tools/gen/queue_under_550.tsv").write_text("\n".join(out) + "\n", encoding="utf-8")
    idx = sum(1 for r in rows if r[4] == "indexed")
    print("queue: %d pages, %d indexed, %d held, %d short languages"
          % (len(rows), idx, len(rows) - idx, sum(len(r[5].split(",")) for r in rows)))


if __name__ == "__main__":
    main()
