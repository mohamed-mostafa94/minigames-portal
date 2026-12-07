import re, json, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parents[2]
SLUG = "colony-flow"
SRC = "sand-color-loop"
EMBED = "../../play-ext/?u=https%3A%2F%2Fhtml5.gamemonetize.co%2F7qdtf4cuegwu0yyoff2vrpporeb350ft%2F&t=Colony+Flow&w=640&h=1138&l=en&nr=1"
GEOM = '--gar:640/1138;--garr:0.56239;--garp:1.77812;--gpos:1138/640;--gposr:0.56239'
LANGS = {"en": ROOT/"game"/SRC/"index.html",
         "ar": ROOT/"ar"/"game"/SRC/"index.html",
         "fr": ROOT/"fr"/"game"/SRC/"index.html"}
CTRL = {
 "en": ('<div class="ctrl"><span>🖱️</span><span>Mouse or finger</span></div>\n      <div class="ctrl"><span>👆</span><span>Drag a block onto the picture</span></div>',
        "1 player","Browser – mobile and desktop","Completely free","Mouse or finger","Puzzle & Brain"),
 "ar": ('<div class="ctrl"><span>🖱️</span><span>فأرة أو إصبع</span></div>\n      <div class="ctrl"><span>👆</span><span>اسحب المكعب إلى الصورة</span></div>',
        "لاعب واحد","المتصفّح – هاتف وحاسب","مجاني بالكامل","فأرة أو إصبع","Puzzle & Brain"),
 "fr": ('<div class="ctrl"><span>🖱️</span><span>Souris ou doigt</span></div>\n      <div class="ctrl"><span>👆</span><span>Faites glisser un bloc sur l\'image</span></div>',
        "1 joueur","Navigateur – mobile et ordinateur","Entièrement gratuit","Souris ou doigt","Puzzle & Brain"),
}
LABEL = {"en":("About this game","Category","Players","Platform","Price","Controls","Controls"),
         "ar":("عن هذه اللعبة","الفئة","اللاعبون","الجهاز","السعر","التحكّم","التحكّم"),
         "fr":("À propos de ce jeu","Catégorie","Joueurs","Plateforme","Prix","Commandes","Commandes")}

def parse(lang):
    raw = (ROOT/"tmpcopy"/f"{lang}.txt").read_text(encoding="utf-8")
    parts = {}
    for block in raw.split("==")[1:]:
        head, _, body = block.partition("\n")
        parts[head.strip()] = body.strip()
    return parts

def build(lang):
    p = parse(lang)
    s = LANGS[lang].read_text(encoding="utf-8")
    # drop the source page's own related tile and turn cue
    s = re.sub(r'<a class="icard" href="[^"]*game/%s/">.*?</a>\n?' % SRC, "", s, flags=re.S)
    s = re.sub(r'<p class="turn-cue".*?</p>\n?', "", s, flags=re.S)
    # names and slug
    s = s.replace(SRC, SLUG).replace("Sand Color Loop", "Colony Flow").replace("sand color loop", "colony flow")
    # head
    s = re.sub(r"<title>.*?</title>", "<title>%s</title>" % p["TITLE"], s, count=1, flags=re.S)
    d = p["DESC"]
    s = re.sub(r'(<meta name="description" content=")[^"]*(")', lambda m: m.group(1)+d+m.group(2), s, count=1)
    s = re.sub(r'(<meta property="og:description" content=")[^"]*(")', lambda m: m.group(1)+d+m.group(2), s, count=1)
    s = re.sub(r'(<meta name="twitter:description" content=")[^"]*(")', lambda m: m.group(1)+d+m.group(2), s, count=1)
    # stage geometry and portrait class
    s = s.replace('class="stage stage-land"', 'class="stage stage-port"')
    s = re.sub(r'--gar:800/600;--garr:1\.33333;--garp:0\.75000;--gpos:600/450;--gposr:1\.33333', GEOM, s, count=1)
    # iframe
    s = re.sub(r'data-src="[^"]*play-ext[^"]*"', 'data-src="%s"' % EMBED, s, count=1)
    # poster dimensions
    s = re.sub(r'(<img class="poster-bg"[^>]*width=")600(" height=")450(")', r'\g<1>404\g<2>720\g<3>', s, count=1)
    # lede and alt names
    s = re.sub(r'(<p class="lede">).*?(</p>)', lambda m: m.group(1)+p["LEDE"]+m.group(2), s, count=1, flags=re.S)
    s = re.sub(r'(<p class="altnames">).*?(</p>)', lambda m: m.group(1)+p["ALT"]+m.group(2), s, count=1, flags=re.S)
    # article and faq
    assert s.count('<div class="article">') == 1
    s = re.sub(r'<div class="article">.*?\n</div>', '<div class="article">\n'+p["ARTICLE"]+'\n</div>', s, count=1, flags=re.S)
    assert s.count('<div class="faq">') == 1
    s = re.sub(r'<div class="faq">.*?\n</div>', '<div class="faq">\n'+p["FAQ"]+'\n</div>', s, count=1, flags=re.S)
    # aside (info card + controls)
    ctrl, players, platform, price, control, cat = CTRL[lang]
    h_about, h_cat, h_players, h_platform, h_price, h_controls, h_controls2 = LABEL[lang]
    aside = ('<aside class="side">\n    <div class="info-card">\n      <h2>%s</h2>\n'
             '      <div class="info-row"><b>%s</b><span>%s</span></div>\n'
             '      <div class="info-row"><b>%s</b><span>%s</span></div>\n'
             '      <div class="info-row"><b>%s</b><span>%s</span></div>\n'
             '      <div class="info-row"><b>%s</b><span>%s</span></div>\n'
             '      <div class="info-row"><b>%s</b><span>%s</span></div>\n'
             '    </div>\n    <div class="info-card">\n      <h2>%s</h2>\n      %s\n    </div>\n  </aside>'
             % (h_about, h_cat, cat, h_players, players, h_platform, platform, h_price, price,
                h_controls, control, h_controls2, ctrl))
    s = re.sub(r'<aside class="side">.*?</aside>', aside, s, count=1, flags=re.S)
    # structured data: description and FAQ
    s = re.sub(r'("description": ")[^"]*(")', lambda m: m.group(1)+d+m.group(2), s, count=1)
    faq_json = []
    for sm, body in re.findall(r'<details><summary>(.*?)</summary><p>(.*?)</p></details>', p["FAQ"], flags=re.S):
        faq_json.append({"@type":"Question","name":sm.strip(),
                         "acceptedAnswer":{"@type":"Answer","text":body.strip()}})
    js = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', s, flags=re.S).group(1))
    for node in js["@graph"]:
        if node.get("@type") == "FAQPage":
            node["mainEntity"] = faq_json
        if node.get("@type") == "VideoGame":
            node["name"] = "Colony Flow"
            node["alternateName"] = ["colony flow"]
            node["description"] = d
            node["genre"] = "Puzzle & Brain"
    s = re.sub(r'(<script type="application/ld\+json">).*?(</script>)',
               lambda m: m.group(1)+json.dumps(js, ensure_ascii=False)+m.group(2), s, count=1, flags=re.S)
    out = LANGS[lang].parent.parent / SLUG / "index.html"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(s, encoding="utf-8")
    body = re.sub(r"<[^>]+>", " ", p["ARTICLE"])
    print(lang, "->", out.relative_to(ROOT), len(s), "bytes, body words", len(body.split()))

for lang in ("en","ar","fr"):
    build(lang)
