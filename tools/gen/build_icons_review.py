#!/usr/bin/env python3
"""A review page that lists only the games with a house-style icon, so the page is the proof.

Same shell as a game page (the stylesheet and header come out of tools/gen/templates/game-v3.html),
same card, same grid. The only difference is that every card in it carries a house icon, and the
page states how many it holds.

    python3 tools/gen/build_icons_review.py [--out DIR]
"""
import json, os, pathlib, re, subprocess, html

ROOT = pathlib.Path(__file__).resolve().parents[2]
GEN = ROOT / "tools" / "gen"
TITLES = {
    "en": ("House-style icons", "games with the house-style icon, at 240 and 120"),
    "ar": ("أيقونات البيت", "لعبة بأيقونة البيت، بمقاس ٢٤٠ و١٢٠"),
    "fr": ("Icônes maison", "jeux avec l'icône maison, en 240 et 120"),
}


def shipped():
    out = subprocess.run(["git", "ls-files", "assets/icons"], cwd=str(ROOT),
                         capture_output=True, text=True).stdout
    return {"/" + p for p in out.split()}


def main():
    # The list of games that carry OUR icon. Never a filename pattern: every publisher icon on the
    # site is a versioned file too, which is how a v15 filter once counted 391 publisher icons as
    # house icons. Main's ledger is the only source, and it grows, so it is read every run.
    ledger = pathlib.Path(os.environ.get("KEPT_SLUGS", "/downloads/kept-slugs.txt"))
    kept = [l.strip() for l in ledger.read_text(encoding="utf-8").splitlines()
            if l.strip() and not l.startswith("#")]
    icons = json.loads(pathlib.Path("/tmp/iconmap.json").read_text())
    cat = {g["slug"]: g for g in json.loads((GEN / "catalogue.json").read_text(encoding="utf-8"))["games"]}
    have = shipped()
    rows = []
    for slug in kept:
        pair = icons.get(slug)
        if not pair:
            continue
        i240, i120 = pair
        if i240 in have and i120 in have and slug in cat:
            rows.append((slug, cat[slug], i240, i120))
    rows.sort(key=lambda r: r[1].get("cat") or "")
    tpl = (GEN / "templates" / "game-v3.html").read_text(encoding="utf-8")
    css = "\n".join(re.findall(r"<style[^>]*>(.*?)</style>", tpl, re.S))
    out_dir = ROOT / "preview" / "icons"
    for lang, sub in (("en", ""), ("ar", "ar/"), ("fr", "fr/")):
        title, sub_title = TITLES[lang]
        cards = []
        for slug, g, i240, i120 in rows:
            nm = (g.get("name") or {}).get(lang) or (g.get("title") or {}).get(lang) or slug
            cards.append(
                '<a class="ic" href="/game/%s/" title="%s"><img src="%s" alt="%s" width="240" height="240" loading="lazy">'
                '<span>%s</span></a>' % (slug, html.escape(nm), i120, html.escape(nm), html.escape(nm)))
        demo = rows[0]
        nm0 = (demo[1].get("name") or {}).get(lang) or demo[0]
        page = """<!doctype html><html lang="%s" dir="%s"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>%s</title><style>%s
.ic{display:block;text-decoration:none;color:inherit}
.ic img{width:100%%;height:auto;border-radius:16px;background:#12161C}
.ic span{display:block;font-size:12px;margin-top:6px;line-height:1.3}
.icg{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:16px;padding:16px 0}
.sizes{display:flex;align-items:flex-end;gap:24px;padding:18px 0;border-bottom:1px solid #2a3038;margin-bottom:8px}
.sizes figure{margin:0;text-align:center;font-size:12px}
.sizes img{display:block;border-radius:12px;background:#12161C}
</style></head><body>
<header class="top"><div class="wrap row"><a class="brand" href="/">BOX GAMES</a>
<div class="langswitch"><a class="on" href="/preview/icons/">EN</a><a href="/preview/icons/ar/">ع</a><a href="/preview/icons/fr/">FR</a></div></div></header>
<div class="wrap"><h1 style="font-size:22px;margin:18px 0 4px">%s</h1>
<p style="margin:0;color:#9AA6B8">%d %s</p>
<div class="sizes"><figure><img src="%s" width="240" height="240" alt=""><figcaption>240</figcaption></figure>
<figure><img src="%s" width="120" height="120" alt=""><figcaption>120</figcaption></figure>
<figcaption style="font-size:12px;color:#9AA6B8">%s</figcaption></div>
<div class="icg">%s</div></div></body></html>""" % (
            lang, "rtl" if lang == "ar" else "ltr", html.escape(title), css,
            html.escape(title), len(rows), html.escape(sub_title),
            demo[2], demo[3], html.escape(nm0), "".join(cards))
        p = out_dir / sub / "index.html"
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(page, encoding="utf-8")
        print("wrote", p, len(page), "bytes |", len(rows), "cards | ledger", len(kept))


if __name__ == "__main__":
    main()
