#!/usr/bin/env python3
"""Generate /from-box-games/ and the pages for our own titles.

These pages are generated, not hand-assembled, so every later step in the build sees them
the same way it sees every other page: the theme palette, the colour control, the bottom
bar and the language switch all come from the shared steps instead of from whatever a
hand-made page happened to carry.

Nothing here invents a claim: the four apps are in closed testing, so no page carries a
store badge or a download button, and the only link is the play page for our own web game.

Runs right after b2.py, before the fix steps, so downstream rewrites apply.
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("en", "ar", "fr")
SHELL = {"en": "games/index.html", "ar": "ar/games/index.html", "fr": "fr/games/index.html"}

T = {
    "en": {
        "title": "From Box Games - our own games and apps",
        "h1": "From Box Games",
        "lede": "Games and apps we build ourselves. The games run here in the browser; the apps are our own Android builds.",
        "games": "Games", "apps": "Apps", "play": "Play online", "soon": "Coming soon to Google Play", "store": "Google Play",
        "kind_web": "Web game", "kind_app": "Android",
    },
    "ar": {
        "title": "أعمالنا - ألعابنا وتطبيقاتنا",
        "h1": "أعمالنا",
        "lede": "ألعاب وتطبيقات نطوّرها بأنفسنا. الألعاب تعمل هنا في المتصفح، والتطبيقات على أندرويد.",
        "games": "الألعاب", "apps": "التطبيقات", "play": "العب الآن", "soon": "قريباً على جوجل بلاي", "store": "جوجل بلاي",
        "kind_web": "لعبة متصفح", "kind_app": "أندرويد",
    },
    "fr": {
        "title": "Par Box Games - nos jeux et applications",
        "h1": "Par Box Games",
        "lede": "Des jeux et des applications que nous développons nous-mêmes. Les jeux se jouent ici dans le navigateur, les applications sur Android.",
        "games": "Jeux", "apps": "Applications", "play": "Jouer maintenant", "soon": "Bientôt sur Google Play", "store": "Google Play",
        "kind_web": "Jeu web", "kind_app": "Android",
    },
}

# The app call to action is one component, not a label: until a listing is public the slot is
# empty and it renders as a non-clickable pill; publishing an app is adding its package id here
# and the same component becomes the store link.
STORE = {"alnaji": "app.alnaji.survivor", "nazim": "com.nazim.files",
         "mushafi": "com.mustafa.mushafi", "towam": "com.dualspace.app"}
# A package id on its own is not a licence to link: every one of these listings answers 404 to a
# signed-out visitor today. Publishing an app is adding its slug here, which flips the pill to a link.
LIVE = set()

# slug, store title (verbatim, per language), icon, cover, extra shots, kind, link, desc per language
ITEMS = [
    dict(slug="arrowmiz", kind="web", icon="/assets/own/arrowmiz-icon-256.openpath-dec15.webp",
         cover="/assets/own/arrowmiz-cover-3x4-v2-512.webp", shots=["/assets/own/arrowmiz-shot.png"],
         name={"en": "Arrow Maze 2026", "ar": "أروميز 2026", "fr": "Labyrinthe des flèches 2026"},
         link="/from-box-games/arrowmiz/",
         desc={"en": "An arrow puzzle: read the board, pick the line, and let the arrow open the way. Plays in the browser, no download.",
               "ar": "لغز أسهم: اقرأ اللوحة، اختر الخط، ودع السهم يفتح الطريق. يُلعب في المتصفح بدون تنزيل.",
               "fr": "Un puzzle de flèches : lisez le plateau, choisissez la ligne, et laissez la flèche ouvrir le chemin. Se joue dans le navigateur, sans téléchargement."}),
    dict(slug="saladin", kind="web", page=False, icon="/assets/own/saladin-icon-256.webp",
         cover="/assets/own/saladin-cover-3x4-v2-512.webp", shots=["/assets/shots/stronghold-saladin-online-1-v1.webp"],
         name={"en": "Stronghold Saladin Online", "ar": "صلاح الدين", "fr": "Stronghold Saladin Online"},
         link="/play/saladin/castle",
         desc={"en": "A low-poly siege game with two modes: build and upgrade a stronghold, or take a six-minute battle where a supply pool decides how big your army gets. Saladin against Richard on an open field.",
               "ar": "لعبة حصار low-poly بوضعين: تبني قلعتك وتطوّرها، أو معركة ست دقايق بيتحدد فيها حجم جيشك بمخزون الإمداد. صلاح الدين ضد ريتشارد في أرض مفتوحة.",
               "fr": "Un jeu de siège low-poly à deux modes : bâtir et améliorer une forteresse, ou livrer une bataille de six minutes où les réserves décident de la taille de votre armée."}),
    dict(slug="jawahir", kind="web", page=False, icon="/assets/own/jawahir-icon-256.webp",
         cover="/assets/own/jawahir-cover-3x4-v2-512.webp", shots=["/assets/shots/box-games-jawahir-1-en-v2.webp"],
         name={"en": "Jawahir 2026", "ar": "جواهر 2026", "fr": "Jawahir 2026"},
         link="/from-box-games/jawahir/build-v1/?lang=en",
         desc={"en": "A jewel-swap puzzle: tap a gem, then a neighbouring one, to trade places. Line up three or more of the same and they clear. Swiping works too, and a swap that lines nothing up moves back.", "ar": "لغز جواهر: اضغط على جوهرة وبعدين على اللي جنبها تبدّل مكانهم. صفّ تلاتة أو أكتر من نفس النوع فينزلوا. السحب بالصبع شغال كمان، والتبديل اللي مش بيعمل صف بيرجع مكانه.", "fr": "Un puzzle de bijoux : touchez une gemme puis sa voisine pour les échanger. Alignez trois gemmes identiques ou plus et elles disparaissent. Le glissement marche aussi, et un échange sans alignement revient en place."}),
    dict(slug="alnaji", kind="app", icon="/assets/own/alnaji-icon-256.webp",
         cover="/assets/own/alnaji-shot-512.webp",
         shots=["/assets/own/alnaji-shot.png", "/assets/own/alnaji-shot2.png", "/assets/own/alnaji-shot3.png"],
         name={"en": "Zombie War 2026", "ar": "حرب الزومبي", "fr": "Guerre des zombies 2026"},
         link=None,
         desc={"en": "Hold the line against waves of the undead, one arena at a time. Plays in the browser; the Android build is in closed testing.",
               "ar": "صمود أمام موجات الزومبي، ساحة بعد ساحة. تُلعب في المتصفح، ونسخة أندرويد في الاختبار المغلق.",
               "fr": "Tenez tête à des vagues de zombies, arène après arène."}),
    dict(slug="nazim", kind="app", icon="/assets/own/nazim-icon-256.webp",
         cover="/assets/own/nazim-shot-512.webp",
         shots=["/assets/own/nazim-shot.png", "/assets/own/nazim-shot2.png", "/assets/own/nazim-shot3.png"],
         name={"en": "Nazim", "ar": "نظيم: استعادة الملفات المحذوفة", "fr": "Nazim"},
         link=None,
         desc={"en": "A gallery and a private vault in one app, with a cleaner and file recovery.",
               "ar": "معرض وخزنة خاصة في تطبيق واحد، مع منظف واستعادة للملفات المحذوفة.",
               "fr": "Une galerie et un coffre privé dans une seule application, avec un nettoyeur et la récupération des fichiers supprimés."}),
    dict(slug="mushafi", kind="app", icon="/assets/own/mushafi-icon-256.webp",
         cover="/assets/own/mushafi-shot-512.webp",
         shots=["/assets/own/mushafi-shot.png", "/assets/own/mushafi-shot2.png", "/assets/own/mushafi-shot3.png"],
         name={"en": "Mushafi - Holy Quran", "ar": "Mushafi - Holy Quran", "fr": "Mushafi - Holy Quran"},
         link=None,
         desc={"en": "The mushaf in Uthmani script, set to the Madani page layout.",
               "ar": "المصحف بالرسم العثماني على تخطيط المصحف المدني.",
               "fr": "Le Coran en écriture ottomane, sur la mise en page du moushaf de Médine."}),
    dict(slug="towam", kind="app", icon="/assets/own/towam-icon-256.webp",
         cover="/assets/own/towam-shot-512.webp",
         shots=["/assets/own/towam-shot.jpg", "/assets/own/towam-shot2.jpg", "/assets/own/towam-shot3.jpg"],
         name={"en": "Tawam", "ar": "توأم", "fr": "Tawam"},
         link=None,
         desc={"en": "A second space on the same phone: a second WhatsApp, a second Telegram, separate accounts.",
               "ar": "مساحة ثانية على الهاتف نفسه: واتساب ثانٍ، وتيليجرام ثانٍ، وحسابات منفصلة.",
               "fr": "Un second espace sur le même téléphone : un second WhatsApp, un second Telegram, des comptes séparés."}),
]

STYLE = """<style id="ow">
.ow{max-width:1100px;margin:0 auto;padding:24px 16px 40px}
.ow h1{font-size:clamp(24px,5vw,34px);margin:6px 0 6px}
.ow-lede{color:var(--dim);margin:0 0 18px;max-width:62ch;line-height:1.6}
.ow-grid{display:grid;gap:14px;grid-template-columns:1fr}
@media(min-width:700px){.ow-grid{grid-template-columns:1fr 1fr}}
.ow-card{display:flex;gap:14px;align-items:flex-start;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:14px}
.ow-shot{flex:0 0 96px;width:96px;aspect-ratio:3/4;border-radius:12px;overflow:hidden;background:var(--glass);display:flex;align-items:center;justify-content:center}
.ow-shot img{width:100%;height:100%;object-fit:contain;display:block}
.ow-body{min-width:0;flex:1}
.ow-top{display:flex;align-items:center;gap:10px;margin-bottom:6px}
.ow-icon{width:40px;height:40px;border-radius:10px;object-fit:cover;flex:0 0 auto;background:var(--glass)}
.ow-nm{font-size:16px;font-weight:700;line-height:1.3;margin:0}
.ow-kind{font-size:11.5px;color:var(--dim);font-weight:600;letter-spacing:.02em;text-transform:uppercase}
.ow-desc{margin:0;color:var(--dim);font-size:13.5px;line-height:1.55}
.ow-btn{display:inline-block;margin-top:10px;padding:9px 14px;border-radius:999px;background:var(--acc);color:var(--onacc,#0A0A0B);font-weight:700;font-size:13px;text-decoration:none}
.ow-cta{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:10px}
.ow-cta .ow-soon{margin-top:0}
.ow-soon{margin-top:10px;display:inline-block;font-size:12px;color:var(--dim);border:1px dashed var(--line);border-radius:999px;padding:7px 12px}
.ow-shots{display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));margin:16px 0 0}
.ow-shots img{width:100%;border-radius:12px;border:1px solid var(--line);background:var(--glass);display:block}
.ow-head{display:flex;align-items:center;gap:14px;margin:4px 0 12px}
.ow-head img{width:64px;height:64px;border-radius:16px}
</style>
"""


def span(s, a, b, start=0):
    i = s.index(a, start)
    j = s.index(b, i) + len(b)
    return i, j


def cta(it, lang):
    """The app call to action: a store link once the listing is public, a pill until then."""
    t = T[lang]
    pkg = STORE.get(it["slug"]) or ""
    if pkg and it["slug"] in LIVE:
        return '<a class="ow-btn" href="https://play.google.com/store/apps/details?id=%s">%s</a>' % (pkg, t["store"])
    return '<span class="ow-soon" data-store-id="%s">%s</span>' % (pkg, t["soon"])


def card(it, lang):
    t = T[lang]
    kind = t["kind_web"] if it["kind"] == "web" else t["kind_app"]
    if it["kind"] == "web":
        # a game plays in the browser and also ships to Google Play, so the card carries both
        tail = '<div class="ow-cta"><a class="ow-btn" href="%s">%s</a>%s</div>' % (it["link"], t["play"], cta(it, lang))
    else:
        tail = ('<a class="ow-btn" href="%s">%s</a>' % (it["link"], t["play"])) if it["link"] else cta(it, lang)
    return ('<article class="ow-card"><div class="ow-shot"><img src="%s" alt=""></div>'
            '<div class="ow-body"><div class="ow-top"><img class="ow-icon" src="%s" alt="">'
            '<span class="ow-kind">%s</span></div><p class="ow-nm">%s</p><p class="ow-desc">%s</p>%s</div></article>'
            % (it["cover"], it["icon"], kind, it["name"][lang], it["desc"][lang], tail))


def section_main(lang):
    t = T[lang]
    games = [i for i in ITEMS if i["kind"] == "web"]
    apps = [i for i in ITEMS if i["kind"] == "app"]
    return ('<main class="ow"><h1>%s</h1><p class="ow-lede">%s</p><h2 class="sec">%s</h2><div class="ow-grid">%s</div>'
            '<h2 class="sec">%s</h2><div class="ow-grid">%s</div></main>'
            % (t["h1"], t["lede"], t["games"], "".join(card(i, lang) for i in games),
               t["apps"], "".join(card(i, lang) for i in apps)))


def item_main(it, lang):
    t = T[lang]
    kind = t["kind_web"] if it["kind"] == "web" else t["kind_app"]
    shots = "".join('<img src="%s" alt="">' % s for s in it["shots"])
    return ('<main class="ow"><div class="ow-head"><img src="%s" alt=""><div><h1>%s</h1>'
            '<span class="ow-kind">%s</span></div></div><p class="ow-lede">%s</p>%s'
            '<p><span class="ow-soon">%s</span></p></main>'
            % (it["icon"], it["name"][lang], kind, it["desc"][lang], '<div class="ow-shots">%s</div>' % shots,
               cta(it, lang) if it["kind"] == "app" else t["play"]))


def play_main(it, lang):
    """Our own web game: the page IS the game, not a description of it."""
    t = T[lang]
    return ('<main class="ow"><h1>%s</h1><p class="ow-lede">%s</p>'
            '<div style="position:relative;aspect-ratio:3/4;max-height:78vh;margin:0 auto;border:1px solid var(--line);border-radius:16px;overflow:hidden;background:var(--card)">'
            '<iframe src="/from-box-games/%s/build/" title="%s" allowfullscreen loading="lazy" style="position:absolute;inset:0;width:100%%;height:100%%;border:0"></iframe>'
            '</div></main>' % (it["name"][lang], it["desc"][lang], it["slug"], it["name"][lang]))


def jsonld(it, lang, canon):
    """Structured data belongs on the page the game actually lives on, not on the list."""
    import json as _json
    kind = "VideoGame" if it["kind"] == "web" else "SoftwareApplication"
    data = {"@context": "https://schema.org", "@type": kind,
            "name": it["name"][lang], "url": canon, "description": it["desc"][lang]}
    if it["kind"] == "web":
        data["gamePlatform"] = "Web browser"
        data["applicationCategory"] = "Game"
        data["offers"] = {"@type": "Offer", "price": "0", "priceCurrency": "USD"}
    else:
        data["applicationCategory"] = "MobileApplication"
        data["operatingSystem"] = "Android"
    return '<script type="application/ld+json">%s</script>' % _json.dumps(data, ensure_ascii=False, separators=(",", ":"))


def build(lang, out_path, main, title, ld=""):
    shell = (ROOT / SHELL[lang]).read_text(encoding="utf-8")
    hi, hj = span(shell, '<header class="b2-hd"', '</header>')
    fi, fj = span(shell, '<footer class="foot"', '</footer>')
    head, foot = shell[hi:hj], shell[fi:fj]
    # a title page sits one directory deeper than the shell it borrows its header from,
    # so every relative link in that header and footer needs one more step up
    shift = out_path.count("/") - 1
    if shift > 0:
        bump = lambda m: '%s="%s%s' % (m.group(1), "../" * shift, m.group(2))
        head = re.sub(r'(href|src)="(\.\./)', bump, head)
        foot = re.sub(r'(href|src)="(\.\./)', bump, foot)

    out = shell
    oi, oj = span(out, '<header class="b2-hd"', '</header>')
    out = out[:oi] + head + out[oj:]
    oi, oj = span(out, '<footer class="foot"', '</footer>')
    out = out[:oi] + foot + out[oj:]
    # body content between the header and the footer is replaced wholesale
    oi, oj = span(out, '<header class="b2-hd"', '</header>')
    fi, fj = span(out, '<footer class="foot"', '</footer>')
    out = out[:oj] + STYLE + main + out[fi:]
    # the shell's head carries the /games/ ItemList, which describes the games listing and
    # not this page: it would advertise every game from here too, including retired ones
    out = re.sub(r'<script type="application/ld\+json">\{"@context":"https://schema.org","@type":"ItemList".*?</script>',
                 "", out, count=1, flags=re.S)
    # the bottom bar sits beside the header, not inside it, so it needs the depth shift itself
    nm = re.search(r'<nav class="bnav".*?</nav>', out, re.S)
    if nm:
        blk = nm.group(0)
        if shift > 0:
            blk = re.sub(r'(href|src)="(\.\./)', lambda m: '%s="%s%s' % (m.group(1), "../" * shift, m.group(2)), blk)
        blk = blk.replace('class="nav-own"', 'class="nav-own on"')
        out = out[:nm.start()] + blk + out[nm.end():]
    # anything the shell loads from the site's own /assets/ root resolves from the root, not
    # from wherever this page happens to sit
    out = re.sub(r'(?:\.\./)+assets/', '/assets/', out)
    out = re.sub(r"<title>[^<]*</title>", "<title>%s</title>" % title, out, count=1)
    canon = "https://boxgames.online" + ("/" if lang == "en" else "/%s/" % lang) + out_path[:-len("index.html")]
    out = re.sub(r'<link rel="canonical" href="[^"]*"', '<link rel="canonical" href="%s"' % canon, out, count=1)
    if ld:
        out = out.replace("</head>", ld + "</head>", 1)
    p = ROOT / (("" if lang == "en" else lang + "/") + out_path)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(out, encoding="utf-8")
    return str(p.relative_to(ROOT))


def main() -> int:
    made = []
    for lang in LANGS:
        made.append(build(lang, "from-box-games/index.html", section_main(lang), T[lang]["title"]))
    for it in ITEMS:
        if it.get("page", True) is False:
            continue  # this game plays somewhere else, so it needs no page of its own
        for lang in LANGS:
            body = play_main(it, lang) if it["kind"] == "web" else item_main(it, lang)
            canon = "https://boxgames.online" + ("/" if lang == "en" else "/%s/" % lang) + "from-box-games/%s/" % it["slug"]
            made.append(build(lang, "from-box-games/%s/index.html" % it["slug"],
                              body, "%s - %s" % (it["name"][lang], T[lang]["h1"]), jsonld(it, lang, canon)))
    print("build_own_section: %d pages (%d section, %d title)" % (len(made), len(LANGS), len(made) - len(LANGS)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
