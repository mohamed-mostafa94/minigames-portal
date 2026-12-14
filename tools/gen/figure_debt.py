#!/usr/bin/env python3
"""The figure debt: old pages that may convert without their three play figures.

Main's ruling (14 Dec 2026): a controls panel is a defect that stops play, missing
play figures are a defect that stops the page selling. An old page may convert on
controls + FAQ + 550 words, with its figures recorded here as debt that has to go
down. A NEW page gets no such allowance: the list only ever shrinks.

  python3 tools/gen/figure_debt.py            # report the debt
  python3 tools/gen/figure_debt.py --check    # exit 1 if a page off the list is short
  python3 tools/gen/figure_debt.py --init     # freeze today's short pages (once)
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
DEBT = ROOT / "tools" / "gen" / "figure_debt.json"
PAGE = {"en": "game/%s/index.html", "ar": "ar/game/%s/index.html", "fr": "fr/game/%s/index.html"}
MIN = 3


def pages():
    return sorted(p.parent.name for p in (ROOT / "game").glob("*/index.html"))


def short(slug):
    """Languages of this page that show fewer than MIN play figures."""
    out = {}
    for lang, pat in PAGE.items():
        p = ROOT / (pat % slug)
        if not p.exists():
            continue
        n = len(re.findall(r"<figure", p.read_text(encoding="utf-8")))
        if n < MIN:
            out[lang] = MIN - n
    return out


def load():
    if not DEBT.exists():
        return {}
    return json.loads(DEBT.read_text(encoding="utf-8")).get("pages", {})


def main():
    args = sys.argv[1:]
    cur = {s: short(s) for s in pages()}
    if "--init" in args:
        data = {"_note": ("Old pages that may convert without three play figures, frozen 2026-12-14. "
                          "The number may only go down: a page that reaches three figures leaves the list, "
                          "and no page may be added. New pages get no allowance."),
                "pages": {s: v for s, v in cur.items() if v}}
        DEBT.write_text(json.dumps(data, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8")
        print("frozen: %d page(s), %d figure(s) owed" % (len(data["pages"]), sum(sum(v.values()) for v in data["pages"].values())))
        return 0
    known = load()
    owed = sum(sum(v.values()) for v in known.values())
    print("figure debt: %d page(s), %d figure(s) owed" % (len(known), owed))
    bad = [s for s, v in cur.items() if v and s not in known]
    paid = [s for s in known if not cur.get(s)]
    if bad:
        print("REFUSED: %d page(s) are short of figures and not in the debt list: %s" % (len(bad), ", ".join(bad[:10])))
        return 1
    if paid:
        print("paid off since the freeze: %d page(s) (%s) - run --init only to record the smaller number" % (len(paid), ", ".join(paid[:5])))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
