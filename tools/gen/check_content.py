#!/usr/bin/env python3
"""Content gate for game pages.

A game page passes only if each of en/ar/fr carries real article prose:
at least MIN_WORDS words inside <p> elements across at least MIN_PARAS paragraphs.
Navigation, the feature strip, related-game link lists and the footer are stripped
before counting, so a page cannot pass on link text.

Pages listed in thin_allowlist.json are the 236 pack pages that shipped thin
before the rule existed. They are reported, not fatal, so the build keeps working
while their copy is written. Any other page below the floor fails the run.
"""
import json, re, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
MIN_WORDS = 400
MIN_PARAS = 8
ALLOW = set(json.load(open(ROOT / "tools/gen/thin_allowlist.json")))

STRIP = [
    (r"<script.*?</script>", ""), (r"<style.*?</style>", ""),
    (r"<nav.*?</nav>", ""), (r"<footer.*?</footer>", ""),
    (r"<header.*?</header>", ""), (r"<aside.*?</aside>", ""),
]

def measure(html):
    s = html
    for pat, rep in STRIP:
        s = re.sub(pat, rep, s, flags=re.S)
    ps = re.findall(r"<p[^>]*>(.*?)</p>", s, flags=re.S)
    t = re.sub(r"<[^>]+>", " ", " ".join(ps))
    t = re.sub(r"&[a-z]+;", " ", t)
    words = [w for w in t.split() if any(c.isalnum() for c in w)]
    return len(words), len(ps)

def pages():
    for base, lang in (("game", "en"), ("ar/game", "ar"), ("fr/game", "fr")):
        for f in sorted((ROOT / base).glob("*/index.html")):
            yield lang, f.parent.name, f

def main():
    known, failing = [], []
    for lang, slug, f in pages():
        w, n = measure(f.read_text(encoding="utf-8", errors="ignore"))
        if w < MIN_WORDS or n < MIN_PARAS:
            row = {"lang": lang, "slug": slug, "words": w, "paras": n}
            (known if slug in ALLOW else failing).append(row)
    langs = {}
    for r in known:
        langs[r["lang"]] = langs.get(r["lang"], 0) + 1
    print(f"content gate: floor {MIN_WORDS} words / {MIN_PARAS} paragraphs per language")
    print(f"known thin (allowlisted, pre-rule pack pages): {len(known)}  {langs}")
    print(f"FAILING: {len(failing)}")
    for r in failing[:40]:
        print(f"  {r['lang']:2s} {r['slug']:40s} {r['words']:5d} words {r['paras']:3d} paras")
    if failing:
        json.dump(failing, open("/tmp/content-fail.json", "w"), indent=1)
        return 1
    return 0

if __name__ == "__main__":
    sys.exit(main())
