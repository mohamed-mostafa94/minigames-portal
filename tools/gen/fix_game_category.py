#!/usr/bin/env python3
"""Give a game page the category its catalogue entry names, in the page's own language.

rope-chef-cut-and-cook and save-the-pets shipped with the chip "Shooting" and the breadcrumb
"EN" while the catalogue says puzzle. Two causes, both fixed here for the pages already built:
the SPECS entry carried no crumb_href, so the chip was inherited from the template base page;
and category_display.py read the language switch as the category name, so the crumb and the
JSON-LD genre came out as "EN" / "FR" / the Arabic letter.

Sources, nothing typed twice:
  tools/gen/catalogue.json   which category a slug belongs to
  tools/gen/subtags.json     the category's short label per language (chip, breadcrumb)
  the site's own long label  the JSON-LD genre, read from an already-correct page of the same
                             category so structured data keeps the wording Google already has

    python3 tools/gen/fix_game_category.py --slug rope-chef-cut-and-cook            # report
    python3 tools/gen/fix_game_category.py --slug rope-chef-cut-and-cook --write    # apply
"""
import argparse
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2] if len(pathlib.Path(__file__).resolve().parents) > 2 else pathlib.Path.cwd()
LANGS = [("en", ""), ("ar", "ar/"), ("fr", "fr/")]
SITE = "https://boxgames.online"
CHIP = re.compile(r'<a class="chip" href="[^"]*">[^<]*</a>')
CRUMBS = re.compile(r'(<nav class="crumbs"[^>]*>.*?</nav>)', re.S)
CRUMB_CAT = re.compile(r'(<a href=")([^"]*category/[a-z-]+/)(">)([^<]*)(</a>)')
LD = re.compile(r'(<script type="application/ld\+json">)(.*?)(</script>)', re.S)


def labels():
    cats = json.loads((ROOT / "tools/gen/subtags.json").read_text(encoding="utf-8"))["cats"]
    return {slug: (v.get("label") or {}) for slug, v in cats.items()}


def catalogue():
    games = json.loads((ROOT / "tools/gen/catalogue.json").read_text(encoding="utf-8"))["games"]
    return {g["slug"]: g for g in games}


def long_label(cat, lang):
    """The wording already in the site's structured data for this category.

    Read from a page of the same category that is known correct, so a new page joins the
    existing wording instead of inventing a second name for the same shelf.
    """
    for slug, g in catalogue().items():
        if g.get("cat") != cat:
            continue
        p = ROOT / LANGS[[l for l, _ in LANGS].index(lang)][1] / "game" / slug / "index.html"
        if not p.exists():
            continue
        m = LD.search(p.read_text(encoding="utf-8"))
        if not m:
            continue
        try:
            js = json.loads(m.group(2))
        except ValueError:
            continue
        for node in js.get("@graph", []):
            if node.get("@type") == "VideoGame" and node.get("genre"):
                g = node["genre"]
                # never take the wording from a page that carries the language code where the
                # category name belongs - that is the defect this script is repairing
                if isinstance(g, str) and len(g) > 2 and g.upper() not in ("EN", "FR", "AR"):
                    return g
    return None


def fix(html, lang, prefix, cat, short, long_):
    n = {"chip": 0, "crumb": 0, "ld": 0}
    href = "/%scategory/%s/" % (prefix, cat)

    def chip(m):
        n["chip"] += 1
        return '<a class="chip" href="%s">%s</a>' % (href, short)
    html = CHIP.sub(chip, html, count=1)

    def crumbs(m):
        block = m.group(1)

        def one(mm):
            n["crumb"] += 1
            return mm.group(1) + href + mm.group(3) + short + mm.group(5)
        return CRUMB_CAT.sub(one, block, count=1)
    html = CRUMBS.sub(crumbs, html, count=1)

    def ld(m):
        try:
            js = json.loads(m.group(2))
        except ValueError:
            return m.group(0)
        touched = False
        for node in js.get("@graph", []):
            if node.get("@type") == "VideoGame":
                if long_ and node.get("genre") != long_:
                    node["genre"] = long_
                    touched = True
                url = node.get("url")
                if isinstance(url, str) and SITE + "//" in url:
                    node["url"] = url.replace(SITE + "//", SITE + "/")
                    touched = True
            if node.get("@type") == "BreadcrumbList":
                items = node.get("itemListElement") or []
                if len(items) > 1:
                    it = items[1]
                    if long_ and it.get("name") != long_:
                        it["name"] = long_
                        touched = True
                    if it.get("item") != SITE + href:
                        it["item"] = SITE + href
                        touched = True
        if touched:
            n["ld"] += 1
            return m.group(1) + json.dumps(js, ensure_ascii=False) + m.group(3)
        return m.group(0)
    html = LD.sub(ld, html, count=1)
    return html, n


def main() -> int:
    global ROOT
    ap = argparse.ArgumentParser()
    ap.add_argument("--slug", action="append", required=True)
    ap.add_argument("--write", action="store_true")
    ap.add_argument("--root", default=str(ROOT))
    a = ap.parse_args()
    ROOT = pathlib.Path(a.root)
    games, labs = catalogue(), labels()
    total = {"chip": 0, "crumb": 0, "ld": 0, "pages": 0, "skipped": 0}
    for slug in a.slug:
        g = games.get(slug)
        if not g:
            print("%s: not in the catalogue, left alone" % slug)
            total["skipped"] += 1
            continue
        cat = g["cat"]
        short_by_lang = {l: (labs.get(cat, {}).get(l) or cat) for l, _ in LANGS}
        for lang, prefix in LANGS:
            p = ROOT / prefix / "game" / slug / "index.html"
            if not p.exists():
                print("%s %s: no page" % (slug, lang))
                continue
            before = p.read_text(encoding="utf-8")
            after, n = fix(before, lang, prefix, cat, short_by_lang[lang], long_label(cat, lang))
            if after != before:
                total["pages"] += 1
                for k in ("chip", "crumb", "ld"):
                    total[k] += n[k]
                print("%-26s %-3s chip=%d crumb=%d jsonld=%d -> %s %s"
                      % (slug, lang, n["chip"], n["crumb"], n["ld"], short_by_lang[lang],
                         long_label(cat, lang)))
                if a.write:
                    p.write_text(after, encoding="utf-8")
    print("pages %(pages)d · chip %(chip)d · crumb %(crumb)d · jsonld %(ld)d · skipped %(skipped)d"
          % total)
    return 0


if __name__ == "__main__":
    sys.exit(main())
