#!/usr/bin/env python3
"""The Category chip and the "More in <category>" rail must both come from the catalogue.

A game the catalogue files as puzzle whose chip says Arcade and whose rail says "More in Arcade"
is on the wrong shelf in two places at once: the visitor who wants a puzzle never sees it, and the
link that should take them to puzzles takes them to arcade. The catalogue is the single source for
the category; b2.LABEL is the single source for the label, so the casing cannot drift either.

Both surfaces are rewritten together: fixing the href and leaving the text is the bug, not the fix.

    python3 tools/gen/fix_category.py [--check]
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools" / "gen"))
from b2 import LABEL  # noqa: E402

CAT_OF = {g["slug"]: g.get("cat") for g in
          json.loads((ROOT / "tools" / "gen" / "catalogue.json").read_text())["games"]}
CHIP = re.compile(r'(<div><b>(?:Category|الفئة|Catégorie)</b><span>)([^<]+)(</span></div>)')
RAIL = re.compile(r'(<div class="b2-nxhead"><span>[^<]*</span><a href=")([^"]*)(">)([^<]*)(</a>)')
LANGS = (("game", "", "en"), ("ar/game", "/ar", "ar"), ("fr/game", "/fr", "fr"))


def main() -> int:
    check = "--check" in sys.argv
    wrong, fixed, samples = 0, 0, []
    for base, pre, lang in LANGS:
        for f in sorted((ROOT / base).glob("*/index.html")):
            slug = f.parent.name
            cat = CAT_OF.get(slug)
            want = LABEL.get(cat, {}).get(lang)
            if not cat or not want:
                continue
            s = f.read_text(encoding="utf-8")
            chip, rail = CHIP.search(s), RAIL.search(s)
            if not chip or not rail:
                continue
            old_cat = rail.group(2).rstrip("/").split("/")[-1]
            old_label = LABEL.get(old_cat, {}).get(lang, "")
            text = rail.group(4)
            prefix = text[:-len(old_label)] if old_label and text.endswith(old_label) else text
            bad = (chip.group(2).strip() != want) or (rail.group(2) != "%s/category/%s/" % (pre, cat)) \
                or (text != prefix + want)
            if not bad:
                continue
            wrong += 1
            if len(samples) < 8:
                samples.append((slug, pre or "en", chip.group(2).strip(), old_cat, cat, want))
            if check:
                continue
            s = CHIP.sub(lambda x: x.group(1) + want + x.group(3), s, count=1)
            s = RAIL.sub(lambda x: x.group(1) + "%s/category/%s/" % (pre, cat) + x.group(3) +
                         prefix + want + x.group(5), s, count=1)
            f.write_text(s, encoding="utf-8")
            fixed += 1
    print("fix_category: %d pages with a chip or rail off the catalogue%s" % (wrong, " (check only)" if check else ""))
    for x in samples:
        print("  %-28s %-3s chip %-16s rail %-9s -> %-9s label %s" % x)
    if not check:
        print("fix_category: %d pages rewritten" % fixed)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
