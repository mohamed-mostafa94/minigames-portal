"""Every Arabic h1 carries the English name once, after a dash, behind the Arabic term.

The owner's rule is that the term Arabic speakers search leads, and the standing rule is that the
game's own name is on the page. Where a page was re-led into Arabic only, both have to fit, so the
English name goes after a dash behind the Arabic term: "لعبة كرة السلة — Basketball Stars عبر
الإنترنت – ...". The dash is what the owner picked over brackets on 9 Dec.

Only h1s that carry no Latin name are touched, so an h1 that already names the game is left alone.
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
CAT = json.loads((ROOT / "tools" / "gen" / "catalogue.json").read_text(encoding="utf-8"))
GAMES = CAT if isinstance(CAT, list) else CAT.get("games", [])
NAME = {g["slug"]: (g.get("name", {}) or {}).get("en", "") for g in GAMES}

LATIN = re.compile(r"[A-Za-z]{3}")
BEFORE = (" عبر الإنترنت", " أونلاين", " على الإنترنت")


def main():
    changed = 0
    for p in sorted(ROOT.glob("ar/game/*/index.html")):
        slug = p.parent.name
        en = (NAME.get(slug) or "").strip()
        if not en:
            continue
        s = p.read_text(encoding="utf-8")
        m = re.search(r"(<h1[^>]*>)(.*?)(</h1>)", s, re.S)
        if not m:
            continue
        h1 = m.group(2)
        if LATIN.search(h1) or en.lower() in h1.lower() or ("(%s)" % en) in h1:
            continue
        for marker in BEFORE:
            if marker in h1:
                new = h1.replace(marker, " \u2014 %s%s" % (html.escape(en, quote=False), marker), 1)
                break
        else:
            new = h1.rstrip() + " \u2014 %s" % html.escape(en, quote=False)
        s = s[:m.start(2)] + new + s[m.end(2):]
        p.write_text(s, encoding="utf-8")
        changed += 1
    print("ar h1 dash: %d pages" % changed)


if __name__ == "__main__":
    main()
