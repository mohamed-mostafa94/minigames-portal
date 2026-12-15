#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Give a page whose FAQ a visitor can open the FAQPage schema that matches it.

The page's own <details><summary>question</summary>answer</details> pairs are the only source:
nothing is written that is not on the page, and nothing is translated. A page with no FAQ, or
whose questions cannot be read, is left exactly as it is and reported.

A page that already carries a FAQPage is refreshed from its own <details> pairs, not skipped: when
an answer is corrected on the page, the schema must follow it. Only a schema that already matches is
left alone.

    python3 tools/gen/add_faq_schema.py --dry
    python3 tools/gen/add_faq_schema.py --slug alnaji
    python3 tools/gen/add_faq_schema.py                 # every page that needs it

Idempotent: a second run finds the node and reports "has", so nothing changes.
"""
import argparse
import html
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("game", "ar/game", "fr/game")


def questions(s):
    """[(question, answer)] from the page's own FAQ block, in order."""
    i = s.find('<div class="faq">')
    if i < 0:
        return []
    j = s.find('</div>', i)
    block = s[i:j] if j > i else s[i:]
    out = []
    for m in re.finditer(r"<details>\s*<summary>(.*?)</summary>(.*?)</details>", block, re.S):
        q = re.sub(r"<[^>]+>", "", m.group(1)).strip()
        a = re.sub(r"<[^>]+>", " ", m.group(2)).strip()
        a = re.sub(r"\s+", " ", html.unescape(a)).strip()
        q = html.unescape(q)
        if q and a:
            out.append((q, a))
    return out


def apply_page(p, dry=False):
    s = p.read_text(encoding="utf-8")
    qs = questions(s)
    if not qs:
        return "no-faq"
    m = re.search(r'(<script type="application/ld\+json">)(.*?)(</script>)', s, re.S)
    if not m:
        return "no-jsonld"
    js = json.loads(m.group(2))
    graph = js.get("@graph")
    if not isinstance(graph, list):
        return "no-graph"
    node = next((n for n in graph if n.get("@type") == "FAQPage"), None)
    if node is not None:
        # The page's own <details> pairs are the source, so an existing FAQPage is rewritten from
        # them rather than refused: a page whose visible answer was corrected still carried the old
        # text in its JSON-LD (Main, 15 Dec 2026: 33 English and 32 French pages).
        fresh = [{"@type": "Question", "name": q,
                  "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in qs]
        if node.get("mainEntity") == fresh:
            return "has"
        node["mainEntity"] = fresh
        out = s[:m.start(2)] + json.dumps(js, ensure_ascii=False) + s[m.end(2):]
        if not dry:
            p.write_text(out, encoding="utf-8")
        return "refreshed"
    graph.append({
        "@type": "FAQPage",
        "mainEntity": [{"@type": "Question", "name": q,
                        "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in qs],
    })
    js["@graph"] = graph
    out = s[:m.start(2)] + json.dumps(js, ensure_ascii=False) + s[m.end(2):]
    if not dry:
        p.write_text(out, encoding="utf-8")
    return "added"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry", action="store_true")
    ap.add_argument("--slug")
    args = ap.parse_args()

    counts = {"added": 0, "refreshed": 0, "has": 0, "no-faq": 0, "no-jsonld": 0, "no-graph": 0}
    touched = []
    for lang in LANGS:
        base = ROOT / lang
        if not base.is_dir():
            continue
        for d in sorted(base.iterdir()):
            f = d / "index.html"
            if not f.is_file():
                continue
            if args.slug and d.name != args.slug:
                continue
            r = apply_page(f, args.dry)
            counts[r] = counts.get(r, 0) + 1
            if r in ("added", "refreshed"):
                touched.append(str(f.relative_to(ROOT)))
    print(" | ".join("%s %d" % (k, v) for k, v in counts.items() if v))
    for t in touched[:20]:
        print("  +", t)
    if len(touched) > 20:
        print("  ... %d more" % (len(touched) - 20))
    return 0


if __name__ == "__main__":
    sys.exit(main())
