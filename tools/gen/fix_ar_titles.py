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


def main():
    changed = 0
    for slug, title in TITLES.items():
        p = ROOT / "ar" / "game" / slug / "index.html"
        if not p.exists():
            raise SystemExit("REFUSED: %s has no Arabic page" % slug)
        s = old = p.read_text(encoding="utf-8")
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
