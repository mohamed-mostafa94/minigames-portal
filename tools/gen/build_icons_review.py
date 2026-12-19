#!/usr/bin/env python3
"""A review page that lists only the games whose icon we made ourselves.

Two inputs, both external and both read on every run:

  KEPT_SLUGS      the desk's list of slugs that keep a house icon (default /downloads/kept-slugs.txt)
  PRODUCED_FILES  the desk's list of files it actually produced, one line per slug: "<slug> <path>"

A slug is rendered only when the desk names the file. A file that happens to exist under the slug is
not evidence that we made it - publisher art sits under the same slug - and filling an unmatched
slot with whatever is there is the one lie that would hurt him most. Unmatched slugs are drawn as
empty slots, and the page states both counts.

    KEPT_SLUGS=/downloads/kept-slugs.txt PRODUCED_FILES=/downloads/desk-files.txt \
        python3 tools/gen/build_icons_review.py
"""
import html
import json
import os
import pathlib
import re
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[2]
GEN = ROOT / "tools" / "gen"
TITLES = {
    "en": ("House-style icons", "games with the house-style icon, at 240 and 120"),
    "ar": ("أيقونات البيت", "لعبة بأيقونة البيت، بمقاس ٢٤٠ و١٢٠"),
    "fr": ("Icônes maison", "jeux avec l'icône maison, en 240 et 120"),
}
WAITING = {"en": "no house icon yet", "ar": "مفيش أيقونة لسه", "fr": "pas encore d'icône"}
SLOTS = {"en": "slots waiting for the desk's file list",
         "ar": "خانة مستنية ليستة ملفات الديسك",
         "fr": "emplacements en attente de la liste du desk"}


def shipped():
    out = subprocess.run(["git", "ls-files", "assets/icons"], cwd=str(ROOT),
                         capture_output=True, text=True).stdout
    return {"/" + p for p in out.split()}


def main():
    files = {}
    fl = os.environ.get("PRODUCED_FILES", "")
    if fl and pathlib.Path(fl).exists():
        for line in pathlib.Path(fl).read_text(encoding="utf-8").splitlines():
            parts = line.split(None, 1)
            if len(parts) == 2:
                files[parts[0].strip()] = parts[1].strip()
    ledger = pathlib.Path(os.environ.get("KEPT_SLUGS", "/downloads/kept-slugs.txt"))
    kept = [l.strip() for l in ledger.read_text(encoding="utf-8").splitlines()
            if l.strip() and not l.startswith("#")]
    cat = {g["slug"]: g for g in json.loads(
        (GEN / "catalogue.json").read_text(encoding="utf-8"))["games"]}
    have = shipped()

    rows, unmatched = [], []
    for slug in kept:
        path = files.get(slug)
        if not path or path not in have or slug not in cat:
            unmatched.append(slug)
            continue
        rows.append((slug, cat[slug], path))
    rows.sort(key=lambda r: r[1].get("cat") or "")

    tpl = (GEN / "templates" / "game-v3.html").read_text(encoding="utf-8")
    css = "\n".join(re.findall(r"<style[^>]*>(.*?)</style>", tpl, re.S))
    out_dir = ROOT / "preview" / "icons"

    for lang, sub in (("en", ""), ("ar", "ar/"), ("fr", "fr/")):
        title, sub_title = TITLES[lang]
        cards = []
        for slug, g, path in rows:
            nm = (g.get("name") or {}).get(lang) or (g.get("title") or {}).get(lang) or slug
            cards.append('<a class="ic" href="/game/%s/" title="%s"><img src="%s" alt="%s" '
                         'width="240" height="240" loading="lazy"><span>%s</span></a>'
                         % (slug, html.escape(nm), path, html.escape(nm), html.escape(nm)))
        for slug in unmatched:
            nm = ((cat.get(slug, {}).get("name") or {}).get(lang)) or slug
            cards.append('<span class="ic empty"><b>%s</b><i>%s</i></span>'
                         % (html.escape(nm), html.escape(WAITING[lang])))

        sizes_html = ""
        if rows:
            demo = rows[0]
            nm0 = (demo[1].get("name") or {}).get(lang) or demo[0]
            sizes_html = (
                '<div class="sizes"><figure><img src="%s" width="240" height="240" alt="">'
                '<figcaption>240</figcaption></figure>'
                '<figure><img src="%s" width="120" height="120" alt="">'
                '<figcaption>120</figcaption></figure>'
                '<figcaption style="font-size:12px;color:#9AA6B8">%s</figcaption></div>'
                % (demo[2], demo[2], html.escape(nm0)))

        page = """<!doctype html><html lang="%s" dir="%s"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>%s</title><style>%s
.ic{display:block;text-decoration:none;color:inherit}
.ic img{width:100%%;height:auto;border-radius:16px;background:#12161C}
.ic span{display:block;font-size:12px;margin-top:6px;line-height:1.3}
.ic.empty{border:1px dashed #C9CFD8;border-radius:16px;min-height:120px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:8px;text-align:center}
.ic.empty b{font-size:11px;font-weight:600;color:#5A6473;line-height:1.25}
.ic.empty i{font-size:10px;font-style:normal;color:#9AA6B8}
.icg{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:16px;padding:16px 0}
.sizes{display:flex;align-items:flex-end;gap:24px;padding:18px 0;border-bottom:1px solid #2a3038;margin-bottom:8px}
.sizes figure{margin:0;text-align:center;font-size:12px}
.sizes img{display:block;border-radius:12px;background:#12161C}
</style></head><body>
<header class="top"><div class="wrap row"><a class="brand" href="/">BOX GAMES</a>
<div class="langswitch"><a href="/preview/icons/"%s>EN</a><a href="/preview/icons/ar/"%s>ع</a><a href="/preview/icons/fr/"%s>FR</a></div></div></header>
<div class="wrap"><h1 style="font-size:22px;margin:18px 0 4px">%s</h1>
<p style="margin:0;color:#9AA6B8">%d %s</p>
%s
<div class="icg">%s</div></div></body></html>""" % (
            lang, "rtl" if lang == "ar" else "ltr", html.escape(title), css,
            ' class="on"' if lang == "en" else "", ' class="on"' if lang == "ar" else "",
            ' class="on"' if lang == "fr" else "",
            html.escape(title), len(rows),
            html.escape(sub_title) + " · " + str(len(unmatched)) + " " + SLOTS[lang],
            sizes_html, "".join(cards))
        p = out_dir / sub / "index.html"
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(page, encoding="utf-8")
        print("wrote %s (%d bytes) | rendered %d | unmatched %d | ledger %d"
              % (p, len(page), len(rows), len(unmatched), len(kept)))


if __name__ == "__main__":
    main()
