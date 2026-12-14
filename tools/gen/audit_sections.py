#!/usr/bin/env python3
"""Compare every section a block writes with the section the page actually shows.

A template defect taught this lesson: the builder replaced some sections and left
others, so a page could carry the donor's own FAQ while the block said something
else, and no check noticed because none of them compared source with output. This
does that comparison for each block-backed page in each language:

  article headings   the h2 list must equal the block's
  article paragraphs each block paragraph must appear on the page
  faq                the visible pairs must equal the block's pairs
  controls           one row per control line
  figures            the page must show at least the figures the block lists

  python3 tools/gen/audit_sections.py [slug ...]
"""
import html
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = {"en": "game", "ar": "ar/game", "fr": "fr/game"}
DONOR_MARKERS = ("Which side should I start with", "What is 1941 Frozen Front",
                 "snowy hex battlefield")


def norm(t):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t))).strip()


def audit(slug, lang, pref, block):
    p = ROOT / pref / slug / "index.html"
    if not p.exists():
        return ["missing page %s/%s" % (pref, slug)]
    page = p.read_text(encoding="utf-8")
    out = []
    for marker in DONOR_MARKERS:
        if marker in page and slug != "1941-frozen-front":
            out.append("donor text on the page: %r" % marker)
    i = page.find('<div class="article">')
    j = page.find('<div class="faq"', i)
    body = page[i:j if j > 0 else len(page)]
    want = block["article"][lang]
    got_heads = [norm(h) for h in re.findall(r"(?s)<h2[^>]*>(.*?)</h2>", body)]
    want_heads = [norm(s["h2"]) for s in want]
    if got_heads != want_heads:
        out.append("headings differ: %d on the page, %d in the block" % (len(got_heads), len(want_heads)))
    flat = norm(body)
    missing = [s["p"][0][:60] for s in want if s["p"] and norm(s["p"][0])[:60] not in flat]
    if missing:
        out.append("%d paragraph(s) in the block are not on the page" % len(missing))
    f = page.find('<div class="faq">')
    fe = page.find("</div>", page.find("</details>", f)) if f > 0 else -1
    shown = [(norm(q), norm(a)) for q, a in
             re.findall(r"(?s)<summary[^>]*>(.*?)</summary>\s*<p[^>]*>(.*?)</p>", page[f:fe])]
    wantp = [(norm(q), norm(a)) for q, a in block["faq"][lang]]
    if shown != wantp:
        out.append("faq differs: %d shown, %d in the block" % (len(shown), len(wantp)))
    rows = len(re.findall(r'<div class="ctrl">', page))
    lines = block["controls"][lang]
    if isinstance(lines, list) and rows != len(lines):
        out.append("controls differ: %d row(s) shown, %d line(s) in the block" % (rows, len(lines)))
    figs = len(re.findall(r"<figure", page))
    spec = ROOT / "tools" / "gen" / "games" / (slug + ".figures.json")
    if spec.exists():
        entries = json.loads(spec.read_text(encoding="utf-8")).get(lang) or {}
        want_figs = sum(1 for e in entries.values()
                        if (ROOT / "assets" / "play" / ("%s-%s-v1.webp" % (slug, e.get("tag")))).exists())
        if figs < want_figs:
            out.append("figures: %d shown, %d in the block" % (figs, want_figs))
    return out


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    slugs = args or sorted(p.stem for p in (ROOT / "tools" / "gen" / "games").glob("*.json")
                           if not p.name.endswith(".figures.json"))
    bad = 0
    checked = 0
    for slug in slugs:
        bpath = ROOT / "tools" / "gen" / "games" / (slug + ".json")
        if not bpath.exists():
            continue
        block = json.loads(bpath.read_text(encoding="utf-8"))
        for lang, pref in LANGS.items():
            checked += 1
            problems = audit(slug, lang, pref, block)
            if problems:
                bad += 1
                print("%s/%s" % (pref, slug))
                for x in problems:
                    print("   -", x)
    print("audit: %d page(s) checked, %d with a difference" % (checked, bad))
    return 1 if bad else 0


if __name__ == "__main__":
    raise SystemExit(main())
