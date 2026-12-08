#!/usr/bin/env python3
"""Build the computer games section: /computer-games/ in English, Arabic and French.

A section, not a category: these games keep the shelf they belong to (Shooting, Strategy,
Action) and are collected here because they need a keyboard or a mouse rather than a
touchscreen. The shell is the Arcade category page in the same language; the title,
description, h1, intro and grid are the section's own.

    python3 tools/gen/build_computer.py
"""
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import b2

PC = {
    "en": {
        "h1": "Computer games you play in a browser with a keyboard",
        "title": "Online Computer Games - Play Free in Your Browser | Box Games",
        "desc": "Online computer games that open in a browser tab: shooters flown with the arrow keys, "
                "a survival game aimed with the mouse, and a war simulator where you place your units "
                "and press play. No download, no account, keyboard and mouse only.",
        "intro": "These are the games on this site that ask for a keyboard or a mouse rather than a "
                 "touchscreen. Each one opens in the page you are already on, at full size, with no "
                 "download and no account. A phone cannot drive them: the game runs inside the "
                 "publisher's own frame, so there are no on-screen buttons to add. Open them on a laptop "
                 "or a desktop, and every game page lists the exact keys it uses.",
    },
    "ar": {
        "h1": "ألعاب كمبيوتر تُلعب في المتصفح بلوحة المفاتيح",
        "title": "ألعاب كمبيوتر أونلاين مجاناً - العب في متصفحك | بوكس جيمز",
        "desc": "ألعاب كمبيوتر أونلاين تفتحها في تبويب المتصفح: ألعاب تصويب بمفاتيح الأسهم، ولعبة بقاء "
                "تُصوَّب بالفأرة، ومحاكي حرب تضع فيه الوحدات ثم تضغط التشغيل. بدون تحميل وبدون حساب، "
                "بلوحة مفاتيح وفأرة فقط.",
        "intro": "هذه هي الألعاب التي تطلب لوحة مفاتيح أو فأرة بدل شاشة اللمس. كل لعبة تفتح في الصفحة "
                 "التي أنت فيها وبالحجم الكامل، بدون تحميل وبدون حساب. الهاتف لا يشغّلها: اللعبة تعمل داخل "
                 "إطار الناشر نفسه، ولا يمكن إضافة أزرار على الشاشة. افتحها على حاسب، وكل صفحة لعبة تسرد "
                 "المفاتيح التي تستخدمها بالضبط.",
    },
    "fr": {
        "h1": "Jeux sur ordinateur à jouer dans le navigateur, au clavier",
        "title": "Jeux d'ordinateur en ligne, gratuits dans le navigateur | Box Games",
        "desc": "Des jeux d'ordinateur en ligne qui s'ouvrent dans un onglet : des jeux de tir pilotés aux "
                "flèches, un jeu de survie visé à la souris, et un simulateur de guerre où l'on place ses "
                "unités avant de lancer la partie. Sans téléchargement ni compte, clavier et souris.",
        "intro": "Voici les jeux du site qui demandent un clavier ou une souris plutôt qu'un écran tactile. "
                 "Chacun s'ouvre dans la page où tu es, en grand, sans téléchargement ni compte. Un "
                 "téléphone ne peut pas les faire tourner : le jeu tourne dans le cadre de l'éditeur, on ne "
                 "peut pas y ajouter de boutons à l'écran. Ouvre-les sur un ordinateur, et chaque page de "
                 "jeu donne les touches exactes.",
    },
}

SRC = {"en": "category/arcade/index.html", "ar": "ar/category/arcade/index.html",
       "fr": "fr/category/arcade/index.html"}


def build(lang):
    t = PC[lang]
    s = (b2.ROOT / SRC[lang]).read_text(encoding="utf-8")

    def u(l):
        return "https://boxgames.online" + b2.pc_href(l)

    s = re.sub(r"<title>.*?</title>", lambda m: "<title>%s</title>" % t["title"], s, count=1, flags=re.S)
    for pat in (r'(<meta name="description" content=")[^"]*(")',
                r'(<meta property="og:description" content=")[^"]*(")',
                r'(<meta name="twitter:description" content=")[^"]*(")'):
        s, n = re.subn(pat, lambda m: m.group(1) + t["desc"] + m.group(2), s, count=1)
        if n != 1:
            raise SystemExit("%s: description slot %s matched %d" % (lang, pat, n))
    for pat in (r'(<meta property="og:title" content=")[^"]*(")',
                r'(<meta name="twitter:title" content=")[^"]*(")'):
        s, n = re.subn(pat, lambda m: m.group(1) + t["title"] + m.group(2), s, count=1)
        if n != 1:
            raise SystemExit("%s: title slot %s matched %d" % (lang, pat, n))
    s, n = re.subn(r'<link rel="canonical" href="[^"]+"', '<link rel="canonical" href="%s"' % u(lang), s, count=1)
    if n != 1:
        raise SystemExit("%s: no canonical" % lang)
    s = re.sub(r'(<link rel="alternate" hreflang=")(en|ar|fr|x-default)(" href=")[^"]+(")',
               lambda m: m.group(1) + m.group(2) + m.group(3)
               + u("en" if m.group(2) in ("en", "x-default") else m.group(2)) + m.group(4), s)
    s = re.sub(r'(<meta property="og:url" content=")[^"]+(")',
               lambda m: m.group(1) + u(lang) + m.group(2), s, count=1)

    body_at = s.index("<body")
    head = s[:body_at]
    body_open = s[s.index("<body"):s.index(">", body_at) + 1]
    foot_at = s.index('<footer class="foot">')
    bnav_at = re.search(r'<nav class="bnav"', s).start()
    footer = s[foot_at:bnav_at]
    tail = s[bnav_at:]

    tt = b2.T[lang]
    games = [b2.BY[x] for x in b2.PC_GAMES if x in b2.BY]
    if not games:
        raise SystemExit("no computer-only game has a page")
    out = [head, body_open, b2.head_common(lang, "pc", b2.PC_SLUG),
           '<h1 class="b2-ph1 b2-ph1v">%s</h1>' % t["h1"],
           b2.chips(lang, "pc"),
           '<div class="b2-lead"><p><b>%d</b> %s, %s</p><a href="%s">%s</a></div>'
           % (len(games), tt["games"], tt["install"],
              "/games/" if lang == "en" else "/%s/games/" % lang, tt["all"]),
           '<p class="b2-catprose">%s</p>' % t["intro"],
           '<div class="b2-g">%s</div>' % "".join(b2.card(g, lang, eager=(i < 6)) for i, g in enumerate(games)),
           '<div class="homefoot">%s%s</div>' % (footer, tail)]
    b2.write_out(b2.pc_href(lang).lstrip("/") + "index.html", "".join(out))
    print("%s: %s (%d games)" % (lang, b2.pc_href(lang), len(games)))


if __name__ == "__main__":
    for lang in ("en", "ar", "fr"):
        build(lang)
