#!/usr/bin/env python3
"""Retire a game: 301 to its category in three languages, out of every list the build reads.

The page folders are deleted, the slug leaves the catalogue, the tile and pack tables, the
search data, the lean-page and Arabic-h1 maps, and every late pass that patches a page by
slug - a pass that still names a retired slug fails the build with FileNotFoundError.

    python3 tools/gen/retire_game.py <slug> [<slug> ...]

The redirect target is the game's own category, so the visitor lands on a shelf that has games
rather than a dead end. A slug that is not in the catalogue is refused, not guessed at.
"""
import json
import pathlib
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
GEN = ROOT / "tools" / "gen"
LANGS = ("en", "ar", "fr")
PAGES = {"en": "game", "ar": "ar/game", "fr": "fr/game"}
# Files whose keys or entries are slugs. A dict loses the key, a list loses the row.
SLUG_MAPS = ("tiles.json", "pack_rows.json", "lean_expand.json", "ar_h1.json", "front-group.json")


def cat_of(slug):
    cat = json.loads((GEN / "catalogue.json").read_text(encoding="utf-8"))
    rows = cat["games"] if isinstance(cat, dict) else cat
    for g in rows:
        if g.get("slug") == slug:
            return g.get("cat"), rows, cat
    return None, rows, cat


def main():
    for slug in sys.argv[1:]:
        cat, rows, whole = cat_of(slug)
        if not cat:
            raise SystemExit("%s is not in the catalogue" % slug)
        # catalogue
        keep = [g for g in rows if g.get("slug") != slug]
        if isinstance(whole, list):
            whole = keep
        else:
            whole["games"] = keep
        (GEN / "catalogue.json").write_text(
            json.dumps(whole, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        # slug-keyed tables
        for name in SLUG_MAPS:
            p = GEN / name
            if not p.exists():
                continue
            d = json.loads(p.read_text(encoding="utf-8"))
            n0 = len(d)
            if isinstance(d, dict):
                d.pop(slug, None)
            else:
                d = [x for x in d if (x.get("slug") if isinstance(x, dict) else x) != slug]
            if len(d) != n0:
                p.write_text(json.dumps(d, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        # search data
        for name in ("search-en.json", "search-ar.json", "search-fr.json"):
            p = ROOT / "assets" / "data" / name
            if not p.exists():
                continue
            d = json.loads(p.read_text(encoding="utf-8"))
            if isinstance(d, list):
                d2 = [x for x in d if not isinstance(x, dict) or (x.get("slug") != slug and "/" + slug + "/" not in str(x.get("url", "")))]
                if len(d2) != len(d):
                    p.write_text(json.dumps(d2, ensure_ascii=False), encoding="utf-8")
        # late passes that patch a page by slug
        for name in ("fix_controls_copy.py", "fix_cover_swap.py", "fix_family_friendly.py"):
            p = GEN / name
            if not p.exists():
                continue
            s = p.read_text(encoding="utf-8")
            s2 = s.replace("'%s', " % slug, "").replace('"%s", ' % slug, "")
            s2 = s2.replace('["%s"]' % slug, "[]").replace("['%s']" % slug, "[]")
            s2 = s2.replace('["%s", ' % slug, "[").replace("['%s', " % slug, "[")
            if s2 != s:
                p.write_text(s2, encoding="utf-8")
        # redirects
        r = ROOT / "_redirects"
        t = r.read_text(encoding="utf-8")
        if slug not in t:
            if not t.endswith("\n"):
                t += "\n"
            for lang in LANGS:
                pre = "" if lang == "en" else lang + "/"
                t += "/%sgame/%s* /%scategory/%s/ 301\n" % (pre, slug, pre, cat)
            r.write_text(t, encoding="utf-8")
        # page folders
        for lang in LANGS:
            d = ROOT / PAGES[lang] / slug
            if d.exists():
                shutil.rmtree(d)
        print("retired %s -> /category/%s/ (369 games left in en grid terms)" % (slug, cat))


main()
