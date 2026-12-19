#!/usr/bin/env python3
"""The Arabic front page's paragraph about the sections: every number computed, no comparisons.

The paragraph used to carry numbers typed by hand ("أكثر من 180", "ما يقارب الثلاثين",
"أصغر الأقسام") and two ordering claims ("أركيد هو الأكبر", "يأتي بعده"). Measured on
19 Dec 2026 from the category listings: arcade 200, puzzle 224, action 71, sports 38,
shooting 39, racing 40, strategy 27, two-player 15 - so the numbers were low and the
ordering was wrong (puzzle is bigger than arcade).

Every count here is read from that category's own listing page, which is what the visitor
lands on, so the sentence cannot promise a number the page does not hold. No "biggest",
no "next", no ranking: the order changes with every batch.

  python3 tools/gen/sync_home_counts.py           # write
  python3 tools/gen/sync_home_counts.py --check   # exit 1 if the page disagrees
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
PAGE = ROOT / "ar" / "index.html"

CATS = [
    ("arcade", "أركيد", "لعبة قصيرة تُلعب بالنقر أو بمفتاحين، من رمي السهام إلى الجري اللانهائي"),
    ("puzzle", "وألغاز وذكاء", "لعبة تعتمد على الترتيب والمنطق: دمج المربعات، وفتح الأبواب، وترتيب الكرات بالألوان"),
    ("action", "وأكشن", "لعبة تُلعب بيد واحدة على لوحة المفاتيح"),
    ("sports", "ورياضة", "بين كرة قدم وتنس ورمي سهام"),
    ("shooting", "وتصويب", "لعبة"),
    ("racing", "وسباقات", "بين سيارات ودراجات ومسارات جبلية"),
    ("strategy", "واستراتيجية", "لعبة تعتمد على التخطيط"),
    ("two-player", "ولشخصين", "لعبة تحتاج لاعبًا ثانيًا على الجهاز نفسه"),
]

START = "الموقع مرتب على ثمانية أقسام"


def count(cat):
    """Distinct game cards on that category's own Arabic listing page."""
    p = ROOT / "ar" / "category" / cat / "index.html"
    html = p.read_text(encoding="utf-8")
    return len(set(re.findall(r'href="/ar/game/([a-z0-9-]+)/"', html)))


def paragraph():
    n = {c: count(c) for c, _, _ in CATS}
    parts = ["الموقع مرتب على ثمانية أقسام، والدخول إلى القسم أسرع من البحث."]
    for cat, label, tail in CATS:
        if cat == "two-player":
            parts.append("%s قسم كامل فيه %d %s." % (label, n[cat], tail))
        elif cat in ("sports", "racing"):
            parts.append("%s فيها %d %s." % (label, n[cat], tail))
        else:
            parts.append("%s فيه %d %s." % (label, n[cat], tail))
    return " ".join(parts), n


def main():
    check = "--check" in sys.argv
    text, n = paragraph()
    html = PAGE.read_text(encoding="utf-8")
    i = html.find(START)
    if i < 0:
        print("sync_home_counts: the paragraph is not on /ar/ any more - nothing to sync")
        return 1
    open_at = html.rfind("<p>", 0, i)
    close_at = html.find("</p>", i)
    old = html[open_at:close_at + 4]
    new = "<p>" + text + "</p>"
    print("counts:", n)
    if old == new:
        print("sync_home_counts: the paragraph already agrees with the listings")
        return 0
    if check:
        print("sync_home_counts: /ar/ disagrees with the listings")
        return 1
    PAGE.write_text(html[:open_at] + new + html[close_at + 4:], encoding="utf-8")
    print("sync_home_counts: paragraph rewritten on /ar/")
    return 0


if __name__ == "__main__":
    sys.exit(main())
