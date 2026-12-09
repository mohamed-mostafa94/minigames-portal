#!/usr/bin/env python3
"""Rebuild the FAQPage JSON-LD of three pages from their visible FAQ, then validate it.
Runs after apply_recut so structured data always equals what the page shows."""
import html, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SLUGS = ["10x10-block-puzzle-classic", "arrow-escape-maze-puzzle", "ball-sort-puzzle-game"]
PATH = ["game/%s/index.html", "ar/game/%s/index.html", "fr/game/%s/index.html"]


def txt(t):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", t))).strip()


bad = 0
n = 0
for slug in SLUGS:
    for pt in PATH:
        p = ROOT / (pt % slug)
        if not p.exists():
            continue
        s = p.read_text(encoding="utf-8")
        qa = [(txt(a), txt(b)) for a, b in re.findall(r"<details[^>]*>\s*<summary>(.*?)</summary>\s*<p>(.*?)</p>\s*</details>", s, re.S)]
        m = re.search(r'(<script type="application/ld\+json">)(.*?)(</script>)', s, re.S)
        if not qa or not m:
            continue
        data = json.loads(m.group(2))
        graph = data["@graph"]
        faq = [g for g in graph if g.get("@type") == "FAQPage"]
        if not faq:
            continue
        faq[0]["mainEntity"] = [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in qa]
        out = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
        out = out.replace("</", "<\\/")
        new = s[:m.start(2)] + out + s[m.end(2):]
        json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', new, re.S).group(1))
        got = [(q["name"], q["acceptedAnswer"]["text"]) for q in faq[0]["mainEntity"]]
        if got != qa:
            bad += 1
        if new != s:
            p.write_text(new, encoding="utf-8")
            n += 1
print("regen_faq_ld: %d pages rewritten, %d mismatches" % (n, bad))
sys.exit(1 if bad else 0)
