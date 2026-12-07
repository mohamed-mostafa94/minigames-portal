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
    "super-candy-jewels": dict(
        title="Super Candy Jewels",
        alt="super candy jewels",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/super-candy-jewels/embed?sid=99N79",
        w=780, h=1664,
        poster=(780, 1664),
        fig=("Super Candy Jewels: a pink score bar reading 960 under three empty stars, a 14 badge with a swap arrow beneath it, a Goal: 5 000 pill on the right, a pink cross-shaped board of wrapped purple sweets, orange segments, red jelly beans and blue wrapped sweets over a sky of clouds, a strip of three boosters each reading 0x at the bottom and a blue pause button in the bottom left corner",
             "Super Candy Jewels: شريط نتيجة وردي يقرأ 960 تحت ثلاث نجوم فارغة، وشارة 14 وتحتها سهم تبديل، وعلى اليمين شارة Goal: 5 000، ولوحة وردية على شكل صليب فيها حلوى بنفسجية ملفوفة وقطع برتقال وقطع حمراء وحلوى زرقاء ملفوفة فوق سماء بسحاب، وفي الأسفل شريط فيه ثلاث معزّزات كل واحدة تقرأ 0x وزر إيقاف أزرق في الركن الأسفل الأيسر",
             "Super Candy Jewels : une barre de score rose affichant 960 sous trois étoiles vides, un badge 14 avec une flèche d'échange en dessous, une pastille Goal: 5 000 à droite, un plateau rose en forme de croix avec des bonbons violets emballés, des quartiers d'orange, des dragées rouges et des bonbons bleus emballés sur un ciel de nuages, une bande de trois bonus affichant chacun 0x en bas et un bouton pause bleu dans le coin inférieur gauche"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Swap two neighbouring sweets", "بدّل قطعتَي حلوى متجاورتين", "Échangez deux bonbons voisins"),
    ),
    "princess-rescue-fruit-connect": dict(
        title="Princess Rescue Fruit Connect",
        alt="princess rescue fruit connect",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/princess-rescue-fruit-connect/embed?sid=99N79",
        w=780, h=1388,
        poster=(780, 1388),
        fig=("Princess Rescue Fruit Connect: Level : 1 above a red timer reading 01:30, a speaker button and an undo button down the left edge, a stone wall with a Drop Num : 0/72 bar and a row of spikes on the left, a princess in a blue top behind a stone slab on the right, and an eight-wide grid of fruit pieces in red, blue, green, yellow and purple with a tutorial hand on one pink flower tile, then Refresh, Tips and Freeze buttons along the bottom",
             "Princess Rescue Fruit Connect: Level : 1 فوق مؤقّت أحمر يقرأ 01:30، وزر صوت وزر تراجع على الحافة اليسرى، وجدار حجري فيه شريط Drop Num : 0/72 وصف من الأشواك على اليسار، وأميرة بملابس زرقاء خلف لوح حجري على اليمين، وشبكة بعرض ثمانية فيها قطع فاكهة بألوان الأحمر والأزرق والأخضر والأصفر والبنفسجي، ويد تعليم على بلاطة زهرية واحدة، ثم أزرار Refresh وTips وFreeze في الأسفل",
             "Princess Rescue Fruit Connect : Level : 1 au-dessus d'un minuteur rouge affichant 01:30, un bouton son et un bouton retour sur le bord gauche, un mur de pierre avec une barre Drop Num : 0/72 et une rangée de pointes à gauche, une princesse en haut bleu derrière une dalle de pierre à droite, et une grille large de huit cases avec des pièces de fruits rouges, bleues, vertes, jaunes et violettes, une main tutorielle sur une case fleur rose, puis les boutons Refresh, Tips et Freeze en bas"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and tablet", "المتصفّح – هاتف وجهاز لوحي", "Navigateur – mobile et tablette"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Finger", "إصبع", "Doigt"),
        control2=("Swap two neighbouring fruits", "بدّل حبّتَي فاكهة متجاورتين", "Échangez deux fruits voisins"),
    ),
    "jewel-blocks": dict(
        title="Jewel Blocks",
        alt="jewel blocks",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/jewel-blocks/embed?sid=99N79",
        w=780, h=1300,
        poster=(780, 1300),
        fig=("Jewel Blocks: a dark stone grid seven squares wide with a placed column of blue gems down the middle, a wooden tray underneath holding three pieces, a blue pair, a purple 2x2 and a pink triple, a trophy counter and a timer both reading 0 above the board, a 10 badge below the tray, and a tutorial hand pointing at the grid",
             "Jewel Blocks: شبكة من الحجر الداكن سبعة مربعات عرضًا وفي وسطها عمود موضوع من الجواهر الزرقاء، وتحتها صينية خشبية فيها ثلاث قطع: زوجان أزرقان ومربّع بنفسجي 2x2 وثلاثة وردية، وفوق الشبكة عدّاد كأس ومؤقّت كلاهما يقرأ 0، وتحتها شارة 10، ويد تعليم تشير إلى الشبكة",
             "Jewel Blocks : une grille de pierre sombre large de sept cases avec une colonne de gemmes bleues posée au milieu, un plateau en bois dessous qui porte trois pièces, une paire bleue, un carré violet 2x2 et un trio rose, un compteur de trophées et un minuteur affichant tous deux 0 au-dessus de la grille, un badge 10 sous le plateau, et une main tutorielle qui désigne la grille"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and tablet", "المتصفّح – هاتف وجهاز لوحي", "Navigateur – mobile et tablette"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Finger", "إصبع", "Doigt"),
        control2=("Drag a piece from the tray onto the grid", "اسحب قطعة من الصينية إلى الشبكة", "Faites glisser une pièce du plateau vers la grille"),
    ),
    "underwater": dict(
        title="Underwater Adventures: Match 3",
        alt="underwater adventures match 3",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/underwater/embed?sid=99N79",
        w=780, h=438,
        poster=(780, 438),
        fig=("Underwater Adventures: Match 3: a red Moves ribbon reading 14 in the top left, a white card beside it with a red seahorse and 16 and a yellow star and 20, a coin badge reading 200 underneath, a blue gear button in the top right, an eight-wide grid of green turtles, purple octopuses, yellow starfish and red seahorses on a blue panel, three booster buttons priced 50, 100 and 200 down the right edge, and a mermaid with teal and purple hair standing in the bottom left corner",
             "Underwater Adventures: Match 3: شريط أحمر يقرأ Moves و14 في العليا اليسرى، وبجانبه بطاقة بيضاء فيها فرس بحر أحمر مع 16 ونجمة صفراء مع 20، وتحتها شارة عملة تقرأ 200، وفي العليا اليمنى زر ترس أزرق، وشبكة بعرض ثمانية فيها سلاحف خضراء وأخطبوطات بنفسجية ونجوم بحر صفراء وأفراس بحر حمراء على لوح أزرق، وعلى الحافة اليمنى ثلاثة أزرار معزّزات بأسعار 50 و100 و200، وفي الركن الأسفل الأيسر حورية بحر بشعر فيروزي وبنفسجي",
             "Underwater Adventures: Match 3 : un ruban rouge Moves affichant 14 en haut à gauche, une carte blanche à côté avec un hippocampe rouge et 16 et une étoile jaune et 20, un badge de pièces affichant 200 en dessous, un bouton engrenage bleu en haut à droite, une grille large de huit avec des tortues vertes, des pieuvres violettes, des étoiles de mer jaunes et des hippocampes rouges sur un panneau bleu, trois boutons de bonus à 50, 100 et 200 sur le bord droit, et une sirène aux cheveux turquoise et violets dans le coin inférieur gauche"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and tablet", "المتصفّح – هاتف وجهاز لوحي", "Navigateur – mobile et tablette"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Finger", "إصبع", "Doigt"),
        control2=("Drag a tile onto a neighbouring one to swap them", "اسحب قطعة إلى قطعة مجاورة لتبديلهما", "Faites glisser une tuile sur une voisine pour les échanger"),
    ),
    "ocean-crash": dict(
        title="Ocean Crash",
        alt="ocean crash",
        category=("Arcade", "أركيد", "Arcade"),
        crumb_href="../../category/arcade/",
        embed="https://play.gamepix.com/ocean-crash/embed?sid=99N79",
        w=780, h=1066,
        poster=(780, 1066),
        fig=("Ocean Crash: SCORE 0 across the top of a dotted grid over a sunken wreck, a stack of animal pieces built up the middle, an X button, a speaker button, a NEXT box holding a starfish, a spiky fish and a starfish, and an empty HOLD box down the right edge, and four round blue buttons along the bottom inside the band, left, rotate, down and right",
             "Ocean Crash: SCORE 0 في أعلى شبكة منقّطة فوق حطام سفينة غارق، وكومة من قطع حيوانات مبنية في الوسط، وزر X وزر صوت وصندوق NEXT فيه نجمة بحر وسمكة شوكية ونجمة بحر، وصندوق HOLD فارغ على الحافة اليمنى، وأربعة أزرار زرقاء مستديرة في أسفل الشريط: يسار وتدوير وأسفل ويمين",
             "Ocean Crash : SCORE 0 en haut d'une grille en pointillés au-dessus d'une épave engloutie, une pile de pièces animales montée au milieu, un bouton X, un bouton son, une boîte NEXT avec une étoile de mer, un poisson épineux et une étoile de mer, et une boîte HOLD vide sur le bord droit, et quatre boutons bleus ronds en bas dans la bande : gauche, rotation, bas et droite"),
        genre_en="Arcade",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and tablet", "المتصفّح – هاتف وجهاز لوحي", "Navigateur – mobile et tablette"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Finger", "إصبع", "Doigt"),
        control2=("Tap the down button to drop the piece", "اضغط الزر السفلي لإسقاط القطعة", "Appuyez sur le bouton du bas pour faire tomber la pièce"),
    ),
    "tiny-tomb": dict(
        title="Tiny Tomb",
        alt="tiny tomb",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/tiny-tomb/embed?sid=99N79",
        w=780, h=1039,
        poster=(780, 1039),
        fig=("Tiny Tomb: one isometric grass room walled in green stone floating on a green haze, a coin counter reading 000 and a key counter reading 0 in the top left, three red pixel hearts in the top right, a chest, a ladder against the left wall, two small water pools, flowers and a gold nugget inside, the explorer standing in the middle, and the game's own white cartoon hand pointing down below the room",
             "Tiny Tomb: غرفة عشبية واحدة بزاوية مسوّرة بحجر أخضر تطفو على ضباب أخضر، وفي العليا اليسرى عدّاد عملات يقرأ 000 وعدّاد مفاتيح يقرأ 0، وفي العليا اليمنى ثلاثة قلوب حمراء، وداخلها صندوق وسلّم عند الجدار الأيسر وبِركتا ماء وزهور وقطعة ذهب، والمنقّب واقف في الوسط، وتحت الغرفة يد كرتونية بيضاء من اللعبة تشير إلى الأسفل",
             "Tiny Tomb : une salle d'herbe isométrique entourée de pierre verte qui flotte sur une brume verte, un compteur de pièces à 000 et un compteur de clés à 0 en haut à gauche, trois cœurs rouges en pixels en haut à droite, un coffre, une échelle contre le mur gauche, deux petites flaques, des fleurs et une pépite d'or à l'intérieur, l'explorateur debout au milieu, et la main blanche de dessin animé du jeu qui pointe vers le bas sous la salle"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – desktop", "المتصفّح – حاسب", "Navigateur – ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Keyboard", "لوحة مفاتيح", "Clavier"),
        control2=("Arrow keys walk the explorer around the room", "أسهم لوحة المفاتيح تُمشي المنقّب في الغرفة", "Les flèches du clavier déplacent l'explorateur dans la salle"),
    ),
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
        fig=('Gemcrafter level 2: a wooden bar with a trophy target of 410 on the left, a round moves counter showing 29 in the middle, a score of 0 on the right and a pause button, a board of seven columns of stone tiles holding green triangle, teal diamond and purple pentagon gems with two grey stones, the hand cursor resting on one of the grey stones under a pale glow, and a gold-bordered tip panel along the bottom',
             'Gemcrafter المرحلة 2: شريط خشبي فيه كأس وهدف 410 على اليسار، وعدّاد حركات دائري يقرأ 29 في الوسط، ومجموع نقاط 0 على اليمين، وزر إيقاف، ولوح من سبعة أعمدة من البلاطات الحجرية تحمل جواهر بشكل مثلث أخضر ومعيّن أزرق مخضرّ وخماسية بنفسجية مع حجرين رماديين، ويد المؤشّر مستقرة على أحد الحجرين الرماديين تحت وهج شاحب، ولوحة نصيحة بإطار ذهبي في الأسفل',
             "Gemcrafter niveau 2 : une barre de bois avec un trophée et un objectif de 410 à gauche, un compteur de coups rond affichant 29 au milieu, un score de 0 à droite et un bouton pause, un plateau de sept colonnes de dalles de pierre portant des gemmes en triangle vert, losange bleu-vert et pentagone violet avec deux pierres grises, la main de curseur posée sur l'une des pierres grises sous une lueur pâle, et un panneau de conseil à bordure dorée en bas"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Click a gem and drag it where you want it", "انقر جوهرة واسحبها إلى حيث تريد", "Cliquez une gemme et faites-la glisser où vous voulez"),
    ),
    "merge-3d-match-3-balloons": dict(
        title="Merge 3D - Match 3 Balloons",
        alt="merge 3d match 3 balloons",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/merge-3d-match-3-balloons/embed?sid=99N79",
        w=405, h=720,
        poster=(405, 720),
        fig=('Merge 3D - Match 3 Balloons level 1: a wooden house with a tiled roof and a chimney hanging in the sky on a bunch of strings, a pile of blue baskets, burgers, crowned bowls, fries and figures above it with a large white hand cursor pointing into the pile, green buttons reading 1 and 2 at the top with a clock reading 04:33 under them and a white pause button at the right, and at the bottom three purple buttons with green x2 badges above a row of seven bubbles holding a watermelon slice and a blue basket in the first two',
             'Merge 3D - Match 3 Balloons المرحلة 1: بيت خشبي بسقف من القرميد ومدخنة معلّق في السماء بحزمة خيوط، وفوقه كومة من السلال الزرقاء والهمبرغر والأوعية المتوّجة والبطاطس وشخصيات، ويد بيضاء كبيرة للمؤشّر تشير إلى الكومة، وفي الأعلى زرّان أخضران يقرآن 1 و2 تحتهما ساعة تقرأ 04:33 وزر إيقاف أبيض على اليمين، وفي الأسفل ثلاثة أزرار بنفسجية بشارات خضراء x2 فوق صفّ من سبع فقاعات تحمل الأولى شريحة بطيخ والثانية سلّة زرقاء',
             "Merge 3D - Match 3 Balloons niveau 1 : une maison de bois au toit de tuiles avec une cheminée, suspendue dans le ciel au bout d'un faisceau de ficelles, un amas de paniers bleus, de hamburgers, de bols couronnés, de frites et de personnages au-dessus avec une grande main blanche de curseur qui pointe dedans, deux boutons verts marqués 1 et 2 en haut avec une horloge affichant 04:33 en dessous et un bouton pause blanc à droite, et en bas trois boutons violets à badge vert x2 au-dessus d'une ligne de sept bulles dont les deux premières tiennent une tranche de pastèque et un panier bleu"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Tap an object to drop it into the row, drag across the screen to turn the view", "المس جسماً لإنزاله إلى الصفّ، واسحب على الشاشة لتدوير المنظر", "Touchez un objet pour le faire descendre dans la rangée, faites glisser sur l'écran pour tourner la vue"),
    ),
    "spooky-merge": dict(
        title="Spooky Merge",
        alt="spooky merge",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/spooky-merge/embed?sid=99N79",
        w=405, h=720,
        poster=(405, 720),
        fig=('Spooky Merge: a pit of purple brick under a moonlit sky with a castle on the skyline and lightning in the clouds, a pumpkin head hanging in the air above the wall and a pumpkin resting on a black cat at the bottom of the pit, a ring of monster heads around a round purple button marked i in the top left, a white score of 2 with a crown and a yellow 2 under it in the top middle, a house button and a speaker in the top right, and a dark panel marked Next showing a black cat on the right edge',
             'Spooky Merge: حفرة من قرميد بنفسجي تحت سماء مقمرة، وفي الأفق قلعة وفي الغيوم برق، ورأس قرعة معلّق في الهواء فوق الجدار وقرعة تستقر على قط أسود في قاع الحفرة، وحلقة من رؤوس الوحوش حول زرّ بنفسجي مستدير عليه i في أعلى اليسار، وفي الوسط الأعلى نقاط بيضاء تقرأ 2 وتحتها تاج و2 بالأصفر، وفي أعلى اليمين زرّ بيت وزرّ صوت، ولوحة داكنة عليها Next تعرض قطاً أسود على الحافة اليمنى',
             "Spooky Merge : une fosse de briques violettes sous un ciel de lune avec un château à l'horizon et des éclairs dans les nuages, une tête de citrouille suspendue en l'air au-dessus de la paroi et une citrouille posée sur un chat noir au fond de la fosse, un anneau de têtes de monstres autour d'un bouton rond violet marqué i en haut à gauche, un score blanc de 2 avec une couronne et un 2 jaune en dessous au milieu en haut, un bouton maison et un haut-parleur en haut à droite, et un panneau sombre marqué Next montrant un chat noir sur le bord droit"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Move along the top and click or touch to drop a head, two of a kind merge where they touch", "تحرّك على الأعلى وانقر أو المس لإسقاط رأس، والمتماثلان يندمجان عند تلامسهما", "Déplacez-vous en haut et cliquez ou touchez pour lâcher une tête, deux identiques fusionnent là où elles se touchent"),
    ),
    "screw-drop-match": dict(
        title="Screw Drop Match",
        alt="screw drop match",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/screw-drop-match/embed?sid=99N79",
        w=405, h=720,
        poster=(405, 720),
        fig=('Screw Drop Match level 1: a stack of three see-through plates in purple, pink and teal with coloured screws sitting in them, a white gear and a teal pill reading Level 1 at the top left with four cat-head panels beside them, two of the panels showing a plate with three holes and two marked Open The Box, a tray of eight round slots under the panels with a red screw bubble in the first, five grey slots and two locked ones, a blue gem reading 0 at the right end of the row, and three orange buttons along the bottom marked Change color, Open hole and Remove screws',
             'Screw Drop Match المرحلة 1: كومة من ثلاثة ألواح شفّافة بنفسجية ووردية وتركوازية فيها براغٍ ملوّنة، وفي أعلى اليسار ترس أبيض وقرص تركوازي يقرأ Level 1 وبجانبهما أربع لوحات على شكل رأس قط، اثنتان تعرضان لوحاً فيه ثلاثة ثقوب واثنتان عليهما Open The Box، وتحتها صينية بثماني خانات مستديرة في أولها فقاعة برغي حمراء وخمس خانات رمادية واثنتان مقفلتان، وفي طرف الصفّ الأيمن جوهرة زرقاء تقرأ 0، وفي الأسفل ثلاثة أزرار برتقالية تقرأ Change color و Open hole و Remove screws',
             "Screw Drop Match niveau 1 : un empilement de trois plaques transparentes violettes, roses et turquoise avec des vis colorées posées dedans, un engrenage blanc et une pastille turquoise marquée Level 1 en haut à gauche avec quatre panneaux en forme de tête de chat à côté, deux des panneaux montrant une plaque à trois trous et deux marqués Open The Box, un plateau de huit cases rondes sous les panneaux avec une bulle de vis rouge dans la première, cinq cases grises et deux verrouillées, une gemme bleue affichant 0 à l'extrémité droite de la rangée, et trois boutons orange en bas marqués Change color, Open hole et Remove screws"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Tap a screw to drop it into the tray, match the colours to clear them", "المس برغياً لينزل إلى الصينية، وطابق الألوان لتُزال", "Touchez une vis pour la faire tomber dans le plateau, alignez les couleurs pour les retirer"),
    ),
    "nuts-bolts-wood-screw-puzzle": dict(
        title="Screw Puzzle Master",
        alt="screw puzzle master, nuts and bolts wood screw puzzle",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/nuts-bolts-wood-screw-puzzle/embed?sid=99N79",
        w=405, h=720,
        poster=(405, 720),
        fig=('Screw Puzzle Master level 1: a Christmas elf head with a pink hat, a tan face and two green star eyes, covered in green, yellow, red, blue, purple and brown screws, a home button, the words LEVEL 1 and a gear across the top, a row of cases under them holding two blue AD boxes, a blue case of three slots with a cross badge on the third and a green case of three empty slots, five small blue dots below the cases, and three cyan buttons along the bottom with a hammer, a paintbrush and a drill',
             'Screw Puzzle Master المرحلة 1: رأس قزم عيد ميلاد بقبعة وردية ووجه فاتح وعينين بشكل نجمتين خضراوين، مغطّى ببراغٍ خضراء وصفراء وحمراء وزرقاء وبنفسجية وبنّية، وفي الأعلى زرّ بيت وكلمة LEVEL 1 وترس، وتحتها صفّ علب فيه صندوقان أزرقان عليهما AD، وعلبة زرقاء بثلاث خانات على ثالثتها شارة X، وعلبة خضراء بثلاث خانات فارغة، وخمس نقاط زرقاء صغيرة تحت العلب، وفي الأسفل ثلاثة أزرار سماوية عليها مطرقة وفرشاة ومثقاب',
             "Screw Puzzle Master niveau 1 : une tête de lutin de Noël au bonnet rose, au visage clair et aux deux yeux en étoile verte, couverte de vis vertes, jaunes, rouges, bleues, violettes et brunes, un bouton maison, le mot LEVEL 1 et un engrenage en haut, une rangée de cases en dessous avec deux boîtes bleues AD, une case bleue à trois alvéoles dont la troisième porte un badge en croix et une case verte à trois alvéoles vides, cinq petits points bleus sous les cases, et trois boutons cyan en bas avec un marteau, un pinceau et une perceuse"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Tap a screw to send it to the collect row, sort them into the cases by colour", "المس برغياً ليلحق بصفّ الجمع، ورتّبها في العلب بحسب اللون", "Touchez une vis pour l'envoyer dans la rangée de collecte, rangez-les dans les cases par couleur"),
    ),
    "cubica": dict(
        title="Cubica",
        alt="cubica",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/cubica/embed?sid=99N79",
        w=405, h=720,
        poster=(405, 720),
        fig=('Cubica level 1: a stepped cross-shaped board of glossy cubes with red heart, yellow star, green smiling face, orange sunburst and purple crystal faces, a cream Moves panel reading 34 with a purple crystal counter reading 20 beside it across the top, a blue pause button at the right, and five square blue buttons with white padlocks along the bottom',
             'Cubica المرحلة 1: لوح على شكل صليب بحدود متدرّجة من مكعّبات لامعة عليها قلوب حمراء ونجوم صفراء ووجوه مبتسمة خضراء وشموس برتقالية وبلّورات بنفسجية، وفي الأعلى لوحة كريمية تقرأ Moves 34 وبجانبها عدّاد بلّور بنفسجي يقرأ 20، وزر إيقاف أزرق على اليمين، وفي الأسفل خمسة أزرار زرقاء مربّعة عليها أقفال بيضاء',
             "Cubica niveau 1 : un plateau en croix aux bords en escalier, fait de cubes brillants portant des cœurs rouges, des étoiles jaunes, des visages souriants verts, des soleils orange et des cristaux violets, un panneau crème Moves affichant 34 avec à côté un compteur de cristaux violets affichant 20 en haut, un bouton pause bleu à droite, et cinq boutons carrés bleus à cadenas blanc en bas"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Tap one of two matching cubes that touch, the pair clears and the board closes up", "المس أحد مكعّبين متماثلين متلاصقين فيزول الزوج وينغلق اللوح", "Touchez l'un de deux cubes identiques qui se touchent, la paire disparaît et le plateau se referme"),
    ),
    "good-flower-master": dict(
        title="Good Flower Master",
        alt="good flower master",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/good-flower-master/embed?sid=99N79",
        w=405, h=720,
        poster=(405, 720),
        fig=('Good Flower Master Lv:1: three terracotta pots on a wooden shelf against dark striped wallpaper, the first holding one white calla lily, the second two white lilies and a blue flower, the third two blue flowers, a gear in a blue circle, a gold star reading 0, a stopwatch reading 05:00 and a pill reading Lv:1 across the top, and four blue circles with gold padlocks labelled Unlock at lv4, Unlock at lv6, Unlock at lv8 and Unlock at lv2 along the bottom',
             'Good Flower Master المرحلة 1: ثلاثة أصص فخّارية على رفّ خشبي أمام خلفية مخطّطة داكنة، الأول فيه زنبقة بيضاء واحدة، والثاني زنبقان أبيضان وزهرة زرقاء، والثالث زهرتان زرقاوان، وفي الأعلى ترس داخل دائرة زرقاء ونجمة ذهبية تقرأ 0 وساعة إيقاف تقرأ 05:00 وقرص يقرأ Lv:1، وفي الأسفل أربع دوائر زرقاء بأقفال ذهبية وعليها Unlock at lv4 و Unlock at lv6 و Unlock at lv8 و Unlock at lv2',
             "Good Flower Master Lv:1 : trois pots de terre cuite sur une étagère de bois devant un fond rayé sombre, le premier tenant un lys blanc, le deuxième deux lys blancs et une fleur bleue, le troisième deux fleurs bleues, un engrenage dans un cercle bleu, une étoile dorée affichant 0, un chronomètre affichant 05:00 et une pastille Lv:1 en haut, et quatre cercles bleus à cadenas doré marqués Unlock at lv4, Unlock at lv6, Unlock at lv8 et Unlock at lv2 en bas"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Tap one pot then another to move a flower between them", "المس أصيصاً ثم آخر لتنقل زهرة بينهما", "Touchez un pot puis un autre pour déplacer une fleur entre les deux"),
    ),
    "ball-sort-puzzle-game": dict(
        title="Ball Sort Puzzle Game",
        alt="ball sort puzzle game",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/ball-sort-puzzle-game/embed?sid=99N79",
        w=405, h=720,
        poster=(405, 720),
        fig=('Ball Sort Puzzle Game level 1: two glass test tubes on a dark navy background, the left one holding a single purple ball at the bottom and the right one full of three purple balls, a pause button in a blue square, the words Level 1 and a circular restart arrow across the top, and two blue buttons marked add cup and skip level along the bottom',
             'Ball Sort Puzzle Game المرحلة 1: أنبوبا اختبار من الزجاج على خلفية زرقاء داكنة، الأيسر فيه كرة بنفسجية واحدة في القاع والأيمن ممتلئ بثلاث كرات بنفسجية، وفي الأعلى زرّ إيقاف في مربّع أزرق وكلمتا Level 1 وسهم دائري للإعادة، وفي الأسفل زرّان أزرقان عليهما add cup و skip level',
             "Ball Sort Puzzle Game niveau 1 : deux éprouvettes en verre sur un fond bleu nuit, celui de gauche portant une seule bille violette au fond et celui de droite plein de trois billes violettes, un bouton pause dans un carré bleu, les mots Level 1 et une flèche circulaire de recommencement en haut, et deux boutons bleus marqués add cup et skip level en bas"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Tap a tube to lift its top ball, tap another to drop it", "المس أنبوباً لترفع كرته العليا، والمس آخر لتنزلها", "Touchez un tube pour lever sa bille du dessus, touchez-en un autre pour la poser"),
    ),
    "house-design-match-3": dict(
        title="House Design Match 3",
        alt="house design match 3",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/house-design-match-3/embed?sid=99N79",
        w=480, h=320,
        poster=(800, 533),
        fig=("House Design Match 3 level 1: a seven by seven board of orange waffles, blue buckets, green cubes, red hearts and yellow popcorn bags, with a green gem in the top row and a gold striped piece along the bottom, over a blurred living room with a sofa on the left and shelves on the right, and the edge of a white card just visible at the far left of the picture",
             "House Design Match 3 المرحلة 1: لوح من سبعة صفوف وسبعة أعمدة من الوافلات البرتقالية والدلاء الزرقاء والمكعبات الخضراء والقلوب الحمراء وأكياس الفشار الصفراء، مع جوهرة خضراء في الصفّ الأعلى وقطعة ذهبية مخطّطة في الصفّ الأسفل، فوق غرفة معيشة غير واضحة بأريكة على اليسار ورفوف على اليمين، ويظهر طرف بطاقة بيضاء عند أقصى يسار الصورة",
             "House Design Match 3 niveau 1 : un plateau de sept lignes et sept colonnes de gaufres orange, seaux bleus, cubes verts, cœurs rouges et sachets de pop-corn jaunes, avec une gemme verte sur la ligne du haut et une pièce dorée rayée sur celle du bas, sur un salon flou avec un canapé à gauche et des étagères à droite, et le bord d'une carte blanche tout juste visible à l'extrême gauche de l'image"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Swap two neighbouring pieces to make a line of three", "بدّل قطعتين متجاورتين لتكوين صفّ من ثلاث", "Échangez deux pièces voisines pour former une ligne de trois"),
    ),
    "arrow-escape-maze-puzzle": dict(
        title="Arrow Escape - Maze Puzzle",
        alt="arrow escape maze puzzle",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/arrow-escape-maze-puzzle/embed?sid=99N79",
        w=480, h=320,
        poster=(800, 527),
        fig=('Arrow Escape - Maze Puzzle level 3: a dark navy board with seven bright arrows interlocked in the middle, a purple arrow on the left pointing up a clear column, a long green piece running along the top with its head pointing right, bending down the left side and then along the bottom, an orange piece along the top right turning down the right side with its head pointing down, a short cyan arrow bending to point down, a pink arrow bending up to point right, a red arrow below it pointing right into the green upright, and a yellow arrow along the bottom pointing right, with three dark hearts on the top edge',
             'Arrow Escape - Maze Puzzle المرحلة 3: لوح كحلي داكن فيه سبعة أسهم زاهية متشابكة في الوسط، سهم بنفسجي على اليسار يشير إلى الأعلى في عمود خالٍ، وقطعة خضراء طويلة تمتدّ في الأعلى برأس يشير إلى اليمين ثم تنحدر في الجانب الأيسر وتسير في الأسفل، وقطعة برتقالية في أعلى اليمين تنعطف نازلة في الجانب الأيمن ورأسها إلى الأسفل، وسهم سماوي قصير ينعطف مشيراً إلى الأسفل، وسهم وردي ينعطف صاعداً مشيراً إلى اليمين، وسهم أحمر تحته يشير إلى اليمين في العمود الأخضر القائم، وسهم أصفر في الأسفل يشير إلى اليمين، وثلاثة قلوب داكنة على الحافة العليا',
             "Arrow Escape - Maze Puzzle niveau 3 : un plateau bleu marine sombre avec sept flèches vives imbriquées au centre, une flèche violette à gauche pointée vers le haut dans une colonne dégagée, une longue pièce verte qui court en haut avec sa pointe vers la droite, descend le long du côté gauche puis file vers le bas, une pièce orange en haut à droite qui tourne vers le bas avec sa pointe vers le bas, une courte flèche cyan qui se plie vers le bas, une flèche rose qui se plie vers le haut pour pointer à droite, une flèche rouge en dessous pointée vers la droite dans le montant vert, et une flèche jaune en bas pointée vers la droite, avec trois cœurs sombres sur le bord supérieur"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Tap or click", "لمس أو نقر", "Toucher ou clic"),
        control2=("Tap an arrow whose way out is clear", "المس سهماً طريقه إلى الحافة خالٍ", "Touchez une flèche dont la sortie est libre"),
    ),
    "draw-the-path-puzzle": dict(
        title="Draw The Path - Puzzle",
        alt="draw the path puzzle",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/draw-the-path-puzzle/embed?sid=99N79",
        w=405, h=720,
        poster=(405, 720),
        fig=("Draw The Path - Puzzle level 1: a tall dark patterned board with a rounded LINES badge reading 0 at the top centre, the instruction Touch, hold, and swipe to draw a line in white under it, a pale ball at the upper left, a thick white line drawn from under the ball down towards the cup with a small round handle marked with an X in the middle of the stroke, and a white cup at the lower right",
             "Draw The Path - Puzzle المرحلة 1: لوح داكن طويل منقوش، في أعلاه ووسطه شارة مستديرة تقرأ LINES وتحتها 0، وتحتها التوجيه بالأبيض Touch, hold, and swipe to draw a line، وكرة شاحبة في أعلى اليسار، وخط أبيض سميك مرسوم من تحت الكرة نزولًا نحو الكوب وفي وسط الخط مقبض صغير مستدير عليه علامة X، وكوب أبيض في أسفل اليمين",
             "Draw The Path - Puzzle niveau 1 : un plateau sombre et haut, à motifs, avec un badge arrondi LINES affichant 0 en haut au centre, l'instruction Touch, hold, and swipe to draw a line en blanc juste dessous, une bille pâle en haut à gauche, un trait blanc épais tracé depuis sous la bille vers le gobelet avec une petite poignée ronde marquée d'un X au milieu du trait, et un gobelet blanc en bas à droite"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Press at the ball and drag the line towards the cup", "اضغط عند الكرة واسحب الخط نحو الكوب", "Appuyez sur la bille et faites glisser la ligne vers le gobelet"),
    ),
    "screw-sort-3d-screw-puzzle": dict(
        title="Screw Sort 3D Screw Puzzle",
        alt="screw sort 3d screw puzzle",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/screw-sort-3d-screw-puzzle/embed?sid=99N79",
        w=405, h=720,
        poster=(405, 720),
        fig=("Screw Sort 3D Screw Puzzle stage 1: a portrait board on pale blue with a cyan pause button in the top left, a row of five numbered stages across the top with 1 lit green, a pink box holding two pink screws and a red box holding one red screw beside two grey crates marked Unlock Box, five empty slots under the boxes, a lilac panel reading Screws 6, and a cracked pink heart holding two pink screws and one red screw under a white hand cursor",
             "Screw Sort 3D Screw Puzzle المرحلة 1: لوح طولي على أزرق فاتح، زر إيقاف مؤقت سماوي في أعلى اليسار، وصفّ من خمس مراحل مرقّمة في الأعلى المرحلة 1 مضاءة بالأخضر، وصندوق وردي فيه برغيان ورديان وصندوق أحمر فيه برغي أحمر واحد بجانب صندوقين رماديين مكتوب عليهما Unlock Box، وخمس فتحات فارغة تحت الصناديق، ولوح بنفسجي يقرأ Screws 6، وقلب وردي مشقوق فيه برغيان ورديان وبرغي أحمر تحت مؤشر يد بيضاء",
             "Screw Sort 3D Screw Puzzle étape 1 : un plateau en portrait sur fond bleu pâle avec un bouton pause cyan en haut à gauche, une rangée de cinq étapes numérotées en haut avec la 1 allumée en vert, une boîte rose contenant deux vis roses et une boîte rouge contenant une vis rouge à côté de deux caisses grises marquées Unlock Box, cinq emplacements vides sous les boîtes, un panneau lilas affichant Screws 6, et un cœur rose fendu tenant deux vis roses et une vis rouge sous un curseur en forme de main blanche"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Tap a screw to pull it out, and it goes into the box of its colour", "اضغط على برغي لإخراجه، فيدخل صندوق لونه", "Touchez une vis pour la sortir, elle rejoint la boîte de sa couleur"),
    ),
    "merge-for-renovation": dict(
        title="Merge For Renovation",
        alt="merge for renovation",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/merge-for-renovation/embed?sid=99N79",
        w=405, h=720,
        poster=(405, 720),
        fig=("Merge For Renovation level 3: a portrait merge board on warm sand, counters reading 200, 50 and 10 with a green +30 badge across the top, a quest card showing a cake in the top left, a grid of wooden crates carrying the numbers 2, 3, 4, 5 and 8 among a sun-shaped clock, a whisk, an ice cream, a purple mixer, a jug, a jar and a cupcake, and a cream bar along the bottom reading [Level 3] Mixer between two round blue corner buttons",
             "Merge For Renovation المستوى 3: لوح دمج طولي على رمل دافئ، وعدّادات في الأعلى تقرأ 200 و50 و10 مع شارة خضراء +30، وبطاقة مهمة تعرض كعكة في أعلى اليسار، وشبكة من الصناديق الخشبية تحمل الأرقام 2 و3 و4 و5 و8 بين ساعة على شكل شمس ومضرب بيض ومثلجات وخلّاط بنفسجي وإبريق ومرطبان وكب كيك، وشريط كريمي في الأسفل يقرأ [Level 3] Mixer بين زرّين دائريين أزرقين في الزاويتين",
             "Merge For Renovation niveau 3 : un plateau de fusion en portrait sur fond sable chaud, des compteurs affichant 200, 50 et 10 avec un badge vert +30 en haut, une carte de quête montrant un gâteau en haut à gauche, une grille de caisses en bois portant les nombres 2, 3, 4, 5 et 8 parmi une horloge en forme de soleil, un fouet, une glace, un batteur violet, un pichet, un bocal et un cupcake, et une barre crème en bas affichant [Level 3] Mixer entre deux boutons ronds bleus dans les coins"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Drag an item onto an identical one to merge the pair into the next level", "اسحب قطعة فوق قطعة مماثلة ليتحوّل الزوج إلى المستوى التالي", "Faites glisser un objet sur un objet identique pour passer au niveau suivant"),
    ),
    "falling-fruits": dict(
        title="Falling Fruits",
        alt="falling fruits",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/falling-fruits/embed?sid=99N79",
        w=405, h=720,
        poster=(405, 720),
        fig=("Falling Fruits mid-play: a wooden HUD across the top with a round x2 badge and a green arrow in the left corner, a star reading 12, a trophy reading 0, a timer reading 9:41 and a green home button, a single red tile marked 8 held in a small wooden fence under the middle of the HUD, and a dark green five-column checkerboard below it holding an orange 4, a red 8 and two red 2s along the bottom",
             "Falling Fruits أثناء اللعب: شريط خشبي في الأعلى بشارة مستديرة تقرأ x2 وسهم أخضر في الزاوية اليسرى، ونجمة تحمل 12 وكأس يحمل 0 ومؤقّت يعرض 9:41 وزر بيت أخضر، وبلاطة حمراء واحدة تحمل 8 داخل سور خشبي صغير تحت منتصف الشريط، وتحتها رقعة شطرنج خضراء داكنة بخمسة أعمدة تحمل فاكهة برتقالية 4 وتفاحة حمراء 8 وتفاحتين حمراوين 2 على الصف السفلي",
             "Falling Fruits en pleine partie : une barre en bois en haut avec un badge rond x2 et une flèche verte dans le coin gauche, une étoile affichant 12, un trophée affichant 0, un chronomètre affichant 9:41 et un bouton maison vert, une seule tuile rouge marquée 8 tenue dans une petite barrière en bois sous le milieu de la barre, et un damier vert sombre à cinq colonnes tenant un 4 orange, un 8 rouge et deux 2 rouges sur la ligne du bas"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Swipe to slide the fruit tiles and bring matching fruits together", "اسحب لتحريك بلاطات الفواكه وتقريب المتشابهة من بعضها", "Glissez pour déplacer les tuiles et rapprocher les fruits identiques"),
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

def allowance_caption(slug):
    """What the stage card may promise: the allowance file decides, not the copy."""
    f = ROOT / "tools" / "gen" / "control-allowance.tsv"
    for line in f.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        parts = line.split("\t")
        if parts[0] == slug:
            return parts[3].strip() if len(parts) > 3 else "phone"
    return "phone"

def _allowance_parts(slug):
    f = ROOT / "tools" / "gen" / "control-allowance.tsv"
    for line in f.read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        parts = line.split("\t")
        if parts[0] == slug:
            return parts
    return None

def allowance_orientation(slug):
    """portrait or landscape, as the allowance file records it."""
    parts = _allowance_parts(slug)
    if parts and len(parts) > 4 and parts[4].strip():
        return parts[4].strip()
    return "portrait"

def allowance_platform(slug):
    """The device tokens the allowance file allows."""
    parts = _allowance_parts(slug)
    if parts and len(parts) > 2:
        return {x.strip() for x in parts[2].split(",") if x.strip()}
    return {"mobile", "tablet", "desktop"}

CAPTION = {
    "en": "Free • No download • Runs in the browser on a computer",
    "ar": "مجانية • بدون تحميل • تعمل في المتصفّح على حاسب",
    "fr": "Gratuit • Sans téléchargement • Se joue dans le navigateur sur ordinateur",
}
NEEDS = {
    "en": "Needs a keyboard - play this one on a computer.",
    "ar": "تحتاج لوحة مفاتيح - العبها على حاسب.",
    "fr": "Nécessite un clavier - à jouer sur ordinateur.",
}
PLAYREQ_CSS = ('.poster .play-req{position:relative;z-index:1;font-size:12.5px;font-weight:700;'
               'color:#ffd9a0;background:rgba(255,202,40,.16);border:1px solid rgba(255,202,40,.5);'
               'border-radius:999px;padding:5px 12px;margin:0 10px;text-align:center;max-width:92%}')

CUE = {
    "en": "Turn your phone sideways to play this one",
    "ar": "أدر هاتفك إلى الوضع الأفقي لتلعب هذه اللعبة",
    "fr": "Tournez votre téléphone en mode paysage pour jouer à ce jeu",
}
OPEN = {
    "en": "Open boxgames.online on a computer to play this one",
    "ar": "افتح boxgames.online على حاسب لتلعب هذه اللعبة",
    "fr": "Ouvrez boxgames.online sur un ordinateur pour jouer à ce jeu",
}
# A game the allowance says is a computer game must not offer a phone a button that
# starts it: below the desktop breakpoint the poster shows the requirement and the
# way to the game instead of a play circle, and nothing loads the frame.
GATE_CSS = (
    '.poster .gate{display:none}'
    '@media (max-width:820px){'
    '.poster{pointer-events:none;cursor:default}'
    '.poster .play-circle,.poster .play-label,.poster .play-sub,.poster .play-req{display:none !important}'
    '.poster .gate{display:flex;flex-direction:column;align-items:center;gap:10px;position:relative;z-index:2;padding:0 16px;text-align:center}'
    '.poster .gate b{font-size:13px;font-weight:700;color:#ffd9a0;background:rgba(255,202,40,.16);border:1px solid rgba(255,202,40,.5);border-radius:999px;padding:6px 12px;max-width:100%}'
    '.poster .gate span{font-size:13px;line-height:1.5;color:#f2efff;text-shadow:0 2px 8px rgba(0,0,0,.8)}'
    '}')
GATE_JS = ('<script>function gatePhone(){var p=document.getElementById("poster");if(!p)return;'
           'var small=window.matchMedia("(max-width:820px)").matches;'
           'if(small){p.setAttribute("aria-disabled","true");}else{p.removeAttribute("aria-disabled");}}'
           'gatePhone();window.addEventListener("resize",gatePhone);'
           'document.addEventListener("click",function(e){'
           'var t=e.target,p=t&&t.closest?t.closest(".poster"):null;'
           'if(p&&window.matchMedia("(max-width:820px)").matches){e.preventDefault();e.stopPropagation();}},true);'
           '</script>')


# --- the allowance record is the only source of a device or an input claim ---------
DEVICE_ORDER = ("mobile", "tablet", "desktop")
DEVICE_NAME = {"mobile": ("mobile", "هاتف", "mobile"),
               "tablet": ("tablet", "جهاز لوحي", "tablette"),
               "desktop": ("desktop", "حاسب", "ordinateur")}
CONTROL_NAME = {"finger": ("Finger", "إصبع", "Doigt"),
                "mouse": ("Mouse", "فأرة", "Souris"),
                "arrows": ("Arrow keys", "أسهم لوحة المفاتيح", "Flèches du clavier"),
                "keyboard": ("Keyboard", "لوحة مفاتيح", "Clavier")}
DEVICE_PLURAL = {"mobile": ("phones", "الهاتف", "téléphones"),
                "tablet": ("tablets", "الجهاز اللوحي", "tablettes"),
                "desktop": ("computers", "الحاسب", "ordinateurs")}
DEVICE_PHRASE = {"mobile": ("a phone", "هاتف", "un téléphone"),
                 "tablet": ("a tablet", "جهاز لوحي", "une tablette"),
                 "desktop": ("a computer", "حاسب", "un ordinateur")}


def allowance_record(slug):
    """The one record a page takes its device and input claims from. No record, no page."""
    parts = _allowance_parts(slug)
    if parts is None:
        raise SystemExit("%s: no row in tools/gen/control-allowance.tsv; a page cannot be built without one" % slug)

    def toks(i):
        return [x.strip() for x in (parts[i] if len(parts) > i else "").split(",") if x.strip()]
    def srcmap(i):
        """token=kind:detail; token=kind:detail -> {token: kind}"""
        out = {}
        for piece in (parts[i] if len(parts) > i else "").split(";"):
            piece = piece.strip()
            if not piece or "=" not in piece:
                continue
            tok, kind = piece.split("=", 1)
            out[tok.strip()] = kind.split(":", 1)[0].strip()
        return out
    return {"controls": toks(1), "platform": toks(2),
            "caption": parts[3].strip() if len(parts) > 3 and parts[3].strip() else "phone",
            "orientation": parts[4].strip() if len(parts) > 4 and parts[4].strip() else "portrait",
            "source": parts[5].strip() if len(parts) > 5 else "",
            "controls_src": srcmap(6), "platform_src": srcmap(7)}


def _join(items, li):
    if len(items) == 1:
        return items[0]
    if li == 1:
        return " و".join(items)
    if li == 2:
        return ", ".join(items[:-1]) + " et " + items[-1]
    return ", ".join(items[:-1]) + " and " + items[-1]


def platform_label(rec, li):
    """The Platform row. A record with no device says Browser and names none.

    A device we tested is stated plainly. A device only the publisher lists is
    attributed, in the page's own voice, so the row never sounds like a disclaimer.
    """
    devs = [d for d in DEVICE_ORDER if d in rec["platform"]]
    if not devs:
        return ("Browser", "المتصفّح", "Navigateur")[li]
    head = ("Browser – ", "المتصفّح – ", "Navigateur – ")[li]
    body = head + _join([DEVICE_NAME[d][li] for d in devs], li)
    if "publisher" in {rec["platform_src"].get(d, "") for d in devs}:
        body += (", as the publisher lists it", "، كما تذكره الجهة الناشرة", ", comme l'indique l'éditeur")[li]
    return body


def controls_label(rec, li):
    """The Controls row, one line, from the recorded inputs only."""
    order = [c for c in ("finger", "mouse", "arrows", "keyboard") if c in rec["controls"]]
    names = [CONTROL_NAME[c][li] for c in order]
    sep = (" or ", " أو ", " ou ")[li]
    return sep.join(names)


def device_sentence(rec, li):
    """At most one device sentence. Tested is stated plainly; publisher is attributed."""
    devs = [d for d in DEVICE_ORDER if d in rec["platform"]]
    if not devs:
        return ""
    tested = [d for d in devs if rec["platform_src"].get(d) == "tested"]
    listed = [d for d in devs if rec["platform_src"].get(d) != "tested"]
    if tested and not listed:
        body = _join([DEVICE_PHRASE[d][li] for d in devs], li)
        return ("Plays in the browser on %s." % body,
                "تعمل في المتصفّح على %s." % body,
                "Se joue dans le navigateur sur %s." % body)[li]
    if tested and listed:
        t = _join([DEVICE_PHRASE[d][li] for d in tested], li)
        l = _join([DEVICE_PHRASE[d][li] for d in listed], li)
        pl = _join([DEVICE_PLURAL[d][li] for d in listed], li)
        return ("Tested on %s; the publisher also lists %s." % (t, pl),
                "جُرّبت على %s، وتذكر الجهة الناشرة %s كذلك." % (t, pl),
                "Testé sur %s ; l'éditeur indique aussi %s." % (t, pl))[li]
    body = _join([DEVICE_PLURAL[d][li] for d in devs], li)
    return ("The publisher lists it for %s." % body,
            "تذكر الجهة الناشرة أنها تعمل على %s." % body,
            "L'éditeur l'indique pour %s." % body)[li]


def icon_for(text):
    """The icon follows the words: an arrow-key line never gets a finger."""
    low = text.lower()
    if (any(w in low for w in ("mouse", "souris", "click", "clique")) or "فأرة" in text
            or "انقر" in text):
        return "🖱️"
    if (any(w in low for w in ("keyboard", "clavier", "arrow", "flèche"))
            or "مفاتيح" in text or "أسهم" in text or "سهم" in text):
        return "⌨️"
    return "👆"



def build(slug, lang, dry=False):
    spec = SPECS[slug]
    li = LANGS.index(lang)
    rec = allowance_record(slug)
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
    # a landscape game in a portrait phone says so, with the bar every other page uses
    if allowance_orientation(slug) == "landscape":
        once(r'(<div class="stage-frame">)',
             '<p class="turn-cue" role="note"><span aria-hidden="true">\u21bb</span> %s</p>\n    <div class="stage-frame">' % CUE[lang],
             "turn-the-phone cue")
        once(r'<body ', '<body class="rot-play" ', "body rot-play")
    # a game the allowance says needs a computer must say so before the tap, not after it
    if allowance_caption(slug) == "computer":
        once(r'<span class="play-sub">[^<]*</span>',
             '<span class="play-sub">%s</span>' % CAPTION[lang], "stage caption")
        once(r'<span class="play-circle">',
             '<span class="play-req">%s</span>\n        <span class="play-circle">' % NEEDS[lang],
             "stage requirement line")
        once(r'</style>', PLAYREQ_CSS + '</style>', "play-req css")
    # a computer-only game is not launchable on a phone at all: no circle, no frame
    if allowance_platform(slug) == {"desktop"}:
        once(r'(<span class="play-sub">[^<]*</span>)',
             lambda m: m.group(1) + '\n        <span class="gate"><b>%s</b><span>%s</span></span>' % (NEEDS[lang], OPEN[lang]),
             "phone gate")
        once(r'</style>', GATE_CSS + '</style>', "gate css")
        once(r'</body>', GATE_JS + '\n</body>', "gate guard")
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
    dev = device_sentence(rec, li)
    if dev:
        once(r'(<p class="lede">.*?</p>)', lambda m: m.group(1) + '\n    <p class="devline">' + dev + '</p>', "device sentence")
    if '<p class="altnames">' in s:
        raise SystemExit(f"{slug}:{lang}: the raw altnames line is back in the template; it is not page content")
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
    # aside: info card and controls, both from the allowance record and nothing else
    h_about, h_cat, h_players, h_platform, h_price, h_controls = {
        "en": ("About this game", "Category", "Players", "Platform", "Price", "Controls"),
        "ar": ("عن هذه اللعبة", "الفئة", "اللاعبون", "الجهاز", "السعر", "التحكّم"),
        "fr": ("À propos de ce jeu", "Catégorie", "Joueurs", "Plateforme", "Prix", "Commandes"),
    }[lang]
    rows = ('<div class="info-row"><b>%s</b><span>%s</span></div>\n      ' % (h_cat, spec["category"][li])
            + '<div class="info-row"><b>%s</b><span>%s</span></div>\n      ' % (h_players, spec["players"][li])
            + '<div class="info-row"><b>%s</b><span>%s</span></div>\n      ' % (h_platform, platform_label(rec, li))
            + '<div class="info-row"><b>%s</b><span>%s</span></div>' % (h_price, spec["price"][li]))
    # an input may only be described where the record carries one; otherwise no card at all
    ctrl_card = ""
    if rec["controls"]:
        label = controls_label(rec, li)
        rows_ctrl = ('<div class="ctrl"><span>%s</span><span>%s</span></div>' % (icon_for(label), label))
        # what the gesture does is the page's own copy; the inputs it names come from the record
        if spec.get("control2"):
            second = spec["control2"][li]
            rows_ctrl += ('\n      <div class="ctrl"><span>%s</span><span>%s</span></div>'
                          % (icon_for(second), second))
        ctrl_card = ('\n    <div class="info-card">\n      <h2>%s</h2>\n      %s\n    </div>'
                     % (h_controls, rows_ctrl))
    aside = ('<aside class="side">\n    <div class="info-card">\n      <h2>%s</h2>\n      %s\n    </div>%s\n  </aside>'
             % (h_about, rows, ctrl_card))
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
    # no word floor: a page is long enough when every question its frame raises is answered
    if words < 550:
        print(f"  {lang}: note body {words} words, short is fine if the frame's questions are answered")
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
