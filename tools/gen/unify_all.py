#!/usr/bin/env python3
"""Run the unification over every game page, one page at a time, with the gate on.

Every page either passes the content gate or is left exactly as it is and logged with its
reason. Nothing is written for a page that would lose a word.

    python3 tools/gen/unify_all.py --apply
    python3 tools/gen/unify_all.py            # report only
"""
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import model

ROOT = pathlib.Path(__file__).resolve().parents[2]
CANON = {"en": "game/2048/index.html", "ar": "ar/game/2048/index.html",
         "fr": "fr/game/2048/index.html"}


def pages(lang):
    base = ROOT / ("" if lang == "en" else lang) / "game"
    return sorted(base.glob("*/index.html"))


def main(argv):
    write = "--apply" in argv
    out = []
    for lang in ("en", "ar", "fr"):
        canon_path = ROOT / CANON[lang]
        canon = canon_path.read_text(encoding="utf-8")
        ctpl, crow = model.split(model.fix_drawer(canon))
        ok = refused = unchanged = 0
        for p in pages(lang):
            rel = p.relative_to(ROOT).as_posix()
            if rel == CANON[lang]:
                unchanged += 1
                continue
            page = p.read_text(encoding="utf-8")
            got, keep, row, lost = model.unify(ctpl, crow, page)
            have = [k for k in model.CONTENT if k in row]
            same = all(row.get(k) == keep.get(k) for k in have)
            if lost or not same:
                before = model.visible(model.fix_drawer(page)).split()
                after = set(model.visible(got).split())
                missing = [w for w in before if w not in after][:6]
                out.append((rel, "words lost %d: %s" % (lost, " ".join(missing))
                            if lost else "content field changed"))
                refused += 1
                continue
            if "@@" in got:
                out.append((rel, "unfilled placeholder"))
                refused += 1
                continue
            ok += 1
            if write and got != page:
                p.write_text(got, encoding="utf-8")
        print("%s: %d unified, %d refused, %d canonical" % (lang, ok, refused, unchanged))
    reasons = {}
    for rel, why in out:
        key = why.split(":")[0]
        reasons.setdefault(key, []).append(rel)
    for key, rels in sorted(reasons.items(), key=lambda kv: -len(kv[1])):
        print("REFUSED %-22s %4d pages   e.g. %s" % (key, len(rels), rels[0]))
    print("refused total", len(out))
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
