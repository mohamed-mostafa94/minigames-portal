#!/usr/bin/env python3
"""The data file, generated from the pages that exist, and the full-page test that proves it.

One skeleton per language (taken from the canonical page) plus one row of named fields per
page. The rows are not written by hand: every value is read out of the page in the tree, so
the data file cannot drift from the pages it describes -- rebuilding it from the tree gives
the same bytes back.

The test is the one that matters: render every page from the skeleton and THAT page's own
row, and compare byte for byte with the page on disk. A page that comes back different is a
page the template cannot produce, and it is listed with the first byte that differs.

    python3 tools/gen/pages_data.py --build   # write template-v2/*.tpl and pages-*.json
    python3 tools/gen/pages_data.py --test    # render every page from skeleton+row, compare
"""
import hashlib
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import model

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "tools" / "gen" / "template-v2"
CANON = {"en": "game/2048/index.html", "ar": "ar/game/2048/index.html",
         "fr": "fr/game/2048/index.html"}


def pages(lang):
    base = ROOT / ("" if lang == "en" else lang) / "game"
    return sorted(base.glob("*/index.html"))


def rel(p):
    return p.relative_to(ROOT).as_posix()


def build():
    OUT.mkdir(parents=True, exist_ok=True)
    for lang in ("en", "ar", "fr"):
        tpl, _ = model.split(model.fix_drawer((ROOT / CANON[lang]).read_text(encoding="utf-8")))
        (OUT / ("%s.tpl" % lang)).write_text(tpl, encoding="utf-8")
        rows = {}
        for p in pages(lang):
            rows[rel(p)] = model.split(model.fix_drawer(p.read_text(encoding="utf-8")))[1]
        data = {"lang": lang, "canonical": CANON[lang], "skeleton_sha256":
                hashlib.sha256(tpl.encode("utf-8")).hexdigest(),
                "generated_from": "the pages in the tree at build time", "count": len(rows),
                "rows": rows}
        (OUT / ("pages-%s.json" % lang)).write_text(
            json.dumps(data, ensure_ascii=False, sort_keys=True, indent=0), encoding="utf-8")
        print("%s: skeleton %d bytes, %d rows, %d fields each (first)"
              % (lang, len(tpl), len(rows), len(next(iter(rows.values())))))
    return 0


def test():
    bad = 0
    total = 0
    for lang in ("en", "ar", "fr"):
        tpl = (OUT / ("%s.tpl" % lang)).read_text(encoding="utf-8")
        data = json.loads((OUT / ("pages-%s.json" % lang)).read_text(encoding="utf-8"))
        if data["skeleton_sha256"] != hashlib.sha256(tpl.encode("utf-8")).hexdigest():
            print("%s: FAIL skeleton on disk is not the one the data file was built from" % lang)
            bad += 1
        ok = diff = 0
        first = []
        for p in pages(lang):
            total += 1
            page = model.fix_drawer(p.read_text(encoding="utf-8"))
            row = data["rows"].get(rel(p))
            if row is None:
                diff += 1
                first.append((rel(p), "no row"))
                continue
            got = model.render(tpl, row)
            if got == page:
                ok += 1
                continue
            diff += 1
            i = next((j for j in range(min(len(got), len(page))) if got[j] != page[j]), None)
            first.append((rel(p), "first difference at byte %s" % i))
        bad += diff
        print("%s: %d pages reproduced byte for byte, %d not" % (lang, ok, diff))
        for r, why in first[:5]:
            print("   %s  %s" % (r, why))
    print("full-page test: %d pages, %d failures" % (total, bad))
    return 0 if bad == 0 else 1


def main(argv):
    if "--build" in argv:
        return build()
    if "--test" in argv:
        return test()
    print(__doc__)
    return 2


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
