#!/usr/bin/env python3
"""Our card, and a Playgama-style card, on the same six games.

Measured on playgama.com at a 1600px viewport (real browser, 19 Dec 2026):
  card 372x229 - art wrapper aspect-ratio 16:9 (372x209), border-radius 12px, overflow hidden
  img fills the wrapper, object-fit cover, source 448x252 (16:9)
  title under the art: 12px / weight 500 / rgba(255,255,255,.56), 6px below the image, one line, clipped
  no card background, no border, no shadow; page background dark
  hover: title colour -> rgb(215,184,255)

Row 1 is our card today: 1:1 tile, 12px radius, cream frame drawn by the card, name below.
Row 2 is Playgama's shape at 16:9. Our posters are 1600x1200 (4:3), so cover crops them.
Row 3 is the same shape at 4:3, which is our poster's own ratio and crops nothing.
"""
import html, json, pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
GEN = ROOT / "tools" / "gen"
GAMES = ["bandana-blitz", "crown-guard", "arm-yourself",
         "1-zombie-survival", "grim-spell", "2048-cube"]
T = {
    "en": dict(
        title="Our card, and the Playgama card, on the same six games",
        r1="1 · Our card today — square 1:1 tile, cream frame, name under it",
        r2="2 · Playgama's shape — art fills a 16:9 frame, 12px corners, 12px title under it. Our poster is 4:3, so this crops 25% off the top and bottom",
        r3="3 · The same shape at 4:3 — our poster's own ratio, nothing cropped",
        facts="Measured on playgama.com at 1600px (their page is dark, so their title is white at 56%; on our light page the same title has to be a dark grey): card 372×229, art 372×209 (16:9), radius 12px, art fills the frame with object-fit cover, title 12px weight 500 at 56% white, 6px under the art, one line. No card background, no border, no shadow. Hover turns the title light purple. Their art is 448×252, also 16:9.",
        note="Same six games in all three rows."),
    "ar": dict(
        title="كارتنا، وكارت بلايجاما، على نفس الست ألعاب",
        r1="١ · كارتنا دلوقتي — مربع ١:١، إطار كريمي، والاسم تحته",
        r2="٢ · شكل بلايجاما — الفن مالي إطار ١٦:٩، كورنر ١٢px، والاسم ١٢px تحته. البوستر بتاعنا ٤:٣ فالشكل ده بيقص ٢٥% من فوق وتحت",
        r3="٣ · نفس الشكل بـ٤:٣ — مقاس البوستر بتاعنا بالظبط، مفيش قص",
        facts="مقيس على playgama.com بعرض ١٦٠٠: الكارت ٣٧٢×٢٢٩، الصورة ٣٧٢×٢٠٩ (١٦:٩)، الكورنر ١٢px، الصورة مالية الإطار بـobject-fit cover، والاسم ١٢px وزن ٥٠٠ بلون أبيض ٥٦%، على بعد ٦px تحت الصورة، سطر واحد. مفيش خلفية كارت ولا برواز ولا ظل. الهوفر بيحوّل لون الاسم لبنفسجي فاتح. صورتهم ٤٤٨×٢٥٢، برضه ١٦:٩.",
        note="نفس الست ألعاب في التلات صفوف."),
}


def main():
    cat = {g["slug"]: g for g in json.loads(
        (GEN / "catalogue.json").read_text(encoding="utf-8"))["games"]}
    tpl = (GEN / "templates" / "game-v3.html").read_text(encoding="utf-8")
    css = "\n".join(re.findall(r"<style[^>]*>(.*?)</style>", tpl, re.S))
    extra = """
.g3{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:18px;padding:14px 0 24px}
.b2-c .b2-art{position:relative;display:block;aspect-ratio:1;border-radius:12px;overflow:hidden;background:#26304D;container-type:inline-size}
.b2-c .b2-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.1);transform-origin:center}
.b2-c .b2-art::after{content:"";position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 calc(4.6cqw) #FAF4E1;pointer-events:none;z-index:3}
.b2-c .b2-nm{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;margin:7px 2px 0;font-size:12.5px;font-weight:600;color:#9AA6B8;line-height:normal}
.pg{display:block;text-decoration:none;min-width:0}
.pgc-art{position:relative;border-radius:12px;overflow:hidden;background:#0f1319;display:block}
.r169 .pgc-art{aspect-ratio:16/9}
.r43 .pgc-art{aspect-ratio:4/3}
.pgc-art img{display:block;width:100%;height:100%;object-fit:cover;position:static}
.pgc-nm{display:block;margin-top:6px;font-size:12px;font-weight:500;color:#5A6473;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pg:hover .pgc-nm{color:#7B4FD0}
[data-theme="dark"] .pgc-nm{color:rgba(255,255,255,.56)}
[data-theme="dark"] .pg:hover .pgc-nm{color:rgb(215,184,255)}
.rowh{font-size:15px;margin:24px 0 0;line-height:1.5}
.rowh b{color:#E8543F}
h1{font-size:22px;margin:18px 0 4px}
.note{color:#9AA6B8;font-size:13px;margin:0}
.facts{color:#9AA6B8;font-size:12px;line-height:1.6;margin:26px 0 40px;border-top:1px solid #2a3038;padding-top:12px}
@media(max-width:520px){.g3{grid-template-columns:repeat(2,1fr);gap:12px}}
"""
    for lang in ("en", "ar"):
        t = T[lang]
        r1, r2, r3 = [], [], []
        for s in GAMES:
            nm = (cat.get(s, {}).get("name") or {}).get(lang) or s
            n = html.escape(nm)
            icon = "/assets/icons/%s-240.v15.webp" % s
            post = "/assets/posters/%s-l.webp" % s
            r1.append('<a class="b2-c" href="/game/%s/"><span class="b2-art"><img src="%s" alt="%s" width="240" height="240"></span><span class="b2-nm">%s</span></a>' % (s, icon, n, n))
            r2.append('<a class="pg r169" href="/game/%s/"><span class="pgc-art"><img src="%s" alt="%s"></span><span class="pgc-nm">%s</span></a>' % (s, post, n, n))
            r3.append('<a class="pg r43" href="/game/%s/"><span class="pgc-art"><img src="%s" alt="%s"></span><span class="pgc-nm">%s</span></a>' % (s, post, n, n))
        page = """<!doctype html><html lang="%s" dir="%s"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>%s</title><style>%s%s</style></head><body>
<header class="top"><div class="wrap row"><a class="brand" href="/">BOX GAMES</a>
<div class="langswitch"><a href="/preview/cardshape/"%s>EN</a><a href="/preview/cardshape/ar/"%s>ع</a></div></div></header>
<div class="wrap"><h1>%s</h1><p class="note">%s</p>
<p class="rowh"><b>%s</b></p><div class="g3">%s</div>
<p class="rowh"><b>%s</b></p><div class="g3">%s</div>
<p class="rowh"><b>%s</b></p><div class="g3">%s</div>
<p class="facts">%s</p></div></body></html>""" % (
            lang, "rtl" if lang == "ar" else "ltr", html.escape(t["title"]), css, extra,
            ' class="on"' if lang == "en" else "", ' class="on"' if lang == "ar" else "",
            html.escape(t["title"]), html.escape(t["note"]),
            html.escape(t["r1"]), "".join(r1), html.escape(t["r2"]), "".join(r2),
            html.escape(t["r3"]), "".join(r3), html.escape(t["facts"]))
        p = ROOT / "preview" / "cardshape" / ("" if lang == "en" else "ar/") / "index.html"
        p.parent.mkdir(parents=True, exist_ok=True)
        p.write_text(page, encoding="utf-8")
        print("wrote", p, len(page))


if __name__ == "__main__":
    main()
