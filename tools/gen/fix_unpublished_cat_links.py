"""Pages whose section is unpublished must not link to it as if it were live.

A section is published only when it holds at least eight games (the owner's rule), so a game can
keep its category in the catalogue while its section page is not built. Its own page must then
send readers to the list that really holds it: the back arrow, the "More in X" row and the
JSON-LD breadcrumb all point at the games list and say "All games", instead of linking to a
section that 301s somewhere else. A crumb that lies about where you are is worse than no crumb.
"""
import importlib.util
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location("b2", str(ROOT / "tools/gen/b2.py"))
b2 = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b2)
CATS = set(b2.CATS)

CAT = json.loads((ROOT / "tools/gen/catalogue.json").read_text(encoding="utf-8"))
GAMES = CAT["games"] if isinstance(CAT, dict) else CAT

ALL = {"en": "All games", "ar": "كل الألعاب", "fr": "Tous les jeux"}
MORE = {"en": "More in", "ar": "المزيد في", "fr": "Plus de"}


def main():
    changed = 0
    for g in GAMES:
        cat = g.get("cat")
        if cat in CATS:
            continue
        for lang, pre in (("en", ""), ("ar", "ar/"), ("fr", "fr/")):
            p = ROOT / ("%sgame/%s/index.html" % (pre, g["slug"]))
            if not p.exists():
                continue
            s = old = p.read_text(encoding="utf-8")
            home = "/games/" if lang == "en" else "/%s/games/" % lang
            s = re.sub(r'(<a class="b2-bk" href=")[^"]*(")',
                       lambda m: m.group(1) + home + m.group(2), s, count=1)
            s = re.sub(r'(<div class="b2-nxhead"><span>[^<]*</span><a href=")[^"]*(">)[^<]*(</a>)',
                       lambda m: m.group(1) + home + m.group(2) + MORE[lang] + " " + ALL[lang] + m.group(3),
                       s, count=1)
            s = re.sub(r'"item":\s*"https://boxgames\.online(?:/(?:ar|fr))?/category/%s/"' % re.escape(cat),
                       '"item": "https://boxgames.online%s"' % home, s)
            lab = (b2.LABEL.get(cat) or {}).get(lang)
            if lab:
                s = re.sub(r'"name":\s*"%s"' % re.escape(lab),
                           '"name": "%s"' % ALL[lang], s, count=2)
            if s != old:
                p.write_text(s, encoding="utf-8")
                changed += 1
    print("unpublished-section links rewritten: %d pages" % changed)


if __name__ == "__main__":
    main()
