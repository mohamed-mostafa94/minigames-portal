"""Arabic title tags lead with the Arabic name, not with "العب".

The template wrote "العب <English name> عبر الإنترنت مجاناً وبدون تحميل", which buries the words
Arabic speakers actually search. The owner's rule is the Arabic name first, then the offer, the
same shape as the 37-row catalogue. Strings live in ar_titles.json so they are one table, and this
runs in the build steps so a rebuild cannot put the template back.
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TITLES = json.loads((ROOT / "tools" / "gen" / "ar_titles.json").read_text(encoding="utf-8"))
H1S = json.loads((ROOT / "tools" / "gen" / "ar_h1.json").read_text(encoding="utf-8"))
CAT = json.loads((ROOT / "tools" / "gen" / "catalogue.json").read_text(encoding="utf-8"))
ROWS = CAT["games"] if isinstance(CAT, dict) else CAT
NAME = {r["slug"]: ((r.get("name") or {}).get("en")
                        or re.split(r"\s+(?:online\s+)?[–-]\s+", ((r.get("title") or {}).get("en") or r["slug"]))[0].strip())
        for r in ROWS}
AR = re.compile(r"[\u0600-\u06FF]")
# The rest of the Arabic catalogue: same descriptor table as the h1, so the two never disagree.
for slug, desc in H1S.items():
    if slug not in TITLES and slug in NAME:
        TITLES[slug] = "%s — %s مجاناً في متصفحك" % (desc, NAME[slug])


def _norm(title, desc):
    """A title never opens with العب and stays short enough to read in a result list."""
    title = title.replace("العب ", "").replace("  ", " ")
    if len(title) > 62:
        title = "%s — مجاناً في متصفحك" % desc
    return title


def main():
    changed = 0
    for slug, title in TITLES.items():
        title = _norm(title, title.split(" — ")[0])
        p = ROOT / "ar" / "game" / slug / "index.html"
        if not p.exists():
            raise SystemExit("REFUSED: %s has no Arabic page" % slug)
        s = old = p.read_text(encoding="utf-8")
        if "<!-- writer:start -->" in s:
            continue  # the writer's own Arabic title wins over this table
        m = re.search(r"<title>(.*?)</title>", s, re.S)
        cur = m.group(1) if m else ""
        if AR.match(cur.strip()) and "العب" not in cur and len(cur) <= 65:
            continue  # an earlier pass already gave this page a leading Arabic title
        s, n = re.subn(r"<title>.*?</title>",
                       "<title>%s</title>" % html.escape(title, quote=False), s, count=1, flags=re.S)
        if n != 1:
            raise SystemExit("%s: title not found exactly once" % slug)
        if s != old:
            p.write_text(s, encoding="utf-8")
            changed += 1
    print("ar titles: %d in the table, %d changed" % (len(TITLES), changed))


if __name__ == "__main__":
    main()
