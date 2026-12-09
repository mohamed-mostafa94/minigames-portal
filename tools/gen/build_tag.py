#!/usr/bin/env python3
"""Build the box-games tag page: /tag/box-games/ in English, Arabic and French.

A tag is not a category. Boxing games keep Sports as their category and still carry
this tag, so the page lives at /tag/<slug>/ rather than /category/<slug>/. The shell
is the Sports category page in the same language (header, chips, footer, bottom nav
are the ones every page already carries); the title, description, h1, intro and grid
are the tag's own.

    python3 tools/gen/build_tag.py
"""
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import b2

SLUG = b2.TAG_SLUG
GAMES = b2.TAG_GAMES

TAG = {
    "en": {
        "h1": "Box games you can play in your browser",
        "title": "Free Boxing Games Online, No Download | Box Games",
        "desc": "Boxing games you open in a browser tab: a ring built on taps, a fight where you only "
                "do the walking, and one with a guard, a body blow and an uppercut. No download, no account.",
        "intro": "Boxing arrives here in more than one shape: a ring built on taps, a fight where all you "
                 "do is walk, and one where you hold a guard and work the body. Every game below opens in "
                 "the page you are already on, with no download and no account, and each game page carries "
                 "the controls, how to play, a few tips and a screenshot taken inside the game.",
    },
    "ar": {
        "h1": "\u0628\u0648\u0643\u0633 \u062c\u064a\u0645: \u0623\u0644\u0639\u0627\u0628 \u0645\u0644\u0627\u0643\u0645\u0629 \u062a\u064f\u0644\u0639\u0628 \u0641\u064a \u0627\u0644\u0645\u062a\u0635\u0641\u062d",
        "title": "\u0623\u0644\u0639\u0627\u0628 \u0645\u0644\u0627\u0643\u0645\u0629 \u0645\u062c\u0627\u0646\u064a\u0629 \u0623\u0648\u0646\u0644\u0627\u064a\u0646 \u0628\u062f\u0648\u0646 \u062a\u062d\u0645\u064a\u0644 | \u0628\u0648\u0643\u0633 \u062c\u064a\u0645\u0632",
        "desc": "\u0623\u0644\u0639\u0627\u0628 \u0645\u0644\u0627\u0643\u0645\u0629 \u062a\u0641\u062a\u062d\u0647\u0627 \u0641\u064a \u0627\u0644\u0645\u062a\u0635\u0641\u062d: \u062d\u0644\u0628\u0629 \u0645\u0628\u0646\u064a\u0629 \u0639\u0644\u0649 \u0627\u0644\u0646\u0642\u0631\u060c \u0648\u0642\u062a\u0627\u0644 \u0644\u0627 \u062a\u062a\u062d\u0643\u0645 \u0641\u064a\u0647 \u0625\u0644\u0627 \u0628\u0627\u0644\u0633\u064a\u0631\u060c \u0648\u062b\u0627\u0644\u062b\u0629 \u0641\u064a\u0647\u0627 \u0635\u062f \u0648\u0644\u0643\u0645\u0629 \u0644\u0644\u062c\u0633\u062f \u0648\u0644\u0643\u0645\u0629 \u0635\u0627\u0639\u062f\u0629. \u0628\u062f\u0648\u0646 \u062a\u062d\u0645\u064a\u0644 \u0648\u0628\u062f\u0648\u0646 \u062d\u0633\u0627\u0628.",
        "intro": "\u0627\u0644\u0645\u0644\u0627\u0643\u0645\u0629 \u0647\u0646\u0627 \u062a\u0623\u062a\u064a \u0639\u0644\u0649 \u0623\u0643\u062b\u0631 \u0645\u0646 \u0634\u0643\u0644: \u062d\u0644\u0628\u0629 \u0645\u0628\u0646\u064a\u0629 \u0639\u0644\u0649 \u0627\u0644\u0646\u0642\u0631\u060c \u0648\u0642\u062a\u0627\u0644 \u0643\u0644 \u0645\u0627 \u062a\u0641\u0639\u0644\u0647 \u0641\u064a\u0647 \u0647\u0648 \u0627\u0644\u0633\u064a\u0631\u060c \u0648\u0642\u062a\u0627\u0644 \u062a\u062d\u062a\u0641\u0638 \u0641\u064a\u0647 \u0628\u0627\u0644\u0635\u062f \u0648\u062a\u0639\u0645\u0644 \u0639\u0644\u0649 \u0627\u0644\u062c\u0633\u062f. \u0643\u0644 \u0644\u0639\u0628\u0629 \u0641\u064a \u0647\u0630\u0647 \u0627\u0644\u0635\u0641\u062d\u0629 \u062a\u064f\u0641\u062a\u062d \u0641\u064a \u0627\u0644\u0635\u0641\u062d\u0629 \u0627\u0644\u062a\u064a \u0623\u0646\u062a \u0641\u064a\u0647\u0627\u060c \u0628\u062f\u0648\u0646 \u062a\u062d\u0645\u064a\u0644 \u0648\u0628\u062f\u0648\u0646 \u062d\u0633\u0627\u0628\u060c \u0648\u0644\u0643\u0644 \u0644\u0639\u0628\u0629 \u0635\u0641\u062d\u062a\u0647\u0627 \u0627\u0644\u062e\u0627\u0635\u0629 \u0628\u0627\u0644\u062a\u062d\u0643\u0645 \u0648\u0637\u0631\u064a\u0642\u0629 \u0627\u0644\u0644\u0639\u0628 \u0648\u0628\u0639\u0636 \u0627\u0644\u0646\u0635\u0627\u0626\u062d \u0648\u0635\u0648\u0631\u0629 \u0645\u0646 \u062f\u0627\u062e\u0644 \u0627\u0644\u0644\u0639\u0628\u0629.",
    },
    "fr": {
        "h1": "Jeux de boxe \u00e0 jouer dans le navigateur",
        "title": "Jeux de boxe gratuits en ligne, sans t\u00e9l\u00e9chargement | Box Games",
        "desc": "Des jeux de boxe qui s'ouvrent dans un onglet : un ring \u00e0 tapes, un combat o\u00f9 l'on ne "
                "fait que marcher, et un avec garde, coup au corps et uppercut. Sans t\u00e9l\u00e9chargement, sans compte.",
        "intro": "La boxe arrive ici sous plusieurs formes : un ring construit sur des tapes, un combat o\u00f9 "
                 "tout se joue \u00e0 la marche, et un o\u00f9 l'on tient sa garde et travaille le corps. Chaque jeu "
                 "ci-dessous s'ouvre dans la page o\u00f9 tu es d\u00e9j\u00e0, sans t\u00e9l\u00e9chargement ni compte, et chaque "
                 "page de jeu donne les commandes, les r\u00e8gles, quelques astuces et une capture prise dans le jeu.",
    },
}

TAG_M3 = {
    "en": {
        "h1": "Match 3 games you can play in your browser",
        "title": "Free Match 3 Games Online, No Download | Box Games",
        "desc": "Match 3 games you open in a browser tab: jewels, fruit, candy and 3D boards where "
                "three in a row clears the tiles. No download, no account.",
        "intro": "Match 3 is the shelf where three of the same is the whole idea: line them up, clear "
                 "them, and keep the board from filling. Some are classic jewel boards, some swap fruit "
                 "on a grid, and a few are drawn in 3D so the pieces roll instead of sitting still. Every "
                 "game below opens in the page you are on, with no download and no account.",
    },
    "ar": {
        "h1": "ألعاب مطابقة الثلاث التي تُلعب في المتصفح",
        "title": "ألعاب مطابقة الثلاث المجانية أونلاين بدون تحميل | بوكس جيمز",
        "desc": "ألعاب مطابقة الثلاث تفتحها في تبويب المتصفح: جواهر وفواكه وحلوى ولوحات ثلاثية الأبعاد، "
                "ثلاث قطع متشابهة تُزيل المربّعات. بدون تحميل وبدون حساب.",
        "intro": "مطابقة الثلاث هي الرف الذي تقوم فكرته على ثلاث قطع متشابهة: صفّها، أزلها، ولا تدع اللوحة "
                 "تمتلئ. بعضها لوحات جواهر كلاسيكية، وبعضها تبديل فواكه على شبكة، وقليل منها مرسوم بثلاثة "
                 "أبعاد فتتدحرج القطع بدل أن تثبت. كل لعبة في هذه الصفحة تفتح في الصفحة التي أنت فيها، "
                 "بلا تحميل ولا حساب.",
    },
    "fr": {
        "h1": "Jeux de match 3 à jouer dans le navigateur",
        "title": "Jeux de match 3 gratuits en ligne, sans téléchargement | Box Games",
        "desc": "Des jeux de match 3 qui s'ouvrent dans un onglet : bijoux, fruits, bonbons et plateaux "
                "en 3D où trois pièces identiques effacent les tuiles. Sans téléchargement, sans compte.",
        "intro": "Le match 3, c'est l'étagère où trois pièces identiques font toute l'idée : les aligner, "
                 "les effacer, et empêcher le plateau de se remplir. Certains sont des plateaux de bijoux "
                 "classiques, d'autres échangent des fruits sur une grille, et quelques-uns sont dessinés "
                 "en 3D pour que les pièces roulent au lieu de rester immobiles. Chaque jeu ci-dessous "
                 "s'ouvre dans la page où tu es, sans téléchargement ni compte.",
    },
}

MATCH3_GAMES = ("super-chains", "match-4", "daruma-matching", "prism-match-3d", "jewel-legend",
                "connect-3", "fruit-merge-reloaded", "the-lost-city-puzzle-match-3", "jewel-aquarium",
                "sweet-candy-mania", "gemcrafter", "merge-3d-match-3-balloons", "cubica",
                "good-flower-master", "house-design-match-3", "super-candy-jewels",
                "princess-rescue-fruit-connect", "underwater", "geom-etrys")

TAG_BLOCK = {
    "en": {
        "h1": "Block puzzle games you can play in your browser",
        "title": "Free Block Puzzle Games Online, No Download | Box Games",
        "desc": "Block puzzles you open in a browser tab: drop the pieces, fill the rows and keep the "
                "board clear. No download, no account.",
        "intro": "Block puzzles are the ones where pieces come at you and the board fills from the "
                 "bottom: drag them into place, complete a row, and watch it clear. A few are ten-by-ten "
                 "grids, one is a falling-block stacker, and one asks you to pack a van. Every game below "
                 "opens in the page you are on, with no download and no account.",
    },
    "ar": {
        "h1": "ألعاب المكعّبات التي تُلعب في المتصفح",
        "title": "ألعاب مكعّبات مجانية أونلاين بدون تحميل | بوكس جيمز",
        "desc": "ألعاب مكعّبات تفتحها في تبويب المتصفح: أنزل القطع، أكمل الصفوف، وحافظ على اللوحة "
                "خالية. بدون تحميل وبدون حساب.",
        "intro": "ألعاب المكعّبات هي التي تأتيك فيها القطع وتمتلئ اللوحة من الأسفل: اسحبها إلى مكانها، "
                 "أكمل صفاً، وشاهده يختفي. بعضها شبكات عشرة في عشرة، وواحد منها تكديس قطع متساقطة، "
                 "وآخر يطلب منك تعبئة شاحنة. كل لعبة في هذه الصفحة تفتح في الصفحة التي أنت فيها، "
                 "بلا تحميل ولا حساب.",
    },
    "fr": {
        "h1": "Jeux de blocs à jouer dans le navigateur",
        "title": "Jeux de blocs gratuits en ligne, sans téléchargement | Box Games",
        "desc": "Des jeux de blocs qui s'ouvrent dans un onglet : poser les pièces, compléter les lignes "
                "et garder le plateau dégagé. Sans téléchargement, sans compte.",
        "intro": "Les jeux de blocs sont ceux où les pièces arrivent et où le plateau se remplit par le "
                 "bas : on les glisse en place, on complète une ligne, et elle s'efface. Certains sont des "
                 "grilles dix sur dix, un autre empile des pièces qui tombent, et un dernier demande de "
                 "remplir une camionnette. Chaque jeu ci-dessous s'ouvre dans la page où tu es, sans "
                 "téléchargement ni compte.",
    },
}

BLOCK_GAMES = ("blocks", "dd-blocky", "pack-the-van", "10x10-block-puzzle-classic", "tentrix",
               "jewel-blocks", "2048-x2-merge-blocks", "break-ice")

TAG_NUM = {
    "en": {
        "h1": "Number puzzle games you can play in your browser",
        "title": "Free Number Puzzle Games Online, No Download | Box Games",
        "desc": "Number puzzles you open in a browser tab: merge the tiles, add up to ten, and fill a "
                "sudoku grid. No download, no account.",
        "intro": "Number puzzles put the arithmetic on the board: drop matching numbers together until "
                 "they merge, add up to exactly ten, or work a sudoku grid. They are the quiet end of the "
                 "shelf, and the ones below all open in the page you are on, with no download and no account.",
    },
    "ar": {
        "h1": "ألعاب الأرقام التي تُلعب في المتصفح",
        "title": "ألعاب أرقام وألغاز مجانية أونلاين بدون تحميل | بوكس جيمز",
        "desc": "ألعاب أرقام تفتحها في تبويب المتصفح: ادمج المربّعات، اجمع حتى عشرة، واملأ شبكة "
                "سودوكو. بدون تحميل وبدون حساب.",
        "intro": "ألعاب الأرقام تضع الحساب على اللوحة: أنزل الأرقام المتشابهة حتى تندمج، أو اجمع حتى "
                 "عشرة بالضبط، أو اعمل على شبكة سودوكو. وهي الطرف الهادئ من الرف، وكلها في هذه الصفحة "
                 "تفتح في الصفحة التي أنت فيها، بلا تحميل ولا حساب.",
    },
    "fr": {
        "h1": "Jeux de chiffres à jouer dans le navigateur",
        "title": "Jeux de chiffres et de logique gratuits en ligne | Box Games",
        "desc": "Des jeux de chiffres qui s'ouvrent dans un onglet : fusionner les tuiles, additionner "
                "jusqu'à dix, remplir une grille de sudoku. Sans téléchargement, sans compte.",
        "intro": "Les jeux de chiffres mettent le calcul sur le plateau : faire tomber des nombres "
                 "identiques jusqu'à la fusion, additionner jusqu'à dix pile, ou remplir une grille de "
                 "sudoku. C'est le bout tranquille de l'étagère, et tous ceux ci-dessous s'ouvrent dans la "
                 "page où tu es, sans téléchargement ni compte.",
    },
}

NUM_GAMES = ("2048", "drop-the-number-merge-game", "2048-x2-merge-blocks", "get-10", "number-sum",
             "sudoku", "drop-planets", "watermelon-merging")

SRC = {"en": "category/sports/index.html", "ar": "ar/category/sports/index.html",
       "fr": "fr/category/sports/index.html"}


def build(lang, slug, copy, slugs):
    t = copy[lang]
    s = (b2.ROOT / SRC[lang]).read_text(encoding="utf-8")

    def u(l):
        return "https://boxgames.online" + b2.tag_href(l, slug)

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
    games = [b2.BY[x] for x in slugs if x in b2.BY]
    if not games:
        raise SystemExit("no tagged game has a page")
    out = [head, body_open, b2.head_common(lang, "tag", slug),
           '<h1 class="b2-ph1 b2-ph1v">%s</h1>' % t["h1"],
           b2.chips(lang, None),
           '<div class="b2-lead"><p><b>%d</b> %s, %s</p><a href="%s">%s</a></div>'
           % (len(games), tt["games"], tt["install"],
              "/games/" if lang == "en" else "/%s/games/" % lang, tt["all"]),
           '<p class="b2-catprose">%s</p>' % t["intro"],
           '<div class="b2-g">%s</div>' % "".join(b2.card(g, lang, eager=(i < 6)) for i, g in enumerate(games)),
           '<div class="homefoot">%s%s</div>' % (footer, tail)]
    b2.write_out(b2.tag_href(lang, slug).lstrip("/") + "index.html", "".join(out))
    print("%s: %s (%d games)" % (lang, b2.tag_href(lang, slug), len(games)))


TAGS = [(SLUG, TAG, GAMES), ("match-3", TAG_M3, MATCH3_GAMES),
        ("block-puzzles", TAG_BLOCK, BLOCK_GAMES), ("number-puzzles", TAG_NUM, NUM_GAMES)]

if __name__ == "__main__":
    for slug, copy, slugs in TAGS:
        for lang in ("en", "ar", "fr"):
            build(lang, slug, copy, slugs)
