"""The Arabic h1 leads with an Arabic term and carries the English name after a dash.

176 of the Arabic pages had an h1 that opened with the English name only ("Gold Mine عبر الإنترنت
– العب مجاناً وبدون تحميل"), which gives an Arabic reader no Arabic term and gives the page no
Arabic phrase to rank for. The owner's rule is Arabic term first, the English name after a dash,
then the rest of the line (he chose the dash over brackets on 9 Dec). Descriptors come from two tables: ar_titles.json (its text before the
dash) for the pages that have one, and ar_h1.json for the rest.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TITLES = json.loads((ROOT / "tools" / "gen" / "ar_titles.json").read_text(encoding="utf-8"))
H1S = json.loads((ROOT / "tools" / "gen" / "ar_h1.json").read_text(encoding="utf-8"))
CAT = json.loads((ROOT / "tools" / "gen" / "catalogue.json").read_text(encoding="utf-8"))
ROWS = CAT["games"] if isinstance(CAT, dict) else CAT
NAME = {r["slug"]: r["name"]["en"] for r in ROWS}

DESC = {s: t.split(" — ")[0] for s, t in TITLES.items()}
DESC.update(H1S)

AR = re.compile(r"[\u0600-\u06FF]")


def main():
    changed = 0
    missing = []
    for slug, desc in DESC.items():
        p = ROOT / "ar" / "game" / slug / "index.html"
        if not p.exists():
            missing.append(slug)
            continue
        s = old = p.read_text(encoding="utf-8")
        m = re.search(r"(<h1[^>]*>)(.*?)(</h1>)", s, re.S)
        if not m:
            raise SystemExit("%s: no h1" % slug)
        text = re.sub("<[^>]+>", "", m.group(2)).strip()
        en = NAME[slug]
        if AR.match(text) and ("\u2014 %s " % en) in text:
            continue  # already the dash form
        mm = re.match(r"^(.*?)\s*عبر الإنترنت(.*)$", text, re.S)
        if not mm:
            raise SystemExit("%s: h1 has no عبر الإنترنت tail: %r" % (slug, text[:60]))
        new = "%s \u2014 %s عبر الإنترنت%s" % (desc, en, mm.group(2))
        s = s[:m.start(2)] + new + s[m.end(2):]
        if s != old:
            p.write_text(s, encoding="utf-8")
            changed += 1
    if missing:
        raise SystemExit("REFUSED: no Arabic page for %s" % ", ".join(sorted(missing)))
    print("ar h1 lead: %d in the table, %d changed" % (len(DESC), changed))


if __name__ == "__main__":
    main()
