#!/usr/bin/env python3
"""Our own product pages: one template, the copy in a data file.

The copy lives in tools/gen/own_copy/<slug>.json, one object per language, so the words are
edited there and never in this file. The template only decides where each part goes.
"""
import json, pathlib, sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_own_section as bos

ROOT = pathlib.Path(__file__).resolve().parents[2]
COPY = ROOT / "tools/gen/own_copy"
L = {"en": {"what": "What it is", "features": "Main features", "how": "How to play",
            "shots": "Screenshots", "faq": "Questions", "req": "Requirements",
            "play": "Play now", "game": "Play Arumiz"},
     "ar": {"what": "ما هي", "features": "الميزات", "how": "كيف تلعب", "shots": "صور من اللعبة",
            "faq": "الأسئلة الشائعة", "req": "المتطلبات", "play": "العب الآن", "game": "العب أروميز"},
     "fr": {"what": "Ce que c'est", "features": "Fonctionnalités", "how": "Comment jouer",
            "shots": "Captures", "faq": "Questions", "req": "Configuration requise",
            "play": "Jouer maintenant", "game": "Jouer à Arumiz"}}

CSS = """<style id="pp">
.pp{max-width:900px;margin:0 auto;padding:20px 16px 40px}
.pp h1{font-size:clamp(26px,6vw,40px);margin:10px 0 8px}
.pp-lede{font-size:16.5px;line-height:1.6;color:var(--dim);margin:0 0 16px;max-width:64ch}
.pp-hero{display:grid;gap:16px;grid-template-columns:1fr;align-items:start}
@media(min-width:760px){.pp-hero{grid-template-columns:1.1fr .9fr}}
.pp-art{border:1px solid var(--line);border-radius:16px;overflow:hidden;background:var(--card)}
.pp-art img{display:block;width:100%;height:360px;object-fit:cover;object-position:center top}
.pp h2{font-size:19px;margin:30px 0 10px;padding-left:10px;border-left:3px solid var(--acc)}
.pp p{line-height:1.7;margin:0 0 12px}
.pp-fe{display:grid;gap:12px;grid-template-columns:1fr}
@media(min-width:700px){.pp-fe{grid-template-columns:1fr 1fr}}
.pp-fe div{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 14px}
.pp-fe b{display:block;margin-bottom:4px}
.pp-fe span{color:var(--dim);font-size:14px;line-height:1.55}
.pp ol{padding-inline-start:22px;line-height:1.75;margin:0}
.pp ol li{margin-bottom:8px}
.pp-gal{display:grid;gap:12px;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))}
.pp-gal figure{margin:0}
.pp-gal img{width:100%;border-radius:12px;border:1px solid var(--line);display:block}
.pp-gal figcaption{font-size:12.5px;color:var(--dim);line-height:1.5;margin-top:6px}
.pp-faq h3{font-size:15.5px;margin:16px 0 4px}
.pp-faq p{color:var(--dim);margin:0}
.pp-btn{display:inline-block;padding:12px 20px;border-radius:999px;background:var(--acc);color:var(--onacc,#0A0A0B);font-weight:700;text-decoration:none}
.pp-frame{position:relative;aspect-ratio:3/4;max-height:78vh;margin:8px auto 0;border:1px solid var(--line);border-radius:16px;overflow:hidden;background:var(--card)}
.pp-frame iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
</style>"""


def main() -> int:
    made = []
    for f in sorted(COPY.glob("*.json")):
        data = json.loads(f.read_text(encoding="utf-8"))
        slug = data["slug"]
        for lang in ("en", "ar", "fr"):
            c, t = data["langs"][lang], L[lang]
            shots = "".join('<figure><img src="%s" alt="" loading="lazy"><figcaption>%s</figcaption></figure>'
                            % (s["img"], c["caps"][s["key"]]) for s in data["shots"]
                            if (ROOT / s["img"].lstrip("/")).exists())
            body = (CSS + '<main class="pp">'
                    '<div class="pp-hero"><div><h1>%s</h1><p class="pp-lede">%s</p>'
                    '<a class="pp-btn" href="#play">%s</a></div>'
                    '<div class="pp-art"><img src="%s" alt=""></div></div>'
                    '<h2 id="play">%s</h2>'
                    '<div class="pp-frame"><iframe src="/from-box-games/%s/build/" title="%s" allowfullscreen loading="lazy"></iframe></div>'
                    '<h2>%s</h2>%s'
                    '<h2>%s</h2><div class="pp-fe">%s</div>'
                    '<h2>%s</h2><ol>%s</ol>'
                    '<h2>%s</h2><div class="pp-gal">%s</div>'
                    '<h2>%s</h2><div class="pp-faq">%s</div>'
                    '<h2>%s</h2><p>%s</p>'
                    '<p style="margin-top:26px"><a class="pp-btn" href="#play">%s</a></p>'
                    '</main>'
                    % (c["name"] if "name" in c else data["names"][lang], c["hero"], t["play"],
                       data["art"][lang], t["game"], slug,
                       (c["name"] if "name" in c else data["names"][lang]),
                       t["what"], "".join("<p>%s</p>" % p for p in c["what"]),
                       t["features"], "".join('<div><b>%s</b><span>%s</span></div>' % (x["name"], x["desc"]) for x in c["features"]),
                       t["how"], "".join("<li>%s</li>" % s for s in c["how"]),
                       t["shots"], shots,
                       t["faq"], "".join('<h3>%s</h3><p>%s</p>' % (q["q"], q["a"]) for q in c["faq"]),
                       t["req"], c["req"], t["play"]))
            title = "%s - %s" % (data["names"][lang], bos.T[lang]["h1"])
            canon = "https://boxgames.online" + ("/" if lang == "en" else "/%s/" % lang) + "from-box-games/%s/" % slug
            ld = bos.jsonld({"slug": slug, "kind": "web", "name": data["names"], "desc": data["descs"]}, lang, canon)
            made.append(bos.build(lang, "from-box-games/%s/index.html" % slug, body, title, ld))
    print("build_product_pages: %d pages" % len(made))
    return 0


if __name__ == "__main__":
    sys.exit(main())
