#!/usr/bin/env python3
"""Build a GameMonetize game page in EN, AR and FR from the Colony Flow pages.

The Colony Flow pages are the shape every GameMonetize page takes: a landscape or
portrait stage on /play-ext/, an info card, controls, an article and an FAQ. This
script clones that shape and swaps in the new game's spec and copy.

Copy lives in tmpcopy/<slug>/<lang>.txt with the same ==TITLE / ==DESC / ==LEDE /
==ALT / ==ARTICLE / ==FAQ blocks Colony Flow used.

Usage:
  python3 tools/gen/build_gm.py spin-unlock            # writes into the tree
  python3 tools/gen/build_gm.py spin-unlock --dry      # writes to /tmp/build-preview
"""
import re, json, sys, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
TEMPLATE_SLUG = "colony-flow"
LANGS = ["en", "ar", "fr"]
OUT = {"en": "game", "ar": "ar/game", "fr": "fr/game"}

# Per-game facts. geometry: the stage takes the poster's real pixel size.
#   --gar / --garr / --garp  aspect ratio for the frame
#   --gpos / --gposr         poster crop ratio
SPECS = {
    "spin-unlock": dict(
        title="Spin Unlock",
        alt="spin unlock",
        category="Puzzle & Brain",
        embed="https://html5.gamemonetize.co/tomaqfpg5l98810hidkyiypg9fkk85jh/",
        w=800, h=600,
        poster=(960, 720),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Click a ring to turn it, drag to turn it either way", "اضغط الحلقة لتدويرها، واسحب لتدويرها في الاتجاهين", "Cliquez une bague pour la tourner, faites glisser pour la tourner dans les deux sens"),
    ),
    "erase-the-extra-part": dict(
        title="Erase the Extra Part",
        alt="erase the extra part",
        category="Puzzle & Brain",
        embed="https://html5.gamemonetize.co/40j98jc2cyizwzevhlf25l92mcaoa8z4/",
        w=800, h=600,
        poster=(960, 720),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Drag across the part you want to erase", "اسحب على الجزء الذي تريد محوه", "Faites glisser sur la partie à effacer"),
    ),
}

def lang_of(lang):
    return {"en": "en", "ar": "ar", "fr": "fr"}[lang]

def parse_copy(slug, lang):
    p = ROOT / "tmpcopy" / slug / f"{lang}.txt"
    if not p.exists():
        return None
    raw = p.read_text(encoding="utf-8")
    parts = {}
    for block in raw.split("==")[1:]:
        head, _, body = block.partition("\n")
        parts[head.strip()] = body.strip()
    for need in ("TITLE", "DESC", "LEDE", "ALT", "ARTICLE", "FAQ"):
        if need not in parts:
            raise SystemExit(f"{p}: missing =={need}")
    return parts

def build(slug, lang, dry=False):
    spec = SPECS[slug]
    p = parse_copy(slug, lang)
    if p is None:
        print(f"  {lang}: no copy file, skipped")
        return None
    tpl = ROOT / OUT[lang] / TEMPLATE_SLUG / "index.html"
    s = tpl.read_text(encoding="utf-8")
    # The related grid at the bottom keeps the template's tiles as they are: those
    # are other games, and none of them is the page being built. So nothing is
    # renamed wholesale; each URL below is set explicitly.
    def url_for(l):
        return "https://boxgames.online/" + ("" if l == "en" else l + "/") + "game/" + slug + "/"

    def once(pattern, repl, what):
        nonlocal s
        n = len(re.findall(pattern, s, flags=re.S))
        if n != 1:
            raise SystemExit(f"{slug}:{lang}: {what} matched {n} times, need 1")
        s = re.sub(pattern, repl, s, count=1, flags=re.S)

    # head
    once(r"<title>.*?</title>", "<title>%s</title>" % p["TITLE"], "title")
    d = p["DESC"]
    for pat in (r'(<meta name="description" content=")[^"]*(")',
                r'(<meta property="og:description" content=")[^"]*(")',
                r'(<meta name="twitter:description" content=")[^"]*(")'):
        s = re.sub(pat, lambda m: m.group(1) + d + m.group(2), s)
    once(r'(<meta property="og:title" content=")[^"]*(")', lambda m: m.group(1) + p["TITLE"] + m.group(2), "og:title")
    once(r'(<meta name="twitter:title" content=")[^"]*(")', lambda m: m.group(1) + p["TITLE"] + m.group(2), "twitter:title")
    once(r'<link rel="canonical" href="[^"]+"', '<link rel="canonical" href="%s"' % url_for(lang), "canonical")
    def _hl(m):
        l = m.group(2)
        return m.group(1) + url_for("en" if l in ("en", "x-default") else l) + m.group(3)
    s = re.sub(r'(<link rel="alternate" hreflang=")(en|ar|fr|x-default)(" href=")[^"]+(")', lambda m: m.group(1)+m.group(2)+m.group(3)+url_for("en" if m.group(2) in ("en","x-default") else m.group(2))+m.group(4), s)
    once(r'(<meta property="og:url" content=")[^"]+(")', lambda m: m.group(1) + url_for(lang) + m.group(2), "og:url")
    # poster: shot path, preload, og:image, natural size
    s = s.replace('assets/shots/%s-1-v1.webp' % TEMPLATE_SLUG, 'assets/shots/%s-1-v1.webp' % slug)
    pw, ph = spec["poster"]
    once(r'(<img class="poster-bg"[^>]*width=")\d+(" height=")\d+(")',
         lambda m: m.group(1) + str(pw) + m.group(2) + str(ph) + m.group(3), "poster size")
    # stage geometry from the poster's real size
    gar = f"{pw}/{ph}"
    garr = "%.5f" % (ph / pw)
    garp = "%.5f" % (pw / ph)
    geom = f"--gar:{gar};--garr:{garr};--garp:{garp};--gpos:{ph}/{pw};--gposr:{garr}"
    once(r"--gar:\d+/\d+;--garr:[\d.]+;--garp:[\d.]+;--gpos:\d+/\d+;--gposr:[\d.]+", geom, "geometry")
    land = pw > ph
    once(r'class="stage stage-(?:port|land)"', 'class="stage stage-%s"' % ("land" if land else "port"), "stage class")
    # the embed
    src = ("../../play-ext/?u=%s&t=%s&w=%d&h=%d&l=en&nr=1"
           % (spec["embed"].replace(":", "%3A").replace("/", "%2F"),
              spec["title"].replace(" ", "+"), spec["w"], spec["h"]))
    once(r'data-src="[^"]*play-ext[^"]*"', 'data-src="%s"' % src, "embed")
    # copy blocks
    once(r'(<p class="lede">).*?(</p>)', lambda m: m.group(1) + p["LEDE"] + m.group(2), "lede")
    once(r'(<p class="altnames">).*?(</p>)', lambda m: m.group(1) + p["ALT"] + m.group(2), "altnames")
    once(r'<div class="article">.*?\n</div>', '<div class="article">\n' + p["ARTICLE"] + '\n</div>', "article")
    once(r'<div class="faq">.*?\n</div>', '<div class="faq">\n' + p["FAQ"] + '\n</div>', "faq")
    # aside: info card and controls
    li = LANGS.index(lang)
    h_about, h_cat, h_players, h_platform, h_price, h_controls = {
        "en": ("About this game", "Category", "Players", "Platform", "Price", "Controls"),
        "ar": ("عن هذه اللعبة", "الفئة", "اللاعبون", "الجهاز", "السعر", "التحكّم"),
        "fr": ("À propos de ce jeu", "Catégorie", "Joueurs", "Plateforme", "Prix", "Commandes"),
    }[lang]
    ctrl = ('<div class="ctrl"><span>🖱️</span><span>%s</span></div>\n      <div class="ctrl"><span>👆</span><span>%s</span></div>'
            % (spec["control"][li], spec["control2"][li]))
    aside = ('<aside class="side">\n    <div class="info-card">\n      <h2>%s</h2>\n'
             '      <div class="info-row"><b>%s</b><span>%s</span></div>\n'
             '      <div class="info-row"><b>%s</b><span>%s</span></div>\n'
             '      <div class="info-row"><b>%s</b><span>%s</span></div>\n'
             '      <div class="info-row"><b>%s</b><span>%s</span></div>\n'
             '      <div class="info-row"><b>%s</b><span>%s</span></div>\n'
             '    </div>\n    <div class="info-card">\n      <h2>%s</h2>\n      %s\n    </div>\n  </aside>'
             % (h_about, h_cat, spec["category"], h_players, spec["players"][li],
                h_platform, spec["platform"][li], h_price, spec["price"][li],
                h_controls, spec["control"][li], h_controls, ctrl))
    once(r'<aside class="side">.*?</aside>', aside, "aside")
    # structured data
    faq_json = []
    for sm, body in re.findall(r'<details><summary>(.*?)</summary><p>(.*?)</p></details>', p["FAQ"], flags=re.S):
        faq_json.append({"@type": "Question", "name": sm.strip(),
                         "acceptedAnswer": {"@type": "Answer", "text": body.strip()}})
    m = re.search(r'<script type="application/ld\+json">(.*?)</script>', s, flags=re.S)
    js = json.loads(m.group(1))
    for node in js["@graph"]:
        if node.get("@type") == "FAQPage":
            node["mainEntity"] = faq_json
        if node.get("@type") == "VideoGame":
            node["name"] = spec["title"]
            node["alternateName"] = [spec["alt"]]
            node["description"] = d
            node["genre"] = spec["genre_en"]
            node["image"] = ["https://boxgames.online/assets/shots/%s-1-v1.webp" % slug]
            node["url"] = url_for(lang)
        if node.get("@type") == "BreadcrumbList":
            node["itemListElement"][-1]["name"] = spec["title"]
    s = re.sub(r'(<script type="application/ld\+json">).*?(</script>)',
               lambda mm: mm.group(1) + json.dumps(js, ensure_ascii=False) + mm.group(2), s, count=1, flags=re.S)

    # length rule: paragraphs and list items only, headings and captions excluded
    body = re.sub(r"<h[1-6][^>]*>.*?</h[1-6]>", " ", p["ARTICLE"], flags=re.S)
    body = re.sub(r"<[^>]+>", " ", body)
    words = len([w for w in body.split() if any(c.isalnum() for c in w)])
    if not (1000 <= words <= 1300) and lang == "en":
        print(f"  {lang}: WARNING body {words} words, band is 1000-1300")
    if words < 550:
        raise SystemExit(f"{slug}:{lang}: body only {words} words, below the 550 floor")
    if dry:
        out = pathlib.Path("/tmp/build-preview") / OUT[lang] / slug / "index.html"
    else:
        out = ROOT / OUT[lang] / slug / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(s, encoding="utf-8")
    print(f"  {lang}: {out} {len(s)} bytes, body words {words}")
    return out

def verdict_for(slug):
    f = ROOT / "tools" / "gen" / "game-verdicts.tsv"
    if not f.exists():
        return None
    for line in f.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        parts = line.split("\t")
        if parts[0] == slug:
            return parts[1]
    return None

if __name__ == "__main__":
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    slug = sys.argv[1]
    dry = "--dry" in sys.argv
    if slug not in SPECS:
        raise SystemExit(f"no spec for {slug}")
    v = verdict_for(slug)
    if v in ("drop", "hold"):
        raise SystemExit(f"REFUSED: {slug} is marked {v} in tools/gen/game-verdicts.tsv; it may not be published")
    print(f"building {slug}{' (dry)' if dry else ''}")
    for lang in LANGS:
        build(slug, lang, dry)
