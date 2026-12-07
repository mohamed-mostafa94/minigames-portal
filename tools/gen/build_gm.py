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

def poster_px(slug):
    """The poster file's own pixel size. The frame renders at --gpos, so the file
    is the only true reference for that pair; a spec can go stale."""
    p = ROOT / "assets" / "shots" / ("%s-1-v1.webp" % slug)
    if not p.exists():
        raise SystemExit("%s: poster %s is missing, refusing" % (slug, p))
    try:
        from PIL import Image
    except ImportError:
        raise SystemExit("Pillow is needed to read the poster's real pixel size")
    with Image.open(p) as im:
        return im.size

# Per-game facts. geometry: the stage takes the poster's real pixel size.
#   --gar / --garr / --garp  aspect ratio for the frame
#   --gpos / --gposr         poster crop ratio
SPECS = {
    "spin-unlock": dict(
        title="Spin Unlock",
        alt="spin unlock",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://html5.gamemonetize.co/tomaqfpg5l98810hidkyiypg9fkk85jh/",
        w=800, h=600,
        fig=("Spin Unlock level 1: three blue steel rings threaded through padlocks on a riveted steel plate over a wooden bench, Level 1, Locks 1/3 and Stars 0 down the left edge, a coin badge reading 3 and three locked room buttons on the right, and Rocco the raccoon beside a bubble reading Click the ring to turn it!", "Spin Unlock المرحلة 1: ثلاث حلقات فولاذية زرقاء تمرّ عبر أقفال على صفيحة فولاذية مثبّتة بمسامير فوق طاولة خشبية، وعلى الحافة اليسرى Level 1 وLocks 1/3 وStars 0، وعلى اليمين شارة عملة تقرأ 3 وثلاثة أزرار غرف مقفلة، وروكو الراكون بجانب فقاعة تقول Click the ring to turn it!", "Spin Unlock niveau 1 : trois bagues en acier bleues passées dans des cadenas sur une plaque d'acier rivetée posée sur un établi, Level 1, Locks 1/3 et Stars 0 sur le bord gauche, un badge de pièce affichant 3 et trois boutons de salle verrouillés à droite, et Rocco le raton laveur près d'une bulle affichant Click the ring to turn it!"),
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
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://html5.gamemonetize.co/40j98jc2cyizwzevhlf25l92mcaoa8z4/",
        w=800, h=600,
        fig=("Erase the Extra Part level 1: a cartoon man with a large brown beard and a green sweater holding a grey razor, the task Shave me! above him on a cream background, a gear in the top left and a lightbulb hint button at the bottom", "Erase the Extra Part المرحلة 1: رجل كرتوني بلحية بنّية كبيرة وسترة خضراء يحمل موسى رمادية، وفوقه على خلفية كريمية المهمة Shave me!، وترس في العليا اليسرى وزر تلميح بمصباح في الأسفل", "Erase the Extra Part niveau 1 : un homme de bande dessinée avec une grande barbe brune et un pull vert tenant un rasoir gris, la consigne Shave me! au-dessus de lui sur un fond crème, un engrenage en haut à gauche et un bouton d'indice en forme d'ampoule en bas"),
        poster=(960, 720),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Drag across the part you want to erase", "اسحب على الجزء الذي تريد محوه", "Faites glisser sur la partie à effacer"),
    ),
    "sands-of-anubis": dict(
        title="Sands of Anubis",
        alt="sands of anubis",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://html5.gamemonetize.co/p2my1v1gytx425ym0gd1rqh66x2cpe85/",
        w=540, h=960,
        poster=(405, 720),
        fig=("Sands of Anubis level 1: six carved sandstone tiles, three eyes of Horus and three ankhs, in two rows on a torch-lit tomb wall, a gem counter reading 100, seven empty tray slots and three power-ups priced 150, 120 and 80", "Sands of Anubis المرحلة 1: ست بلاطات من الحجر الرملي المنقوش، ثلاث عيون حورس وثلاثة أنخ، في صفّين على جدار مقبرة تضيئه المشاعل، وعدّاد جواهر يقرأ 100، وسبع خانات صينية فارغة، وثلاث معززات بأسعار 150 و120 و80", "Sands of Anubis niveau 1 : six tuiles de grès gravées, trois yeux d'Horus et trois ânkhs, sur deux rangées d'un mur de tombeau éclairé aux torches, un compteur de gemmes affichant 100, sept cases vides et trois bonus à 150, 120 et 80"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Click or tap a tile to move it into the tray", "اضغط بلاطة أو المسها لتنقلها إلى الصينية", "Cliquez ou touchez une tuile pour la mettre dans le plateau"),
    ),
    "scampurr": dict(
        title="Scampurr",
        alt="scampurr",
        category=("Arcade", "أركيد", "Arcade"),
        embed="https://html5.gamemonetize.co/w6gg431z5602fk9aw7au6nnijmz31k44/",
        w=960, h=540,
        poster=(1280, 720),
        fig=("Scampurr: a black and white cat curled into a ball on a red-tiled Paris roof, the city skyline and a pale sun behind it, a 2m timer and a fish counter reading 0 in the top left, and a pause button in the top right", "Scampurr: قط أسود وأبيض متكوّر في كرة على سطح باريسي من القرميد الأحمر، وأفق المدينة وشمس شاحبة خلفه، ومؤقّت يقرأ 2m وعدّاد سمك يقرأ 0 في العليا اليسرى، وزر إيقاف مؤقت في العليا اليمنى", "Scampurr : un chat noir et blanc roulé en boule sur un toit parisien de tuiles rouges, l'horizon de la ville et un soleil pâle derrière, un minuteur 2m et un compteur de poissons à 0 en haut à gauche, et un bouton pause en haut à droite"),
        genre_en="Arcade",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Slide to steer, tap in mid-air to unfurl", "اسحب للتوجيه، والمس في الهواء لتفتح الجسد", "Glissez pour diriger, touchez en l'air pour vous dérouler"),
    ),
    "duckling-rush-io": dict(
        title="Duckling Rush.io",
        alt="duckling rush io",
        category=("Arcade", "أركيد", "Arcade"),
        embed="https://html5.gamemonetize.co/vuj35pjyhr7b8cd85gk2f28p351exqwn/",
        w=720, h=1280,
        poster=(405, 720),
        fig=("Duckling Rush.io: a pond full of ducklings with a ranking panel showing YOU 29, Big Gary 22, Penny 21, Sir Quacksalot 19 and Lulu 15, a 0:18 clock, an x29 counter and a round QUACK! button", "Duckling Rush.io: بركة مليئة بالبطّ الصغير مع لوحة ترتيب تقرأ YOU 29 وBig Gary 22 وPenny 21 وSir Quacksalot 19 وLulu 15، وساعة 0:18، وعدّاد x29، وزر دائري QUACK!", "Duckling Rush.io : un étang plein de canetons avec un panneau de classement affichant YOU 29, Big Gary 22, Penny 21, Sir Quacksalot 19 et Lulu 15, une horloge 0:18, un compteur x29 et un bouton rond QUACK!"),
        genre_en="Arcade",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Hold and drag to steer, tap QUACK for a burst", "أمسك واسحب للتوجيه، والمس QUACK للدفعة", "Maintenez et glissez pour diriger, touchez QUACK pour l'élan"),
    ),
    "fruit-merge-reloaded": dict(
        title="Fruit Merge Reloaded",
        alt="fruit merge reloaded",
        category=("Fun", "مرح", "Fun"),
        crumb_href="../../games/",
        embed="https://play.gamepix.com/fruit-merge-reloaded/embed?sid=99N79",
        w=405, h=720,
        poster=(405, 720),
        fig=("Fruit Merge Reloaded: a glass jar on a pale yellow board with two blueberries, a strawberry and a plum inside, a plum falling from the drop line, SCORE 14 and HIGH 0 at the top, NEXT FRUIT showing a plum, and the evolution wheel of fruit portraits in the top left corner",
             "Fruit Merge Reloaded: برطمان زجاجي على لوح أصفر شاحب وفيه عنبيتان وفراولة وبرقوقة، وبرقوقة تسقط من خط الإسقاط، وفي الأعلى SCORE 14 وHIGH 0، وNEXT FRUIT يعرض برقوقة، وعجلة التطوّر بصور الفاكهة في الركن الأعلى الأيسر",
             "Fruit Merge Reloaded : un bocal en verre sur un plateau jaune pâle avec deux myrtilles, une fraise et une prune, une prune qui tombe de la ligne de chute, SCORE 14 et HIGH 0 en haut, NEXT FRUIT montrant une prune, et la roue d'évolution des fruits dans le coin supérieur gauche"),
        genre_en="Fun",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Aim and drop a fruit, merge two of the same into the next one", "وجّه الفاكهة وأسقطها، وادمج اثنتين متشابهتين في التالية", "Visez et lâchez un fruit, fusionnez deux identiques en le suivant"),
    ),    "the-lost-city-puzzle-match-3": dict(
        title="The Lost City Match 3",
        alt="the lost city match 3",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/the-lost-city-puzzle-match-3/embed?sid=99N79",
        w=405, h=720,
        poster=(405, 720),
        fig=('The Lost City Match 3 level 1: a seven by seven board of pentagon-cut gems in red, green, yellow, blue and pale green on a carved stone slab above a jungle river, Moves 21 in the top left, a scroll banner reading Level 1 with a red gem and the number 9, three empty star slots and a score of 30 in the top right, and five square booster buttons along the bottom',
             'The Lost City Match 3 المرحلة 1: لوح من سبعة صفوف في سبعة أعمدة من جواهر مقطوعة بخمسة أضلاع بألوان الأحمر والأخضر والأصفر والأزرق والأخضر الفاتح على لوح حجر محفور فوق نهر في غابة، وفي الأعلى يساراً Moves 21، ولافتة ملفوفة تقرأ Level 1 مع جوهرة حمراء والرقم 9، وثلاث نجوم فارغة ونقاط 30 في الأعلى يميناً، وخمسة أزرار معزّزات مربّعة في الأسفل',
             "The Lost City Match 3 niveau 1 : un plateau de sept rangées sur sept de gemmes taillées en pentagone, rouges, vertes, jaunes, bleues et vert menthe, sur une dalle de pierre sculptée au-dessus d'une rivière de jungle, Moves 21 en haut à gauche, un parchemin annonçant Level 1 avec une gemme rouge et le chiffre 9, trois étoiles vides et un score de 30 en haut à droite, et cinq boutons de bonus carrés en bas"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Tap a gem, then a neighbour, to swap the two", "المس جوهرة ثم جارة لها لتبديلهما", "Touchez une gemme, puis une voisine, pour les échanger"),
    ),
    "jewel-aquarium": dict(
        title="Jewel Aquarium",
        alt="jewel aquarium",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/jewel-aquarium/embed?sid=99N79",
        w=405, h=720,
        poster=(405, 720),
        fig=('Jewel Aquarium level 1: a honeycomb board of sea creatures in orange, yellow puffer, purple, red, pink and blue, bubbles rising behind the tiles, a score bubble reading 480 and a moves counter reading 14 with a small yellow bolt at the top left, three empty star slots in the top right corner, and a round pause button at the bottom right',
             'Jewel Aquarium المرحلة 1: لوح بشكل خلية النحل من مخلوقات بحرية برتقالية وسمكة منتفخة صفراء وبنفسجية وحمراء ووردية وزرقاء، وفقاعات تصعد خلف الخلايا، وفقاعة نقاط تقرأ 480 وعدّاد حركات يقرأ 14 وأمامه صاعقة صفراء صغيرة في أعلى اليسار، وثلاثة مواضع نجوم فارغة في أعلى اليمين، وزر إيقاف دائري في أسفل اليمين',
             "Jewel Aquarium niveau 1 : un plateau en nid d'abeille de créatures marines orange, poisson-globe jaune, violettes, rouges, roses et bleues, des bulles qui montent derrière les cases, une bulle de score affichant 480 et un compteur de coups affichant 14 avec un petit éclair jaune en haut à gauche, trois emplacements d'étoiles vides dans le coin supérieur droit, et un bouton pause rond en bas à droite"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Click one creature, then a neighbour, to swap the two", "انقر مخلوقاً ثم جاره لتبديلهما", "Cliquez une créature, puis une voisine, pour les échanger"),
    ),
    "sweet-candy-mania": dict(
        title="Sweet Candy Mania",
        alt="sweet candy mania",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/sweet-candy-mania/embed?sid=99N79",
        w=405, h=720,
        poster=(405, 720),
        fig=('Sweet Candy Mania: a glass-fronted candy machine holding wrapped gold and pink sweets, striped lollipops and green and brown candies under the lid, one candy falling between two columns, four launch dots on a curved shelf below the board, a purple power-up badge with a progress bar in the top left, a pause button in the top right, and a bottom row with the candy in play, a swap arrow, the next candy and a blue counter reading 23',
             'Sweet Candy Mania: آلة حلوى بواجهة زجاجية تحمل حلوى ملفوفة ذهبية ووردية ومصاصات مخطّطة وحلوى خضراء وبنيّة تحت الغطاء، وحلوى واحدة تسقط بين عمودين، وأربع نقاط إطلاق على رفّ منحنٍ تحت اللوح، وشارة معزّز بنفسجية بشريط تقدّم في أعلى اليسار، وزر إيقاف في أعلى اليمين، وفي الأسفل صفّ فيه الحلوى التي في اللعب وسهم تبديل والحلوى التالية وعدّاد أزرق يقرأ 23',
             "Sweet Candy Mania : une machine à bonbons à façade de verre garnie de sucreries emballées or et roses, de sucettes rayées et de bonbons verts et bruns sous le couvercle, un bonbon qui tombe entre deux colonnes, quatre points de lancement sur une étagère courbe sous le plateau, un badge de bonus violet avec une barre de progression en haut à gauche, un bouton pause en haut à droite, et en bas une rangée avec le bonbon en jeu, une flèche d'échange, le bonbon suivant et un compteur bleu affichant 23"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Drag with the mouse or swipe with a finger to swap two sweets", "اسحب بالفأرة أو مرّر بالإصبع لتبديل حلويين", "Faites glisser à la souris ou balayez avec le doigt pour échanger deux sucreries"),
    ),
    "explainable-minesweeper": dict(
        title="Explainable Minesweeper",
        alt="explainable minesweeper",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/explainable-minesweeper/embed?sid=99N79",
        w=405, h=720,
        poster=(405, 720),
        fig=('Explainable Minesweeper stage 1: a dark grey screen with the header Stage: 1 and Mines: 8, Back, New Game and Hint buttons under it, a five by five grid of raised grey tiles with a blue 1 and a green 2 showing and a red X on a flagged tile, and a black panel along the bottom with yellow text explaining that the 1 marked A has one mine among the cells around it',
             'Explainable Minesweeper المرحلة 1: شاشة رمادية داكنة في أعلاها Stage: 1 و Mines: 8، وتحتها أزرار Back و New Game و Hint، وشبكة من خمسة في خمسة خلايا رمادية بارزة يظهر عليها الرقم 1 بالأزرق والرقم 2 بالأخضر، وعلامة X حمراء على خلية موسومة، ولوحة سوداء في الأسفل بنصّ أصفر يشرح أن الخلية الموسومة A التي تحمل الرقم 1 فيها لغم واحد بين الخلايا المحيطة',
             "Explainable Minesweeper étape 1 : un écran gris foncé avec en haut Stage: 1 et Mines: 8, les boutons Back, New Game et Hint en dessous, une grille de cinq sur cinq cases grises en relief où apparaissent un 1 bleu et un 2 vert, une croix rouge sur une case marquée, et un panneau noir en bas avec un texte jaune expliquant que le 1 marqué A compte une mine parmi les cases voisines"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Left click to reveal, right click to flag", "النقر الأيسر يكشف والأيمن يضع راية", "Clic gauche pour découvrir, clic droit pour marquer"),
    ),
    "gemcrafter": dict(
        title="Gemcrafter",
        alt="gemcrafter",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/gemcrafter/embed?sid=99N79",
        w=405, h=720,
        poster=(405, 720),
        fig=('Gemcrafter level 2: a wooden bar with a trophy target of 410 on the left, a round moves counter showing 29 in the middle, a score of 0 on the right and a pause button, a board of stone tiles holding green triangle, teal diamond, blue hexagon and purple pentagon gems with grey stones on some tiles, a gold ring on the active tile, a hand cursor on the board, and a gold-bordered tip panel along the bottom',
             'Gemcrafter المرحلة 2: شريط خشبي فيه كأس وهدف 410 على اليسار، وعدّاد حركات دائري يقرأ 29 في الوسط، ومجموع نقاط 0 على اليمين، وزر إيقاف، ولوح من بلاطات حجرية تحمل جواهر بشكل مثلث أخضر ومعيّن أزرق مخضرّ وسداسي أزرق وخماسية بنفسجية مع حجارة رمادية على بعض البلاطات، وحلقة ذهبية على البلاطة النشطة، ويد مؤشّر على اللوح، ولوحة نصيحة بإطار ذهبي في الأسفل',
             "Gemcrafter niveau 2 : une barre de bois avec un trophée et un objectif de 410 à gauche, un compteur de coups rond affichant 29 au milieu, un score de 0 à droite et un bouton pause, un plateau de dalles de pierre portant des gemmes en triangle vert, losange bleu-vert, hexagone bleu et pentagone violet avec des pierres grises sur certaines dalles, un anneau doré sur la dalle active, une main de curseur sur le plateau, et un panneau de conseil à bordure dorée en bas"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Click a gem and drag it where you want it", "انقر جوهرة واسحبها إلى حيث تريد", "Cliquez une gemme et faites-la glisser où vous voulez"),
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
    # the template's own name lives in the nav, breadcrumb, h1 and stage title too
    s = s.replace(TEMPLATE_SLUG, slug)
    H1 = {"en": "%s online – play %s free, no download",
          "ar": "%s عبر الإنترنت – العب %s مجاناً وبدون تحميل",
          "fr": "%s en ligne – jouez à %s gratuit, sans téléchargement"}[lang]
    s = re.sub(r"<h1>.*?</h1>", lambda m: "<h1>%s</h1>" % (H1 % (spec["title"], spec["title"])), s, count=1, flags=re.S)
    s = s.replace("Colony Flow", spec["title"])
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
    pw, ph = poster_px(slug)
    if tuple(spec.get("poster") or ()) != (pw, ph):
        print("  %s: note: spec poster %s disagrees with the file %dx%d; the file wins"
              % (lang, spec.get("poster"), pw, ph))
    once(r'(<img class="poster-bg"[^>]*width=")\d+(" height=")\d+(")',
         lambda m: m.group(1) + str(pw) + m.group(2) + str(ph) + m.group(3), "poster size")
    # Two different aspects, and they are allowed to differ:
    #   --gar / --garr / --garp   the embed's declared size (a label for the game)
    #   --gpos / --gposr          the poster's real pixel pair; .stage-frame renders at
    #                             aspect-ratio:var(--gpos), so this pair keeps crop at 0
    if not (spec.get("w") and spec.get("h")):
        raise SystemExit("%s: spec has no declared embed size (w/h), refusing" % slug)
    aw, ah = spec["w"], spec["h"]
    gar, garr, garp = f"{aw}/{ah}", "%.5f" % (ah / aw), "%.5f" % (aw / ah)
    gpos, gposr = f"{pw}/{ph}", "%.5f" % (pw / ph)
    geom = f"--gar:{gar};--garr:{garr};--garp:{garp};--gpos:{gpos};--gposr:{gposr}"
    once(r"--gar:\d+/\d+;--garr:[\d.]+;--garp:[\d.]+;--gpos:\d+/\d+;--gposr:[\d.]+", geom, "geometry")
    land = pw > ph
    once(r'class="stage stage-(?:port|land)"', 'class="stage stage-%s"' % ("land" if land else "port"), "stage class")
    once(r'(<span class="chip">)[^<]*(</span>)', lambda m: m.group(1) + spec["category"][LANGS.index(lang)] + m.group(2), "stage chip")
    if spec.get("crumb_href"):
        # only the crumb inside the breadcrumb nav; the header and footer carry category links too
        pat = r'(<nav class="crumbs"[^>]*>.*?)<a href="\.\./\.\./category/[a-z-]+/">[^<]*</a>'
        m = re.search(pat, s, flags=re.S)
        if not m:
            raise SystemExit(f"{slug}:{lang}: no breadcrumb crumb to rewrite")
        s = s[:m.start()] + m.group(1) + '<a href="%s">%s</a>' % (spec["crumb_href"], spec["category"][LANGS.index(lang)]) + s[m.end():]
    # the embed
    pp = "../../../play-ext" if lang in ("ar", "fr") else "../../play-ext"
    src = ("%s/?u=%s&t=%s&w=%d&h=%d&l=%s&nr=1"
           % (pp, spec["embed"].replace(":", "%3A").replace("/", "%2F"),
              spec["title"].replace(" ", "+"), spec["w"], spec["h"], lang))
    once(r'data-src="[^"]*play-ext[^"]*"', 'data-src="%s"' % src, "embed")
    once(r'(<iframe id="gameFrame"[^>]*?title=")[^"]*(")', lambda m: m.group(1) + spec["title"] + m.group(2), "frame title")
    # copy blocks
    once(r'(<p class="lede">).*?(</p>)', lambda m: m.group(1) + p["LEDE"] + m.group(2), "lede")
    once(r'(<p class="altnames">).*?(</p>)', lambda m: m.group(1) + p["ALT"] + m.group(2), "altnames")
    once(r'<div class="article">.*?\n</div>', '<div class="article">\n' + p["ARTICLE"] + '\n</div>', "article")
    once(r'<div class="faq">.*?\n</div>', '<div class="faq">\n' + p["FAQ"] + '\n</div>', "faq")
    # a figure of the poster, the way every other game page carries one
    alt = spec["fig"][LANGS.index(lang)]
    apre = "../../../assets" if lang in ("ar", "fr") else "../../assets"
    fig = ('<figure><img src="' + apre + '/shots/%s-1-v1.webp" width="%d" height="%d" loading="lazy" alt="%s" '
           'style="max-width:min(%dpx,100%%)"><figcaption>%s</figcaption></figure>\n'
           % (slug, spec["poster"][0], spec["poster"][1], alt, spec["poster"][0], alt))
    hs = [m.start() for m in re.finditer(r'<h2 class="sec">', s)]
    if len(hs) < 3:
        raise SystemExit(f"{slug}:{lang}: only {len(hs)} section headings, cannot place the figure")
    s = s[:hs[2]] + fig + s[hs[2]:]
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
             % (h_about, h_cat, spec["category"][li], h_players, spec["players"][li],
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
            if spec.get("crumb_href"):
                crumb = node["itemListElement"][1]
                crumb["name"] = spec["category"][LANGS.index(lang)]
                crumb["item"] = "https://boxgames.online" + spec["crumb_href"].replace("../../", "/")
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
    # The frame renders at --gpos, so --gpos must be the poster file's own pixel
    # pair: any other pair crops or letterboxes the poster. --gar is a different
    # fact (the embed's declared size) and is not required to equal --gpos.
    written = out.read_text(encoding="utf-8")
    w_gar = re.findall(r"--gar:(\d+/\d+)", written)
    w_garp = re.findall(r"--garp:([\d.]+)", written)
    w_gpos = re.findall(r"--gpos:(\d+/\d+)", written)
    w_gposr = re.findall(r"--gposr:([\d.]+)", written)
    if not (len(w_gar) == len(w_garp) == len(w_gpos) == len(w_gposr) == 1):
        raise SystemExit(f"{slug}:{lang}: geometry declarations are not single, refusing")
    rw, rh = poster_px(slug)
    if w_gpos[0] != f"{rw}/{rh}" or abs(float(w_gposr[0]) - rw / rh) > 0.00002:
        raise SystemExit(
            f"{slug}:{lang}: the frame renders at --gpos {w_gpos[0]} / --gposr {w_gposr[0]}, "
            f"but the poster file is {rw}x{rh} ({rw}/{rh}, {rw / rh:.5f}); refusing. "
            f"(--gar {w_gar[0]} / --garp {w_garp[0]} is the embed's declared pair and need not match)")
    if w_gar[0] != f"{spec['w']}/{spec['h']}" or abs(float(w_garp[0]) - spec["w"] / spec["h"]) > 0.00002:
        raise SystemExit(
            f"{slug}:{lang}: --gar {w_gar[0]} / --garp {w_garp[0]} is not the embed's declared "
            f"{spec['w']}x{spec['h']}; refusing")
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
    # only an explicit pass may be built: hold, drop, pending and a missing row all refuse
    if v != "pass":
        raise SystemExit(f"REFUSED: {slug} is marked {v or 'no verdict'} in tools/gen/game-verdicts.tsv; "
                         "only a pass may be published")
    print(f"building {slug}{' (dry)' if dry else ''}")
    for lang in LANGS:
        build(slug, lang, dry)
