#!/usr/bin/env python3
"""The category chip and the visible breadcrumb must agree with the catalogue.

A game filed as puzzle in the catalogue whose page says Arcade is on the wrong shelf: the visitor
who wants a puzzle never sees it there. The catalogue is the single source of truth, and the chip,
the visible breadcrumb and the JSON-LD all take their category from it. The label for a category in
a language is the one the builder already draws (b2.LABEL), so nothing is invented here.

    python3 tools/gen/fix_category.py [--check]

NOT WIRED, AND NOT SAFE YET: the CRUMB pattern below matches the first /category/ link in the page,
which is the "More in <category>" rail link, not the breadcrumb. Run against the tree it rewrote
463 pages and put the wrong text on that rail link; it was reverted. Fix the selector (the
breadcrumb is the nav with class b2-crumb or the crumbs block) before this is wired into rebuild.py.
The count it produces is still the number to work from.
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools" / "gen"))
from b2 import LABEL  # noqa: E402  the one place the site's category labels are defined

CAT_OF = {g["slug"]: g.get("cat") for g in
          json.loads((ROOT / "tools" / "gen" / "catalogue.json").read_text())["games"]}
CRUMB = re.compile(r'<a href="(/(?:ar/|fr/)?category/([a-z0-9-]+)/)"[^>]*>([^<]+)</a>')
CHIP = re.compile(r'(<div><b>(?:Category|الفئة|Catégorie)</b><span>)([^<]+)(</span></div>)')
LANGS = (("game", "", "en"), ("ar/game", "/ar", "ar"), ("fr/game", "/fr", "fr"))


def main() -> int:
    check = "--check" in sys.argv
    wrong = fixed = 0
    samples = []
    for base, pre, lang in LANGS:
        for f in sorted((ROOT / base).glob("*/index.html")):
            slug = f.parent.name
            cat = CAT_OF.get(slug)
            want = LABEL.get(cat, {}).get(lang)
            if not cat or not want:
                continue
            s = f.read_text(encoding="utf-8")
            m, chip = CRUMB.search(s), CHIP.search(s)
            if not m or not chip:
                continue
            bad_crumb = m.group(2) != cat
            bad_chip = chip.group(2).strip() != want
            if not (bad_crumb or bad_chip):
                continue
            wrong += 1
            if len(samples) < 10:
                samples.append((slug, pre or "en", m.group(2), cat, chip.group(2).strip(), want))
            if check:
                continue
            if bad_crumb:
                s = s[:m.start()] + ('<a href="%s/category/%s/"%s>%s</a>' % (pre, cat, m.group(0)[m.group(0).index(">"):], want)) + s[m.end():]
                m, chip = CRUMB.search(s), CHIP.search(s)
            if chip and chip.group(2).strip() != want:
                s = CHIP.sub(lambda x: x.group(1) + want + x.group(3), s, count=1)
            f.write_text(s, encoding="utf-8")
            fixed += 1
    print("fix_category: %d pages disagree with the catalogue%s" % (wrong, " (check only)" if check else ""))
    for w in samples:
        print("  %-28s %-3s crumb %-9s -> %-9s chip %-16s -> %s" % w)
    if not check:
        print("fix_category: %d pages rewritten" % fixed)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
