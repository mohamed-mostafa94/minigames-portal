"""Remove our own editorial notes that leaked into the articles.

Two sentences were written for the copy pipeline and printed as content:
  - the naming policy: "والعنوان هو <Name>، ويبقى بهذا الشكل في كل لغة."
  - where the game sits on our site: "على موقعنا تقع اللعبة تحت تصنيف <Category>، وإطارها عمودي/أفقي."
    and its English and French ancestors ("It sits in the ... category on this site", "Sur le
    portail, le jeu est rangé dans la catégorie ...").
A reader learns nothing from either, so they are cut, not reworded. Sentences that describe the
game's own screen ("It sits in the top right of the tool row") are left alone: the patterns below
only match the taxonomy and naming forms.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

PATS = [
    # the naming policy, Arabic
    re.compile(r"والعنوان هو [^.]+?، ويبقى بهذا الشكل في كل لغة\.\s*"),
    # our taxonomy, Arabic
    re.compile(r"على موقعنا (?:تقع اللعبة تحت تصنيف|تقع تحت تصنيف|في قسم)[^.]+?\.\s*"),
    # our taxonomy, English
    re.compile(r"It sits in the [^.]+? category on this site(?: and runs in a [a-z]+ frame, "
               r"taller than it is wide)?\.\s*"),
    # our taxonomy, French
    re.compile(r"Sur le portail, le jeu est rangé dans la catégorie [^.]+?\.\s*"),
    re.compile(r"[Ss]ur le portail, il figure dans la catégorie [^.]+?\.\s*"),
    # our taxonomy, the variants the first pass missed
    re.compile(r"على موقعنا تحت تصنيف [^.]+\.\s*"),
    re.compile(r"It sits in the [^.]+? category on this site[^.]*\.[ ]*"),
    re.compile(r", sits in the [^.,]+? category on this site(?=,)"),
    re.compile(r"(?:Sur le portail, )?[Ii]l est rangé dans la catégorie [^.]+\.\s*"),
]


def main():
    hits = {}
    for p in sorted(ROOT.glob("**/game/*/index.html")):
        if "dist" in p.parts:
            continue
        s = old = p.read_text(encoding="utf-8")
        for pat in PATS:
            s, n = pat.subn("", s)
            if n:
                hits[pat.pattern[:24]] = hits.get(pat.pattern[:24], 0) + n
        if s != old:
            p.write_text(s, encoding="utf-8")
    total = sum(hits.values())
    print("content leaks removed: %d sentences across %d patterns" % (total, len(hits)))
    for k, v in hits.items():
        print("   %-26s %d" % (k, v))


if __name__ == "__main__":
    main()
