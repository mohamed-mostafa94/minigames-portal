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
from urllib.parse import quote, quote_plus

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import b2chrome  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
TEMPLATE_SLUG = "box-tower"
TEMPLATE_TITLE = "Box Tower"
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
    "rope-chef-cut-and-cook": dict(
        title="Rope Chef",
        alt="rope chef",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://html5.gamemonetize.co/0yuepzc11uav54ju65dhiy7rahfkxr7w/",
        w=1280, h=720,
        fig=("Rope Chef dish 2, Poached Chicken: a chicken swinging on a brown rope from a peg above a dark pot of steaming orange broth, Nibbs the chef in a white toque sitting beside the pot, five red hearts and the dish name with its target icon along the top, a scissors counter reading x1 and a timer at the top right, a ghost 1 badge under it, and Singapore Hawker, 2. Swing Low, Sweet Chicken named at the top left",
             "Rope Chef الطبق الثاني، Poached Chicken: فرخة بتتمرجح على حبل بني من مسمار فوق حلّة غامقة فيها شوربة برتقالية بتطلّع بخار، ونِبس الشيف بقبعة بيضا قاعد جنب الحلّة، وفوق على الطول خمس قلوب حمرا واسم الطبق مع أيقونة هدفه، وعدّاد مقص ×1 وتايمر فوق يمين، وبادج ghost 1 تحته، ومكتوب فوق شمال Singapore Hawker و2. Swing Low, Sweet Chicken",
             "Rope Chef, plat 2, Poached Chicken : un poulet qui se balance au bout d'une corde brune partant d'un piton au-dessus d'une marmite sombre au bouillon orange fumant, Nibbs le chef en toque blanche assis à côté, cinq cœurs rouges et le nom du plat avec l'icône de sa cible sur le bord supérieur, un compteur de ciseaux ×1 et un chrono en haut à droite, un badge ghost 1 en dessous, et Singapore Hawker, 2. Swing Low, Sweet Chicken en haut à gauche"),
        poster=(1280, 720),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Click the rope to cut it", "اضغط على الحبل لقطعه", "Cliquez sur la corde pour la couper"),
    ),
    "save-the-pets": dict(
        title="Save the Pets",
        alt="save the pets",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://html5.gamemonetize.co/r24jzargiki5u4t9a8e5pubeyfxvar59/",
        w=540, h=960,
        fig=("Save the Pets level 1: a heart-shaped pit cut into red brick with a strip of grass along its top edge, a cream and tan Shiba sitting at the bottom of the pit, a wooden hive hanging above and to the right, four bees in the air between the hive and the pit, a black barrier line drawn in the pit above the dog's head, a LEVEL 1 badge and a coin counter reading X0 along the top, a yellow pencil meter cut into three under the badge, three empty star slots, and a small alarm clock on the right reading 8",
             "Save the Pets المرحلة 1: حفرة على شكل قلب مقطوعة في طوب أحمر وفوق حافتها شريط من العشب، وكلب شيبا بلون الكريم والبيج يجلس في قاع الحفرة، وخلية خشبية تتدلّى في الأعلى إلى اليمين، وأربع نحلات في الهواء بين الخلية والحفرة، وخط حاجز أسود مرسوم داخل الحفرة فوق رأس الكلب، وعلى طول الأعلى شارة LEVEL 1 وعدّاد عملات يقرأ X0، وتحتهما عدّاد قلم أصفر مقسوم إلى ثلاثة، وثلاثة مواضع نجوم فارغة، وعلى اليمين ساعة منبّه صغيرة على الرقم 8",
             "Save the Pets niveau 1 : une fosse en forme de cœur creusée dans la brique rouge avec une frange d'herbe sur son bord, un shiba crème et fauve assis au fond, une ruche en bois suspendue en haut à droite, quatre abeilles en l'air entre la ruche et la fosse, un trait de barrière noir tracé dans la fosse au-dessus de la tête du chien, un badge LEVEL 1 et un compteur de pièces à X0 sur le bord supérieur, une jauge de crayon jaune coupée en trois sous le badge, trois emplacements d'étoiles vides, et un petit réveil à droite affichant 8"),
        poster=(540, 960),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Drag on the board to draw the barrier", "اسحب على اللوحة لرسم الحاجز", "Faites glisser sur le plateau pour tracer la barrière"),
    ),
    "the-visitor": dict(
        title="The Visitor",
        alt="the visitor",
        category=("Puzzle & Brain", "\u0623\u0644\u063a\u0627\u0632 \u0648\u0630\u0643\u0627\u0621", "R\u00e9flexion"),
        crumb_href="../../category/puzzle/",
        embed="https://play.gamepix.com/the-visitor/embed?sid=99N79",
        w=550, h=340,
        poster=(800, 500),
        fig=("The Visitor's opening scene: a night lake with a full moon low over the water, a big tree leaning out over the bank with its leaves hanging down, a dark house behind it with one square window lit yellow, a worm with a red head standing on the grass, a fishing rod lying in the grass with a blue reel, a line of cattails along the water's edge, and a pale creature resting on a rock in the water on the left",
             "مشهد البداية في The Visitor: بحيرة بالليل وقمر كامل واطي فوق المية، وشجرة كبيرة مايلة على الشط وورقها متهدّل، ووراها بيت غامق فيه شبّاك مربع واحد مضوّي أصفر، ودودة واقفة على النجيل براس حمرا، وصنارة صيد مرمية على النجيل ببكرة زرقا، وصف بوط على حرف المية، وعلى الشمال كائن باهت قاعد على صخرة في المية",
             "La scene d'ouverture de The Visitor : un lac de nuit avec une pleine lune basse au-dessus de l'eau, un grand arbre penche sur la rive dont le feuillage retombe, une maison sombre derriere lui avec une seule fenetre carree eclairee en jaune, un ver a tete rouge debout dans l'herbe, une canne a peche couchee dans l'herbe avec un moulinet bleu, une ligne de massettes au bord de l'eau, et une creature pale posee sur un rocher dans l'eau a gauche"),
        genre_en="Puzzle & Brain",
        players=("1 player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "1 joueur"),
        platform=("Browser \u2013 desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u062d\u0627\u0633\u0628", "Navigateur \u2013 ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse", "\u0641\u0623\u0631\u0629", "Souris"),
        control2=("Click on things in the scene", "\u0627\u0646\u0642\u0631 \u0639\u0644\u0649 \u0627\u0644\u0623\u0634\u064a\u0627\u0621 \u0641\u064a \u0627\u0644\u0645\u0634\u0647\u062f", "Cliquez sur les objets de la scene"),
    ),
    "huntingfrog": dict(
        title="Hunting Frog",
        alt="hunting frog",
        category=("Shooting", "\u062a\u0635\u0648\u064a\u0628", "Tir"),
        crumb_href="../../category/shooting/",
        embed="https://html5.gamemonetize.co/o6k4n2c396fmk1i5dkg8mqz7kw8ask0v/",
        w=533, h=800,
        poster=(533, 800),
        fig=("Hunting Frog in the middle of a round: the green frog sits on a large lily pad near the bottom of a turquoise pond, its long pink tongue stretched out in a straight line towards a small red and black ladybird, with a blue fly and a dragonfly over the water and orange flowers on the lily pads, a star counter and a crown counter both at zero plus a round pause button at the top, and a green bar along the bottom edge",
             "Hunting Frog في وسط جولة: الضفدع الأخضر قاعد على ورقة لوتس كبيرة قريب من تحت في بركة تركوازية، ولسانه الوردي الطويل ممدود في خط مستقيم ناحية دعيبة صغيرة حمرا وسودا، وفوق المية ذبابة زرقا ويعسوب، وزهور برتقالية على أوراق اللوتس، وفوق عدّاد نجوم وعدّاد تيجان الاتنين على صفر وجنبهم زرار إيقاف مؤقت مستدير، وشريط أخضر على طول الحرف اللي تحت",
             "Hunting Frog au milieu d'une manche : la grenouille verte est posée sur un grand nénuphar vers le bas d'un étang turquoise, sa longue langue rose tendue en ligne droite vers une petite coccinelle rouge et noire, avec une mouche bleue et une libellule au-dessus de l'eau et des fleurs orange sur les nénuphars, un compteur d'étoiles et un compteur de couronnes tous deux à zéro et un bouton de pause rond en haut, et une barre verte le long du bord inférieur"),
        genre_en="Shooting",
        players=("1 player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "1 joueur"),
        platform=("Browser \u2013 mobile and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u062d\u0627\u0633\u0628", "Navigateur \u2013 mobile et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse or finger", "\u0641\u0623\u0631\u0629 \u0623\u0648 \u0625\u0635\u0628\u0639", "Souris ou doigt"),
        control2=("Click or tap where the tongue should land", "\u062f\u0648\u0633 \u0623\u0648 \u0627\u0644\u0645\u0633 \u0627\u0644\u0645\u0643\u0627\u0646 \u0627\u0644\u0644\u064a \u0639\u0627\u064a\u0632 \u0627\u0644\u0644\u0633\u0627\u0646 \u064a\u0637\u0644\u0639 \u0644\u0647", "Cliquez ou touchez l'endroit o\u00f9 la langue doit arriver"),
    ),
    "gunshipshootingattackgame3d": dict(
        title="GunShip Shooting Attack Game 3D",
        alt="gunship shooting attack game 3d",
        category=("Shooting", "\u062a\u0635\u0648\u064a\u0628", "Tir"),
        crumb_href="../../category/shooting/",
        embed="https://html5.gamemonetize.co/vxpxovxs5r64zrvrrjfz60mgxauv8ou1/",
        w=1600, h=900,
        fig=("GunShip Shooting Attack Game 3D opening screen: MISSION 1 in the top left, the D.COPTER RELOADED logo in the top right, a soldier in a cap holding a rifle in front of a blue and orange helicopter, question-mark supply crates and a red gun on a tripod around him, grey city blocks behind, and a red START button at the bottom right",
             "GunShip Shooting Attack Game 3D شاشة البداية: MISSION 1 في أعلى اليسار، وشعار D.COPTER RELOADED في أعلى اليمين، وعسكري بكاب ماسك بندقية واقف قدام هليكوبتر أزرق وبرتقالي، وحواليه صناديق إمداد بعلامة استفهام ومدفع أحمر على حامل ثلاثي، وفي الخلفية عمارات رمادية، وزرار START أحمر أسفل اليمين",
             "GunShip Shooting Attack Game 3D, écran d'ouverture : MISSION 1 en haut à gauche, le logo D.COPTER RELOADED en haut à droite, un soldat en casquette tenant un fusil devant un hélicoptère bleu et orange, des caisses de ravitaillement marquées d'un point d'interrogation et une arme rouge sur trépied autour de lui, des immeubles gris derrière, et un bouton START rouge en bas à droite"),
        genre_en="Shooting",
        players=("1 player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "1 joueur"),
        platform=("Browser \u2013 desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u062d\u0627\u0633\u0628", "Navigateur \u2013 ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse", "\u0641\u0623\u0631\u0629", "Souris"),
        control2=("Mouse aims, left click fires", "\u0627\u0644\u0641\u0623\u0631\u0629 \u062a\u0635\u0648\u0651\u0628 \u0648\u0627\u0644\u0632\u0631 \u0627\u0644\u0634\u0645\u0627\u0644 \u064a\u0637\u0644\u0642", "La souris vise, le clic gauche tire"),
    ),
    "ramp-racing": dict(
        title="Ramp Racing",
        alt="ramp racing",
        category=("Racing", "سباقات", "Course"),
        embed="https://play.gamepix.com/ramp-racing/embed?sid=99N79",
        w=480, h=320,
        poster=(780, 519),
        fig=("Ramp Racing: a red low-poly supercar with black wheels seen from above on a light wood-grain surface, a blue strip along the top corner",
             "Ramp Racing: سيارة خارقة حمراء منخفضة التفاصيل بعجلات سوداء، بمنظر من الأعلى على سطح بلون الخشب الفاتح، مع شريط أزرق في الزاوية العليا",
             "Ramp Racing : une supercar rouge en low poly aux roues noires, vue de dessus sur une surface claire à veinures de bois, avec une bande bleue dans le coin supérieur"),
        genre_en="Racing",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Arrow keys, or a swipe on a phone", "أسهم لوحة المفاتيح، أو سحب على الهاتف", "Touches fléchées, ou un glissement sur téléphone"),
        h1={"en": 'Ramp Racing: a white coupe, a tan road and a two-minute wait', "ar": 'Ramp Racing: كوبيه بيضاء وطريق رملي وانتظار دقيقتين', "fr": "Ramp Racing : un coupé blanc, une route de sable et deux minutes d'attente"},
        control2=("Steer with the arrows or swipe to race", "قُد بالأسهم أو بالسحب لتتسابق", "Pilotez avec les flèches ou en glissant le doigt"),
    ),
    "head-the-ball": dict(
        title="Head the Ball",
        alt="head the ball",
        category=("Sports", "رياضة", "Sport"),
        embed="https://play.gamepix.com/head-the-ball/embed?sid=99N79",
        crumb_href="../../category/sports/",
        w=480, h=854,
        poster=(480, 854),
        fig=("Head the Ball: a round icon of a cartoon footballer in a light blue and white striped shirt with a football above his head",
             "Head the Ball: أيقونة دائرية للاعب كرتوني بقميص أزرق فاتح وأبيض وكرة فوق رأسه",
             "Head the Ball : une icône ronde d'un footballeur de dessin animé en maillot bleu clair et blanc avec un ballon au-dessus de la tête"),
        genre_en="Sports",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("One click or tap to head the ball", "نقرة واحدة أو لمسة لضرب الكرة بالرأس", "Un clic ou une touche pour frapper le ballon de la tête"),
        h1={"en": "Head the Ball: one tap, one header, and a ball that will not stay up",
            "ar": "Head the Ball: ضغطة واحدة ورأسية واحدة وكرة لا تريد أن تبقى في الهواء",
            "fr": "Head the Ball : une pression, une tête et un ballon qui ne veut pas rester en l'air"},
        control2=("Tap as the ball comes down to the striker's head", "اضغط بينما تنزل الكرة إلى رأس اللاعب", "Touchez quand le ballon descend vers la tête de l'attaquant"),
    ),
    "parking-solution": dict(
        title="Parking Solution",
        alt="Parking Solution",
        category=("Puzzle", "ألغاز", "Puzzle"),
        embed="https://play.gamepix.com/parking-solution/embed?sid=99N79",
        crumb_href="../../category/puzzle/",
        w=480, h=854,
        poster=(480, 854),
        fig=("Parking Solution: a white sports car in a blue-lit car park under a glowing P sign, gold coins around it",
             "Parking Solution: سيارة رياضية بيضاء في موقف سيارات مضاء بالأزرق تحت لافتة P متوهجة، وعملات ذهبية حولها",
             "Parking Solution : une voiture de sport blanche dans un parking éclairé en bleu sous un panneau P lumineux, des pièces d'or autour"),
        genre_en="Puzzle",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Drag a car to flick it out of the lot", "اسحب سيارة لتُخرجها من الموقف", "Glissez une voiture pour la faire sortir du parking"),
        h1={"en": 'Parking Solution: a parking puzzle you clear by flicking cars out of the lot', "ar": 'Parking Solution: أحجية ركن سيارات تُفرغ الموقف بسحب سريع', "fr": "Parking Solution: un puzzle de parking qu'on vide en faisant sortir les voitures d'un geste"},
        control2=("Flick the cars blocking the exit, one at a time", "أخرج السيارات السادة للمخرج، واحدة تلو الأخرى", "Faites sortir les voitures qui bloquent la sortie, une par une"),
    ),
    "cycle-extreme": dict(
        title="Cycle Extreme",
        alt="cycle extreme",
        category=("Racing", "سباقات", "Course"),
        embed="https://play.gamepix.com/cycle-extreme/embed?sid=99N79",
        crumb_href="../../category/racing/",
        w=480, h=320,
        poster=(780, 519),
        fig=("Cycle Extreme: a rider in a red cape and green shorts lifting a blue mountain bike off a red rock ridge, dust spraying behind the rear wheel, a pale blue sky and a desert canyon below",
             "Cycle Extreme: راكب بعباءة حمراء وسروال أخضر يرفع دراجة جبلية زرقاء عن حافة صخرية حمراء، وغبار يتناثر خلف العجلة الخلفية، وسماء زرقاء باهتة ووادٍ صحراوي في الأسفل",
             "Cycle Extreme : un pilote en cape rouge et short vert qui soulève un VTT bleu au-dessus d'une crête de roche rouge, de la poussière jaillissant derrière la roue arrière, un ciel bleu pâle et un canyon désertique en dessous"),
        genre_en="Racing",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Arrow keys", "مفاتيح الأسهم", "Touches fléchées"),
        h1={"en": 'Cycle Extreme: a mountain bike on a red rock mesa, a running clock and a rider thrown twice', "ar": 'Cycle Extreme: دراجة جبلية على هضبة صخرية حمراء وساعة تعمل وراكب يُقذف مرتين', "fr": "Cycle Extreme: un VTT sur une mesa de grès rouge, une horloge qui tourne et un pilote projeté deux fois"},
        control2=("Go gently on the right arrow: on the crest the bike flips over the front", "اليمين يسرّع، وعلى الحرف تنقلب الدراجة إلى الأمام", "Droite accélère, et sur cette crête le VTT bascule vers l'avant"),
    ),
    "super-bike-racing": dict(
        title="Super Bike Racing",
        alt="super bike racing",
        category=("Racing", "سباقات", "Course"),
        embed="https://play.gamepix.com/super-bike-racing/embed?sid=99N79",
        crumb_href="../../category/racing/",
        w=480, h=854,
        poster=(480, 854),
        fig=("Super Bike Racing: a round icon of a purple bike with an orange-suited rider seen from behind",
             "Super Bike Racing: أيقونة دائرية لدراجة بنفسجية وراكب ببدلة برتقالية يُرى من الخلف",
             "Super Bike Racing : une icône ronde d'une moto violette avec un pilote en combinaison orange vu de dos"),
        genre_en="Racing",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Steer with the arrows or a swipe on a phone", "قُد بالأسهم أو بالسحب على الهاتف", "Pilotez avec les flèches ou en glissant sur un téléphone"),
        h1={"en": 'Super Bike Racing: a purple bike, a star-strewn road and a run that ends without a screen', "ar": 'Super Bike Racing: دراجة بنفسجية وطريق مملوء بالنجوم وجولة تنتهي بلا شاشة', "fr": "Super Bike Racing: une moto violette, une route pleine d'étoiles et une course qui finit sans écran"},
        control2=("Hold the line and watch for the next bend", "الزم الخط وراقب المنحنى القادم", "Tenez la trajectoire et surveillez le virage suivant"),
    ),
    "zigzag-car": dict(
        title="ZigZag Car",
        alt="zigzag car",
        category=("Arcade", "أركيد", "Arcade"),
        embed="https://play.gamepix.com/zigzag-car/embed?sid=99N79",
        w=480, h=854,
        poster=(480, 854),
        fig=("ZigZag Car: a yellow zigzag ribbon road running across a dark starry sky with cyan light streaks, a small red car on the road with white dust puffs behind it",
             "ZigZag Car: طريق أصفر متعرّج يشق سماءً داكنة مليئة بالنجوم وخطوط ضوء سماوية، وسيارة حمراء صغيرة عليه مع نفثات غبار بيضاء خلفها",
             "ZigZag Car : une route en ruban jaune en zigzag sur un ciel sombre étoilé traversé de traînées de lumière cyan, une petite voiture rouge dessus avec des volutes de poussière blanche derrière elle"),
        genre_en="Arcade",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Finger or mouse", "إصبع أو فأرة", "Doigt ou souris"),
        h1={"en": 'ZigZag Car: tapping a car along a zigzag ribbon in the dark', "ar": 'ZigZag Car: سيارة تنقرها على شريط متعرّج في العتمة', "fr": 'ZigZag Car : faire avancer une voiture au tap sur un ruban en zigzag'},
        control2=("Tap to flip the car at each bend", "المس لتحويل السيارة عند كل منعطف", "Touchez pour faire pivoter la voiture à chaque virage"),
    ),
    "train-drift": dict(
        title="Train Drift",
        alt="train drift",
        category=("Racing", "سباقات", "Course"),
        embed="https://play.gamepix.com/train-drift/embed?sid=99N79",
        w=480, h=320,
        poster=(780, 519),
        fig=("Train Drift: a blue cartoon train with a pink-red front and lit windows running on black rails, white speed lines bursting out across a red background",
             "Train Drift: قطار كرتوني أزرق بواجهة وردية حمراء ونوافذ مضاءة يسير على قضبان سوداء، وخطوط سرعة بيضاء تنتشر على خلفية حمراء",
             "Train Drift : un train de dessin animé bleu à l'avant rose-rouge et aux fenêtres éclairées, sur des rails noirs, des lignes de vitesse blanches jaillissant sur un fond rouge"),
        genre_en="Racing",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Finger or mouse", "إصبع أو فأرة", "Doigt ou souris"),
        h1={"en": 'Train Drift: steering a train off its rails for coins', "ar": 'Train Drift: قطار تنحرف به عن القضبان لتجمع العملات', "fr": 'Train Drift : faire sortir un train de ses rails pour des pièces'},
        control2=("Press to nudge the train over and swing it off the rails", "اضغط لتدفع القطار جانباً وتخرجه عن القضبان", "Appuyez pour déporter le train et le faire sortir des rails"),
    ),
    "russian-car-drift-3d": dict(
        title="Russian Car Drift 3D",
        alt="russian car drift 3d",
        category=("Racing", "سباقات", "Course"),
        embed="https://play.gamepix.com/russian-car-drift-3d/embed?sid=99N79",
        w=480, h=854,
        poster=(480, 854),
        fig=("Russian Car Drift 3D: a red car with white stripes drifting inside a beige diamond painted on a dark purple-grey lot, ringed by white low-poly cars and small blocks, seen from above",
             "Russian Car Drift 3D: سيارة حمراء بخطوط بيضاء تنزلق داخل معيّن بيج مرسوم على أرضية رمادية بنفسجية داكنة، ويحيط بها عدد من السيارات البيضاء منخفضة التفاصيل ومكعبات صغيرة، بمنظر من الأعلى",
             "Russian Car Drift 3D : une voiture rouge à bandes blanches en dérapage dans un losange beige peint sur un parking gris-violet sombre, entourée de voitures blanches en low poly et de petits blocs, vue de dessus"),
        genre_en="Racing",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Finger or mouse", "إصبع أو فأرة", "Doigt ou souris"),
        control2=("Tap either side of the car to drift that way", "المس على أي جانب من السيارة لتنزلق في ذلك الاتجاه", "Touchez de chaque côté de la voiture pour déraper dans cette direction"),
        h1={"en": 'Russian Car Drift 3D: drifting round a square car park for cash', "ar": 'Russian Car Drift 3D: الانزلاق حول ساحة سيارات مربّعة من أجل المال', "fr": "Russian Car Drift 3D : déraper dans un parking carré pour de l'argent"},
    ),
    "head-ball-hyper-casual-game": dict(
        title="Head Ball Hyper Casual Game",
        alt="head ball hyper casual game",
        category=("Sports", "رياضة", "Sport"),
        embed="https://play.gamepix.com/head-ball-hyper-casual-game/embed?sid=99N79",
        w=480, h=320,
        poster=(780, 519),
        fig=("Head Ball Hyper Casual Game: six cartoon players in white shirts numbered 1, 11, 6, 12, 3 and 9 standing in a row in front of a goal net, a football in the air above their heads, a red-pink wall behind them on a dark navy background",
             "Head Ball Hyper Casual Game: ستة لاعبين كرتونيين بقمصان بيضاء تحمل الأرقام 1 و11 و6 و12 و3 و9 يقفون في صف أمام شبكة مرمى، وكرة قدم في الهواء فوق رؤوسهم، وجدار أحمر وردي خلفهم على خلفية كحلية داكنة",
             "Head Ball Hyper Casual Game : six joueurs de dessin animé en maillot blanc numérotés 1, 11, 6, 12, 3 et 9 alignés devant un filet de but, un ballon en l'air au-dessus de leurs têtes, un mur rouge-rose derrière eux sur un fond bleu marine"),
        genre_en="Sports",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Finger or mouse", "إصبع أو فأرة", "Doigt ou souris"),
        h1={"en": 'Head Ball Hyper Casual Game: a wall of heads, one floating ball and a tap', "ar": 'هيد بول هايبر كاجوال جيم: جدار من الرؤوس، وكرة واحدة تطفو، ونقرة واحدة', "fr": 'Head Ball Hyper Casual Game : un mur de têtes, un ballon qui flotte et un seul clic'},
        control2=("Tap to make the nearest player jump", "المس لتجعل أقرب لاعب يقفز", "Touchez pour faire sauter le joueur le plus proche"),
    ),
    "minigolf-master": dict(
        title="Minigolf Master",
        alt="minigolf master",
        category=("Sports", "رياضة", "Sport"),
        embed="https://play.gamepix.com/minigolf-master/embed?sid=99N79",
        w=480, h=854,
        poster=(480, 854),
        fig=("Minigolf Master: a light blue sky with soft clouds over green foliage in the bottom corners, the MINIGOLF MASTER logo across the top, a square orange play button in the middle of the screen, and a golf green with a flag and a ball running along the bottom edge",
             "Minigolf Master: سماء زرقاء فاتحة بغيوم ناعمة فوق أوراق خضراء في الزاويتين السفليتين، وشعار MINIGOLF MASTER أعلى الشاشة، وزر تشغيل برتقالي مربّع في وسطها، وأرضية جولف بعلم وكرة على طول الحافة السفلية",
             "Minigolf Master : un ciel bleu clair avec des nuages doux au-dessus d'un feuillage vert dans les coins inférieurs, le logo MINIGOLF MASTER en haut, un bouton de lecture orange carré au milieu de l'écran, et un green de golf avec un drapeau et une balle le long du bord inférieur"),
        genre_en="Sports",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Finger or mouse", "إصبع أو فأرة", "Doigt ou souris"),
        h1={"en": "Minigolf Master: pull back, let go, and one putt is enough",
            "ar": "ميني جولف ماستر: اسحب للخلف وأفلت، وضربة واحدة تكفي",
            "fr": "Minigolf Master : tirez en arrière, lâchez, et un seul coup suffit"},
        control2=("Drag back from the ball and let go to putt", "اسحب من الكرة إلى الخلف ثم أفلت لتصوّب", "Tirez la balle vers l'arrière puis relâchez pour putter"),
    ),
    # Our own game. It plays from our build rather than a publisher embed, so the frame is
    # same-origin and the page can pass the language into it. The copy comes from the writer's
    # file like every other page; until that file lands this spec builds nothing.
    "arrowmiz": dict(
        title="Arrow Maze 2026",
        alt="arrow maze 2026",
        category=("Puzzle", "ألغاز", "Puzzle"),
        embed="https://boxgames.online/from-box-games/arrowmiz/build/",
        w=800, h=600,
        poster=(540, 960),
        fig=("Arrow Maze 2026: a glowing maze of teal, purple and grey arrows floating between dark stone walls under a moonlit sky, every arrow pointing one way",
             "أروميز 2026: شعاب سمك المهرج البرتقالي وشقائق النعمان الباهتة خلف لوحة مستديرة شفافة، واللوحة مليئة بأسهم بنفسجية وفيروزية ورمادية متشابكة يشير كل منها في اتجاه واحد، وعلامة Box Games في أعلى اليسار",
             "Labyrinthe des flèches 2026 : un récif de poissons-clowns orange et de tentacules d'anémone pâles derrière un plateau arrondi translucide, le plateau rempli de flèches violettes, turquoise et grises imbriquées pointant chacune dans une direction, et la marque Box Games en haut à gauche"),
        genre_en="Puzzle",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Finger or mouse", "إصبع أو فأرة", "Doigt ou souris"),
        h1={"en": "Arrow Maze 2026 online – play free in your browser",
            "ar": "Arrow Maze 2026 عبر الإنترنت – العب مجاناً في المتصفح أو حمّلها على هاتفك",
            "fr": "Arrow Maze 2026 en ligne – jouez gratuitement dans votre navigateur"},
        control2=("Tap an arrow whose path is clear and it slides off the board", "اضغط سهمًا طريقه مفتوح فينزلق خارج اللوحة", "Touchez une flèche dont le chemin est libre et elle sort du plateau"),
    ),
    "boxing-hero-punch-champions": dict(
        title="Boxing Hero Punch Champions",
        alt="boxing hero punch champions",
        category=("Sports", "رياضة", "Sport"),
        embed="https://play.gamepix.com/boxing-hero-punch-champions/embed?sid=99N79",
        w=480, h=854,
        poster=(480, 854),
        fig=("Boxing Hero Punch Champions: a portrait title screen inside a boxing ring under arena lights, a silhouetted crowd behind the ropes, a language button and a sound button at the top, the words BOXING HERO in orange with PUNCH CHAMPIONS on a green plate below, red boxing gloves hanging on the right, a green play button on the canvas and the playtouch name at the bottom",
             "Boxing Hero Punch Champions: شاشة عنوان طولية داخل حلبة ملاكمة تحت أضواء الصالة، وجمهور ظلّي خلف الحبال، وزر لغة وزر صوت في الأعلى، وكلمتا BOXING HERO بالبرتقالي وتحتهما PUNCH CHAMPIONS على لوحة خضراء، وقفازا ملاكمة أحمران على اليمين، وزر تشغيل أخضر على أرضية الحلبة، واسم playtouch في الأسفل",
             "Boxing Hero Punch Champions : un écran de titre vertical dans un ring de boxe sous les projecteurs, une foule en silhouette derrière les cordes, un bouton de langue et un bouton de son en haut, les mots BOXING HERO en orange avec PUNCH CHAMPIONS sur une plaque verte en dessous, des gants de boxe rouges suspendus à droite, un bouton de lecture vert sur le tapis et le nom playtouch en bas"),
        genre_en="Sports",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Click or tap the play button, then box", "انقر أو المس زر اللعب ثم ابدأ الملاكمة", "Cliquez ou touchez le bouton de lecture, puis boxez"),
    ),
    "punch-boxing-for-dummy": dict(
        title="Punch Boxing for Dummy",
        alt="punch boxing for dummy",
        category=("Action & Arcade", "أكشن وأركيد", "Action & Arcade"),
        embed="https://play.gamepix.com/punch-boxing-for-dummy/embed?sid=99N79",
        w=426, h=720,
        poster=(426, 720),
        fig=("Punch Boxing for Dummy: a portrait ring with a red PUNCH DUMMY header, a blue Player label above a boxer with a green health bar, a red dummy with its own health bar on the right, a yellow SHOP button on the ring, and a DRAG TO MOVE cue with a hand icon at the bottom",
             "Punch Boxing for Dummy: حلبة طولية وفي أعلاها شريط أحمر مكتوب عليه PUNCH DUMMY، وتحته اسم Player بالأزرق فوق ملاكم وشريط صحة أخضر، وعلى اليمين كيس أحمر له شريط صحة، وزر SHOP أصفر على الحلبة، وفي الأسفل إشارة DRAG TO MOVE مع رمز يد",
             "Punch Boxing for Dummy : un ring vertical avec un bandeau rouge PUNCH DUMMY, l'étiquette Player en bleu au-dessus d'un boxeur avec une barre de vie verte, un mannequin rouge avec sa propre barre de vie à droite, un bouton SHOP jaune sur le ring et une indication DRAG TO MOVE avec une icône de main en bas"),
        genre_en="Action & Arcade",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Drag to move your boxer around the ring", "اسحب لتحريك ملاكمك داخل الحلبة", "Glissez pour déplacer votre boxeur dans le ring"),
    ),
    "boxing-stars": dict(
        title="Boxing Stars",
        alt="boxing stars",
        category=("Action & Arcade", "أكشن وأركيد", "Action & Arcade"),
        embed="https://play.gamepix.com/boxing-stars/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Boxing Stars: a floodlit ring seen from above, a title card with BOXING in green capitals and STARS in blue beneath it, six white stars around the lettering, a blue PLAY button beneath it, an info button on the left and a language button on the right, and a sound toggle in the top right corner",
             "Boxing Stars: حلبة مضاءة بمصابيح تُرى من الأعلى، وبطاقة عنوان فيها BOXING بالأخضر وSTARS بالأزرق تحتها، وحول الحروف ست نجوم بيضاء، وزر تشغيل أزرق تحت البطاقة، وزر معلومات على اليسار وزر لغة على اليمين، وزر للصوت في الركن الأعلى الأيمن",
             "Boxing Stars : un ring éclairé par des projecteurs vu d'en haut, une carte de titre avec BOXING en vert et STARS en bleu en dessous, et six étoiles blanches autour des lettres, un bouton PLAY bleu en dessous, un bouton d'information à gauche et un bouton de langue à droite, et un bouton de son dans le coin supérieur droit"),
        genre_en="Action & Arcade",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Click or tap to throw a punch", "انقر أو المس لتوجيه لكمة", "Cliquez ou touchez pour porter un coup"),
    ),
    "punch-master": dict(
        title="Punch Master!",
        alt="punch master",
        category=("Sports", "رياضة", "Sport"),
        crumb_href="../../category/sports/",
        embed="https://play.gamepix.com/punch-master/embed?sid=99N79",
        w=800, h=600,
        poster=(800, 600),
        fig=("Punch Master!: a first-person view inside a street boxing match, two gloved fists raised in a guard in the lower half of the frame, a bare-chested boxer's face between them, tall city buildings on both sides, HOT PIZZA and BIG BURGERS billboards on the right, health bars labelled PLAYER and LVL 1 TUTORIAL in the top corners, a coin counter top right and a SWIPE RIGHT PUNCH prompt across the boxer's chest",
             "بانش ماستر!: منظور الشخص الأول داخل مباراة ملاكمة في الشارع، وقفازان مرفوعان في وضع الحماية في النصف السفلي من الصورة، ووجه ملاكم عاري الصدر بينهما، ومبانٍ شاهقة على الجانبين، ولوحات HOT PIZZA وBIG BURGERS على اليمين، وشريطا صحة باسم PLAYER وLVL 1 TUTORIAL في الركنين الأعليين، وعدّاد عملات في الأعلى يمينًا، وإشارة SWIPE RIGHT PUNCH على صدر الملاكم",
             "Punch Master! : une vue à la première personne dans un combat de boxe de rue, deux poings gantés levés en garde dans la moitié basse de l'image, le visage d'un boxeur torse nu entre eux, de hauts immeubles de chaque côté, des panneaux HOT PIZZA et BIG BURGERS à droite, les barres de vie PLAYER et LVL 1 TUTORIAL dans les coins supérieurs, un compteur de pièces en haut à droite et l'indication SWIPE RIGHT PUNCH sur la poitrine du boxeur"),
        genre_en="Sports",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – desktop", "المتصفّح – حاسب", "Navigateur – ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse", "فأرة", "Souris"),
        control2=("Hold the left mouse button and drag left or right to hook, up for an uppercut, down to dodge",
                  "اضغط زر الفأرة الأيسر واسحب يمينًا أو يسارًا للكمة الجانبية، ولأعلى للكمة الصاعدة، ولأسفل للمراوغة",
                  "Maintenez le bouton gauche de la souris et glissez à gauche ou à droite pour un crochet, vers le haut pour un uppercut, vers le bas pour esquiver"),
    ),
    "defend-the-castle": dict(
        title="Defend the Castle",
        alt="defend the castle",
        category=("Strategy", "\u0627\u0633\u062a\u0631\u0627\u062a\u064a\u062c\u064a\u0629", "Strat\u00e9gie"),
        crumb_href="../../category/strategy/",
        embed="https://play.gamepix.com/defend-the-castle/embed?sid=99N79",
        w=600, h=645,
        poster=(600, 645),
        fig=("Defend the Castle: a dark navy board on a fine grid with a river of pale blue tiles running across the middle, a small stone castle with red flags on the one square outlined in white, green enemy units scattered along both banks, a coin counter in the top left and Score 0 in the top right, and a build strip along the bottom with wall, archer, cannon, woodcutter and mine cards above 145 gold, 80 wood, a castle health bar reading 960 / 1000 and an In progress button",
             "Defend the Castle: \u0644\u0648\u062d \u0643\u062d\u0644\u064a \u062f\u0627\u0643\u0646 \u0639\u0644\u0649 \u0634\u0628\u0643\u0629 \u062f\u0642\u064a\u0642\u0629\u060c \u0648\u0646\u0647\u0631 \u0645\u0646 \u0627\u0644\u0645\u0631\u0628\u0639\u0627\u062a \u0627\u0644\u0632\u0631\u0642\u0627\u0621 \u0627\u0644\u0641\u0627\u062a\u062d\u0629 \u064a\u0639\u0628\u0631 \u0648\u0633\u0637 \u0627\u0644\u0644\u0648\u062d\u060c \u0648\u0642\u0644\u0639\u0629 \u062d\u062c\u0631\u064a\u0629 \u0635\u063a\u064a\u0631\u0629 \u0628\u0623\u0639\u0644\u0627\u0645 \u062d\u0645\u0631\u0627\u0621 \u0639\u0644\u0649 \u0627\u0644\u0645\u0631\u0628\u0639 \u0627\u0644\u0645\u062d\u062f\u062f \u0628\u0627\u0644\u0623\u0628\u064a\u0636\u060c \u0648\u0648\u062d\u062f\u0627\u062a \u0639\u062f\u0648 \u062e\u0636\u0631\u0627\u0621 \u0645\u062a\u0641\u0631\u0642\u0629 \u0639\u0644\u0649 \u0627\u0644\u0636\u0641\u062a\u064a\u0646\u060c \u0648\u0639\u062f\u0651\u0627\u062f \u0639\u0645\u0644\u0627\u062a \u0641\u064a \u0627\u0644\u0623\u0639\u0644\u0649 \u064a\u0633\u0627\u0631\u0627\u064b \u0648Score 0 \u0641\u064a \u0627\u0644\u0623\u0639\u0644\u0649 \u064a\u0645\u064a\u0646\u0627\u064b\u060c \u0648\u0634\u0631\u064a\u0637 \u0628\u0646\u0627\u0621 \u0641\u064a \u0627\u0644\u0623\u0633\u0641\u0644 \u0641\u064a\u0647 \u0628\u0637\u0627\u0642\u0627\u062a \u0627\u0644\u062c\u062f\u0627\u0631 \u0648\u0627\u0644\u0631\u0627\u0645\u064a \u0648\u0627\u0644\u0645\u062f\u0641\u0639 \u0648\u0627\u0644\u062d\u0637\u0651\u0627\u0628 \u0648\u0627\u0644\u0645\u0646\u062c\u0645 \u0641\u0648\u0642 145 \u0630\u0647\u0628\u064b\u0627 \u0648 80 \u062e\u0634\u0628\u064b\u0627 \u0648\u0634\u0631\u064a\u0637 \u0635\u062d\u0629 \u0644\u0644\u0642\u0644\u0639\u0629 \u064a\u0642\u0631\u0623 960 / 1000 \u0648\u0632\u0631 In progress",
             "Defend the Castle : un plateau bleu nuit sur une grille fine avec une rivi\u00e8re de cases bleu p\u00e2le qui traverse le milieu, un petit ch\u00e2teau de pierre \u00e0 drapeaux rouges sur la case entour\u00e9e de blanc, des unit\u00e9s ennemies vertes dispers\u00e9es sur les deux rives, un compteur de pi\u00e8ces en haut \u00e0 gauche et Score 0 en haut \u00e0 droite, et une bande de construction en bas avec les cartes mur, archer, canon, b\u00fbcheron et mine au-dessus de 145 or, 80 bois, une barre de vie du ch\u00e2teau \u00e0 960 / 1000 et un bouton In progress"),
        genre_en="Strategy",
        players=("1 player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "1 joueur"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse or finger", "\u0641\u0623\u0631\u0629 \u0623\u0648 \u0625\u0635\u0628\u0639", "Souris ou doigt"),
        control2=("Mouse or tap to build, upgrade and interact, spacebar to start a wave, W, A and C to pick the wall, archer and cannon, U to upgrade the selected tower",
                  "\u0627\u0644\u0641\u0623\u0631\u0629 \u0623\u0648 \u0627\u0644\u0644\u0645\u0633 \u0644\u0644\u0628\u0646\u0627\u0621 \u0648\u0627\u0644\u062a\u0631\u0642\u064a\u0629 \u0648\u0627\u0644\u062a\u0641\u0627\u0639\u0644\u060c \u0648\u0645\u0633\u0627\u0641\u0629 \u0644\u0628\u062f\u0621 \u0627\u0644\u0645\u0648\u062c\u0629\u060c \u0648W \u0648A \u0648C \u0644\u0627\u062e\u062a\u064a\u0627\u0631 \u0627\u0644\u062c\u062f\u0627\u0631 \u0648\u0627\u0644\u0631\u0627\u0645\u064a \u0648\u0627\u0644\u0645\u062f\u0641\u0639\u060c \u0648U \u0644\u062a\u0631\u0642\u064a\u0629 \u0627\u0644\u0628\u0631\u062c \u0627\u0644\u0645\u062d\u062f\u062f",
                  "La souris ou un appui pour construire, am\u00e9liorer et interagir, la barre d'espace pour lancer une vague, W, A et C pour choisir le mur, l'archer et le canon, U pour am\u00e9liorer la tour s\u00e9lectionn\u00e9e"),
    ),
    "toss-ammo": dict(
        title="Toss Ammo",
        alt="toss ammo",
        category=("Action", "أكشن", "Action"),
        crumb_href="../../category/action/",
        embed="https://play.gamepix.com/toss-ammo/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Toss Ammo: a wartime field under a grey-blue sky with a pale sun, a barbed-wire fence along the horizon, three sandbag nests in a row each holding two or three cartoon soldiers behind rifles, a green officer standing in the foreground with a box of ammunition, SCORE 10 and Level 1 pills in the top left, pause and sound buttons in the top right, a mission card reading 01 First contact, Wave 1 / 6 and 44 repelled, and an ammo belt with two tins along the bottom", "Toss Ammo: ساحة حرب تحت سماء رمادية مزرقة وشمس شاحبة، وسلك شائك على طول الأفق، وثلاثة أعشاش من أكياس الرمل في صفّ وفي كل منها جنديان أو ثلاثة ببنادق، وضابط أخضر يقف في المقدمة وبيده صندوق ذخيرة، وفي الأعلى يسارًا لوحتان SCORE 10 وLevel 1، وفي الأعلى يمينًا زرا إيقاف مؤقت وصوت، وبطاقة مهمة تقرأ 01 First contact وWave 1 / 6 و44 repelled، وحزام ذخيرة بصندوقين في الأسفل", "Toss Ammo : un champ de bataille sous un ciel gris-bleu avec un soleil pâle, des barbelés à l'horizon, trois nids de sacs de sable alignés avec deux ou trois soldats de dessin animé derrière leurs fusils, un officier vert au premier plan tenant une caisse de munitions, les pastilles SCORE 10 et Level 1 en haut à gauche, les boutons pause et son en haut à droite, une carte de mission affichant 01 First contact, Wave 1 / 6 et 44 repelled, et une ceinture de munitions avec deux caisses en bas"),
        genre_en="Action",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Arrows, space or finger", "الأسهم والمسافة أو إصبع", "Flèches, espace ou doigt"),
        control2=("Left and right arrows to aim, space to throw; on a phone tap a soldier to supply his lane, drag to aim and release to throw", "السهمان الأيمن والأيسر للتصويب، ومسافة للرمي؛ وعلى الهاتف المس جنديًا لتموين مساره، واسحب للتصويب وأفلت للرمي", "Flèches gauche et droite pour viser, espace pour lancer ; sur téléphone touchez un soldat pour ravitailler son couloir, glissez pour viser et relâchez pour lancer"),
    ),
    "knockback-knights": dict(
        title="Knockback Knights",
        alt="knockback knights",
        category=("Two Player", "لاعبان", "Deux joueurs"),
        crumb_href="../../category/two-player/",
        embed="https://play.gamepix.com/knockback-knights/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Knockback Knights: two cartoon knights facing each other on a long stone wall at dusk, a blue knight with a wooden mallet on the left and a green knight with a mace on the right, castle towers and a dark purple skyline behind them under a pale sun, health bars labelled BLUE KNIGHT and SIR WOBBLESWORTH in the top corners with 29 between them, a purple banner across the top reading P1 W = HOP and S = SWING with P2 arrows and a first-to-five line, and rows of coloured pennants on both sides", "Knockback Knights: فارسان كرتونيان يتواجهان على جدار حجري طويل عند الغروب، فارس أزرق بمطرقة خشبية يسارًا وفارس أخضر بصولجان يمينًا، وخلفهما أبراج قلعة وأفق بنفسجي داكن تحت شمس شاحبة، وشريطا صحة باسم BLUE KNIGHT وSIR WOBBLESWORTH في الركنين الأعليين وبينهما 29، ولافتة بنفسجية في الأعلى تقرأ P1 W = HOP وS = SWING مع أسهم اللاعب الثاني وسطر أول من يصل إلى خمس، وصفوف أعلام ملوّنة على الجانبين", "Knockback Knights : deux chevaliers de dessin animé face à face sur un long mur de pierre au crépuscule, un chevalier bleu avec un maillet à gauche et un chevalier vert avec une masse à droite, des tours de château et une silhouette violette sombre derrière eux sous un soleil pâle, les barres de vie BLUE KNIGHT et SIR WOBBLESWORTH dans les coins supérieurs avec 29 entre elles, une bannière violette en haut affichant P1 W = HOP et S = SWING avec les flèches du joueur deux et la ligne du premier à cinq, et des rangées de fanions colorés sur les côtés"),
        genre_en="Fighting",
        players=("1 or 2 players", "لاعب أو لاعبان", "1 ou 2 joueurs"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Keyboard or finger", "لوحة مفاتيح أو إصبع", "Clavier ou doigt"),
        control2=("Player one hops with W or Z and swings with S; player two hops with the up arrow and swings with the down arrow; on a phone the hop and the swing get their own buttons", "اللاعب الأول يقفز بـ W أو Z ويضرب بـ S، واللاعب الثاني يقفز بالسهم الأعلى ويضرب بالسهم الأسفل؛ وعلى الهاتف للقفز والضرب زرّان على الشاشة", "Le joueur un saute avec W ou Z et frappe avec S ; le joueur deux saute avec la flèche haut et frappe avec la flèche bas ; sur téléphone, saut et frappe ont leurs propres boutons"),
    ),
    "othello-reversi": dict(
        title="Othello-Reversi",
        alt="othello reversi",
        category=("Two Player", "لاعبان", "Deux joueurs"),
        crumb_href="../../category/two-player/",
        embed="https://play.gamepix.com/othello-reversi/embed?sid=99N79",
        w=844, h=390,
        poster=(844, 390),
        fig=("Othello-Reversi: the word OTHELLO over a green 8x8 board with a gold mark at each corner, two white discs and two black discs in the centre, four small yellow rings marking legal moves, a chart button top right, and under the board a status box reading black moves, a box reading black: 2, white: 2, and Play vs AI and Normal buttons", "Othello-Reversi: كلمة OTHELLO فوق لوحة خضراء 8×8 بعلامة ذهبية عند كل زاوية، وقطعتان بيضاوان وقطعتان سوداوان في الوسط، وأربع حلقات صفراء صغيرة تحدد النقلات المسموحة، وزر إحصاءات أعلى اليمين، وتحت اللوحة مربع حالة يقرأ black moves ومربع يقرأ black: 2, white: 2 وزرّا Play vs AI وNormal", "Othello-Reversi : le mot OTHELLO au-dessus d'un plateau vert 8x8 avec un repère doré à chaque coin, deux pions blancs et deux pions noirs au centre, quatre petits anneaux jaunes marquant les coups permis, un bouton de statistiques en haut à droite, et sous le plateau une boîte d'état affichant black moves, une boîte black: 2, white: 2 et les boutons Play vs AI et Normal"),
        genre_en="Board",
        players=("1 or 2 players", "لاعب أو لاعبان", "1 ou 2 joueurs"),
        platform=("Browser – mobile, tablet and desktop", "المتصفّح – هاتف ولوحي وحاسب", "Navigateur – mobile, tablette et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Finger", "إصبع", "Doigt"),
        control2=("Tap a square to place a disc; the yellow rings mark the legal moves, and the turn switches between black and white", "المس مربعًا لتضع قطعة؛ الحلقات الصفراء تحدد النقلات المسموحة، ويتبدل الدور بين الأسود والأبيض", "Touchez une case pour poser un pion ; les anneaux jaunes marquent les coups permis, et le tour passe des noirs aux blancs"),
    ),
    "dots-and-boxes-deluxe": dict(
        title="Dots and Boxes Deluxe",
        alt="dots and boxes deluxe",
        category=("Two Player", "لاعبان", "Deux joueurs"),
        crumb_href="../../category/two-player/",
        embed="https://play.gamepix.com/dots-and-boxes-deluxe/embed?sid=99N79",
        w=844, h=390,
        poster=(844, 390),
        fig=("Dots and Boxes Deluxe: a white page with the title across the top, a pale bar holding PLAYER 1 in red at 0 and PLAYER 2 in blue at 0 either side of a box reading Player 1's Turn, a 7x7 grid of blue dots in the middle, and a blue NEW GAME button at the bottom", "Dots and Boxes Deluxe: صفحة بيضاء والعنوان في أعلاها، وشريط فاتح فيه PLAYER 1 بالأحمر عند 0 وPLAYER 2 بالأزرق عند 0 وعلى جانبيهما مربع يقرأ Player 1's Turn، وشبكة 7×7 من النقاط الزرقاء في الوسط، وزر أزرق NEW GAME في الأسفل", "Dots and Boxes Deluxe : une page blanche avec le titre en haut, une barre pâle portant PLAYER 1 en rouge à 0 et PLAYER 2 en bleu à 0 de part et d'autre d'une boîte affichant Player 1's Turn, une grille 7x7 de points bleus au centre et un bouton bleu NEW GAME en bas"),
        genre_en="Board",
        players=("2 players", "لاعبان", "2 joueurs"),
        platform=("Browser – mobile, tablet and desktop", "المتصفّح – هاتف ولوحي وحاسب", "Navigateur – mobile, tablette et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Finger", "إصبع", "Doigt"),
        control2=("Tap between two dots to draw a line; the box under the scores says whose turn is next", "المس بين نقطتين لترسم خطًا؛ والمربع تحت النتيجة يقول من عليه الدور", "Touchez entre deux points pour tracer un trait ; la boîte sous les scores indique à qui c'est le tour"),
    ),
    "tennis-1vs1": dict(
        title="Tennis 1vs1",
        alt="tennis 1vs1",
        category=("Two Player", "لاعبان", "Deux joueurs"),
        crumb_href="../../category/two-player/",
        embed="https://play.gamepix.com/tennis-1vs1/embed?sid=99N79",
        w=844, h=390,
        poster=(844, 390),
        fig=("Tennis 1vs1: a green pixel tennis court seen from above with pale vertical stripes and a dark net across the middle with a post at each end, a blue paddle at the top and an orange paddle at the bottom with a white ball just above it, two score boxes reading 0 - 0 in blue and in orange, and black space either side of the court", "Tennis 1vs1: ملعب تنس أخضر بنمط البكسل يُرى من الأعلى بخطوط شاحبة وشبكة داكنة في الوسط بعمود عند كل طرف، ومضرب أزرق في الأعلى ومضرب برتقالي في الأسفل فوقه كرة بيضاء، وصندوقا نتيجة يقرآن 0 - 0 بالأزرق والبرتقالي، وسواد على جانبي الملعب", "Tennis 1vs1 : un court de tennis vert en pixels vu de dessus avec des bandes pâles et un filet sombre au milieu, un poteau à chaque bout, une raquette bleue en haut et une raquette orange en bas avec une balle blanche juste au-dessus, deux boîtes de score affichant 0 - 0 en bleu et en orange, et du noir de chaque côté du court"),
        genre_en="Sports",
        players=("2 players", "لاعبان", "2 joueurs"),
        platform=("Browser – mobile, tablet and desktop", "المتصفّح – هاتف ولوحي وحاسب", "Navigateur – mobile, tablette et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Finger", "إصبع", "Doigt"),
        control2=("Drag to move the paddle at your end of the court", "اسحب لتحريك المضرب عند طرفك من الملعب", "Glissez pour déplacer la raquette à votre bout du terrain"),
    ),
    "8bit-classic-pingpong": dict(
        title="8Bit Classic PingPong",
        alt="8bit classic pingpong",
        category=("Two Player", "لاعبان", "Deux joueurs"),
        crumb_href="../../category/two-player/",
        embed="https://play.gamepix.com/8bit-classic-pingpong/embed?sid=99N79",
        w=844, h=390,
        poster=(844, 390),
        fig=("8Bit Classic PingPong: a black court split by a pale dashed line down the middle, a blue paddle at the left edge and a red paddle at the right, a small score number at the top of each side, and the end screen in big pixel lettering reading RED PLAYER HAS WON THE GAME! with PLAY AGAIN and MENU underneath", "8Bit Classic PingPong: ملعب أسود يقسمه خط متقطع شاحب في الوسط، ومضرب أزرق عند الحافة اليسرى ومضرب أحمر عند اليمنى، ورقم نتيجة صغير أعلى كل جانب، وشاشة النهاية بحروف بكسل كبيرة تقرأ RED PLAYER HAS WON THE GAME! وتحتها PLAY AGAIN وMENU", "8Bit Classic PingPong : un court noir coupé par une ligne pointillée pâle au milieu, une raquette bleue au bord gauche et une raquette rouge au bord droit, un petit chiffre de score en haut de chaque côté, et l'écran de fin en grosses lettres pixels affichant RED PLAYER HAS WON THE GAME! avec PLAY AGAIN et MENU dessous"),
        genre_en="Arcade",
        players=("2 players", "لاعبان", "2 joueurs"),
        platform=("Browser – desktop", "المتصفّح – حاسب", "Navigateur – ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Keyboard", "لوحة مفاتيح", "Clavier"),
        control2=("Keyboard, one player per paddle side", "لوحة مفاتيح، لاعب واحد لكل جانب من المضرب", "Clavier, un joueur par côté de raquette"),
    ),
    "pong-with-powers": dict(
        title="Pong with Powers",
        alt="pong with powers",
        category=("Two Player", "لاعبان", "Deux joueurs"),
        crumb_href="../../category/two-player/",
        embed="https://play.gamepix.com/pong-with-powers/embed?sid=99N79",
        w=844, h=390,
        poster=(844, 390),
        fig=("Pong with Powers: a black screen drawn in thin outlines with a pale blue paddle on the left and an orange paddle on the right, a small orange square ball, a grey outlined square with a question mark floating near the right side, and at the top the line Speed: 1.25x above a score of 0 - 1", "Pong with Powers: شاشة سوداء مرسومة بخطوط رفيعة فيها مضرب أزرق شاحب على اليسار ومضرب برتقالي على اليمين، وكرة برتقالية صغيرة مربعة، ومربع رمادي بحدود وعليه علامة استفهام يطفو قرب الجهة اليمنى، وفي الأعلى سطر Speed: 1.25x فوق نتيجة 0 - 1", "Pong with Powers : un écran noir dessiné en traits fins avec une raquette bleu pâle à gauche et une raquette orange à droite, une petite balle carrée orange, un carré gris contouré avec un point d'interrogation près du côté droit, et en haut la ligne Speed: 1.25x au-dessus d'un score de 0 - 1"),
        genre_en="Arcade",
        players=("2 players", "لاعبان", "2 joueurs"),
        platform=("Browser – desktop", "المتصفّح – حاسب", "Navigateur – ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Keyboard", "لوحة مفاتيح", "Clavier"),
        control2=("W and S or the arrow keys to move, SPACE to use a power-up", "W وS أو مفاتيح الأسهم للحركة، وSPACE لاستخدام قوة خاصة", "W et S ou les flèches pour se déplacer, ESPACE pour utiliser un bonus"),
    ),
    "tank-duel": dict(
        title="Tank Duel",
        alt="tank duel",
        category=("Two Player", "لاعبان", "Deux joueurs"),
        crumb_href="../../category/two-player/",
        embed="https://play.gamepix.com/tank-duel/embed?sid=99N79",
        w=844, h=390,
        poster=(844, 390),
        fig=("Tank Duel: a pale green arena marked with a faint grid, two pairs of grey wall blocks left and right of the middle, five wooden crates in a plus shape between them, a blue tank at the left edge and an orange tank near the top right with dotted tracks behind it, a 0 : 0 score with First to 5 under it, a sound button top right and a faded FIRE circle bottom right", "Tank Duel: ميدان أخضر شاحب عليه شبكة خافتة، وزوجان من كتل الجدران الرمادية يمين الوسط ويساره، وخمسة صناديق خشبية بشكل زائد بينهما، ودبابة زرقاء عند الحافة اليسرى ودبابة برتقالية قرب أعلى اليمين وخلفها مسارات منقطة، ونتيجة 0 : 0 وتحتها First to 5، وزر صوت أعلى اليمين ودائرة FIRE باهتة أسفل اليمين", "Tank Duel : une arène vert pâle marquée d'une grille discrète, deux paires de blocs de mur gris à gauche et à droite du milieu, cinq caisses en bois en forme de plus entre elles, un char bleu au bord gauche et un char orange en haut à droite avec des traces pointillées derrière lui, un score 0 : 0 avec First to 5 dessous, un bouton de son en haut à droite et un cercle FIRE estompé en bas à droite"),
        genre_en="Arcade",
        players=("1 or 2 players", "لاعب أو لاعبان", "1 ou 2 joueurs"),
        platform=("Browser – mobile, tablet and desktop", "المتصفّح – هاتف ولوحي وحاسب", "Navigateur – mobile, tablette et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Keyboard or finger", "لوحة مفاتيح أو إصبع", "Clavier ou doigt"),
        control2=("Blue drives with W, A, S, D and fires with the space bar, orange drives with the arrow keys and fires with Enter; on a touch screen drag to drive and tap FIRE", "الأزرق يقود بمفاتيح W وA وS وD ويطلق بمفتاح المسافة، والبرتقالي يقود بمفاتيح الأسهم ويطلق بـ Enter؛ وعلى شاشة اللمس اسحب للقيادة والمس FIRE", "Le bleu conduit avec W, A, S, D et tire avec la barre d'espace, l'orange avec les flèches et tire avec Entrée ; sur écran tactile, glissez pour conduire et touchez FIRE"),
    ),
    "fire-and-water-stickman": dict(
        title="Fire and Water Stickman",
        alt="fire and water stickman",
        category=("Two Player", "لاعبان", "Deux joueurs"),
        crumb_href="../../category/two-player/",
        embed="https://play.gamepix.com/fire-and-water-stickman/embed?sid=99N79",
        w=844, h=390,
        poster=(844, 390),
        fig=("Fire and Water Stickman: a block world level with grass-topped dirt, grey stone, birch trees and a pool of water, two small stickmen at the left edge, one blue and one orange-red, a small key diagram above them showing W A S D and the arrow keys, blue discs and two gold keys to collect, grey spikes, a spinning blade, a metal gate hanging from a block, and a top bar with pause and menu buttons, two key icons and a heart counter at 5", "Fire and Water Stickman: مرحلة في عالم من المكعبات بأسطح عشبية فوق تراب بني وحجر رمادي وأشجار بتولا وبركة ماء، وشخصيتان عصويتان صغيرتان عند الحافة اليسرى، زرقاء وبرتقالية حمراء، وفوقهما رسم مفاتيح صغير يُظهر W A S D ومفاتيح الأسهم، وأقراص زرقاء ومفتاحان ذهبيان للجمع، وأشواك رمادية وشفرة دوّارة وبوابة معدنية معلّقة من مكعب، وشريط أعلى فيه زرا إيقاف مؤقت وقائمة وأيقونتا مفتاح وعدّاد قلوب عند 5", "Fire and Water Stickman : un niveau en monde de blocs avec des dessus d'herbe sur de la terre brune, de la pierre grise, des bouleaux et un bassin d'eau, deux petits bonshommes bâtons au bord gauche, un bleu et un orange-rouge, un petit schéma de touches au-dessus montrant W A S D et les flèches, des disques bleus et deux clés dorées à ramasser, des piques grises, une lame qui tourne, une grille métallique suspendue à un bloc, et une barre du haut avec pause, menu, deux icônes de clé et un compteur de cœurs à 5"),
        genre_en="Platform",
        players=("2 players", "لاعبان", "2 joueurs"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Keyboard or finger", "لوحة مفاتيح أو إصبع", "Clavier ou doigt"),
        control2=("WASD for one player and the arrow keys for the other, with a double jump, and on a phone a touch on the screen", "WASD لأحد اللاعبين ومفاتيح الأسهم للآخر، مع قفزة مزدوجة، وعلى الهاتف لمسة على الشاشة", "WASD pour un joueur et les flèches pour l'autre, avec un double saut ; sur téléphone, un toucher de l'écran"),
    ),
    "2-player-red-blue-pirates": dict(
        title="2 Player Red Blue Pirates",
        alt="2 player red blue pirates",
        category=("Two Player", "لاعبان", "Deux joueurs"),
        crumb_href="../../category/two-player/",
        embed="https://play.gamepix.com/2-player-red-blue-pirates/embed?sid=99N79",
        w=844, h=390,
        poster=(844, 390),
        fig=("2 Player Red Blue Pirates: one long brick-walled room seen side-on, a tiny pirate on the floor at each end, a dark doorway in a raised block at each end, crates and barrels in small stacks along the floor, a few green creatures, bombs on the stacks and on thin shelves, round grey shapes with pale trails flying across the upper part of the room, a sound button top left and a pause button top right", "2 Player Red Blue Pirates: غرفة واحدة طويلة بجدار من الطوب تُرى من الجانب، وقرصان صغير على الأرض عند كل طرف، ومدخل داكن في كتلة مرتفعة عند كل طرف، وصناديق وبراميل في أكوام صغيرة على الأرض، وبعض المخلوقات الخضراء، وقنابل على الأكوام وعلى رفوف رفيعة، وأشكال رمادية مستديرة بآثار باهتة تعبر أعلى الغرفة، وزر صوت أعلى اليسار وزر إيقاف مؤقت أعلى اليمين", "2 Player Red Blue Pirates : une longue salle aux murs de brique vue de profil, un minuscule pirate sur le sol à chaque bout, une porte sombre dans un bloc surélevé à chaque bout, des caisses et des tonneaux en petits tas le long du sol, quelques créatures vertes, des bombes sur les tas et sur de fines étagères, des formes rondes grises à traînée pâle traversant le haut de la salle, un bouton de son en haut à gauche et un bouton de pause en haut à droite"),
        genre_en="Platform",
        players=("2 players", "لاعبان", "2 joueurs"),
        platform=("Browser – mobile, tablet and desktop", "المتصفّح – هاتف ولوحي وحاسب", "Navigateur – mobile, tablette et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Keyboard or finger", "لوحة مفاتيح أو إصبع", "Clavier ou doigt"),
        control2=("WASD and the arrow keys, one set for each pirate, with a double jump", "WASD ومفاتيح الأسهم، مجموعة لكل قرصان، مع قفزة مزدوجة", "WASD et les flèches, un jeu de touches par pirate, avec un double saut"),
    ),
    "squad-tower": dict(
        title="Squad Tower",
        alt="squad tower",
        category=("Action", "\u0623\u0643\u0634\u0646", "Action"),
        crumb_href="../../category/action/",
        embed="https://play.gamepix.com/squad-tower/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Squad Tower: a pink and lavender sky over snow-capped mountains and a pine forest, two small houses with tiled roofs facing each other across a courtyard, a blue-jacketed hero with a rifle standing in the left doorway under a 10 health marker, a red enemy with a knife in the right doorway under a 5, and a green back arrow in the top left corner", "Squad Tower: سماء وردية بنفسجية فوق جبال مغطاة بالثلج وغابة صنوبر، وبيتان صغيران بسقفين قرميديين يتواجهان عبر فناء، وبطل بمعطف أزرق وبندقية في مدخل البيت الأيسر تحت علامة صحة 10، وعدو أحمر بسكين في المدخل الأيمن تحت 5، وسهم رجوع أخضر في الركن الأعلى الأيسر", "Squad Tower : un ciel rose et lavande au-dessus de montagnes enneigées et d'une forêt de pins, deux petites maisons à toit de tuiles face à face de part et d'autre d'une cour, un héros en veste bleue avec un fusil dans l'embrasure de gauche sous un repère de vie à 10, un ennemi rouge avec un couteau dans l'embrasure de droite sous un 5, et une flèche retour verte en haut à gauche"),
        genre_en="Action",
        players=("1 player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "1 joueur"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse or finger", "\u0641\u0623\u0631\u0629 \u0623\u0648 \u0625\u0635\u0628\u0639", "Souris ou doigt"),
        control2=("Drag your hero to move him, and tap the shop and the level doors; there are no keys and no joystick",
                  "\u0627\u0633\u062d\u0628 \u0628\u0637\u0644\u0643 \u0644\u062a\u062d\u0631\u064a\u0643\u0647\u060c \u0648\u0627\u0644\u0645\u0633 \u0627\u0644\u0645\u062a\u062c\u0631 \u0648\u0623\u0628\u0648\u0627\u0628 \u0627\u0644\u0637\u0648\u0627\u0628\u0642\u061b \u0644\u0627 \u0645\u0641\u0627\u062a\u064a\u062d \u0648\u0644\u0627 \u0639\u0635\u0627 \u062a\u062d\u0643\u0645",
                  "Faites glisser votre h\u00e9ros pour le d\u00e9placer, et touchez la boutique et les portes des \u00e9tages ; pas de touches ni de joystick"),
    ),
    "drunken-duel": dict(
        title="Drunken Duel",
        alt="drunken duel",
        category=("Shooting", "\u062a\u0635\u0648\u064a\u0628", "Tir"),
        crumb_href="../../category/shooting/",
        embed="https://play.gamepix.com/drunken-duel/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Drunken Duel: a pale room with a table between two stickmen holding pistols, the blue fighter on the left and the orange one on the right in a duel stance, two bottles on the table, a health bar over each fighter with a small pistol icon in the corner, READY across the middle, a home button at the top and a yellow arrow button in the bottom right", "Drunken Duel: غرفة فاتحة وبين رجلَي عصا طاولة، وكل منهما يحمل مسدسًا، المقاتل الأزرق يسارًا والبرتقالي يمينًا في وضع مبارزة، وزجاجتان على الطاولة، وشريط صحة فوق كل مقاتل مع أيقونة مسدس صغيرة في الركن، وكلمة READY في الوسط، وزر رجوع في الأعلى وزر سهم أصفر في الأسفل يمينًا", "Drunken Duel : une pièce claire avec une table entre deux bonhommes allumettes armés de pistolets, le combattant bleu à gauche et l'orange à droite en garde, deux bouteilles sur la table, une barre de vie au-dessus de chacun avec une petite icône de pistolet dans le coin, READY au milieu, un bouton maison en haut et une flèche jaune en bas à droite"),
        genre_en="Shooting",
        players=("1 or 2 players", "\u0644\u0627\u0639\u0628 \u0623\u0648 \u0644\u0627\u0639\u0628\u0627\u0646", "1 ou 2 joueurs"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse, finger or one key", "\u0641\u0623\u0631\u0629 \u0623\u0648 \u0625\u0635\u0628\u0639 \u0623\u0648 \u0632\u0631 \u0648\u0627\u062d\u062f", "Souris, doigt ou une touche"),
        control2=("One button fires; there is no aiming and no movement, so the skill is timing the shot as the arm swings past the target",
                  "\u0632\u0631 \u0648\u0627\u062d\u062f \u064a\u0637\u0644\u0642\u061b \u0644\u0627 \u062a\u0635\u0648\u064a\u0628 \u0648\u0644\u0627 \u062d\u0631\u0643\u0629\u060c \u0641\u0627\u0644\u0645\u0647\u0627\u0631\u0629 \u0641\u064a \u062a\u0648\u0642\u064a\u062a \u0627\u0644\u0637\u0644\u0642\u0629 \u0648\u0627\u0644\u0630\u0631\u0627\u0639 \u062a\u0639\u0628\u0631 \u0627\u0644\u0647\u062f\u0641",
                  "Un bouton pour tirer ; pas de vis\u00e9e ni de d\u00e9placement, la comp\u00e9tence est de choisir le moment o\u00f9 le bras passe devant la cible"),
    ),
    "stickman-assault-prison-strike": dict(
        title="Stickman Prison Counter Assault",
        alt="stickman prison counter assault",
        category=("Shooting", "\u062a\u0635\u0648\u064a\u0628", "Tir"),
        crumb_href="../../category/shooting/",
        embed="https://play.gamepix.com/stickman-assault-prison-strike/embed?sid=99N79",
        w=844, h=390,
        poster=(844, 390),
        fig=("Stickman Prison Counter Assault: a prison yard seen past a blue stickman in the near foreground, concrete cell blocks and a wall behind him, a dark stickman fighter on a lower roof to the right, and the match scoreboard across the top with PRIS 4 on the left, the clock at 12.36 in the middle and SWAT 5 on the right, with YOUR KILLS x0 and LVL 1 under it",
             "Stickman Prison Counter Assault: ساحة سجن تُرى من خلف رجل عصا أزرق في المقدمة، ومبانٍ خرسانية وسور خلفه، ومقاتل عصا داكن على سطح أخفض إلى اليمين، ونتيجة المباراة في أعلى الشاشة: PRIS 4 يسارًا والساعة 12.36 في الوسط وSWAT 5 يمينًا، وتحتها YOUR KILLS x0 وLVL 1",
             "Stickman Prison Counter Assault : une cour de prison vue derri\u00e8re un bonhomme allumettes bleu au premier plan, des b\u00e2timents en b\u00e9ton et un mur derri\u00e8re lui, un combattant sombre sur un toit plus bas \u00e0 droite, et le tableau de score en haut avec PRIS 4 \u00e0 gauche, le chrono \u00e0 12.36 au milieu et SWAT 5 \u00e0 droite, avec YOUR KILLS x0 et LVL 1 en dessous"),
        genre_en="Shooting",
        players=("Single player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "Un joueur"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse and keyboard, or on-screen controls", "\u0641\u0623\u0631\u0629 \u0648\u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d \u0623\u0648 \u0623\u0632\u0631\u0627\u0631 \u0639\u0644\u0649 \u0627\u0644\u0634\u0627\u0634\u0629", "Souris et clavier, ou commandes \u00e0 l'\u00e9cran"),
        control2=("The cursor aims and the left button fires; W and S or the up and down arrows move, and on-screen controls are there if you want to play with the mouse alone",
                  "\u0627\u0644\u0645\u0624\u0634\u0631 \u064a\u0635\u0648\u0651\u0628 \u0648\u0627\u0644\u0632\u0631 \u0627\u0644\u0623\u064a\u0633\u0631 \u064a\u0637\u0644\u0642\u061b \u0648W \u0648S \u0623\u0648 \u0627\u0644\u0633\u0647\u0645\u0627\u0646 \u0644\u0644\u062d\u0631\u0643\u0629\u060c \u0648\u0647\u0646\u0627\u0643 \u0623\u0632\u0631\u0627\u0631 \u0639\u0644\u0649 \u0627\u0644\u0634\u0627\u0634\u0629 \u0625\u0646 \u0623\u0631\u062f\u062a \u0627\u0644\u0644\u0639\u0628 \u0628\u0627\u0644\u0641\u0623\u0631\u0629 \u0648\u062d\u062f\u0647\u0627",
                  "Le curseur vise et le bouton gauche tire ; W et S ou les fl\u00e8ches haut et bas d\u00e9placent, et des commandes \u00e0 l'\u00e9cran existent pour jouer \u00e0 la souris seule"),
    ),
    "archer-2023": dict(
        title="Archer 2023",
        alt="archer 2023",
        category=("Shooting", "\u062a\u0635\u0648\u064a\u0628", "Tir"),
        crumb_href="../../category/shooting/",
        embed="https://play.gamepix.com/archer-2023/embed?sid=99N79",
        w=390, h=844,
        poster=(390, 692),
        fig=("Archer 2023: a bright pale sky over a wooden log target with the number 2 on it and two arrows stuck in the top of the wood, and at the bottom of the screen the next arrow nocked on the bow with a small aiming ring above its tip",
             "Archer 2023: سماء فاتحة فوق هدف من جذع خشب وعليه الرقم 2 وسهمان مغروزان في أعلاه، وفي أسفل الشاشة السهم التالي على القوس وحلقة تصويب صغيرة فوق رأسه",
             "Archer 2023 : un ciel clair au-dessus d'une cible en rondin de bois portant le chiffre 2 avec deux flèches plantées dans le haut, et en bas de l'écran la flèche suivante encochée sur l'arc avec un petit cercle de visée au-dessus de sa pointe"),
        genre_en="Shooting",
        players=("Single player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "Un joueur"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse or finger: click and hold, release to fire", "\u0641\u0623\u0631\u0629 \u0623\u0648 \u0625\u0635\u0628\u0639: \u0627\u0646\u0642\u0631 \u0645\u0639 \u0627\u0644\u0627\u0633\u062a\u0645\u0631\u0627\u0631 \u062b\u0645 \u0627\u062a\u0631\u0643 \u0644\u062a\u064f\u0637\u0644\u0642", "Souris ou doigt : clic maintenu, rel\u00e2chez pour tirer"),
        control2=("Hold to draw the bowstring and release to fire; there is nothing else to move, so the skill is the aim and the moment you let go",
                  "استمر بالضغط لسحب الوتر واترك لتُطلق؛ لا شيء آخر تحرّكه، فالمهارة في التصويب ولحظة الإفلات",
                  "Maintenez pour tendre la corde et rel\u00e2chez pour tirer ; rien d'autre \u00e0 d\u00e9placer, la comp\u00e9tence est la vis\u00e9e et l'instant o\u00f9 vous l\u00e2chez"),
    ),
    "green-slaughter": dict(
        title="Green Slaughter",
        alt="green slaughter",
        category=("Shooting", "\u062a\u0635\u0648\u064a\u0628", "Tir"),
        crumb_href="../../category/shooting/",
        embed="https://play.gamepix.com/green-slaughter/embed?sid=99N79",
        w=1280, h=720,
        poster=(693, 390),
        fig=("Green Slaughter: a black helicopter parked on a concrete roof under a bright cloudy sky, a squat hero in a vest standing in front of it with a rifle, green and blue zombies closing in from the left and the right, and the HUD across the top with the HP bar, an ammo count, a x3 lives icon and SCORE 0",
             "Green Slaughter: مروحية سوداء واقفة على سطح خرساني تحت سماء غائمة مضيئة، وبطل قصير بسترة واقف أمامها ببندقية، وزومبي أخضر وأزرق يتقدمان من اليسار واليمين، وفي أعلى الشاشة شريط الصحة وعدّاد الذخيرة وأيقونة 3 أرواح وSCORE 0",
             "Green Slaughter : un hélicoptère noir posé sur un toit en béton sous un ciel nuageux lumineux, un héros trapu en gilet debout devant avec un fusil, des zombies verts et bleus qui arrivent de la gauche et de la droite, et en haut l'interface avec la barre de vie, les munitions, une icône x3 vies et SCORE 0"),
        genre_en="Shooting",
        players=("Single player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "Un joueur"),
        platform=("Browser \u2013 computer only, keyboard and mouse", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0639\u0644\u0649 \u0627\u0644\u062d\u0627\u0633\u0628 \u0641\u0642\u0637\u060c \u0628\u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d \u0648\u0641\u0623\u0631\u0629", "Navigateur \u2013 ordinateur uniquement, clavier et souris"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Keyboard and mouse", "\u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d \u0648\u0641\u0623\u0631\u0629", "Clavier et souris"),
        control2=("Keyboard to move, mouse to aim and fire; there is no touch control, so it needs a computer",
                  "لوحة المفاتيح للحركة والفأرة للتصويب والإطلاق؛ لا تحكم باللمس، فهي تحتاج حاسبًا",
                  "Clavier pour se d\u00e9placer, souris pour viser et tirer ; pas de contr\u00f4le tactile, il faut un ordinateur"),
    ),
    "gelatino": dict(
        title="Gelatino",
        alt="gelatino",
        category=("Arcade", "\u0623\u0631\u0643\u064a\u062f", "Arcade"),
        crumb_href="../../category/arcade/",
        embed="https://play.gamepix.com/gelatino/embed?sid=99N79",
        w=390, h=844,
        poster=(390, 690),
        fig=("Gelatino: a pink road running down the middle of the screen between a teal sea on the right and a pale shore on the left, the popsicle character with sweat drops flying over the road, the score 36 printed at the top and again near the bottom, and a purple ring-shaped creature floating on the right",
             "Gelatino: طريق وردي ينزل في وسط الشاشة بين بحر فيروزي يمينًا وشاطئ فاتح يسارًا، وقطعة المثلجات بقطرات عرق تطير فوق الطريق، والنتيجة 36 في الأعلى وأيضًا قرب الأسفل، ومخلوق أرجواني على شكل حلقة يعوم على اليمين",
             "Gelatino : une route rose au milieu de l'\u00e9cran entre une mer turquoise \u00e0 droite et un rivage clair \u00e0 gauche, la glace \u00e0 l'eau avec des gouttes de sueur qui vole au-dessus de la route, le score 36 en haut et de nouveau vers le bas, et une cr\u00e9ature violette en anneau qui flotte \u00e0 droite"),
        genre_en="Arcade",
        players=("Single player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "Un joueur"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse or finger: press, hold and drag", "\u0641\u0623\u0631\u0629 \u0623\u0648 \u0625\u0635\u0628\u0639: \u0627\u0636\u063a\u0637 \u0645\u0639 \u0627\u0644\u0627\u0633\u062a\u0645\u0631\u0627\u0631 \u062b\u0645 \u0627\u0633\u062d\u0628", "Souris ou doigt : appuyer, maintenir et glisser"),
        control2=("Hold and drag to steer the popsicle; it follows the cursor with a slight lag and picks up whatever it touches, so there is nothing to press to collect",
                  "استمر بالضغط واسحب لتوجيه القطعة؛ تتبع المؤشر بتأخّر بسيط وتأخذ كل ما تلمسه، فلا زر للجمع",
                  "Maintenez et glissez pour diriger la glace ; elle suit le curseur avec un l\u00e9ger retard et ramasse tout ce qu'elle touche, il n'y a donc aucun bouton pour ramasser"),
    ),
    "seat-the-guests": dict(
        title="Seat the Guests",
        alt="seat the guests",
        category=("Puzzle & Brain", "\u0623\u0644\u063a\u0627\u0632 \u0648\u0630\u0643\u0627\u0621", "R\u00e9flexion"),
        crumb_href="../../category/puzzle/",
        embed="https://play.gamepix.com/seat-the-guests/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Seat the Guests: the Grand Ballroom with six round tables, each table surrounded by empty chairs, guests seated as round badges with a number and a colour around the tables, LEVEL 1 in the top left, and on the right a NEXT card showing a gold 1 token with THEN 6, 3 and 6 under it and STILL TO SEAT 25 / 36",
             "Seat the Guests: قاعة كبيرة بست طاولات مستديرة، وحول كل طاولة كراسٍ فارغة، والضيوف جالسون كأقراص تحمل رقمًا ولونًا حول الطاولات، وLEVEL 1 في أعلى اليسار، وعلى اليمين بطاقة NEXT تعرض قرصًا ذهبيًا بالرقم 1 وتحتها THEN 6 و3 و6 وSTILL TO SEAT 25 / 36",
             "Seat the Guests : la Grand Ballroom avec six tables rondes entour\u00e9es de chaises vides, les invit\u00e9s assis en pastilles num\u00e9rot\u00e9es et color\u00e9es autour des tables, LEVEL 1 en haut \u00e0 gauche, et \u00e0 droite une carte NEXT avec un jeton dor\u00e9 portant 1, puis THEN 6, 3 et 6, et STILL TO SEAT 25 / 36"),
        genre_en="Puzzle",
        players=("Single player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "Un joueur"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse, finger or arrow keys", "\u0641\u0623\u0631\u0629 \u0623\u0648 \u0625\u0635\u0628\u0639 \u0623\u0648 \u0645\u0641\u0627\u062a\u064a\u062d \u0627\u0644\u0623\u0633\u0647\u0645", "Souris, doigt ou fl\u00e8ches"),
        control2=("Click or tap an empty chair to seat the waiting guest, or select a seated guest and then a chair to move them; the arrow keys also choose a chair",
                  "انقر أو المس كرسيًا فارغًا لإجلاس الضيف المنتظر، أو اختر ضيفًا جالسًا ثم كرسيًا لنقله؛ وأسهم لوحة المفاتيح تختار كرسيًا أيضًا",
                  "Cliquez ou touchez une chaise vide pour asseoir l'invit\u00e9 qui attend, ou s\u00e9lectionnez un invit\u00e9 assis puis une chaise pour le d\u00e9placer ; les fl\u00e8ches choisissent aussi une chaise"),
    ),
    "break-ice": dict(
        title="Break Ice",
        alt="break ice",
        category=("Puzzle & Brain", "\u0623\u0644\u063a\u0627\u0632 \u0648\u0630\u0643\u0627\u0621", "R\u00e9flexion"),
        crumb_href="../../category/puzzle/",
        embed="https://play.gamepix.com/break-ice/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Break Ice: a wall of shiny coloured ice blocks - blue, pink, yellow and orange - filling the screen under a snowy sky, with a HUD across the top showing an elephant mascot, SCORE 40, HITS 17 and LEVEL 1",
             "Break Ice: جدار من مكعبات جليد لامعة ملوّنة - أزرق ووردي وأصفر وبرتقالي - يملأ الشاشة تحت سماء ثلجية، وفي أعلى الشاشة شريط يعرض تميمة فيل وSCORE 40 وHITS 17 وLEVEL 1",
             "Break Ice : un mur de blocs de glace brillants et color\u00e9s - bleu, rose, jaune et orange - qui remplit l'\u00e9cran sous un ciel neigeux, avec en haut une interface montrant une mascotte \u00e9l\u00e9phant, SCORE 40, HITS 17 et LEVEL 1"),
        genre_en="Puzzle",
        players=("Single player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "Un joueur"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse, finger or arrow keys and Space", "\u0641\u0623\u0631\u0629 \u0623\u0648 \u0625\u0635\u0628\u0639 \u0623\u0648 \u0645\u0641\u0627\u062a\u064a\u062d \u0627\u0644\u0623\u0633\u0647\u0645 \u0648\u0627\u0644\u0645\u0633\u0627\u0641\u0629", "Souris, doigt ou fl\u00e8ches et Espace"),
        control2=("Click or tap a group of two or more matching blocks to break it; the arrow keys pick a block and Space breaks the group, and R restarts from level one",
                  "انقر أو المس مجموعة من مكعبين متطابقين أو أكثر لتكسرها؛ والأسهم تختار مكعبًا والمسافة تكسر المجموعة، وR يعيد من المرحلة الأولى",
                  "Cliquez ou touchez un groupe de deux blocs identiques ou plus pour le casser ; les fl\u00e8ches choisissent un bloc, Espace casse le groupe et R repart du niveau un"),
    ),
    "morphit": dict(
        title="Morphit",
        alt="morphit",
        category=("Arcade", "\u0623\u0631\u0643\u064a\u062f", "Arcade"),
        crumb_href="../../category/arcade/",
        embed="https://play.gamepix.com/morphit/embed?sid=99N79",
        w=390, h=844,
        poster=(390, 700),
        fig=("Morphit: a road running diagonally across a bright orange and yellow world, green blocks stacked at the top left, a pink ball rolling along the road, a purple gate standing ahead of the player, the level number 1 in the middle of the road, and the three morph buttons R, C and S along the bottom",
             "Morphit: طريق يمتد قطريًا في عالم برتقالي وأصفر مضيء، ومكعبات خضراء مكدّسة أعلى اليسار، وكرة وردية تتدحرج على الطريق، وبوابة أرجوانية أمام اللاعب، ورقم المرحلة 1 في وسط الطريق، وأزرار التحوّل الثلاثة R وC وS في الأسفل",
             "Morphit : une route en diagonale dans un monde orange et jaune tr\u00e8s clair, des blocs verts empil\u00e9s en haut \u00e0 gauche, une balle rose qui roule sur la route, une porte violette devant le joueur, le num\u00e9ro de niveau 1 au milieu de la route, et les trois boutons de transformation R, C et S en bas"),
        genre_en="Arcade",
        players=("Single player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "Un joueur"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Finger or mouse: three buttons, R, C and S", "\u0625\u0635\u0628\u0639 \u0623\u0648 \u0641\u0623\u0631\u0629: \u062b\u0644\u0627\u062b\u0629 \u0623\u0632\u0631\u0627\u0631 R \u0648C \u0648S", "Doigt ou souris : trois boutons, R, C et S"),
        control2=("Each button morphs the cube into a different shape; you pick the one that matches the hole in the gate ahead",
                  "كل زر يحوّل المكعب إلى شكل مختلف؛ تختار الذي يطابق فتحة البوابة القادمة",
                  "Chaque bouton transforme le cube en une forme diff\u00e9rente ; on choisit celle qui correspond \u00e0 l'ouverture de la porte suivante"),
    ),
    "castel-war-3d": dict(
        title="Castel War 3D",
        alt="castel war 3d",
        category=("Strategy", "\u0627\u0633\u062a\u0631\u0627\u062a\u064a\u062c\u064a\u0629", "Strat\u00e9gie"),
        crumb_href="../../category/strategy/",
        embed="https://play.gamepix.com/castel-war-3d/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Castel War 3D: a white bridge over a bright turquoise sea leading up to a grey castle with pink roofs and a crown on its keep, blue coins scattered along the bridge, the blue stickman fighter seen from behind with a green health bar above his head, and a red enemy fighter coming down the road towards him",
             "Castel War 3D: جسر أبيض فوق بحر فيروزي مضيء يقود إلى قلعة رمادية بسقوف وردية وتاج فوق برجها، وعملات زرقاء متناثرة على الجسر، والمقاتل الأزرق يُرى من الخلف وفوق رأسه شريط صحة أخضر، ومقاتل عدو أحمر ينزل الطريق نحوه",
             "Castel War 3D : un pont blanc sur une mer turquoise lumineuse menant \u00e0 un ch\u00e2teau gris aux toits roses avec une couronne sur son donjon, des pi\u00e8ces bleues sem\u00e9es sur le pont, le combattant bleu vu de dos avec une barre de vie verte au-dessus de la t\u00eate, et un combattant ennemi rouge qui descend la route vers lui"),
        genre_en="Strategy",
        players=("Single player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "Un joueur"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse or finger: hold and drag to move", "\u0641\u0623\u0631\u0629 \u0623\u0648 \u0625\u0635\u0628\u0639: \u0627\u0636\u063a\u0637 \u0645\u0639 \u0627\u0644\u0627\u0633\u062a\u0645\u0631\u0627\u0631 \u0648\u0627\u0633\u062d\u0628 \u0644\u0644\u062d\u0631\u0643\u0629", "Souris ou doigt : maintenir et glisser pour se d\u00e9placer"),
        control2=("Press and hold, drag in the direction you want and release; a plain click does nothing, so the drag is the whole start",
                  "اضغط مع الاستمرار واسحب في الاتجاه الذي تريده ثم اترك؛ والنقرة وحدها لا تفعل شيئًا، فالسحب هو البداية كلها",
                  "Appuyez, maintenez, glissez dans la direction voulue et rel\u00e2chez ; un simple clic ne fait rien, le glissement est tout le d\u00e9part"),
    ),
    "space-tower-defense": dict(
        title="Space Tower Defense",
        alt="space tower defense",
        category=("Strategy", "\u0627\u0633\u062a\u0631\u0627\u062a\u064a\u062c\u064a\u0629", "Strat\u00e9gie"),
        crumb_href="../../category/strategy/",
        embed="https://play.gamepix.com/space-tower-defense/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Space Tower Defense: a rocky tan cliff map divided into green build grids with a glowing blue gem on the left, enemy vehicles queued along the road towards it, a bright low sun on the right, the health and energy counters at the top left, WAVE 2/10 with a red wave bar at the top right, and the tower strip of five hexagonal buttons along the bottom with the Assault Cannon card beside it",
             "Space Tower Defense: خريطة جرف صخري بلون بني مقسّمة إلى شبكات بناء خضراء وفيها جوهرة زرقاء متوهجة على اليسار، ومركبات عدو مصطفة على الطريق نحوها، وشمس منخفضة ساطعة على اليمين، وعدّادا الصحة والطاقة أعلى اليسار، وWAVE 2/10 مع شريط موجة أحمر أعلى اليمين، وشريط الأبراج بخمسة أزرار سداسية في الأسفل وبجانبه بطاقة Assault Cannon",
             "Space Tower Defense : une carte de falaise rocheuse beige divis\u00e9e en grilles de construction vertes avec un cristal bleu lumineux \u00e0 gauche, des v\u00e9hicules ennemis align\u00e9s sur la route vers lui, un soleil bas et \u00e9clatant \u00e0 droite, les compteurs de vie et d'\u00e9nergie en haut \u00e0 gauche, WAVE 2/10 et une barre de vague rouge en haut \u00e0 droite, et la bande de tours de cinq boutons hexagonaux en bas avec la carte Assault Cannon \u00e0 c\u00f4t\u00e9"),
        genre_en="Strategy",
        players=("Single player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "Un joueur"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse: drag a tower onto a green square; arrow keys move the camera", "\u0627\u0644\u0641\u0623\u0631\u0629: \u0627\u0633\u062d\u0628 \u0628\u0631\u062c\u064b\u0627 \u0625\u0644\u0649 \u0645\u0631\u0628\u0639 \u0623\u062e\u0636\u0631\u061b \u0648\u0623\u0633\u0647\u0645 \u0627\u0644\u0644\u0648\u062d\u0629 \u062a\u062d\u0631\u0651\u0643 \u0627\u0644\u0643\u0627\u0645\u064a\u0631\u0627", "Souris : glissez une tour sur une case verte ; les fl\u00e8ches d\u00e9placent la cam\u00e9ra"),
        control2=("Pick a tower from the strip along the bottom and drag it onto one of the green squares to build it; the arrow keys walk the camera around the map",
                  "اختر برجًا من الشريط في الأسفل واسحبه إلى أحد المربعات الخضراء لبنائه؛ وأسهم لوحة المفاتيح تحرّك الكاميرا حول الخريطة",
                  "Prenez une tour dans la bande du bas et glissez-la sur l'une des cases vertes pour la construire ; les fl\u00e8ches prom\u00e8nent la cam\u00e9ra sur la carte"),
    ),
    "commando-force-2": dict(
        title="Commando Force 2",
        alt="commando force 2",
        category=("Shooting", "\u0625\u0637\u0644\u0627\u0642 \u0627\u0644\u0646\u0627\u0631", "Tir"),
        crumb_href="../../category/shooting/",
        embed="https://play.gamepix.com/commando-force-2/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Commando Force 2: the first-person view of a match already running, a scoped rifle held at the bottom right with 30 rounds left, a grey concrete room with crates and a low wall ahead, the round minimap in the top left, the score 15-0 and a 02:25 clock across the top, and health and armour bars along the bottom",
             "Commando Force 2: منظور الشخص الأول لمباراة جارية، وبندقية بمنظار في أسفل اليمين وبقي فيها 30 طلقة، وغرفة خرسانية رمادية فيها صناديق وجدار منخفض أمامك، والخريطة الدائرية الصغيرة أعلى اليسار، والنتيجة 15-0 ومؤقّت 02:25 في الأعلى، وشريطا الصحة والدرع في الأسفل",
             "Commando Force 2 : la vue \u00e0 la premi\u00e8re personne d'une partie d\u00e9j\u00e0 lanc\u00e9e, un fusil \u00e0 lunette tenu en bas \u00e0 droite avec 30 cartouches, une salle en b\u00e9ton gris avec des caisses et un muret devant, la mini-carte ronde en haut \u00e0 gauche, le score 15-0 et un chrono de 02:25 en haut, et les barres de vie et d'armure en bas"),
        genre_en="Shooting",
        players=("Single player or online matches", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f \u0623\u0648 \u0645\u0628\u0627\u0631\u064a\u0627\u062a \u0639\u0628\u0631 \u0627\u0644\u0625\u0646\u062a\u0631\u0646\u062a", "Solo ou parties en ligne"),
        platform=("Browser \u2013 desktop with a keyboard", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u062d\u0627\u0633\u0648\u0628 \u0628\u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d", "Navigateur \u2013 ordinateur avec clavier"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("WASD to move, Space to jump and C to crouch", "على الحاسوب: WASD للحركة، وSpace للقفز، وC للانخفاض، وR لإعادة التلقيم", "WASD pour se déplacer, Espace pour sauter et C pour s'accroupir"),
        control2=("Left mouse button to aim, right mouse button to shoot, scroll wheel to change weapon", "زر الفأرة الأيسر للتصويب والأيمن للإطلاق، وعجلة الفأرة لتبديل السلاح، و1 و2 للسلاحين الأساسي والثانوي", "Bouton gauche pour viser, bouton droit pour tirer, molette pour changer d'arme"),
    ),
    "fps-sniper-shooting": dict(
        title="FPS Sniper Shooting: Production Facility",
        alt="fps sniper shooting",
        category=("Shooting", "\u0625\u0637\u0644\u0627\u0642 \u0627\u0644\u0646\u0627\u0631", "Tir"),
        crumb_href="../../category/shooting/",
        embed="https://play.gamepix.com/fps-sniper-shooting/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("FPS Sniper Shooting: a green hillside over dark water seen from the first-person view of a mission already running, a purple and black pistol held in the lower right with 10 rounds left, three grenades beside it, the round minimap top right, a row of mission skull markers along the top, and the red HP and EN bars bottom left",
             "FPS Sniper Shooting: منحدر أخضر فوق ماء داكن يُرى من منظور الشخص الأول في مهمة جارية، ومسدس بنفسجي وأسود في أسفل اليمين وبقي فيه 10 طلقات، وثلاث قنابل بجانبه، والخريطة الدائرية أعلى اليمين، وصف من علامات الجُماجم أعلى الشاشة، وشريطا HP وEN الأحمران أسفل اليسار",
             "FPS Sniper Shooting : un coteau vert au-dessus d'une eau sombre vu \u00e0 la premi\u00e8re personne d'une mission d\u00e9j\u00e0 lanc\u00e9e, un pistolet violet et noir tenu en bas \u00e0 droite avec 10 cartouches, trois grenades \u00e0 c\u00f4t\u00e9, la mini-carte ronde en haut \u00e0 droite, une rang\u00e9e de t\u00eates de mort en haut et les barres HP et EN rouges en bas \u00e0 gauche"),
        genre_en="Shooting",
        players=("Single player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "Un joueur"),
        platform=("Browser \u2013 desktop with a keyboard", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u062d\u0627\u0633\u0648\u0628 \u0628\u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d", "Navigateur \u2013 ordinateur avec clavier"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse and keyboard: look, fire, WASD to move", "\u0641\u0623\u0631\u0629 \u0648\u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d: \u0646\u0638\u0631 \u0648\u0625\u0637\u0644\u0627\u0642 \u0648WASD \u0644\u0644\u062d\u0631\u0643\u0629", "Souris et clavier : viser, tirer, WASD pour bouger"),
        control2=("Press on a menu line and move the mouse a few pixels before you let go; a dead-still click does nothing, and the booster screen on the way in is skipped with its START button",
                  "اضغط على سطر في القائمة وحرّك الفأرة بضع بكسل قبل أن تترك؛ والنقرة الساكنة لا تفعل شيئًا، وشاشة التعزيزات في الطريق تُتخطّى بزر START",
                  "Appuyez sur une ligne du menu et d\u00e9placez la souris de quelques pixels avant de rel\u00e2cher ; un clic immobile ne fait rien, et l'\u00e9cran de bonus se passe avec son bouton START"),
    ),
    "tower-crush": dict(
        title="Tower Crush",
        alt="tower crush",
        category=("Strategy", "\u0627\u0633\u062a\u0631\u0627\u062a\u064a\u062c\u064a\u0629", "Strat\u00e9gie"),
        crumb_href="../../category/strategy/",
        embed="https://play.gamepix.com/tower-crush/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Tower Crush: a duel in progress between a wooden tower on the left with a bearded owner on its top floor and cannon barrels on the lower ones, and a stone tower on the right with a red-armoured owner, turtle troops crawling along a river between them, health bars and a charging power-up meter across the top, and three round pickups, a red repair, a blue freeze and a shield, floating over the field",
             "Tower Crush: مبارزة جارية بين برج خشبي على اليسار يجلس على طابقه الأعلى صاحبه الملتحي وفي طوابقه السفلى فوهات مدافع، وبرج حجري على اليمين عليه صاحبه بدرع أحمر، وسلاحف تزحف على نهر بينهما، وشريطا صحة ومقياس تعزيزات يشحن في الأعلى، وثلاث لُقَط دائرية، إصلاح أحمر وتجميد أزرق ودرع، تطفو فوق الساحة",
             "Tower Crush : un duel en cours entre une tour en bois \u00e0 gauche, son propri\u00e9taire barbu \u00e0 l'\u00e9tage du haut et des canons aux \u00e9tages du bas, et une tour en pierre \u00e0 droite avec un propri\u00e9taire en armure rouge, des tortues qui avancent le long d'une rivi\u00e8re entre elles, les barres de vie et une jauge de bonus qui se charge en haut, et trois pastilles flottant au-dessus du terrain, une rouge de r\u00e9paration, une bleue de gel et un bouclier"),
        genre_en="Strategy",
        players=("Single player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "Un joueur"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0648\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse or finger: pick your floors, then pick the enemy floor", "\u0641\u0623\u0631\u0629 \u0623\u0648 \u0625\u0635\u0628\u0639: \u0627\u062e\u062a\u0631 \u0637\u0648\u0627\u0628\u0642\u0643 \u062b\u0645 \u0627\u062e\u062a\u0631 \u0637\u0627\u0628\u0642 \u0627\u0644\u062e\u0635\u0645", "Souris ou doigt : choisir vos \u00e9tages, puis l'\u00e9tage ennemi"),
        control2=("Press on a button and move the mouse a few pixels before you let go, then the menus answer; a dead-still click does nothing",
                  "اضغط على زر وحرّك الفأرة بضع بكسل قبل أن تترك فتستجيب القوائم؛ والنقرة الساكنة لا تفعل شيئًا",
                  "Appuyez sur un bouton et d\u00e9placez la souris de quelques pixels avant de rel\u00e2cher, les menus r\u00e9pondent ; un clic immobile ne fait rien"),
    ),
    "cerkio": dict(
        title="Cerkio",
        alt="cerkio",
        category=("Puzzle", "\u0623\u0644\u063a\u0627\u0632", "Puzzle"),
        crumb_href="../../category/puzzle/",
        embed="https://play.gamepix.com/cerkio/embed?sid=99N79",
        w=400, h=720,
        poster=(400, 720),
        fig=("Cerkio: a pale blue ball resting on a black ring at the bottom of a tall pink and purple screen, a second ring with a line through it in the middle, an open white ring near the top, and three small white lives marks in the bottom right corner",
             "Cerkio: كرة زرقاء باهتة على حلقة سوداء أسفل شاشة طويلة وردية بنفسجية، وحلقة ثانية يقطعها خط في الوسط، وحلقة بيضاء مفتوحة قرب الأعلى، وثلاث علامات حياة بيضاء صغيرة في أسفل اليمين",
             "Cerkio : une balle bleu p\u00e2le pos\u00e9e sur un anneau noir en bas d'un \u00e9cran haut rose et violet, un deuxi\u00e8me anneau barr\u00e9 au milieu, un anneau blanc ouvert pr\u00e8s du haut, et trois petites marques de vie blanches en bas \u00e0 droite"),
        genre_en="Puzzle",
        players=("Single player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "Un joueur"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0648\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Tap or click anywhere to launch the ball", "\u0627\u0644\u0645\u0633 \u0623\u0648 \u0627\u0646\u0642\u0631 \u0641\u064a \u0623\u064a \u0645\u0643\u0627\u0646 \u0644\u0625\u0637\u0644\u0627\u0642 \u0627\u0644\u0643\u0631\u0629", "Touchez ou cliquez n'importe o\u00f9 pour lancer la balle"),
        control2=("One tap, anywhere on the screen, at the moment the ball will meet the ring",
                  "\u0644\u0645\u0633\u0629 \u0648\u0627\u062d\u062f\u0629 \u0641\u064a \u0623\u064a \u0645\u0643\u0627\u0646 \u0645\u0646 \u0627\u0644\u0634\u0627\u0634\u0629\u060c \u0641\u064a \u0627\u0644\u0644\u062d\u0638\u0629 \u0627\u0644\u062a\u064a \u062a\u0644\u062a\u0642\u064a \u0641\u064a\u0647\u0627 \u0627\u0644\u0643\u0631\u0629 \u0628\u0627\u0644\u062d\u0644\u0642\u0629",
                  "Un appui, n'importe o\u00f9 sur l'\u00e9cran, au moment o\u00f9 la balle rencontrera l'anneau"),
    ),
    "snow-mo-cannon-shooting-game": dict(
        title="Snow Mo-Cannon Shooting Game",
        alt="snow mo-cannon shooting game",
        category=("Action", "\u0623\u0643\u0634\u0646", "Action"),
        crumb_href="../../category/action/",
        embed="https://play.gamepix.com/snow-mo-cannon-shooting-game/embed?sid=99N79",
        w=390, h=820,
        poster=(342, 720),
        fig=("Snow Mo-Cannon Shooting Game: a dark blue winter sky with snow falling over black pine trees, a row of nine snowmen in green knitted hats rising behind the trees, the home, banner and sound buttons along the top, a strip of five coloured balls on the left of the bottom edge and the red and gold cannon on the right",
             "Snow Mo-Cannon Shooting Game: سماء شتوية زرقاء داكنة والثلج يتساقط فوق أشجار صنوبر سوداء، وصف من تسعة رجال ثلج بقبعات صوف خضراء يظهرون بين الأشجار، وأزرار المنزل واللافتة والصوت في الأعلى، وشريط من خمس كرات ملونة على يسار الحافة السفلى والمدفع الأحمر المذهّب على اليمين",
             "Snow Mo-Cannon Shooting Game : un ciel d'hiver bleu foncé avec de la neige sur des sapins noirs, une rang\u00e9e de neuf bonhommes de neige en bonnets verts qui montent derri\u00e8re les arbres, les boutons maison, banni\u00e8re et son en haut, une bande de cinq boules color\u00e9es \u00e0 gauche du bas et le canon rouge et or \u00e0 droite"),
        genre_en="Action",
        players=("Single player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "Un joueur"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0648\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Drag to aim, release to fire; tap a ball to switch ammo", "\u0627\u0633\u062d\u0628 \u0644\u0644\u062a\u0635\u0648\u064a\u0628 \u0648\u0623\u0641\u0644\u062a \u0644\u062a\u0637\u0644\u0642\u061b \u0648\u0627\u0644\u0645\u0633 \u0643\u0631\u0629 \u0644\u062a\u063a\u064a\u064a\u0631 \u0627\u0644\u0630\u062e\u064a\u0631\u0629", "Glissez pour viser, rel\u00e2chez pour tirer ; touchez une boule pour changer de munition"),
        control2=("Drag further for a stronger shot, and tap one of the five coloured balls along the bottom to change what the cannon fires",
                  "كلما زاد السحب قويت الطلقة، والمس إحدى الكرات الملونة الخمس في الأسفل لتغيير ما يطلقه المدفع",
                  "Plus le glissement est long, plus le tir est puissant ; touchez l'une des cinq boules color\u00e9es du bas pour changer de munition"),
    ),
    "bouncing-egg": dict(
        title="Bouncing Egg",
        alt="bouncing egg",
        category=("Arcade", "\u0623\u0631\u0643\u064a\u062f", "Arcade"),
        crumb_href="../../category/arcade/",
        embed="https://play.gamepix.com/bouncing-egg/embed?sid=99N79",
        w=559, h=993,
        poster=(559, 993),
        fig=("Bouncing Egg: a huge black circle with two white eyes and a flat mouth filling the middle of a pink bubble backdrop, a small cream egg with a purple gem balanced on the top of the circle, the score 1 in blue at the bottom and two round buttons for sound and home in the bottom corners",
             "Bouncing Egg: دائرة سوداء ضخمة بعينين بيضتين وفم مسطّح تملأ وسط خلفية وردية من الفقاعات، وبيضة صغيرة بلون الكريم وعليها جوهرة بنفسجية متوازنة على أعلى الدائرة، والنتيجة 1 بالأزرق في الأسفل، وزرّان دائريان للصوت والمنزل في الزاويتين السفليتين",
             "Bouncing Egg : un immense cercle noir à deux yeux blancs et bouche plate au milieu d'un fond rose de bulles, un petit oeuf cr\u00e8me avec une gemme violette en \u00e9quilibre sur le haut du cercle, le score 1 en bleu en bas et deux boutons ronds pour le son et l'accueil dans les coins du bas"),
        genre_en="Arcade",
        players=("Single player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "Un joueur"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0648\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Tap or click anywhere", "\u0627\u0644\u0645\u0633 \u0623\u0648 \u0627\u0646\u0642\u0631 \u0641\u064a \u0623\u064a \u0645\u0643\u0627\u0646", "Tapez ou cliquez n'importe o\u00f9"),
        control2=("Every tap turns the platforms under the egg; the game is the rhythm of your taps, so start slow and find the beat",
                  "كل لمسة تدوّر المنصات تحت البيضة؛ واللعبة هي إيقاع لمساتك، فابدأ ببطء وابحث عن الإيقاع",
                  "Chaque tape fait tourner les plateformes sous l'oeuf ; le jeu est le rythme de vos tapes, alors commencez doucement"),
    ),
    "protect-my-dog": dict(
        title="Protect My Dog",
        alt="protect my dog",
        category=("Puzzle", "\u0623\u0644\u063a\u0627\u0632", "Puzzle"),
        crumb_href="../../category/puzzle/",
        embed="https://play.gamepix.com/protect-my-dog/embed?sid=99N79",
        w=1280, h=720,
        poster=(967, 720),
        fig=("Protect My Dog: a cream play field with LEVEL 1 and a ten-second timer bar above three stars, a yellow beehive hanging at the upper left with a bee dropping below it, a puppy's face in a small box near the bottom with a black line drawn across the box, the hint and back buttons top left, the refresh and clock buttons top right, and a green grass strip over brown soil along the bottom",
             "Protect My Dog: ملعب كريمي اللون وفيه LEVEL 1 وشريط مؤقّت عشر ثوانٍ فوق ثلاث نجوم، وخلية نحل صفراء معلّقة أعلى اليسار ونحلة تهبط تحتها، ووجه جرو في صندوق صغير قرب الأسفل وخلفه خط أسود مرسوم، وزرّا التلميح والرجوع أعلى اليسار، وزرّا التحديث والساعة أعلى اليمين، وشريط عشب أخضر فوق تراب بني في الأسفل",
             "Protect My Dog : une aire de jeu cr\u00e8me avec LEVEL 1 et une barre de chrono de dix secondes au-dessus de trois \u00e9toiles, une ruche jaune suspendue en haut \u00e0 gauche avec une abeille qui descend, un visage de chiot dans une petite bo\u00eete vers le bas avec un trait noir trac\u00e9 dessus, les boutons indice et retour en haut \u00e0 gauche, les boutons rafra\u00eechir et horloge en haut \u00e0 droite, et une bande d'herbe verte sur de la terre brune en bas"),
        genre_en="Puzzle",
        players=("Single player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "Un joueur"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0648\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse or finger: press, draw a line, release", "\u0641\u0623\u0631\u0629 \u0623\u0648 \u0625\u0635\u0628\u0639: \u0627\u0636\u063a\u0637 \u0648\u0627\u0631\u0633\u0645 \u062e\u0637\u064b\u0627 \u062b\u0645 \u0623\u0641\u0644\u062a", "Souris ou doigt : appuyer, tracer un trait, rel\u00e2cher"),
        control2=("Draw the barrier between the beehive and the dog; it holds a few seconds and then falls, so the line has to cover the angle the bees come from",
                  "ارسم الحاجز بين خلية النحل والكلب؛ يصمد ثوانٍ ثم يسقط، فالخط يجب أن يغطي الزاوية التي يأتي منها النحل",
                  "Tracez la barri\u00e8re entre la ruche et le chien ; elle tient quelques secondes puis tombe, donc le trait doit couvrir l'angle d'arriv\u00e9e des abeilles"),
    ),
    "big-donuts-mania": dict(
        title="Big Donuts Mania",
        alt="big donuts mania",
        category=("Puzzle", "\u0623\u0644\u063a\u0627\u0632", "Puzzle"),
        crumb_href="../../category/puzzle/",
        embed="https://play.gamepix.com/big-donuts-mania/embed?sid=99N79",
        w=390, h=780,
        poster=(359, 720),
        fig=("Big Donuts Mania: a full grid of pink, lime, chocolate and orange donuts on a blue checkered tray, the level number in a gold ring at the top left, three mission counters showing 2, 13 and 3 in the top bar, a pause button beside them, and a 01:54 timer under the bar",
             "Big Donuts Mania: شبكة كاملة من الدونات الوردية والليمونية والشوكولاتة والبرتقالية على صينية زرقاء مربّعة، ورقم المرحلة داخل حلقة ذهبية أعلى اليسار، وثلاثة عدّادات مهمات تعرض 2 و13 و3 في الشريط العلوي، وزر إيقاف مؤقت بجانبها، ومؤقّت 01:54 تحت الشريط",
             "Big Donuts Mania : une grille pleine de donuts roses, verts, chocolat et orange sur un plateau bleu \u00e0 damier, le num\u00e9ro de niveau dans un anneau dor\u00e9 en haut \u00e0 gauche, trois compteurs de mission affichant 2, 13 et 3 dans la barre du haut, un bouton pause \u00e0 c\u00f4t\u00e9 et un chrono 01:54 sous la barre"),
        genre_en="Puzzle",
        players=("Single player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "Un joueur"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0648\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Drag a donut onto its neighbour to swap", "\u0627\u0633\u062d\u0628 \u062f\u0648\u0646\u0627\u062a\u0629 \u0639\u0644\u0649 \u0627\u0644\u062a\u064a \u0628\u062c\u0627\u0646\u0628\u0647\u0627 \u0644\u0644\u062a\u0628\u062f\u064a\u0644", "Glissez un donut sur son voisin pour l'\u00e9changer"),
        control2=("A swap that lines up three or more of the same donut clears them and drops the matching counter in the top bar; a swap that matches nothing slides back",
                  "التبديل الذي يصطفّ ثلاث دوناتات متشابهة أو أكثر يزيلها وينقص العدّاد المقابل في الشريط العلوي؛ والتبديل الذي لا يطابق شيئًا يرجع مكانه",
                  "Un \u00e9change qui aligne trois donuts identiques ou plus les \u00e9limine et fait baisser le compteur correspondant ; un \u00e9change sans alignement revient en place"),
    ),
    "tiny-boxes": dict(
        title="Tiny Boxes",
        alt="tiny boxes",
        category=("Arcade", "\u0623\u0631\u0643\u064a\u062f", "Arcade"),
        crumb_href="../../category/arcade/",
        embed="https://play.gamepix.com/tiny-boxes/embed?sid=99N79",
        w=390, h=844,
        poster=(528, 720),
        fig=("Tiny Boxes: a pink top bar reading Level 2 with restart and pause buttons, a Moves counter showing 0/1 beneath it, three grinning green blocks stacked on a bright grass ledge, white cliffs on both sides with a flat turquoise sea between them, and a white pointing hand over the blocks",
             "Tiny Boxes: شريط علوي وردي مكتوب عليه Level 2 مع زرّي الإعادة والإيقاف المؤقت، وتحته عدّاد Moves يعرض 0/1، وثلاثة مكعبات خضراء مبتسمة مكدّسة على حافة عشبية مضيئة، وجروف بيضاء على الجانبين وبينها بحر فيروزي هادئ، ويد بيضاء تشير فوق المكعبات",
             "Tiny Boxes : une barre rose affichant Level 2 avec les boutons recommencer et pause, un compteur Moves \u00e0 0/1 en dessous, trois blocs verts souriants empil\u00e9s sur un rebord d'herbe clair, des falaises blanches de chaque c\u00f4t\u00e9 avec une mer turquoise plate entre elles, et une main blanche qui pointe au-dessus des blocs"),
        genre_en="Arcade",
        players=("Single player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "Un joueur"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0648\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Drag a block onto another", "\u0627\u0633\u062d\u0628 \u0645\u0643\u0639\u0628\u064b\u0627 \u0639\u0644\u0649 \u0622\u062e\u0631", "Glissez un bloc sur un autre"),
        control2=("Every level has a move allowance in the top bar, and some of the early ones give you a single move, so read the whole board before you drag",
                  "كل مرحلة لها رصيد حركات في الشريط العلوي، وبعض المراحل الأولى تعطيك حركة واحدة، فاقرأ اللوحة كلها قبل أن تسحب",
                  "Chaque niveau a un quota de coups dans la barre du haut, et certains premiers n'en donnent qu'un : lisez tout le plateau avant de glisser"),
    ),
    "jelly-mash": dict(
        title="Jelly Mash",
        alt="jelly mash",
        category=("Puzzle", "\u0623\u0644\u063a\u0627\u0632", "Puzzle"),
        crumb_href="../../category/puzzle/",
        embed="https://play.gamepix.com/jelly-mash/embed?sid=99N79",
        w=390, h=844,
        poster=(405, 720),
        fig=("Jelly Mash: a grey top bar with SCORE: 7, a goal counter reading 10, an 8x multiplier badge with a grinning jelly beside it, a music button at the left and a menu button at the right, and below them a board of grinning jellies in red, orange, purple, green and black on a blue frame over a rainbow, clouds and green hills",
             "Jelly Mash: شريط علوي رمادي مكتوب عليه SCORE: 7 وعدّاد هدف يعرض 10 وشارة مضاعف 8x وبجانبها قطعة هلام مبتسمة، وزر موسيقى على اليسار وزر قائمة على اليمين، وتحتها لوحة من الهلام المبتسم بالأحمر والبرتقالي والبنفسجي والأخضر والأسود داخل إطار أزرق فوق قوس قزح وسحاب وتلال خضراء",
             "Jelly Mash : une barre grise avec SCORE: 7, un compteur d'objectif \u00e0 10, un badge multiplicateur 8x et une gel\u00e9e souriante \u00e0 c\u00f4t\u00e9, un bouton musique \u00e0 gauche et un bouton menu \u00e0 droite, et sous eux un plateau de gel\u00e9es souriantes rouges, orange, violettes, vertes et noires dans un cadre bleu sur un arc-en-ciel, des nuages et des collines vertes"),
        genre_en="Puzzle",
        players=("Single player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "Un joueur"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0648\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Tap a connected group of the same colour", "\u0627\u0644\u0645\u0633 \u0645\u062c\u0645\u0648\u0639\u0629 \u0645\u062a\u0635\u0644\u0629 \u0645\u0646 \u0627\u0644\u0644\u0648\u0646 \u0646\u0641\u0633\u0647", "Tapez un groupe connect\u00e9 de la m\u00eame couleur"),
        control2=("One tap clears the whole group, the jellies above drop and the board refills from the top; bigger groups push the multiplier up",
                  "لمسة واحدة تزيل المجموعة كلها، والقطع فوقها تهبط وتمتلئ اللوحة من الأعلى؛ والمجموعات الأكبر ترفع المضاعف",
                  "Une tape vide tout le groupe, les gel\u00e9es au-dessus descendent et le plateau se remplit par le haut ; les gros groupes font monter le multiplicateur"),
    ),
    "fruitmaster": dict(
        title="FruitMaster",
        alt="fruitmaster",
        category=("Arcade", "\u0623\u0631\u0643\u064a\u062f", "Arcade"),
        crumb_href="../../category/arcade/",
        embed="https://play.gamepix.com/fruitmaster/embed?sid=99N79",
        w=390, h=844,
        poster=(405, 720),
        fig=("FruitMaster: six oranges hanging in the air over a deep teal kitchen, the score 13 and a LEVEL 1 bar with a coin count of 2 along the top, a chrome knife on the counter below, a blender filling with juice at the left of the bench and a glass of juice with coins beside it at the right",
             "FruitMaster: ست برتقالات معلّقة في الهواء فوق مطبخ أخضر مزرق غامق، والنتيجة 13 وشريط LEVEL 1 وعدد عملات 2 في الأعلى، وسكين لامعة على الطاولة تحتها، وخلاط يمتلئ بالعصير على يسار الطاولة وكأس عصير وبجانبه عملات على اليمين",
             "FruitMaster : six oranges suspendues au-dessus d'une cuisine bleu-vert profond, le score 13, une barre LEVEL 1 et 2 pi\u00e8ces en haut, un couteau chrom\u00e9 sur le plan de travail en dessous, un blender qui se remplit de jus \u00e0 gauche et un verre de jus avec des pi\u00e8ces \u00e0 droite"),
        genre_en="Arcade",
        players=("Single player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "Un joueur"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0648\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Swipe or drag across the fruit", "\u0627\u0633\u062d\u0628 \u0639\u0628\u0631 \u0627\u0644\u0641\u0627\u0643\u0647\u0629", "Glissez \u00e0 travers les fruits"),
        control2=("The knife follows your swipe; there is nothing to press and no keyboard, and the blender and level bar fill as you cut",
                  "السكين تتبع سحبك؛ لا شيء تضغطه ولا لوحة مفاتيح، والخلاط وشريط المرحلة يمتلئان كلما قطعت",
                  "Le couteau suit votre geste ; rien \u00e0 presser et pas de clavier, et le blender comme la barre de niveau se remplissent \u00e0 mesure"),
    ),
    "war-of-tanks-3d": dict(
        title="War of Tanks 3D",
        alt="war of tanks 3d",
        category=("Shooting", "\u0625\u0637\u0644\u0627\u0642 \u0627\u0644\u0646\u0627\u0631", "Tir"),
        crumb_href="../../category/shooting/",
        embed="https://play.gamepix.com/war-of-tanks-3d/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("War of Tanks 3D: the hull and turret of your own tank in the foreground on a wide green field, an olive Sherman with a white star beside it, an enemy tank working through the treeline in the distance, a crosshair with a range ring at the right, a star counter at 0 top left and a health figure of 100 with one shell left top right",
             "War of Tanks 3D: هيكل دبابتك وبرجها في المقدمة على ساحة خضراء واسعة، وبجانبها دبابة شيرمان زيتية عليها نجمة بيضاء، ودبابة معادية تتقدّم بين الأشجار في البعيد، ومؤشر تصويب بحلقة مدى على اليمين، وعداد نجوم عند 0 أعلى اليسار ورقم صحة 100 وقذيفة واحدة أعلى اليمين",
             "War of Tanks 3D : la caisse et la tourelle de votre char au premier plan sur un large champ vert, un Sherman olive marqu\u00e9 d'une \u00e9toile blanche \u00e0 c\u00f4t\u00e9, un char ennemi qui avance dans la ligne d'arbres au loin, un r\u00e9ticule avec anneau de port\u00e9e \u00e0 droite, un compteur d'\u00e9toiles \u00e0 0 en haut \u00e0 gauche et 100 de vie avec une munition en haut \u00e0 droite"),
        genre_en="Shooting",
        players=("Single player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "Un joueur"),
        platform=("Browser \u2013 desktop with a keyboard", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u062d\u0627\u0633\u0648\u0628 \u0628\u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d", "Navigateur \u2013 ordinateur avec clavier"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("W, A, S, D to drive, arrows to aim, Space to fire", "W \u0648A \u0648S \u0648D \u0644\u0644\u0642\u064a\u0627\u062f\u0629\u060c \u0648\u0627\u0644\u0623\u0633\u0647\u0645 \u0644\u0644\u062a\u0635\u0648\u064a\u0628\u060c \u0648\u0627\u0644\u0645\u0633\u0627\u0641\u0629 \u0644\u0644\u0625\u0637\u0644\u0627\u0642", "W, A, S, D pour conduire, les fl\u00e8ches pour viser, Espace pour tirer"),
        control2=("The hull and the turret turn separately; E zooms and Q switches weapon",
                  "\u0627\u0644\u0647\u064a\u0643\u0644 \u0648\u0627\u0644\u0628\u0631\u062c \u064a\u062f\u0648\u0631\u0627\u0646 \u0643\u0644\u0651 \u0639\u0644\u0649 \u062d\u062f\u0629\u061b \u0648E \u0644\u0644\u062a\u0642\u0631\u064a\u0628 \u0648Q \u0644\u062a\u063a\u064a\u064a\u0631 \u0627\u0644\u0633\u0644\u0627\u062d",
                  "La caisse et la tourelle tournent s\u00e9par\u00e9ment ; E zoome et Q change d'arme"),
    ),
    "pull-the-thread-puzzle": dict(
        title="Pull the Thread Puzzle",
        alt="pull the thread puzzle",
        category=("Puzzle", "\u0623\u0644\u063a\u0627\u0632", "Casse-t\u00eate"),
        crumb_href="../../category/puzzle/",
        embed="https://play.gamepix.com/pull-the-thread-puzzle/embed?sid=99N79",
        w=390, h=844,
        poster=(405, 558),
        fig=("Pull the Thread Puzzle: a pink and white striped thread hanging from the progress bar at the top of a near-black board, curving down to a white spool ring at the bottom, with a ring node marked by a cross sitting right beside the spool and a red SKIP LEVEL chip under the bar",
             "Pull the Thread Puzzle: خيط مخطط بالوردي والأبيض يتدلّى من شريط التقدّم أعلى لوح شبه أسود، وينحني إلى حلقة بكرة بيضاء في الأسفل، وبجانب البكرة عقدة حلقية عليها علامة، وتحت الشريط شارة SKIP LEVEL حمراء",
             "Pull the Thread Puzzle : un fil ray\u00e9 rose et blanc pendant de la barre de progression en haut d'un plateau presque noir, qui descend en courbe vers une bobine annulaire blanche, un noeud marqu\u00e9 d'une croix juste \u00e0 c\u00f4t\u00e9 de la bobine et une pastille rouge SKIP LEVEL sous la barre"),
        genre_en="Puzzle",
        players=("Single player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "Un joueur"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0648\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Drag the spool", "\u0627\u0633\u062d\u0628 \u0627\u0644\u0628\u0643\u0631\u0629", "Faites glisser la bobine"),
        control2=("The thread follows your finger in real time; wind it onto a node to clear it, touch or drag only, no keyboard",
                  "\u0627\u0644\u062e\u064a\u0637 \u064a\u062a\u0628\u0639 \u0625\u0635\u0628\u0639\u0643 \u0641\u064a \u0627\u0644\u0648\u0642\u062a \u0646\u0641\u0633\u0647\u061b \u0644\u064f\u0641\u0647 \u0639\u0644\u0649 \u0639\u0642\u062f\u0629 \u0644\u062a\u064f\u0632\u064a\u0644\u0647\u0627\u060c \u0644\u0645\u0633 \u0623\u0648 \u0633\u062d\u0628 \u0641\u0642\u0637 \u0628\u0644\u0627 \u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d",
                  "Le fil suit votre doigt en temps r\u00e9el ; enroulez-le sur un noeud pour l'effacer, toucher ou glisser uniquement, sans clavier"),
    ),
    "mini-springs": dict(
        title="Mini Springs",
        alt="mini springs",
        category=("Arcade", "\u0623\u0631\u0643\u064a\u062f", "Arcade"),
        crumb_href="../../category/arcade/",
        embed="https://play.gamepix.com/mini-springs/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Mini Springs: the SELECT STAGE screen over a pixel sky of blue bands and pale clouds, stage 1 picked out in red with the rest greyed out, a page arrow and a BACK button along the bottom, and the sound and language chips in the top left corner",
             "Mini Springs: \u0634\u0627\u0634\u0629 SELECT STAGE \u0641\u0648\u0642 \u0633\u0645\u0627\u0621 \u0628\u0643\u0633\u0644\u064a\u0629 \u0628\u0634\u0631\u0627\u0626\u0637 \u0632\u0631\u0642\u0627\u0621 \u0648\u0633\u062d\u0628 \u0641\u0627\u062a\u062d\u0629\u060c \u0648\u0627\u0644\u0645\u0631\u062d\u0644\u0629 1 \u0645\u062d\u062f\u062f\u0629 \u0628\u0627\u0644\u0623\u062d\u0645\u0631 \u0648\u0627\u0644\u0628\u0627\u0642\u064a \u0631\u0645\u0627\u062f\u064a\u060c \u0648\u0633\u0647\u0645 \u062a\u0646\u0642\u0644 \u0648\u0632\u0631 BACK \u0641\u064a \u0627\u0644\u0623\u0633\u0641\u0644\u060c \u0648\u0634\u0627\u0631\u062a\u0627 \u0627\u0644\u0635\u0648\u062a \u0648\u0627\u0644\u0644\u063a\u0629 \u0641\u064a \u0623\u0639\u0644\u0649 \u0627\u0644\u064a\u0633\u0627\u0631",
             "Mini Springs : l'\u00e9cran SELECT STAGE sur un ciel en pixels de bandes bleues et de nuages p\u00e2les, le stage 1 en rouge et les autres gris\u00e9s, une fl\u00e8che de page et un bouton BACK en bas, les pastilles son et langue en haut \u00e0 gauche"),
        genre_en="Arcade",
        players=("Single player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "Un joueur"),
        platform=("Browser \u2013 desktop with a keyboard", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u062d\u0627\u0633\u0648\u0628 \u0628\u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d", "Navigateur \u2013 ordinateur avec clavier"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("A and D or the left and right arrow keys", "A \u0648D \u0623\u0648 \u0627\u0644\u0633\u0647\u0645\u0627\u0646 \u0627\u0644\u0623\u064a\u0645\u0646 \u0648\u0627\u0644\u0623\u064a\u0633\u0631", "A et D ou les fl\u00e8ches gauche et droite"),
        control2=("The springs do the bouncing and there is no jump key",
                  "\u0627\u0644\u0646\u0648\u0627\u0628\u0636 \u0647\u064a \u0627\u0644\u062a\u064a \u062a\u0642\u0641\u0632 \u0648\u0644\u0627 \u0645\u0641\u062a\u0627\u062d \u0642\u0641\u0632",
                  "Les ressorts font rebondir et il n'y a pas de touche de saut"),
    ),
    "stickman-simulator-final-battle": dict(
        title="Stickman Simulator Final Battle",
        alt="stickman simulator final battle",
        category=("Strategy", "استراتيجية", "Stratégie"),
        crumb_href="../../category/strategy/",
        embed="https://play.gamepix.com/stickman-simulator-final-battle/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Stickman Simulator Final Battle: the Level 1 deployment board, a grid of turquoise tiles on a bright green field, a rifle stickman unit card showing 35 in the corner, a coin counter at 243 and a green Play button on the right",
             "Stickman Simulator Final Battle: لوحة نشر وحدات المرحلة الأولى، شبكة مربعات فيروزية على حقل أخضر زاهٍ، وبطاقة وحدة رجل عصا ببندقية تحمل 35 في الزاوية، وعدّاد عملات عند 243 وزر Play أخضر على اليمين",
             "Stickman Simulator Final Battle : le plateau de déploiement du niveau 1, une grille de cases turquoise sur un champ vert vif, une carte d'unité bonhomme au fusil affichant 35 dans le coin, un compteur de pièces à 243 et un bouton Play vert à droite"),
        genre_en="Strategy",
        players=("Not listed by the publisher", "غير مذكور من الناشر", "Non précisé par l'éditeur"),
        platform=("Browser – phone, tablet or computer", "المتصفّح – هاتف أو جهاز لوحي أو حاسوب", "Navigateur – téléphone, tablette ou ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Click or tap the board, then press Play", "انقر أو المس الساحة ثم اضغط Play", "Cliquez ou touchez le terrain, puis appuyez sur Play"),
        control2=("Each unit you place spends coins from the counter in the corner",
                  "كل وحدة تنزلها تخصم عملات من العدّاد في الزاوية",
                  "Chaque unité posée dépense des pièces du compteur dans le coin"),
    ),
    "parmesan-partisan": dict(
        title="Parmesan Partisan",
        alt="parmesan partisan",
        category=("Arcade", "أركيد", "Arcade"),
        crumb_href="../../category/arcade/",
        embed="https://play.gamepix.com/parmesan-partisan/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Parmesan Partisan: a robed partisan in red and yellow holding a staff in a stone arena, two white mice with swords closing in, and a row of counters along the top with lives, coins, a pause button and three item buttons",
             "Parmesan Partisan: مقاتل برداء أحمر وأصفر يحمل عصا في حلبة حجرية، وفأران أبيضان بسيفين يقتربان منه، وصفّ من العدّادات في الأعلى للأرواح والعملات وزر الإيقاف وثلاثة أزرار أدوات",
             "Parmesan Partisan : un partisan en cape rouge et jaune tenant un bâton dans une arène de pierre, deux souris blanches armées d'épées qui se rapprochent, et une rangée de compteurs en haut avec vies, pièces, bouton pause et trois boutons d'objets"),
        genre_en="Arcade",
        players=("Not listed by the publisher", "غير مذكور من الناشر", "Non précisé par l'éditeur"),
        platform=("Browser", "المتصفّح", "Navigateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
    ),
    "boost-balloon": dict(
        title="Boost Balloon",
        alt="boost balloon",
        category=("Arcade", "أركيد", "Arcade"),
        crumb_href="../../category/arcade/",
        embed="https://play.gamepix.com/boost-balloon/embed?sid=99N79",
        w=1280, h=720,
        poster=(1172, 931),
        fig=("Boost Balloon: a red and orange hot-air balloon rising through a bright sky of soft clouds, purple birds and a white passenger plane above it, a coin in the air, and a row of counters along the top for score, level, coins, health and pause",
             "Boost Balloon: منطاد أحمر برتقالي يرتفع في سماء مشرقة بسحاب ناعم، وفوقه طيور بنفسجية وطائرة ركاب بيضاء، وعملة في الهواء، وصفّ عدّادات في الأعلى للنقاط والمرحلة والعملات والصحة والإيقاف",
             "Boost Balloon : une montgolfière rouge et orange qui monte dans un ciel lumineux aux nuages doux, des oiseaux violets et un avion de ligne blanc au-dessus, une pièce en l'air, et une rangée de compteurs en haut pour le score, le niveau, les pièces, la vie et la pause"),
        genre_en="Arcade",
        players=("Not listed by the publisher", "غير مذكور من الناشر", "Non précisé par l'éditeur"),
        platform=("Browser – desktop with a keyboard", "المتصفّح – حاسوب بلوحة مفاتيح", "Navigateur – ordinateur avec clavier"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Hold Space to boost", "استمر بالضغط على المسافة للاندفاع", "Maintenez Espace pour accélérer"),
        control2=("Avoid birds and planes", "تجنّب الطيور والطائرات", "Évitez les oiseaux et les avions"),
    ),
    "strike-galaxy-attack": dict(
        title="Strike Galaxy Attack",
        alt="strike galaxy attack",
        category=("Arcade", "أركيد", "Arcade"),
        crumb_href="../../category/arcade/",
        embed="https://play.gamepix.com/strike-galaxy-attack/embed?sid=99N79",
        w=1280, h=720,
        poster=(658, 993),
        fig=("Strike Galaxy Attack: a small fighter at the bottom of a tall nebula sky firing yellow bolts upward, a WAVE 1/3 counter across the middle, a pause button in the top corner and the coin, score, level and power counters along the bottom",
             "Strike Galaxy Attack: مقاتلة صغيرة في أسفل سماء سديمية طويلة تطلق طلقات صفراء إلى أعلى، وعدّاد WAVE 1/3 في الوسط، وزر إيقاف في الزاوية العليا، وعدّادات العملات والنقاط والمستوى والقوة في الأسفل",
             "Strike Galaxy Attack : un petit chasseur en bas d'un ciel de nébuleuse haut, tirant des éclairs jaunes vers le haut, un compteur WAVE 1/3 au milieu, un bouton pause dans le coin et les compteurs de pièces, score, niveau et puissance en bas"),
        genre_en="Arcade",
        players=("Not listed by the publisher", "غير مذكور من الناشر", "Non précisé par l'éditeur"),
        platform=("Browser", "المتصفّح", "Navigateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
    ),
    "injection-invasion": dict(
        title="Injection Invasion",
        alt="injection invasion",
        category=("Arcade", "أركيد", "Arcade"),
        crumb_href="../../category/arcade/",
        embed="https://play.gamepix.com/injection-invasion/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Injection Invasion: a small blue-haired hero in a dark jacket on a green field outside a hospital, grass-topped platforms floating in the air, a giant syringe flying overhead, the score at the top and three arrow buttons along the bottom",
             "Injection Invasion: بطل صغير بشعر أزرق وسترة داكنة في حقل أخضر أمام مستشفى، ومنصات عشبية تطفو في الهواء، ومحقنة ضخمة تعبر فوقه، والنقاط في الأعلى وثلاثة أزرار أسهم في الأسفل",
             "Injection Invasion : un petit héros aux cheveux bleus en veste sombre dans un champ vert devant un hôpital, des plateformes herbeuses flottant en l'air, une seringue géante qui passe au-dessus, le score en haut et trois boutons fléchés en bas"),
        genre_en="Arcade",
        players=("Not listed by the publisher", "غير مذكور من الناشر", "Non précisé par l'éditeur"),
        platform=("Browser – phone, tablet or computer", "المتصفّح – هاتف أو جهاز لوحي أو حاسوب", "Navigateur – téléphone, tablette ou ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Left, right and up arrow buttons", "أزرار أسهم: يسار ويمين وأعلى", "Boutons fléchés gauche, droite et haut"),
        control2=("Run with the side arrows and hop with the up arrow", "اجرِ بالسهمين الجانبيين واقفز بالسهم الأعلى", "Courez avec les flèches latérales et sautez avec la flèche du haut"),
    ),
    "dodge-the-bull": dict(
        title="Dodge the Bull",
        alt="dodge the bull",
        category=("Arcade", "أركيد", "Arcade"),
        crumb_href="../../category/arcade/",
        embed="https://play.gamepix.com/dodge-the-bull/embed?sid=99N79",
        w=1280, h=720,
        poster=(956, 652),
        fig=("Dodge the Bull: a bull ring seen from above with sand in the middle and a wall of painted barrels around it, a tiny blue clown on the sand, an angry bull charging at him along a dashed line, and the score, hearts and pause button along the top",
             "Dodge the Bull: حلبة ثيران من الأعلى، رمل في الوسط وجدار من البراميل الملوّنة حولها، ومهرّج أزرق صغير على الرمل، وثور غاضب يندفع نحوه على خط متقطّع، والنقاط والقلوب وزر الإيقاف في الأعلى",
             "Dodge the Bull : une arène de taureaux vue d'en haut, du sable au centre et un mur de barils peints autour, un minuscule clown bleu sur le sable, un taureau furieux qui charge sur lui le long d'une ligne pointillée, et le score, les cœurs et le bouton pause en haut"),
        genre_en="Arcade",
        players=("Not listed by the publisher", "غير مذكور من الناشر", "Non précisé par l'éditeur"),
        platform=("Browser – desktop and mobile", "المتصفّح – حاسوب وهاتف", "Navigateur – ordinateur et mobile"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Arrow keys move one step; P pauses and M mutes", "الأسهم تحرّك خطوة واحدة؛ وP للإيقاف وM لكتم الصوت", "Les flèches déplacent d'un pas ; P met en pause et M coupe le son"),
        control2=("On a phone, tap inside the ring and the clown steps toward that spot", "على الموبايل، دوس جوه الحلقة والكلاون يخطو ناحية المكان ده", "Sur un téléphone, touchez dans le cercle et le clown avance vers ce point"),
    ),
    "geom-etrys": dict(
        title="Geom-etrys",
        alt="geom-etrys",
        category=("Puzzle & Brain", "\u0623\u0644\u063a\u0627\u0632 \u0648\u0630\u0643\u0627\u0621", "R\u00e9flexion"),
        crumb_href="../../category/puzzle/",
        embed="https://play.gamepix.com/geom-etrys/embed?sid=99N79",
        w=559, h=993,
        poster=(559, 993),
        fig=("Geom-etrys: a ruled notepad page with a red board beside it and a green-outlined pair of tiles on the lines, a grid of square tiles with cartoon faces underneath, a score line below the grid and big round arrow buttons along the bottom of the screen",
             "Geom-etrys: صفحة دفتر مسطّرة وبجانبها لوحة حمراء وزوج من المربّعات محاط بإطار أخضر على السطور، وشبكة من المربّعات المربّعة عليها وجوه كرتونية في الأسفل، وسطر نقاط تحت الشبكة وأزرار أسهم دائرية كبيرة أسفل الشاشة",
             "Geom-etrys : une page de carnet lignée avec une planche rouge à côté et une paire de tuiles entourée de vert sur les lignes, une grille de tuiles carrées à visages de dessin animé en dessous, une ligne de score sous la grille et de gros boutons fléchés ronds en bas de l'écran"),
        genre_en="Puzzle",
        players=("Not listed by the publisher", "غير مذكور من الناشر", "Non précisé par l'éditeur"),
        platform=("Browser – phone, tablet or computer", "المتصفّح – هاتف أو جهاز لوحي أو حاسوب", "Navigateur – téléphone, tablette ou ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
    ),
    "evil-invader": dict(
        title="Evil Invader",
        alt="evil invader",
        category=("Arcade", "أركيد", "Arcade"),
        crumb_href="../../category/arcade/",
        embed="https://play.gamepix.com/evil-invader/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Evil Invader: a soldier in green camouflage lying in a sandy jungle clearing with a pistol pointed to the right, two grey clawed creatures crawling toward him, three red hearts and a stone counter reading 7 along the top, a menu button and a sound button in the top corners and palm leaves across the bottom",
             "Evil Invader: جندي بزي تمويه أخضر مستلقٍ في فسحة رملية في الأدغال ومسدّسه موجّه إلى اليمين، ومخلوقان رماديان بمخالب يزحفان نحوه، وثلاثة قلوب حمراء وعدّاد حجري يقرأ 7 في الأعلى، وزر قائمة وزر صوت في الزاويتين العلويتين وأوراق نخل في الأسفل",
             "Evil Invader : un soldat en camouflage vert allongé dans une clairière sableuse de jungle, pistolet pointé vers la droite, deux créatures grises à griffes qui rampent vers lui, trois cœurs rouges et un compteur de pierre affichant 7 en haut, un bouton menu et un bouton son dans les coins supérieurs et des feuilles de palmier en bas"),
        genre_en="Arcade",
        players=("Not listed by the publisher", "غير مذكور من الناشر", "Non précisé par l'éditeur"),
        platform=("Browser – computer", "المتصفّح – حاسوب", "Navigateur – ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Keyboard and mouse", "لوحة مفاتيح وفأرة", "Clavier et souris"),
        control2=("Arrow keys move and the mouse aims and fires", "الأسهم للحركة والفأرة للتصويب والإطلاق", "Les flèches déplacent, la souris vise et tire"),
    ),
    "chasinghunters": dict(
        title="ChasingHunters",
        alt="chasing hunters",
        category=("Arcade", "أركيد", "Arcade"),
        crumb_href="../../category/arcade/",
        embed="https://play.gamepix.com/chasinghunters/embed?sid=99N79",
        w=559, h=993,
        poster=(559, 993),
        fig=("ChasingHunters: a low-poly western town square in desert sand with a water tower, a windmill, cactus and wooden crates, a bounty hunter in a wide brown hat with a rifle in the foreground, an outlaw standing in the open further off, two portraits and a target counter along the top, a carrot counter on the right and a round aim button at the bottom of the screen",
             "ChasingHunters: ساحة بلدة غربية بأشكال بسيطة على رمل الصحراء، فيها برج ماء وطاحونة وصبّار وصناديق خشبية، وصائد مكافآت بقبعة بنّية عريضة وبندقية في المقدمة، وخارج عن القانون يقف في العراء بعيداً، وصورتان وعدّاد أهداف في الأعلى، وعدّاد جزرة على اليمين، وزر تصويب دائري أسفل الشاشة",
             "ChasingHunters : une place de ville western en low-poly sur du sable désertique, avec un château d'eau, un moulin, des cactus et des caisses en bois, un chasseur de primes au grand chapeau marron avec un fusil au premier plan, un hors-la-loi debout à découvert plus loin, deux portraits et un compteur de cibles en haut, un compteur de carottes à droite et un bouton de visée rond en bas de l'écran"),
        genre_en="Arcade",
        players=("Not listed by the publisher", "غير مذكور من الناشر", "Non précisé par l'éditeur"),
        platform=("Browser – phone, tablet or computer", "المتصفّح – هاتف أو جهاز لوحي أو حاسوب", "Navigateur – téléphone, tablette ou ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Aim button", "زر التصويب", "Bouton de visée"),
        control2=("The game asks you to press the aim button at the bottom of the screen", "اللعبة تطلب الضغط على زر التصويب أسفل الشاشة", "Le jeu demande d'appuyer sur le bouton de visée en bas de l'écran"),
    ),
    "galactic-pixel-storm": dict(
        title="Galactic Pixel Storm",
        alt="galactic pixel storm",
        category=("Arcade", "أركيد", "Arcade"),
        crumb_href="../../category/arcade/",
        embed="https://play.gamepix.com/galactic-pixel-storm/embed?sid=99N79",
        w=1920, h=993,
        poster=(1920, 993),
        fig=("Galactic Pixel Storm: a starfield with a large blocky pixel character floating in the middle and a trail of red and black pixels falling from it, a Level 1 panel, a Next level 4% bar and a pause button along the top, Time 10 and three yellow stars beneath them, and a small blue spaceship at the bottom beside a Fuel 50% bar and a rocket button",
             "Galactic Pixel Storm: حقل نجوم تطفو في وسطه شخصية كبيرة من البكسلات ويتساقط منها أثر من بكسلات حمراء وسوداء، وفي الأعلى لوحة Level 1 وشريط Next level 4% وزر إيقاف، وتحتها Time 10 وثلاث نجوم صفراء، وفي الأسفل سفينة زرقاء صغيرة بجانب شريط Fuel 50% وزر صاروخ",
             "Galactic Pixel Storm : un champ d'étoiles avec un grand personnage en pixels au milieu et une traînée de pixels rouges et noirs qui en tombe, un panneau Level 1, une barre Next level 4% et un bouton pause en haut, Time 10 et trois étoiles jaunes en dessous, et un petit vaisseau bleu en bas à côté d'une barre Fuel 50% et d'un bouton fusée"),
        genre_en="Arcade",
        players=("Not listed by the publisher", "غير مذكور من الناشر", "Non précisé par l'éditeur"),
        platform=("Browser – phone, tablet or computer", "المتصفّح – هاتف أو جهاز لوحي أو حاسوب", "Navigateur – téléphone, tablette ou ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
    ),
    "guilty-sniper": dict(
        title="Guilty Sniper",
        alt="guilty sniper",
        category=("Arcade", "أركيد", "Arcade"),
        crumb_href="../../category/arcade/",
        embed="https://play.gamepix.com/guilty-sniper/embed?sid=99N79",
        w=559, h=993,
        poster=(559, 993),
        fig=("Guilty Sniper: a black-and-white pixel crowd of small skull characters in hats standing on a white field, one of them under a crosshair, a TARGET box in the bottom corner showing the face to look for with an x2 under it, a SCORE 0 line and a long bar beside it, a row of small ammo boxes beneath, a sound button top left and a round KILL button top right",
             "Guilty Sniper: حشد بكسلي أبيض وأسود من شخصيات جمجمة صغيرة بقبعات على أرضية بيضاء، وإحداها تحت علامة تصويب، وفي الزاوية السفلية مربّع TARGET يعرض الوجه المطلوب وتحته x2، وسطر SCORE 0 وبجانبه شريط طويل، وتحته صف من مربّعات الذخيرة، وزر صوت أعلى اليسار وزر KILL دائري أعلى اليمين",
             "Guilty Sniper : une foule en pixels noir et blanc de petits personnages crânes coiffés de chapeaux sur un fond blanc, l'un d'eux sous un réticule, un encadré TARGET dans le coin bas qui montre le visage à chercher avec un x2 en dessous, une ligne SCORE 0 et une longue barre à côté, une rangée de petites caisses de munitions en dessous, un bouton son en haut à gauche et un bouton KILL rond en haut à droite"),
        genre_en="Arcade",
        players=("Not listed by the publisher", "غير مذكور من الناشر", "Non précisé par l'éditeur"),
        platform=("Browser – phone, tablet or computer", "المتصفّح – هاتف أو جهاز لوحي أو حاسوب", "Navigateur – téléphone, tablette ou ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
    ),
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
    "mahjong-master-2": dict(
        title="Mahjong Master 2",
        alt="mahjong master 2",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        embed="https://play.gamepix.com/mahjong-master-2/embed?sid=99N79",
        w=390, h=844,
        poster=(292, 632),
        fig=("Mahjong Master 2, level one: nine mahjong tiles laid out in three rows on a green felt table, bamboo and circle suits with a red eight-character tile among them, a three-star level bar at the top with two stars filled, a pause button bottom left, and a shuffle counter reading 5x beside its button",
             "ماهجونغ ماستر 2، المرحلة الأولى: تسع قطع ماهجونغ في ثلاثة صفوف على طاولة جوخ خضراء، من أطقم الخيزران والدوائر وبينها قطعة حمراء بالرقم ثمانية، وشريط ثلاث نجوم في الأعلى نجمتان منه مملوءتان، وزر إيقاف مؤقت أسفل اليسار، وعدّاد خلط يقرأ 5x إلى جانب زرّه",
             "Mahjong Master 2, niveau un : neuf tuiles de mah-jong en trois rangées sur une table de feutre verte, séries bambou et cercles avec une tuile rouge à huit caractères, une barre de trois étoiles en haut dont deux sont remplies, un bouton pause en bas à gauche et un compteur de mélange affichant 5x"),
        genre_en="Puzzle & Brain",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Tap or click", "المس أو اضغط", "Touchez ou cliquez"),
        control2=("Tap a tile, then tap its matching pair to clear them", "المس قطعة ثم المس القطعة المطابقة لها لإزالتهما", "Touchez une tuile puis sa paire pour les retirer"),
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
        w=559, h=993,
        poster=(559, 993),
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
        w=559, h=993,
        poster=(559, 993),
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
        w=559, h=993,
        poster=(559, 993),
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
        w=559, h=993,
        poster=(559, 993),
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
        w=559, h=993,
        poster=(559, 993),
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
        w=559, h=993,
        poster=(559, 993),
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
        w=559, h=993,
        poster=(559, 993),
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
        w=559, h=993,
        poster=(559, 993),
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
        w=559, h=993,
        poster=(559, 993),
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
        w=559, h=993,
        poster=(559, 993),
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
        w=559, h=993,
        poster=(559, 993),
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
        w=559, h=993,
        poster=(559, 993),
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
        w=559, h=993,
        poster=(559, 993),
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
        w=559, h=993,
        poster=(559, 993),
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
        w=559, h=993,
        poster=(559, 993),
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
        w=559, h=993,
        poster=(559, 993),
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
        w=559, h=993,
        poster=(559, 993),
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
    "war-the-knights": dict(
        title="War the Knights",
        alt="war the knights",
        category=("Arcade", "أركيد", "Arcade"),
        embed="https://play.gamepix.com/war-the-knights/embed?sid=99N79",
        w=800, h=600,
        poster=(780, 519),
        fig=('War the Knights: a green island seen from over the water, a fort on the hill with two columns of grey smoke rising from it, the words Two Mountains in pale letters across the middle of the sky, two tanks on the slopes and a sandy beach running down to the sea',
             'War the Knights: جزيرة خضراء تُرى من فوق الماء، وحصن على التلّة يتصاعد منه عمودا دخان رماديان، وكلمتا Two Mountains بحروف باهتة في وسط السماء، ودبّابتان على المنحدرات، وشاطئ رملي ينزل إلى البحر',
             "War the Knights : une île verte vue depuis l'eau, un fort sur la colline d'où montent deux colonnes de fumée grise, les mots Two Mountains en lettres pâles au milieu du ciel, deux chars sur les pentes et une plage de sable qui descend vers la mer"),
        genre_en="Arcade",
        players=("Not listed by the publisher", "غير مذكور عند الناشر", "Non indiqué par l'éditeur"),
        platform=("Browser – desktop", "المتصفّح – حاسب", "Navigateur – ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse", "فأرة", "Souris"),
        control2=("Click the game's own buttons and panels", "اضغط أزرار اللعبة ولوحاتها", "Cliquez sur les boutons et panneaux du jeu"),
    ),
    "turbo-dismounting": dict(
        title="Turbo Crash Test",
        alt="turbo crash test",
        category=("Arcade", "أركيد", "Arcade"),
        embed="https://play.gamepix.com/turbo-dismounting/embed?sid=99N79",
        w=480, h=320,
        poster=(780, 519),
        fig=("Turbo Crash Test: the game's title screen, TURBO DISMOUNTING in thin dark capitals across the top, a dark Play button on the left with the word Play in green, a black silhouette of a rider thrown clear of a motorcycle on the right, a sound button in the bottom right corner and Version: 1.0.1 in the bottom left",
             'Turbo Crash Test: شاشة عنوان اللعبة، وعبارة TURBO DISMOUNTING بحروف رفيعة داكنة في الأعلى، وزر Play داكن على اليسار بكلمة Play باللون الأخضر، وظلّ أسود لراكب يطير من فوق درّاجة نارية على اليمين، وزر صوت في الركن الأسفل الأيمن وعبارة Version: 1.0.1 في الأسفل يسارًا',
             "Turbo Crash Test : l'écran titre du jeu, TURBO DISMOUNTING en fines capitales sombres en haut, un bouton Play sombre à gauche avec le mot Play en vert, la silhouette noire d'un pilote éjecté de sa moto à droite, un bouton son dans le coin inférieur droit et Version: 1.0.1 en bas à gauche"),
        genre_en="Arcade",
        players=("Not listed by the publisher", "غير مذكور عند الناشر", "Non indiqué par l'éditeur"),
        platform=("Browser – desktop", "المتصفّح – حاسب", "Navigateur – ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse", "فأرة", "Souris"),
        control2=("Press Play to start a run", "اضغط Play لتبدأ الجولة", "Appuyez sur Play pour commencer"),
    ),
    "flip-trickster-parkour-simulator": dict(
        title="Flip Trickster - Parkour Simulator",
        alt="flip trickster - parkour simulator",
        category=("Arcade", "أركيد", "Arcade"),
        embed="https://play.gamepix.com/flip-trickster-parkour-simulator/embed?sid=99N79",
        w=480, h=320,
        poster=(780, 519),
        fig=('Flip Trickster: a figure in a blue top and dark shorts mid-flip with both arms up above a wooden ramp on a green hillside, the words FLIP TRICKSTER in large white letters on the right with PLAY under them, and small pine trees scattered over the slopes',
             'Flip Trickster: شخص بملابس زرقاء وبنطال داكن في منتصف شقلبة وذراعاه مرفوعتان فوق منحدر خشبي على تلّة خضراء، وكلمتا FLIP TRICKSTER بحروف بيضاء كبيرة على اليمين وتحتهما PLAY، وأشجار صنوبر صغيرة متناثرة على المنحدرات',
             "Flip Trickster : un personnage en haut bleu et short sombre en plein salto, les bras levés, au-dessus d'une rampe en bois sur une colline verte, les mots FLIP TRICKSTER en grandes lettres blanches à droite avec PLAY en dessous, et de petits sapins dispersés sur les pentes"),
        genre_en="Arcade",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Finger", "إصبع", "Doigt"),
        control2=("One finger on the screen controls the runner", "إصبع واحد على الشاشة يتحكّم بالعدّاء", "Un doigt sur l'écran contrôle le coureur"),
    ),
    "cat-clicker": dict(
        title="Cat Clicker",
        alt="cat clicker",
        category=("Arcade", "أركيد", "Arcade"),
        embed="https://play.gamepix.com/cat-clicker/embed?sid=99N79",
        w=480, h=320,
        poster=(780, 519),
        fig=('Cat Clicker: a grey cat in pink sunglasses sitting on a yellow and violet cushion under a yellow sunburst, a 0 counter above its head, Click Power 1 and Cats per second 0 in white panels below, and a column of small round buttons down the left edge',
             'Cat Clicker: قطّ رمادي يلبس نظّارة شمسية وردية ويجلس على وسادة صفراء وبنفسجية تحت شمس صفراء مشعّة، وفوق رأسه عدّاد يقرأ 0، وتحته لوحتان بيضاوان تقرأ إحداهما Click Power 1 والأخرى Cats per second 0، وعمود من أزرار مستديرة صغيرة على الحافة اليسرى',
             'Cat Clicker : un chat gris à lunettes de soleil roses assis sur un coussin jaune et violet sous un soleil jaune rayonnant, un compteur 0 au-dessus de sa tête, Click Power 1 et Cats per second 0 dans deux panneaux blancs en dessous, et une colonne de petits boutons ronds sur le bord gauche'),
        genre_en="Arcade",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Click the cat to earn cats", "اضغط على القطّ لتكسب قططًا", "Cliquez sur le chat pour gagner des chats"),
    ),
    "1941-frozen-front": dict(
        title="1941 Frozen Front",
        alt="1941 frozen front",
        category=("Arcade", "أركيد", "Arcade"),
        embed="https://play.gamepix.com/1941-frozen-front/embed?sid=99N79",
        w=480, h=320,
        poster=(780, 519),
        fig=('1941 Frozen Front: the title screen, a metal 1941 FROZEN FRONT logo with a tank above the numerals, CAMPAIGNS and PASS & PLAY buttons stacked beneath it, coils of barbed wire and a wooden cross in the snow at the bottom, and a gear button in the top right corner',
             '1941 Frozen Front: شاشة العنوان، وشعار معدني 1941 FROZEN FRONT وفوق أرقامه دبّابة، وتحته زرّا CAMPAIGNS وPASS & PLAY واحدًا فوق الآخر، وفي الأسفل لفات من الأسلاك الشائكة وصليب خشبي في الثلج، وزر ترس في الركن الأعلى الأيمن',
             "1941 Frozen Front : l'écran titre, un logo métallique 1941 FROZEN FRONT avec un char au-dessus des chiffres, les boutons CAMPAIGNS et PASS & PLAY empilés en dessous, des rouleaux de barbelés et une croix en bois dans la neige en bas, et un bouton engrenage dans le coin supérieur droit"),
        genre_en="Arcade",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – desktop", "المتصفّح – حاسب", "Navigateur – ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Pick Campaigns or Pass & Play on the title screen", "اختر Campaigns أو Pass & Play من شاشة العنوان", "Choisissez Campaigns ou Pass & Play sur l'écran titre"),
    ),
    "stickman-street-fighting": dict(
        title="Stickman Street Fighting 3D",
        alt="stickman street fighting 3d",
        category=("Arcade", "أركيد", "Arcade"),
        embed="https://play.gamepix.com/stickman-street-fighting/embed?sid=99N79",
        w=480, h=320,
        poster=(780, 519),
        fig=('Stickman Street Fighting 3D: the mission select screen, Mission 1 written at the top, six mission tiles in two rows with five of them locked and labelled Mission 5, 13, 27, 59 and 9 Required, a stickman power, speed and jump card on the left, a Controls card showing Mobile and PC on the right and a cyan Start button in the bottom right corner',
             'Stickman Street Fighting 3D: شاشة اختيار المهمّات، وكلمة Mission 1 في الأعلى، وستّ بلاطات مهمّات في صفّين خمس منها مقفلة ومكتوب عليها Mission 5 و13 و27 و59 و9 Required، وبطاقة قوة وسرعة وقفز للشخص العصوي على اليسار، وبطاقة Controls تعرض Mobile وPC على اليمين، وزر Start سماوي في الركن الأسفل الأيمن',
             "Stickman Street Fighting 3D : l'écran de choix des missions, Mission 1 écrit en haut, six tuiles de mission sur deux rangées dont cinq verrouillées et marquées Mission 5, 13, 27, 59 et 9 Required, une carte force, vitesse et saut du stickman à gauche, une carte Controls montrant Mobile et PC à droite et un bouton Start cyan dans le coin inférieur droit"),
        genre_en="Arcade",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Choose a mission, then press Start", "اختر مهمّة ثم اضغط Start", "Choisissez une mission puis appuyez sur Start"),
    ),
    "worms-zone": dict(
        title="Worms Zone",
        alt="worms zone",
        category=("Arcade", "أركيد", "Arcade"),
        embed="https://play.gamepix.com/worms-zone/embed?sid=99N79",
        w=480, h=320,
        poster=(780, 519),
        fig=("Worms Zone: a white worm with dark glasses crossing a deep blue arena, a top players board down the left listing the arena's 133 players with a guest entry highlighted, a Be in the top 50 players banner with a 02:55 timer at the top, a minimap in the top right corner and three round boost buttons along the bottom with food scattered around them",
             'Worms Zone: دودة بيضاء بنظّارة داكنة تعبر ساحة زرقاء غامقة، وعلى اليسار لوحة أفضل اللاعبين وفيها 133 لاعبًا في الساحة وأحد الضيوف مظلّل، وفي الأعلى شريط Be in the top 50 players بمؤقّت 02:55، وفي الركن الأعلى الأيمن خريطة مصغّرة، وفي الأسفل ثلاثة أزرار تعزيز مستديرة وحولها طعام متناثر',
             "Worms Zone : un ver blanc à lunettes sombres traversant une arène bleu profond, un tableau des meilleurs joueurs à gauche listant les 133 joueurs de l'arène avec une entrée invité en surbrillance, une bannière Be in the top 50 players avec un minuteur 02:55 en haut, une mini-carte dans le coin supérieur droit et trois boutons de boost ronds en bas entourés de nourriture"),
        genre_en="Arcade",
        players=("Online arena, many players", "ساحة أونلاين بعدد كبير من اللاعبين", "Arène en ligne, nombreux joueurs"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse or finger", "فأرة أو إصبع", "Souris ou doigt"),
        control2=("Steer the worm and gather food", "وجّه الدودة واجمع الطعام", "Dirigez le ver et ramassez la nourriture"),
    ),
    "stickman-archero-fight": dict(
        title="Stickman Archero Fight",
        alt="stickman archero fight",
        category=("Arcade", "أركيد", "Arcade"),
        embed="https://play.gamepix.com/stickman-archero-fight/embed?sid=99N79",
        w=480, h=320,
        poster=(780, 519),
        fig=('Stickman Archero Fight: a white stickman on a grassy ledge in a pine forest with a green arrow floating above his head, a red heart and a 600/600 health bar with LVL 1 and a 0/100 bar in the top left corner, a blue sound button in the top right and a peach tip box reading Run to the portal. Use W, A, S, D keys to move',
             'Stickman Archero Fight: شخص عصوي أبيض على حافة عشبية في غابة صنوبر وسهم أخضر يطفو فوق رأسه، وفي الركن الأعلى الأيسر قلب أحمر وشريط صحة 600/600 مع LVL 1 وشريط 0/100، وفي الأعلى يمينًا زر صوت أزرق، وفي الأسفل صندوق تلميح يقرأ Run to the portal. Use W, A, S, D keys to move',
             'Stickman Archero Fight : un stickman blanc sur un rebord herbeux dans une forêt de sapins, une flèche verte flottant au-dessus de sa tête, un cœur rouge et une barre de vie 600/600 avec LVL 1 et une barre 0/100 dans le coin supérieur gauche, un bouton son bleu en haut à droite et un encadré indiquant Run to the portal. Use W, A, S, D keys to move'),
        genre_en="Arcade",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – desktop", "المتصفّح – حاسب", "Navigateur – ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Keyboard", "لوحة المفاتيح", "Clavier"),
        control2=("W, A, S, D to move", "W, A, S, D للحركة", "W, A, S, D pour se déplacer"),
    ),
    "wild-west-gun-game": dict(
        title="Wild West Gun Game",
        alt="wild west gun game",
        category=("Arcade", "أركيد", "Arcade"),
        embed="https://play.gamepix.com/wild-west-gun-game/embed?sid=99N79",
        w=480, h=320,
        poster=(780, 519),
        fig=('Wild West Gun Game: a first-person view down a dusty street in a wooden town, a bare tree in the middle with crates stacked at its foot, a church tower behind it, SHOOT ALL BANDITS IN TOWN across the middle of the screen and a dark Continue button at the bottom',
             'Wild West Gun Game: منظور الشخص الأول في شارع ترابي ببلدة خشبية، وشجرة عارية في الوسط وأكوام صناديق عند ساقها، وبرج كنيسة خلفها، وعبارة SHOOT ALL BANDITS IN TOWN في وسط الشاشة، وزر Continue داكن في الأسفل',
             "Wild West Gun Game : une vue à la première personne dans une rue poussiéreuse d'une ville en bois, un arbre dénudé au milieu avec des caisses empilées à son pied, un clocher derrière lui, SHOOT ALL BANDITS IN TOWN au milieu de l'écran et un bouton Continue sombre en bas"),
        genre_en="Arcade",
        players=("Not listed by the publisher", "غير مذكور عند الناشر", "Non indiqué par l'éditeur"),
        platform=("Browser – desktop", "المتصفّح – حاسب", "Navigateur – ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse and keyboard", "فأرة ولوحة مفاتيح", "Souris et clavier"),
        control2=("Aim and shoot in first person", "صوّب وأطلق من منظور الشخص الأول", "Visez et tirez à la première personne"),
    ),
    "golf-orbit": dict(
        title="Golf Orbit",
        alt="golf orbit",
        category=("Sports", "\u0631\u064a\u0627\u0636\u0629", "Sport"),
        crumb_href="../../category/sports/",
        embed="https://play.gamepix.com/golf-orbit/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Golf Orbit: a golfer in a white cap and checked shirt standing over the ball on a green fairway, a striped power meter fan beside him, upgrade bars for STRENGTH, SPEED and BOUNCE with gold coin prices on the left, a 0 ft score at the top, a hole-distance bar in the top right and a clubhouse tile below it",
             "Golf Orbit: \u0644\u0627\u0639\u0628 \u063a\u0648\u0644\u0641 \u0628\u0642\u0628\u0639\u0629 \u0628\u064a\u0636\u0627\u0621 \u0648\u0642\u0645\u064a\u0635 \u0645\u062e\u0637\u0637 \u064a\u0642\u0641 \u0641\u0648\u0642 \u0627\u0644\u0643\u0631\u0629 \u0639\u0644\u0649 \u0645\u0644\u0639\u0628 \u0623\u062e\u0636\u0631\u060c \u0648\u0645\u0642\u064a\u0627\u0633 \u0642\u0648\u0629 \u0645\u062e\u0637\u0637 \u0628\u062c\u0648\u0627\u0631\u0647\u060c \u0648\u0623\u0634\u0631\u0637\u0629 \u062a\u0631\u0642\u064a\u0629 \u0644\u0644\u0642\u0648\u0629 \u0648\u0627\u0644\u0633\u0631\u0639\u0629 \u0648\u0627\u0644\u0627\u0631\u062a\u062f\u0627\u062f \u0628\u0623\u0633\u0639\u0627\u0631 \u0639\u0645\u0644\u0627\u062a \u0630\u0647\u0628\u064a\u0629 \u0639\u0644\u0649 \u0627\u0644\u064a\u0633\u0627\u0631\u060c \u0648\u0646\u062a\u064a\u062c\u0629 0 ft \u0641\u064a \u0627\u0644\u0623\u0639\u0644\u0649\u060c \u0648\u0634\u0631\u064a\u0637 \u0645\u0633\u0627\u0641\u0629 \u0627\u0644\u062d\u0641\u0631\u0629 \u0641\u064a \u0627\u0644\u0623\u0639\u0644\u0649 \u0627\u0644\u064a\u0645\u064a\u0646 \u0648\u0628\u0637\u0627\u0642\u0629 \u0627\u0644\u0646\u0627\u062f\u064a \u062a\u062d\u062a\u0647\u0627",
             "Golf Orbit : un golfeur en casquette blanche et chemise \u00e0 carreaux au-dessus de la balle sur un fairway vert, un indicateur de puissance en \u00e9ventail \u00e0 c\u00f4t\u00e9 de lui, des barres d'am\u00e9lioration STRENGTH, SPEED et BOUNCE avec des prix en pi\u00e8ces d'or \u00e0 gauche, un score de 0 ft en haut, une barre de distance du trou en haut \u00e0 droite et une tuile clubhouse en dessous"),
        genre_en="Sports",
        players=("1 player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "1 joueur"),
        platform=("Browser \u2013 mobile and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u062d\u0627\u0633\u0628", "Navigateur \u2013 mobile et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse or finger", "\u0641\u0623\u0631\u0629 \u0623\u0648 \u0625\u0635\u0628\u0639", "Souris ou doigt"),
        control2=("Tap or click to set the power of the shot", "\u0627\u0644\u0645\u0633 \u0623\u0648 \u0627\u0646\u0642\u0631 \u0644\u062a\u062d\u062f\u064a\u062f \u0642\u0648\u0629 \u0627\u0644\u0636\u0631\u0628\u0629", "Touchez ou cliquez pour doser la frappe"),
    ),
    "bomber-friends": dict(
        title="Bomber Friends",
        alt="bomber friends",
        category=("Arcade", "\u0623\u0631\u0643\u064a\u062f", "Arcade"),
        embed="https://play.gamepix.com/bomber-friends/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Bomber Friends: a top-down arena of orange brick tiles ringed by grey stone, a green Goals panel with a flag in the top left, a Moves counter with a green arrow below it, a How to play banner across the lower middle, and a pause button and a yellow bomb button on the right", "Bomber Friends: \u0633\u0627\u062d\u0629 \u0645\u0646 \u0627\u0644\u0623\u0639\u0644\u0649 \u0645\u0628\u0637\u0651\u0646\u0629 \u0628\u0628\u0644\u0627\u0637 \u0637\u0648\u0628 \u0628\u0631\u062a\u0642\u0627\u0644\u064a \u062a\u062d\u064a\u0637 \u0628\u0647\u0627 \u062d\u062c\u0627\u0631\u0629 \u0631\u0645\u0627\u062f\u064a\u0629\u060c \u0648\u0644\u0648\u062d\u0629 Goals \u062e\u0636\u0631\u0627\u0621 \u0639\u0644\u064a\u0647\u0627 \u0639\u0644\u0645 \u0641\u064a \u0627\u0644\u0623\u0639\u0644\u0649 \u064a\u0633\u0627\u0631\u0627\u064b\u060c \u0648\u0639\u062f\u0651\u0627\u062f Moves \u0628\u0633\u0647\u0645 \u0623\u062e\u0636\u0631 \u062a\u062d\u062a\u0647\u0627\u060c \u0648\u0634\u0631\u064a\u0637 How to play \u0641\u064a \u0648\u0633\u0637 \u0627\u0644\u0634\u0627\u0634\u0629 \u0627\u0644\u0633\u0641\u0644\u064a\u060c \u0648\u0632\u0631 \u0625\u064a\u0642\u0627\u0641 \u0648\u0632\u0631 \u0642\u0646\u0628\u0644\u0629 \u0623\u0635\u0641\u0631 \u0639\u0644\u0649 \u0627\u0644\u064a\u0645\u064a\u0646", "Bomber Friends : une ar\u00e8ne vue de dessus en tuiles de brique orange entour\u00e9e de pierre grise, un panneau vert Goals avec un drapeau en haut \u00e0 gauche, un compteur Moves avec une fl\u00e8che verte en dessous, une banni\u00e8re How to play au milieu du bas, et un bouton pause et un bouton bombe jaune \u00e0 droite"),
        genre_en="Arcade",
        players=("1 player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "1 joueur"),
        platform=("Browser \u2013 computer", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u062d\u0627\u0633\u0628", "Navigateur \u2013 ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Arrow keys and keyboard", "\u0623\u0633\u0647\u0645 \u0648\u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d", "Fl\u00e8ches et clavier"),
        control2=("Arrows to move, A to place a bomb, B to taunt, Y to zoom", "\u0627\u0644\u0623\u0633\u0647\u0645 \u0644\u0644\u062d\u0631\u0643\u0629\u060c \u0648 A \u0644\u0648\u0636\u0639 \u0642\u0646\u0628\u0644\u0629\u060c \u0648 B \u0644\u0644\u0627\u0633\u062a\u0641\u0632\u0627\u0632\u060c \u0648 Y \u0644\u0644\u062a\u0642\u0631\u064a\u0628", "Fl\u00e8ches pour bouger, A pour poser une bombe, B pour provoquer, Y pour zoomer"),
    ),
    "supercars-zombie-driving": dict(
        title="Supercars Zombie Driving",
        alt="supercars zombie driving",
        category=("Racing", "\u0633\u0628\u0627\u0642\u0627\u062a", "Course"),
        crumb_href="../../category/racing/",
        embed="https://play.gamepix.com/supercars-zombie-driving/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Supercars Zombie Driving: a red desert canyon road running to the horizon under an orange sunset sky, the SUPERCARS ZOMBIE DRIVE logo in the top left, a black PLAY NOW button in the bottom right, and a small copyright line in the bottom right", "Supercars Zombie Driving: \u0637\u0631\u064a\u0642 \u0635\u062d\u0631\u0627\u0648\u064a \u0623\u062d\u0645\u0631 \u0628\u064a\u0646 \u062c\u062f\u0631\u0627\u0646 \u0635\u062e\u0631\u064a\u0629 \u064a\u0645\u062a\u062f \u0625\u0644\u0649 \u0627\u0644\u0623\u0641\u0642 \u062a\u062d\u062a \u0633\u0645\u0627\u0621 \u0628\u0631\u062a\u0642\u0627\u0644\u064a\u0629 \u0639\u0646\u062f \u0627\u0644\u063a\u0631\u0648\u0628\u060c \u0648\u0634\u0639\u0627\u0631 SUPERCARS ZOMBIE DRIVE \u0641\u064a \u0627\u0644\u0623\u0639\u0644\u0649 \u064a\u0633\u0627\u0631\u0627\u064b\u060c \u0648\u0632\u0631 PLAY NOW \u0623\u0633\u0648\u062f \u0641\u064a \u0623\u0633\u0641\u0644 \u0627\u0644\u064a\u0645\u064a\u0646\u060c \u0648\u0633\u0637\u0631 \u062d\u0642\u0648\u0642 \u0635\u063a\u064a\u0631 \u0641\u064a \u0627\u0644\u0623\u0633\u0641\u0644 \u064a\u0645\u064a\u0646\u0627\u064b", "Supercars Zombie Driving : une route de canyon d\u00e9sertique rouge vers l'horizon sous un ciel orange au coucher du soleil, le logo SUPERCARS ZOMBIE DRIVE en haut \u00e0 gauche, un bouton PLAY NOW noir en bas à droite, et une petite ligne de copyright en bas \u00e0 droite"),
        genre_en="Racing",
        players=("1 player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "1 joueur"),
        platform=("Browser \u2013 computer", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u062d\u0627\u0633\u0628", "Navigateur \u2013 ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Keyboard", "\u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d", "Clavier"),
        control2=("W or the up arrow to accelerate, S to slow or reverse, A and D to steer, F to get in and out of the car, spacebar to jump", "W \u0623\u0648 \u0627\u0644\u0633\u0647\u0645 \u0627\u0644\u0623\u0639\u0644\u0649 \u0644\u0644\u062a\u0633\u0631\u064a\u0639\u060c \u0648 S \u0644\u0644\u062a\u0628\u0627\u0637\u0624 \u0623\u0648 \u0627\u0644\u0631\u062c\u0648\u0639\u060c \u0648 A \u0648 D \u0644\u0644\u062a\u0648\u062c\u064a\u0647\u060c \u0648 F \u0644\u0644\u0635\u0639\u0648\u062f \u0648\u0627\u0644\u0646\u0632\u0648\u0644 \u0645\u0646 \u0627\u0644\u0633\u064a\u0627\u0631\u0629\u060c \u0648\u0645\u0633\u0627\u0641\u0629 \u0644\u0644\u0642\u0641\u0632", "W ou la fl\u00e8che haut pour acc\u00e9l\u00e9rer, S pour ralentir ou reculer, A et D pour diriger, F pour entrer et sortir de la voiture, espace pour sauter"),
    ),
    "world-of-wartanks": dict(
        title="World of WarTanks",
        alt="world of wartanks",
        category=("Action", "\u0623\u0643\u0634\u0646", "Action"),
        crumb_href="../../category/action/",
        embed="https://play.gamepix.com/world-of-wartanks/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("World of WarTanks: a grey tank named 34 PULSAR standing on a green field under a pale sky, seen from the front left with its gun barrel forward, and a small MADE WITH Unity logo in the bottom right corner", "World of WarTanks: \u062f\u0628\u0627\u0628\u0629 \u0631\u0645\u0627\u062f\u064a\u0629 \u0628\u0627\u0633\u0645 34 PULSAR \u0639\u0644\u0649 \u0623\u0631\u0636 \u062e\u0636\u0631\u0627\u0621 \u062a\u062d\u062a \u0633\u0645\u0627\u0621 \u0634\u0627\u062d\u0628\u0629\u060c \u062a\u064f\u0631\u0649 \u0645\u0646 \u0627\u0644\u0623\u0645\u0627\u0645 \u0625\u0644\u0649 \u0627\u0644\u064a\u0633\u0627\u0631 \u0648\u0645\u062f\u0641\u0639\u0647\u0627 \u0625\u0644\u0649 \u0627\u0644\u0623\u0645\u0627\u0645\u060c \u0648\u0634\u0639\u0627\u0631 MADE WITH Unity \u0635\u063a\u064a\u0631 \u0641\u064a \u0627\u0644\u0623\u0633\u0641\u0644 \u064a\u0645\u064a\u0646\u0627\u064b", "World of WarTanks : un char gris nomm\u00e9 34 PULSAR sur un terrain vert sous un ciel p\u00e2le, vu de l'avant gauche avec son canon vers l'avant, et un petit logo MADE WITH Unity en bas \u00e0 droite"),
        genre_en="Action",
        players=("1 player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "1 joueur"),
        platform=("Browser \u2013 computer", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u062d\u0627\u0633\u0628", "Navigateur \u2013 ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Arrow keys and spacebar", "\u0627\u0644\u0623\u0633\u0647\u0645 \u0648\u0627\u0644\u0645\u0633\u0627\u0641\u0629", "Fl\u00e8ches et espace"),
        control2=("Arrow keys to drive the tank, spacebar to fire", "\u0627\u0644\u0623\u0633\u0647\u0645 \u0644\u0642\u064a\u0627\u062f\u0629 \u0627\u0644\u062f\u0628\u0627\u0628\u0629\u060c \u0648\u0627\u0644\u0645\u0633\u0627\u0641\u0629 \u0644\u0644\u0625\u0637\u0644\u0627\u0642", "Les fl\u00e8ches pour conduire le char, espace pour tirer"),
    ),
    "yenemy-io": dict(
        title="Yenemy",
        alt="yenemy",
        category=("Strategy", "\u0627\u0633\u062a\u0631\u0627\u062a\u064a\u062c\u064a\u0629", "Strat\u00e9gie"),
        crumb_href="../../category/strategy/",
        embed="https://play.gamepix.com/yenemy-io/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Yenemy: a dark tropical island menu, the YENEMY title in gold above two crossed swords, Enter Battle and Play as Random Noob buttons beneath them, Builders and Bashers counters in the middle, and panels of cannon, pickaxe, crops, gold and dragon items down both sides", "Yenemy: \u0642\u0627\u0626\u0645\u0629 \u062f\u0627\u0643\u0646\u0629 \u0639\u0644\u0649 \u062c\u0632\u064a\u0631\u0629 \u0627\u0633\u062a\u0648\u0627\u0626\u064a\u0629\u060c \u0648\u0639\u0646\u0648\u0627\u0646 YENEMY \u0628\u0627\u0644\u0630\u0647\u0628\u064a \u0641\u0648\u0642 \u0633\u064a\u0641\u064a\u0646 \u0645\u062a\u0642\u0627\u0637\u0639\u064a\u0646\u060c \u0648\u062a\u062d\u062a\u0647\u0645\u0627 \u0632\u0631\u0651\u0627 Enter Battle \u0648 Play as Random Noob\u060c \u0648\u0639\u062f\u0651\u0627\u062f\u0627 Builders \u0648 Bashers \u0641\u064a \u0627\u0644\u0648\u0633\u0637\u060c \u0648\u0644\u0648\u062d\u0627\u062a \u0639\u0646\u0627\u0635\u0631 \u0627\u0644\u0645\u062f\u0641\u0639 \u0648\u0627\u0644\u0641\u0623\u0633 \u0648\u0627\u0644\u0645\u062d\u0627\u0635\u064a\u0644 \u0648\u0627\u0644\u0630\u0647\u0628 \u0648\u0627\u0644\u062a\u0646\u064a\u0646 \u0639\u0644\u0649 \u0627\u0644\u062c\u0627\u0646\u0628\u064a\u0646", "Yenemy : un menu sombre sur une \u00eele tropicale, le titre YENEMY en or au-dessus de deux \u00e9p\u00e9es crois\u00e9es, les boutons Enter Battle et Play as Random Noob en dessous, les compteurs Builders et Bashers au milieu, et des panneaux d'objets (canon, pioche, r\u00e9coltes, or, dragon) sur les deux c\u00f4t\u00e9s"),
        genre_en="Strategy",
        players=("Not listed by the publisher", "\u063a\u064a\u0631 \u0645\u0630\u0643\u0648\u0631 \u0639\u0646\u062f \u0627\u0644\u0646\u0627\u0634\u0631", "Non indiqu\u00e9 par l'\u00e9diteur"),
        platform=("Browser \u2013 mobile, tablet and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u0644\u0648\u062d\u064a \u0648\u062d\u0627\u0633\u0628", "Navigateur \u2013 mobile, tablette et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Keyboard, mouse or finger", "\u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d \u0648\u0641\u0623\u0631\u0629 \u0623\u0648 \u0625\u0635\u0628\u0639", "Clavier, souris ou doigt"),
        control2=("WASD or the arrows to move, left click to attack and gather, R to craft, B to build; on a phone a swipe stick and buttons do the same", "WASD \u0623\u0648 \u0627\u0644\u0623\u0633\u0647\u0645 \u0644\u0644\u062d\u0631\u0643\u0629\u060c \u0648\u0627\u0644\u0646\u0642\u0631 \u0627\u0644\u0623\u064a\u0633\u0631 \u0644\u0644\u0647\u062c\u0648\u0645 \u0648\u0627\u0644\u062c\u0645\u0639\u060c \u0648 R \u0644\u0644\u0635\u0646\u0627\u0639\u0629\u060c \u0648 B \u0644\u0644\u0628\u0646\u0627\u0621\u061b \u0648\u0639\u0644\u0649 \u0627\u0644\u0647\u0627\u062a\u0641 \u0639\u0635\u0627 \u0633\u062d\u0628 \u0648\u0623\u0632\u0631\u0627\u0631 \u062a\u0641\u0639\u0644 \u0627\u0644\u0634\u064a\u0621 \u0646\u0641\u0633\u0647", "WASD ou les fl\u00e8ches pour bouger, clic gauche pour attaquer et r\u00e9colter, R pour fabriquer, B pour construire ; sur t\u00e9l\u00e9phone un stick tactile et des boutons font la m\u00eame chose"),
    ),
    "ww2-call-of-sniper": dict(
        title="WW2 Call of Sniper",
        alt="ww2 call of sniper",
        category=("Shooting", "\u062a\u0635\u0648\u064a\u0628", "Tir"),
        crumb_href="../../category/shooting/",
        embed="https://play.gamepix.com/ww2-call-of-sniper/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("WW2 Call of Sniper: a black screen with a single centred panel reading WELCOME with 300 in cash and a short message that the mission is not easy, and a TAKE IT button at the bottom of the panel", "WW2 Call of Sniper: \u0634\u0627\u0634\u0629 \u0633\u0648\u062f\u0627\u0621 \u0648\u0644\u0648\u062d\u0629 \u0648\u0627\u062d\u062f\u0629 \u0641\u064a \u0627\u0644\u0648\u0633\u0637 \u0645\u0643\u062a\u0648\u0628 \u0641\u064a\u0647\u0627 WELCOME \u0645\u0639 300 \u0646\u0642\u062f\u0627\u064b \u0648\u0631\u0633\u0627\u0644\u0629 \u0642\u0635\u064a\u0631\u0629 \u0628\u0623\u0646 \u0627\u0644\u0645\u0647\u0645\u0629 \u0644\u064a\u0633\u062a \u0633\u0647\u0644\u0629\u060c \u0648\u0632\u0631 TAKE IT \u0623\u0633\u0641\u0644 \u0627\u0644\u0644\u0648\u062d\u0629", "WW2 Call of Sniper : un \u00e9cran noir avec un seul panneau centr\u00e9 affichant WELCOME, 300 en liquide et un court message disant que la mission n'est pas facile, avec un bouton TAKE IT en bas du panneau"),
        genre_en="Shooting",
        players=("1 player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "1 joueur"),
        platform=("Browser \u2013 computer", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u062d\u0627\u0633\u0628", "Navigateur \u2013 ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse and keyboard", "\u0641\u0623\u0631\u0629 \u0648\u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d", "Souris et clavier"),
        control2=("Mouse looks and aims, left button fires, WASD moves, R reloads, G throws a grenade", "\u0627\u0644\u0641\u0623\u0631\u0629 \u0644\u0644\u0646\u0638\u0631 \u0648\u0627\u0644\u062a\u0635\u0648\u064a\u0628\u060c \u0648\u0627\u0644\u0632\u0631 \u0627\u0644\u0623\u064a\u0633\u0631 \u0644\u0644\u0625\u0637\u0644\u0627\u0642\u060c \u0648 WASD \u0644\u0644\u062d\u0631\u0643\u0629\u060c \u0648 R \u0644\u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u062a\u0630\u062e\u064a\u0631\u060c \u0648 G \u0644\u0642\u0646\u0628\u0644\u0629", "La souris vise, clic gauche pour tirer, WASD pour bouger, R pour recharger, G pour la grenade"),
    ),
    "battle-shot-elite": dict(
        title="Battle Shot Elite",
        alt="battle shot elite",
        category=("Shooting", "\u062a\u0635\u0648\u064a\u0628", "Tir"),
        crumb_href="../../category/shooting/",
        embed="https://play.gamepix.com/battle-shot-elite/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Battle Shot Elite: a soldier in a teal tactical suit holding a rifle inside a bright modern lobby with a glass wall behind, a 1000 coin counter in the top right, a Season 1 pass panel on the right, orange equipment tiles along the bottom, an ARSENAL tab at the left and a gold MULTIPLAYER button at the right", "Battle Shot Elite: \u062c\u0646\u062f\u064a \u0628\u0628\u062f\u0644\u0629 \u062a\u0643\u062a\u064a\u0643\u064a\u0629 \u0632\u0631\u0642\u0627\u0621 \u0645\u062e\u0636\u0631\u0651\u0629 \u064a\u062d\u0645\u0644 \u0628\u0646\u062f\u0642\u064a\u0629 \u062f\u0627\u062e\u0644 \u0628\u0647\u0648 \u062d\u062f\u064a\u062b \u0645\u0636\u0627\u0621 \u0628\u062c\u062f\u0627\u0631 \u0632\u062c\u0627\u062c\u064a \u062e\u0644\u0641\u0647\u060c \u0648\u0639\u062f\u0651\u0627\u062f 1000 \u0639\u0645\u0644\u0629 \u0641\u064a \u0627\u0644\u0623\u0639\u0644\u0649 \u064a\u0645\u064a\u0646\u0627\u064b\u060c \u0648\u0644\u0648\u062d\u0629 Season 1 \u0639\u0644\u0649 \u0627\u0644\u064a\u0645\u064a\u0646\u060c \u0648\u0645\u0631\u0628\u0639\u0627\u062a \u0639\u062a\u0627\u062f \u0628\u0631\u062a\u0642\u0627\u0644\u064a\u0629 \u0641\u064a \u0627\u0644\u0623\u0633\u0641\u0644\u060c \u0648\u062a\u0628\u0648\u064a\u0628 ARSENAL \u064a\u0633\u0627\u0631\u0627\u064b \u0648\u0632\u0631 MULTIPLAYER \u0630\u0647\u0628\u064a \u064a\u0645\u064a\u0646\u0627\u064b", "Battle Shot Elite : un soldat en combinaison tactique bleu-vert avec un fusil dans un hall moderne lumineux \u00e0 paroi vitr\u00e9e, un compteur de 1000 pi\u00e8ces en haut \u00e0 droite, un panneau Season 1 \u00e0 droite, des tuiles d'\u00e9quipement orange en bas, un onglet ARSENAL \u00e0 gauche et un bouton MULTIPLAYER dor\u00e9 \u00e0 droite"),
        genre_en="Shooting",
        players=("1 player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "1 joueur"),
        platform=("Browser \u2013 computer", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u062d\u0627\u0633\u0628", "Navigateur \u2013 ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse and keyboard", "\u0641\u0623\u0631\u0629 \u0648\u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d", "Souris et clavier"),
        control2=("Cursor looks and aims, left button fires, W A S D moves, R reloads, Space jumps, C crouches", "\u0627\u0644\u0645\u0624\u0634\u0631 \u0644\u0644\u0646\u0638\u0631 \u0648\u0627\u0644\u062a\u0635\u0648\u064a\u0628\u060c \u0648\u0627\u0644\u0632\u0631 \u0627\u0644\u0623\u064a\u0633\u0631 \u0644\u0644\u0625\u0637\u0644\u0627\u0642\u060c \u0648 WASD \u0644\u0644\u062d\u0631\u0643\u0629\u060c \u0648 R \u0644\u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u062a\u0630\u062e\u064a\u0631\u060c \u0648\u0645\u0633\u0627\u0641\u0629 \u0644\u0644\u0642\u0641\u0632\u060c \u0648 C \u0644\u0644\u0627\u0646\u062e\u0641\u0627\u0636", "Le curseur vise, clic gauche pour tirer, WASD pour bouger, R pour recharger, espace pour sauter, C pour s'accroupir"),
    ),
    "frontline-assault": dict(
        title="Frontline Assault",
        alt="frontline assault",
        category=("Shooting", "\u062a\u0635\u0648\u064a\u0628", "Tir"),
        crumb_href="../../category/shooting/",
        embed="https://play.gamepix.com/frontline-assault/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Frontline Assault: a soldier in desert camouflage aiming a rifle down a street beside a wall, a dark START button with white lettering left of centre, small video and pause buttons at the top, and a white building under a blue sky behind him", "Frontline Assault: \u062c\u0646\u062f\u064a \u0628\u062a\u0645\u0648\u064a\u0647 \u0635\u062d\u0631\u0627\u0648\u064a \u064a\u0635\u0648\u0651\u0628 \u0628\u0646\u062f\u0642\u064a\u0629 \u0641\u064a \u0634\u0627\u0631\u0639 \u0628\u062c\u0648\u0627\u0631 \u062c\u062f\u0627\u0631\u060c \u0648\u0632\u0631 START \u062f\u0627\u0643\u0646 \u0628\u062d\u0631\u0648\u0641 \u0628\u064a\u0636\u0627\u0621 \u0625\u0644\u0649 \u064a\u0633\u0627\u0631 \u0627\u0644\u0648\u0633\u0637\u060c \u0648\u0632\u0631\u0651\u0627 \u0641\u064a\u062f\u064a\u0648 \u0648\u0625\u064a\u0642\u0627\u0641 \u0635\u063a\u064a\u0631\u0627\u0646 \u0641\u064a \u0627\u0644\u0623\u0639\u0644\u0649\u060c \u0648\u0645\u0628\u0646\u0649 \u0623\u0628\u064a\u0636 \u062a\u062d\u062a \u0633\u0645\u0627\u0621 \u0632\u0631\u0642\u0627\u0621 \u062e\u0644\u0641\u0647", "Frontline Assault : un soldat en camouflage d\u00e9sertique visant avec un fusil dans une rue le long d'un mur, un bouton START sombre aux lettres blanches \u00e0 gauche du centre, de petits boutons vid\u00e9o et pause en haut, et un b\u00e2timent blanc sous un ciel bleu derri\u00e8re lui"),
        genre_en="Shooting",
        players=("1 player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "1 joueur"),
        platform=("Browser \u2013 computer", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u062d\u0627\u0633\u0628", "Navigateur \u2013 ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse and keyboard", "\u0641\u0623\u0631\u0629 \u0648\u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d", "Souris et clavier"),
        control2=("Cursor looks and aims, left button fires, W A S D moves, G throws a grenade, R reloads, Shift crouches", "\u0627\u0644\u0645\u0624\u0634\u0631 \u0644\u0644\u0646\u0638\u0631 \u0648\u0627\u0644\u062a\u0635\u0648\u064a\u0628\u060c \u0648\u0627\u0644\u0632\u0631 \u0627\u0644\u0623\u064a\u0633\u0631 \u0644\u0644\u0625\u0637\u0644\u0627\u0642\u060c \u0648 WASD \u0644\u0644\u062d\u0631\u0643\u0629\u060c \u0648 G \u0644\u0642\u0646\u0628\u0644\u0629\u060c \u0648 R \u0644\u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u062a\u0630\u062e\u064a\u0631\u060c \u0648 Shift \u0644\u0644\u0627\u0646\u062e\u0641\u0627\u0636", "Le curseur vise, clic gauche pour tirer, WASD pour bouger, G pour la grenade, R pour recharger, Shift pour s'accroupir"),
    ),
    "strykon": dict(
        title="Strykon",
        alt="strykon",
        category=("Shooting", "\u062a\u0635\u0648\u064a\u0628", "Tir"),
        crumb_href="../../category/shooting/",
        embed="https://play.gamepix.com/strykon/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Strykon: a soldier in pale grey camouflage holding a rifle in a city street, a red brick building and stacked crates behind him, a 1000 coin counter at the top right, a Season 1 pass panel on the right, and ARSENAL, MISSIONS and a green MULTIPLAYER button along the bottom", "Strykon: \u062c\u0646\u062f\u064a \u0628\u062a\u0645\u0648\u064a\u0647 \u0631\u0645\u0627\u062f\u064a \u0641\u0627\u062a\u062d \u064a\u062d\u0645\u0644 \u0628\u0646\u062f\u0642\u064a\u0629 \u0641\u064a \u0634\u0627\u0631\u0639 \u0645\u062f\u064a\u0646\u0629\u060c \u0648\u0645\u0628\u0646\u0649 \u0645\u0646 \u0627\u0644\u0637\u0648\u0628 \u0627\u0644\u0623\u062d\u0645\u0631 \u0648\u0635\u0646\u0627\u062f\u064a\u0642 \u0645\u0643\u062f\u0633\u0629 \u062e\u0644\u0641\u0647\u060c \u0648\u0639\u062f\u0651\u0627\u062f 1000 \u0639\u0645\u0644\u0629 \u0641\u064a \u0627\u0644\u0623\u0639\u0644\u0649 \u064a\u0645\u064a\u0646\u0627\u064b\u060c \u0648\u0644\u0648\u062d\u0629 Season 1 \u0639\u0644\u0649 \u0627\u0644\u064a\u0645\u064a\u0646\u060c \u0648\u0623\u0632\u0631\u0627\u0631 ARSENAL \u0648 MISSIONS \u0648\u0632\u0631 MULTIPLAYER \u0623\u062e\u0636\u0631 \u0641\u064a \u0627\u0644\u0623\u0633\u0641\u0644", "Strykon : un soldat en camouflage gris clair avec un fusil dans une rue de ville, un b\u00e2timent en briques rouges et des caisses empil\u00e9es derri\u00e8re lui, un compteur de 1000 pi\u00e8ces en haut \u00e0 droite, un panneau Season 1 \u00e0 droite, et ARSENAL, MISSIONS et un bouton MULTIPLAYER vert en bas"),
        genre_en="Shooting",
        players=("1 player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "1 joueur"),
        platform=("Browser \u2013 computer", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u062d\u0627\u0633\u0628", "Navigateur \u2013 ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse and keyboard", "\u0641\u0623\u0631\u0629 \u0648\u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d", "Souris et clavier"),
        control2=("Cursor looks and aims, left button fires, WASD or the arrows move, R reloads, Space jumps, C crouches", "\u0627\u0644\u0645\u0624\u0634\u0631 \u0644\u0644\u0646\u0638\u0631 \u0648\u0627\u0644\u062a\u0635\u0648\u064a\u0628\u060c \u0648\u0627\u0644\u0632\u0631 \u0627\u0644\u0623\u064a\u0633\u0631 \u0644\u0644\u0625\u0637\u0644\u0627\u0642\u060c \u0648 WASD \u0623\u0648 \u0627\u0644\u0623\u0633\u0647\u0645 \u0644\u0644\u062d\u0631\u0643\u0629\u060c \u0648 R \u0644\u0625\u0639\u0627\u062f\u0629 \u0627\u0644\u062a\u0630\u062e\u064a\u0631\u060c \u0648\u0645\u0633\u0627\u0641\u0629 \u0644\u0644\u0642\u0641\u0632\u060c \u0648 C \u0644\u0644\u0627\u0646\u062e\u0641\u0627\u0636", "Le curseur vise, clic gauche pour tirer, WASD ou les fl\u00e8ches pour bouger, R pour recharger, espace pour sauter, C pour s'accroupir"),
    ),
    "counter-stickman": dict(
        title="Counter Stickman",
        alt="counter stickman",
        category=("Action", "أكشن", "Action"),
        crumb_href="../../category/action/",
        embed="https://play.gamepix.com/counter-stickman/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Counter Stickman: a grey low-poly arena with a white van and a dark car on a tiled floor, a metal can standing on the ground, a row of stickman sniper silhouettes with their prices along the top, a red 4440 score at the top left, an X button and a play button in the bottom corners, and Mission 1 across the bottom centre", "Counter Stickman: ساحة رمادية منخفضة التفاصيل فيها شاحنة بيضاء وسيارة داكنة على أرض مبلّطة، وعلبة معدنية على الأرض، وصف من صور قناصة العصيّات وأسعارها في الأعلى، ونتيجة حمراء 4440 في أعلى اليسار، وزر X وزر تشغيل في زاويتي الأسفل، وعبارة Mission 1 في وسط الأسفل", "Counter Stickman : une arène grise en polygones bas avec une camionnette blanche et une voiture sombre sur un sol carrelé, une boîte métallique au sol, une rangée de silhouettes de sniper stickman avec leurs prix en haut, un score rouge 4440 en haut à gauche, un bouton X et un bouton lecture dans les coins du bas, et Mission 1 au centre en bas"),
        genre_en="Action",
        players=("Not listed by the publisher", "غير مذكور من الناشر", "Non précisé par l'éditeur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Touch screen", "شاشة لمس", "Écran tactile"),
        control2=("Left joystick moves, the right side aims and fires", "عصا التحكم اليسرى للحركة، والناحية اليمنى للتصويب والرمي", "Joystick gauche pour bouger, côté droit pour viser et tirer"),
    ),
    "fractal-combat-x": dict(
        title="Fractal Combat X",
        alt="fractal combat x",
        category=("Shooting", "تصويب", "Tir"),
        crumb_href="../../category/shooting/",
        embed="https://play.gamepix.com/fractal-combat-x/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Fractal Combat X: a dialogue screen inside a dark hangar, a pilot called Mai in a black flight suit on the left, her message on the right welcoming the player to Cora Station and asking for help clearing planets, SCORE and CREDITS counters at the top, and Missions, Upgrades, Jet Fighters, Options and Gallery along the bottom", "Fractal Combat X: شاشة حوار داخل حظيرة داكنة، وعلى اليسار طيّارة اسمها Mai ببدلة طيران سوداء، وعلى اليمين رسالتها ترحّب باللاعب في Cora Station وتطلب المساعدة في تنظيف كواكب، وفي الأعلى عدّادا SCORE و CREDITS، وفي الأسفل Missions و Upgrades و Jet Fighters و Options و Gallery", "Fractal Combat X : un écran de dialogue dans un hangar sombre, une pilote nommée Mai en combinaison de vol noire à gauche, son message à droite qui accueille le joueur à Cora Station et demande de l'aide pour nettoyer des planètes, des compteurs SCORE et CREDITS en haut, et Missions, Upgrades, Jet Fighters, Options et Gallery en bas"),
        genre_en="Shooting",
        players=("Not listed by the publisher", "غير مذكور من الناشر", "Non précisé par l'éditeur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Keyboard", "لوحة مفاتيح", "Clavier"),
        control2=("Arrow keys fly the jet, space fires missiles, and the mouse is listed as supported", "مفاتيح الأسهم للطيران، والمسافة لإطلاق الصواريخ، والفأرة مذكورة كمدعومة", "Les flèches pilotent l'avion, espace tire les missiles, la souris est listée comme prise en charge"),
    ),
    "in-space": dict(
        title="In Space",
        alt="in space",
        category=("Shooting", "تصويب", "Tir"),
        crumb_href="../../category/shooting/",
        embed="https://play.gamepix.com/in-space/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("In Space: the title screen, the game's name in large white block letters on a dark tiled wall, Google Play, itch.io and Steam badges across the top, and NEW GAME, SHOP, OPTIONS, ACHIEVEMENTS and CREDITS in small spaced capitals below", "In Space: شاشة العنوان، واسم اللعبة بحروف بيضاء كبيرة على جدار داكن مبلّط، وشعارات Google Play و itch.io و Steam في الأعلى، وتحتها NEW GAME و SHOP و OPTIONS و ACHIEVEMENTS و CREDITS بحروف صغيرة متباعدة", "In Space : l'écran titre, le nom du jeu en grandes lettres blanches sur un mur sombre carrelé, les badges Google Play, itch.io et Steam en haut, et NEW GAME, SHOP, OPTIONS, ACHIEVEMENTS et CREDITS en petites capitales espacées en dessous"),
        genre_en="Shooting",
        players=("Not listed by the publisher", "غير مذكور من الناشر", "Non précisé par l'éditeur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse and keyboard", "فأرة ولوحة مفاتيح", "Souris et clavier"),
        control2=("Mouse aims, WASD or the arrows move, click fires", "الفأرة للتصويب، وWASD أو الأسهم للحركة، والنقر للإطلاق", "La souris vise, WASD ou les flèches déplacent, le clic tire"),
    ),
    "run-gun-robots": dict(
        title="Run Gun Robots",
        alt="run gun robots",
        category=("Action", "أكشن", "Action"),
        crumb_href="../../category/action/",
        embed="https://play.gamepix.com/run-gun-robots/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Run Gun Robots: the game's title in orange block letters across the middle of a grey scene of chunky robots, one robot firing a weapon at the centre, a larger robot lit from behind on the right, M and A buttons at the top left, and SHOP, PLAY and CREDITS in orange along the bottom", "Run Gun Robots: عنوان اللعبة بحروف برتقالية عريضة في وسط مشهد رمادي من روبوتات ضخمة، وأحدها يطلق سلاحاً في الوسط، وروبوت أكبر مضاء من الخلف على اليمين، وزرّا M و A في أعلى اليسار، و SHOP و PLAY و CREDITS بالبرتقالي في الأسفل", "Run Gun Robots : le titre du jeu en grosses lettres orange au milieu d'une scène grise de robots massifs, un robot qui tire au centre, un robot plus grand éclairé par derrière à droite, des boutons M et A en haut à gauche, et SHOP, PLAY et CREDITS en orange en bas"),
        genre_en="Action",
        players=("Not listed by the publisher", "غير مذكور من الناشر", "Non précisé par l'éditeur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Touch, keyboard or gamepad", "لمس أو لوحة مفاتيح أو يد تحكم", "Tactile, clavier ou manette"),
        control2=("Touch, keyboard or a gamepad: jump, shoot and slide", "لمس أو لوحة مفاتيح أو يد تحكم: اقفز وأطلق وانزلق", "Tactile, clavier ou manette : sauter, tirer, glisser"),
    ),
    "ww1-battle-simulator": dict(
        title="WW1 Battle Simulator",
        alt="ww1 battle simulator",
        category=("Strategy", "استراتيجية", "Stratégie"),
        crumb_href="../../category/strategy/",
        embed="https://play.gamepix.com/ww1-battle-simulator/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("WW1 Battle Simulator: a low-poly green battlefield of rounded trees and open ground seen from above, a shop row of soldier cards along the top with COLT PISTOL selected at 158 and REVOLVER, B.R.R., WINCHESTER and PYRO beside it, a 1304 coin counter, a refresh button and a play button along the bottom, and Level 1 with the date August 13 1914", "WW1 Battle Simulator: ساحة معركة خضراء منخفضة التفاصيل بأشجار مستديرة وأرض مفتوحة من الأعلى، وصف من بطاقات الجنود في الأعلى فيه COLT PISTOL محددة بـ158 ومعها REVOLVER و B.R.R. و WINCHESTER و PYRO، وعدّاد 1304 عملة، وزر تحديث وزر تشغيل في الأسفل، وعبارة Level 1 مع تاريخ August 13 1914", "WW1 Battle Simulator : un champ de bataille vert en polygones bas avec des arbres arrondis vu du dessus, une rangée de cartes de soldats en haut avec COLT PISTOL sélectionné à 158 et REVOLVER, B.R.R., WINCHESTER et PYRO à côté, un compteur de 1304 pièces, un bouton rafraîchir et un bouton lecture en bas, et Level 1 avec la date August 13 1914"),
        genre_en="Strategy",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse", "فأرة", "Souris"),
        control2=("Mouse only: click a unit, then click the ground to deploy it", "الفأرة فقط: انقر الوحدة ثم انقر الأرض لنشرها", "Souris uniquement : cliquez une unité, puis le sol pour la déployer"),
    ),
    "zombie-fortress-defense-empire": dict(
        title="Zombie Fortress Defense Empire",
        alt="zombie fortress defense empire",
        category=("Strategy", "استراتيجية", "Stratégie"),
        crumb_href="../../category/strategy/",
        embed="https://play.gamepix.com/zombie-fortress-defense-empire/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Zombie Fortress: the game's title screen, TOWER DEFENSE EMPIRE in gold letters with white wings across the middle, a band of skeletons carrying swords and red shields charging from the left past a brown bat-winged beast, archers on a stone wall to the right loosing a flaming arrow, a green PLAY GAME button at the bottom, and music and sound buttons in the bottom left corner", "Zombie Fortress: شاشة العنوان، وعبارة TOWER DEFENSE EMPIRE بحروف ذهبية بأجنحة بيضاء في الوسط، وعلى اليسار جماعة من الهياكل العظمية بسيوف ودروع حمراء تتقدم أمام وحش بنّي بأجنحة خفاش، وعلى اليمين رماة على سور حجري يطلقون سهماً مشتعلاً، وزر PLAY GAME أخضر في الأسفل، وزرّا الموسيقى والصوت في أسفل اليسار", "Zombie Fortress : l'écran titre, TOWER DEFENSE EMPIRE en lettres dorées avec des ailes blanches au milieu, une troupe de squelettes armés d'épées et de boucliers rouges qui charge depuis la gauche devant une bête brune à ailes de chauve-souris, des archers sur un mur de pierre à droite qui tirent une flèche enflammée, un bouton vert PLAY GAME en bas, et les boutons musique et son dans le coin inférieur gauche"),
        genre_en="Strategy",
        players=("Not listed by the publisher", "غير مذكور من الناشر", "Non précisé par l'éditeur"),
        platform=("Browser – computer", "المتصفّح – حاسب", "Navigateur – ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse", "فأرة", "Souris"),
        control2=("Mouse only: click a skill or a weapon, then click the field where it should happen",
                  "الفأرة فقط: انقر مهارة أو سلاحاً ثم انقر أرض الملعب حيث تريد أن يحدث الأثر",
                  "Souris uniquement : cliquez une compétence ou une arme, puis le terrain là où l'action doit se produire"),
    ),
    "parkourcraft": dict(
        title="ParkourCraft",
        alt="parkourcraft",
        category=("Arcade", "\u0623\u0631\u0643\u064a\u062f", "Arcade"),
        embed="https://play.gamepix.com/parkourcraft/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("ParkourCraft: a blocky Minecraft-style lava chamber in orange and red, a square-jawed character standing on a stone ledge in the middle, the PARKOUR CRAFT logo across the top and LET'S GO, Options and Controls buttons beneath it", "ParkourCraft: \u063a\u0631\u0641\u0629 \u062d\u0645\u0645 \u0628\u0623\u0633\u0644\u0648\u0628 Minecraft \u0627\u0644\u0645\u0643\u0639\u0651\u0628 \u0628\u0627\u0644\u0628\u0631\u062a\u0642\u0627\u0644\u064a \u0648\u0627\u0644\u0623\u062d\u0645\u0631\u060c \u0648\u0634\u062e\u0635\u064a\u0629 \u0645\u0631\u0628\u0639\u0629 \u0627\u0644\u0641\u0643 \u062a\u0642\u0641 \u0639\u0644\u0649 \u062d\u0627\u0641\u0629 \u062d\u062c\u0631\u064a\u0629 \u0641\u064a \u0627\u0644\u0648\u0633\u0637\u060c \u0648\u0634\u0639\u0627\u0631 PARKOUR CRAFT \u0641\u064a \u0627\u0644\u0623\u0639\u0644\u0649 \u0648\u062a\u062d\u062a\u0647 \u0623\u0632\u0631\u0627\u0631 LET'S GO \u0648 Options \u0648 Controls", "ParkourCraft : une salle de lave en blocs fa\u00e7on Minecraft, orange et rouge, un personnage \u00e0 la m\u00e2choire carr\u00e9e debout sur un rebord de pierre au milieu, le logo PARKOUR CRAFT en haut et les boutons LET'S GO, Options et Controls en dessous"),
        genre_en="Arcade",
        players=("1 player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "1 joueur"),
        platform=("Browser \u2013 computer", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u062d\u0627\u0633\u0628", "Navigateur \u2013 ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse and keyboard", "\u0641\u0623\u0631\u0629 \u0648\u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d", "Souris et clavier"),
        control2=("Mouse looks around, left button attacks and interacts, W A S D moves, spacebar jumps", "\u0627\u0644\u0641\u0623\u0631\u0629 \u0644\u0644\u0646\u0638\u0631 \u062d\u0648\u0644\u0643\u060c \u0648\u0627\u0644\u0632\u0631 \u0627\u0644\u0623\u064a\u0633\u0631 \u0644\u0644\u0647\u062c\u0648\u0645 \u0648\u0627\u0644\u062a\u0641\u0627\u0639\u0644\u060c \u0648 WASD \u0644\u0644\u062d\u0631\u0643\u0629\u060c \u0648\u0645\u0633\u0627\u0641\u0629 \u0644\u0644\u0642\u0641\u0632", "La souris regarde autour, clic gauche pour attaquer et interagir, WASD pour bouger, espace pour sauter"),
    ),
    "combat-landing": dict(
        title="Combat Landing",
        alt="combat landing",
        category=("Shooting", "\u062a\u0635\u0648\u064a\u0628", "Tir"),
        crumb_href="../../category/shooting/",
        embed="https://play.gamepix.com/combat-landing/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Combat Landing: the cockpit view of a jet on final approach over a green island ringed by dark water, a runway ahead, a HUD across the top reading Score 0 and Targets 0/8 with a red damage bar, speed and altitude scales down both sides, a compass strip along the top centre and a DESTROY ENEMY FIGHTER prompt at the bottom",
             "Combat Landing: \u0645\u0646\u0638\u0648\u0631 \u0645\u0646 \u0642\u0645\u0631\u0629 \u0637\u0627\u0626\u0631\u0629 \u062d\u0631\u0628\u064a\u0629 \u0641\u064a \u0645\u062f\u062e\u0644 \u0627\u0644\u0647\u0628\u0648\u0637 \u0641\u0648\u0642 \u062c\u0632\u064a\u0631\u0629 \u062e\u0636\u0631\u0627\u0621 \u064a\u062d\u064a\u0637 \u0628\u0647\u0627 \u0645\u0627\u0621 \u062f\u0627\u0643\u0646\u060c \u0648\u0645\u062f\u0631\u062c \u0647\u0628\u0648\u0637 \u0623\u0645\u0627\u0645\u0647\u0627\u060c \u0648\u0634\u0631\u064a\u0637 \u0645\u0639\u0644\u0648\u0645\u0627\u062a \u0641\u064a \u0627\u0644\u0623\u0639\u0644\u0649 \u064a\u0642\u0631\u0623 Score 0 \u0648 Targets 0/8 \u0645\u0639 \u0634\u0631\u064a\u0637 \u0636\u0631\u0631 \u0623\u062d\u0645\u0631\u060c \u0648\u0645\u0642\u0627\u064a\u064a\u0633 \u0627\u0644\u0633\u0631\u0639\u0629 \u0648\u0627\u0644\u0627\u0631\u062a\u0641\u0627\u0639 \u0639\u0644\u0649 \u0627\u0644\u062c\u0627\u0646\u0628\u064a\u0646\u060c \u0648\u0634\u0631\u064a\u0637 \u0628\u0648\u0635\u0644\u0629 \u0641\u064a \u0648\u0633\u0637 \u0627\u0644\u0623\u0639\u0644\u0649\u060c \u0648\u0639\u0628\u0627\u0631\u0629 DESTROY ENEMY FIGHTER \u0641\u064a \u0627\u0644\u0623\u0633\u0641\u0644",
             "Combat Landing : la vue depuis le cockpit d'un avion de chasse en approche finale au-dessus d'une \u00eele verte entour\u00e9e d'eau sombre, une piste devant, un HUD en haut affichant Score 0 et Targets 0/8 avec une barre de d\u00e9g\u00e2ts rouge, des \u00e9chelles de vitesse et d'altitude sur les deux c\u00f4t\u00e9s, un ruban de boussole en haut au centre et une consigne DESTROY ENEMY FIGHTER en bas"),
        genre_en="Shooting",
        players=("1 player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "1 joueur"),
        platform=("Browser \u2013 computer", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u062d\u0627\u0633\u0628", "Navigateur \u2013 ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Arrow keys and keyboard", "\u0623\u0633\u0647\u0645 \u0648\u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d", "Fl\u00e8ches et clavier"),
        control2=("Arrow keys to fly, space to fire, P to pause", "\u0627\u0644\u0623\u0633\u0647\u0645 \u0644\u0644\u0637\u064a\u0631\u0627\u0646\u060c \u0648\u0627\u0644\u0645\u0633\u0627\u0641\u0629 \u0644\u0644\u0625\u0637\u0644\u0627\u0642\u060c \u0648 P \u0644\u0644\u0625\u064a\u0642\u0627\u0641 \u0627\u0644\u0645\u0624\u0642\u062a", "Fl\u00e8ches pour piloter, espace pour tirer, P pour pause"),
    ),
    "brutal-zombies": dict(
        title="Brutal Zombies",
        alt="brutal zombies",
        category=("Arcade", "أركيد", "Arcade"),
        embed="https://play.gamepix.com/brutal-zombies/embed?sid=99N79",
        w=480, h=320,
        poster=(780, 519),
        fig=('Brutal Zombies: a first-person view over a pistol held in both hands, a desert fort of stone walls and wooden crates with palm trees in front of it, a stormy sky above, Health : 100 in the bottom left corner and Ammo : 10 / 300 in the bottom right',
             'Brutal Zombies: منظور الشخص الأول فوق مسدّس ممسوك بكلتا اليدين، وحصن صحراوي من جدران حجرية وصناديق خشبية وأشجار نخيل أمامه، وسماء عاصفة في الأعلى، وفي الركن الأسفل الأيسر Health : 100 وفي الأسفل الأيمن Ammo : 10 / 300',
             "Brutal Zombies : une vue à la première personne par-dessus un pistolet tenu à deux mains, un fort du désert aux murs de pierre avec des caisses en bois et des palmiers devant, un ciel d'orage au-dessus, Health : 100 dans le coin inférieur gauche et Ammo : 10 / 300 dans le coin inférieur droit"),
        genre_en="Arcade",
        players=("Not listed by the publisher", "غير مذكور عند الناشر", "Non indiqué par l'éditeur"),
        platform=("Browser – desktop", "المتصفّح – حاسب", "Navigateur – ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse and keyboard", "فأرة ولوحة مفاتيح", "Souris et clavier"),
        control2=("Aim the pistol and fire", "صوّب المسدّس وأطلق النار", "Visez le pistolet et tirez"),
    ),
    "subway-sprint-3d": dict(
        title="Subway Sprint 3D",
        alt="subway sprint 3d",
        category=('Arcade', 'أركيد', 'Arcade'),
        embed="https://play.gamepix.com/subway-sprint-3d/embed?sid=99N79",
        w=620,
        h=1000,
        poster=(620, 1000),
        fig=('Subway Sprint 3D: the runner seen from behind on a three-lane subway track, two trains blocking the left and right lanes ahead of him, grey city blocks on both sides under a pale blue sky, SCORE 000040 in the top left corner, a coin counter reading 0 in the top right, a City 2915m progress bar across the top and a lightning-bolt ability button in the bottom right corner',
             'Subway Sprint 3D: العدّاء من الخلف على مسار قطار من ثلاث حارات، وقطاران يسدّان الحارتين اليمنى واليسرى أمامه، ومبانٍ رمادية على الجانبين تحت سماء زرقاء باهتة، وفي الأعلى يساراً SCORE 000040، وفي الأعلى يميناً عدّاد عملات يقرأ 0، وشريط تقدّم City 2915m في أعلى الشاشة، وزر قدرة على شكل صاعقة في الركن الأسفل الأيمن',
             "Subway Sprint 3D : le coureur vu de dos sur une voie de métro à trois couloirs, deux rames bloquant les couloirs de gauche et de droite devant lui, des immeubles gris de chaque côté sous un ciel bleu pâle, SCORE 000040 en haut à gauche, un compteur de pièces affichant 0 en haut à droite, une barre de progression City 2915m en haut de l'écran et un bouton de capacité en forme d'éclair dans le coin inférieur droit"),
        genre_en="Arcade",
        players=("Not listed by the publisher", "غير مذكور عند الناشر", "Non indiqué par l'éditeur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Arrow keys, or the on-screen buttons on a phone", "مفاتيح الأسهم، أو الأزرار على الشاشة في الهاتف", "Touches fléchées, ou les boutons à l'écran sur téléphone"),
        control2=("Change lane, jump and roll", "غيّر الحارة، واقفز، وتدحرج", "Changez de voie, sautez et roulez"),
    ),
    "mad-racing-hill-climb": dict(
        title="Mad Racing: Hill Climb",
        alt="mad racing hill climb",
        category=("Arcade", "أركيد", "Arcade"),
        embed="https://play.gamepix.com/mad-racing-hill-climb/embed?sid=99N79",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Mad Racing: Hill Climb: a red open-top jeep with a driver inside, seen from the side as it rolls down a grey rocky slope, gold coins on the hillside in front of and behind it, a green star badge below the slope, a teal misty pine forest behind, white flecks in the air, and the checkered flags over the MAD RACING wordmark in the top right corner",
             "Mad Racing: Hill Climb: سيارة جيب حمراء مكشوفة وفيها سائق، من الجانب وهي تنزل على منحدر صخري رمادي، وعملات ذهبية على المنحدر أمامها وخلفها، وشارة نجمة خضراء أسفل المنحدر، وخلفها غابة صنوبر زرقاء مخضرة في ضباب، ونقاط بيضاء في الهواء، وعلمان مربّعان فوق كلمة MAD RACING في الركن الأعلى الأيمن",
             "Mad Racing: Hill Climb : une jeep rouge décapotable avec un conducteur, vue de côté, qui descend une pente rocheuse grise, des pièces dorées sur la pente devant et derrière elle, un badge étoile vert en contrebas, une forêt de pins bleu-vert dans la brume derrière, des flocons blancs dans l'air, et les drapeaux à damier au-dessus du logo MAD RACING dans le coin supérieur droit"),
        genre_en="Arcade",
        players=("Not listed by the publisher", "غير مذكور عند الناشر", "Non indiqué par l'éditeur"),
        platform=("Browser – mobile and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – mobile et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Two on-screen buttons, the accelerator and the brake", "زرّان على الشاشة، دواسة البنزين والفرامل", "Deux boutons à l'écran, l'accélérateur et le frein"),
        control2=("Balance the two so the car climbs each hill without tipping over", "وازِن بين الزرّين لتصعد السيارة كل تلة دون أن تنقلب", "Équilibrez les deux pour que la voiture monte chaque colline sans se renverser"),
    ),
    "sand-truck": dict(
        title="Sand Truck",
        alt="sand truck",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        crumb_href="../../category/puzzle/",
        embed="https://play.gamepix.com/sand-truck/embed?sid=99N79",
        w=559, h=993,
        poster=(559, 993),
        fig=("Sand Truck: a flat pink screen with a white funnel shape at the top held shut by two pins, a small grey dump truck parked at the bottom beside a traffic light showing green, a LEVEL 1 label in the top left corner and a menu button in the top right",
             "Sand Truck: شاشة وردية مسطّحة وفي أعلاها قمع أبيض يسدّ عنقه دبوسان، وفي الأسفل شاحنة قلّاب رمادية صغيرة بجانب إشارة مرور ضوءها أخضر، وعبارة LEVEL 1 في أعلى اليسار وزر قائمة في أعلى اليمين",
             "Sand Truck : un écran rose uni avec un entonnoir blanc en haut retenu par deux épingles, un petit camion benne gris garé en bas à côté d'un feu passé au vert, l'inscription LEVEL 1 dans le coin supérieur gauche et un bouton menu dans le coin supérieur droit"),
        genre_en="Puzzle",
        players=("Not listed by the publisher", "غير مذكور عند الناشر", "Non indiqué par l'éditeur"),
        platform=("Browser – phone, tablet or computer", "المتصفّح – هاتف أو جهاز لوحي أو حاسوب", "Navigateur – téléphone, tablette ou ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
    ),
    "thief-puzzle": dict(
        title="Thief Puzzle",
        alt="thief puzzle",
        category=("Puzzle & Brain", "ألغاز وذكاء", "Réflexion"),
        crumb_href="../../category/puzzle/",
        embed="https://play.gamepix.com/thief-puzzle/embed?sid=99N79",
        w=1920, h=993,
        poster=(1920, 993),
        fig=("Thief Puzzle: a flat cartoon street with a stickman thief standing on a tan ledge at the top and a green dashed guide running from his arm down to a briefcase on the pavement, a passer-by in a hat holding a phone below him, a blue sign on a post to the right, a Level 1 label in the bottom left corner, a back arrow top left and a gear top right",
             "Thief Puzzle: شارع كرتوني مسطّح يقف فيه لصّ من شخصيات العصا على حافة رملية في الأعلى، وخط أخضر متقطّع ينزل من ذراعه إلى حقيبة على الرصيف، وتحته مارّة بقبعة يمسك هاتفه، وعلى اليمين لوحة زرقاء على عمود، وفي أسفل اليسار عبارة Level 1 وسهم رجوع في أعلى اليسار وترس في أعلى اليمين",
             "Thief Puzzle : une rue cartoon en aplats avec un voleur en personnage bâton debout sur un rebord beige en haut et un guide vert en pointillés qui descend de son bras jusqu'à une mallette sur le trottoir, un passant au chapeau tenant un téléphone en dessous, un panneau bleu sur un poteau à droite, l'inscription Level 1 dans le coin inférieur gauche, une flèche retour en haut à gauche et un engrenage en haut à droite"),
        genre_en="Puzzle",
        players=("Not listed by the publisher", "غير مذكور عند الناشر", "Non indiqué par l'éditeur"),
        platform=("Browser – phone, tablet or computer", "المتصفّح – هاتف أو جهاز لوحي أو حاسوب", "Navigateur – téléphone, tablette ou ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Drag the green guide to move the thief's arm", "اسحب الخط الأخضر لتحرّك ذراع اللصّ", "Faites glisser le guide vert pour déplacer le bras du voleur"),
        control2=("The line is the route, so keep it clear of the guards and the sensors", "الخط هو المسار، فاجعله بعيداً عن الحرّاس والحسّاسات", "La ligne est le trajet : gardez-la à l'écart des gardes et des détecteurs"),
    ),
    "table-tennis-rivals": dict(
        title="Table Tennis Rivals",
        alt="table tennis rivals",
        category=("Sports", "رياضة", "Sport"),
        embed="https://html5.gamemonetize.co/l9dcpax6kjhn1qirnucqrbsarau40zru/",
        crumb_href="../../category/sports/",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Table Tennis Rivals: a blue table with a red surround seen from behind the near bat, a rally in progress, flat cartoon spectators packed behind the table and a scoreboard at the left reading 0-0",
             "Table Tennis Rivals: طاولة زرقاء بإطار أحمر من خلف المضرب القريب، والكرة في وسط التبادل، وجمهور كرتوني مسطّح خلف الطاولة، ولوحة نتيجة على اليسار تقرأ 0-0",
             "Table Tennis Rivals : une table bleue entourée de rouge vue depuis la raquette du premier plan, un échange en cours, des spectateurs cartoon à plat derrière la table et un tableau de score à gauche affichant 0-0"),
        genre_en="Sports",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – phone and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – téléphone et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse to aim the bat, Space or W to serve, P to pause", "الفأرة لتوجيه المضرب، وSpace أو W للإرسال، وP للإيقاف", "Souris pour viser, Espace ou W pour servir, P pour la pause"),
        control2=("On a phone: drag the bat into place, then swipe up through the ball", "على الهاتف: اسحب المضرب إلى مكانه ثم اسحب للأعلى عبر الكرة", "Sur téléphone : faites glisser la raquette, puis balayez vers le haut dans le ballon"),
        h1={"en": "Table Tennis Rivals: fifteen rivals, three nights, first to seven",
            "ar": "خمسة عشر منافسًا وثلاث ليالٍ وأول من يصل إلى سبع نقاط في Table Tennis Rivals",
            "fr": "Table Tennis Rivals : quinze rivaux, trois soirées, premier à sept points"},
    ),

    "grim-spell": dict(
        title="Grim Spell",
        alt="grim spell",
        category=("Action", "أكشن", "Action"),
        embed="https://html5.gamemonetize.co/ntarb0si3u09hs06ikfzrs3az3nj5289/",
        crumb_href="../../category/action/",
        w=800, h=600,
        poster=(800, 600),
        fig=("Grim Spell: a small armoured wizard in a dark cloak standing in a green field with grass tufts, a health bar and level badge at the top left, a zeroed timer at the top and a row of blue XP gems lying on the ground around him",
             "Grim Spell: ساحر صغير في رداء داكن ودرع يقف في حقل أخضر به خصلات عشب، وشريط صحة ولافتة مستوى في أعلى اليسار، ومؤقّت على صفر في الأعلى، وصف من جواهر الخبرة الزرقاء ملقاة على الأرض حوله",
             "Grim Spell : un petit sorcier en armure et cape sombre dans un champ vert avec des touffes d'herbe, une barre de vie et un badge de niveau en haut à gauche, un chronomètre à zéro en haut, et des gemmes d'XP bleues au sol autour de lui"),
        genre_en="Action",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – phone and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – téléphone et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("WASD or the arrow keys to move, 1 2 3 or A D Enter to pick an upgrade, P to pause", "WASD أو الأسهم للحركة، و1 2 3 أو A D Enter لاختيار ترقية، وP للإيقاف", "WASD ou les flèches pour se déplacer, 1 2 3 ou A D Enter pour choisir une amélioration, P pour la pause"),
        control2=("Spells fire on their own at the nearest enemy; on a phone you drag anywhere to move", "الضربات تخرج وحدها على أقرب عدو، وعلى الهاتف تسحب في أي مكان للحركة", "Les sorts partent seuls vers l'ennemi le plus proche ; sur téléphone on glisse n'importe où pour se déplacer"),
        h1={"en": "Grim Spell: you never press a button to attack, only to survive",
            "ar": "Grim Spell: مش هتضغط زرار للهجوم، بس للنجاة",
            "fr": "Grim Spell : on n'appuie jamais pour attaquer, seulement pour survivre"},
    ),
    "tiny-ball-2": dict(
        title="Tiny Ball 2",
        alt="tiny ball 2",
        category=("Puzzle", "ألغاز", "Puzzle"),
        embed="https://html5.gamemonetize.co/si3kn783venspzqwrmfg4blxv0gvv0on/",
        crumb_href="../../category/puzzle/",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Tiny Ball 2 level 1: a smiling yellow ball on a small platform at the left under an arrow, a corridor of green blocks running right with a yellow star standing inside it, a tall column of green blocks on the right, LEVEL 01 and IN 1 SHOT in the top left, a timer reading 00:04 in the top centre, a coin counter with restart and pause buttons across the top, waterfalls and floating stone islands on both sides, and a banner along the bottom reading DRAG BACK · RELEASE TO SHOOT",
             "Tiny Ball 2 المستوى الأول: كرة صفراء مبتسمة على منصّة صغيرة على الشمال تحت سهم، وممر من مكعبات خضراء يمتد لليمين وفي وسطه نجمة صفراء، وعمود طويل من المكعبات الخضراء على اليمين، وفي أعلى اليسار LEVEL 01 وعبارة IN 1 SHOT، وفي أعلى الوسط مؤقّت يقرأ 00:04، وعدّاد عملات وزرّا إعادة وتوقّف في الأعلى، وشلالات وجزر حجرية طائرة على الجانبين، وشريط في الأسفل يقرأ DRAG BACK · RELEASE TO SHOOT",
             "Tiny Ball 2 niveau 1 : une balle jaune souriante sur une petite plateforme à gauche sous une flèche, un couloir de blocs verts vers la droite avec une étoile jaune au milieu, une haute colonne de blocs verts à droite, LEVEL 01 et IN 1 SHOT en haut à gauche, un chronomètre affichant 00:04 en haut au centre, un compteur de pièces avec les boutons recommencer et pause en haut, des cascades et des îles de pierre flottantes sur les côtés, et une bannière en bas indiquant DRAG BACK · RELEASE TO SHOOT"),
        genre_en="Puzzle",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – phone and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – téléphone et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Drag back from the ball and release to shoot; the pull sets the angle and the power", "اسحب من الكورة للخلف وأفلت للضرب، والسحبة هي اللي تحدد الزاوية والقوة", "Glissez la balle vers l'arrière et relâchez pour tirer ; le geste fixe l'angle et la puissance"),
        control2=("You can start the drag anywhere on the screen, so your thumb does not have to sit on the ball", "تقدر تبدأ السحب من أي مكان على الشاشة، فمش لازم صباعك يبقى على الكورة", "On peut commencer le glissement n'importe où sur l'écran, le pouce n'a pas besoin d'être sur la balle"),
        h1={"en": "Tiny Ball 2: one pull, one star, and eighty levels built on that",
            "ar": "Tiny Ball 2: سحبة واحدة ونجمة واحدة وتمانين مستوى مبنيين على الفكرة دي",
            "fr": "Tiny Ball 2 : un tir, une étoile, et quatre-vingts niveaux bâtis là-dessus"},
    ),

    "pastel-swipe-trails": dict(
        title="Pastel Swipe Trails",
        alt="pastel swipe trails",
        category=("Puzzle", "ألغاز", "Puzzle"),
        embed="https://html5.gamemonetize.co/toazoh46r2u44xbtm7heb835i39jtuv0/",
        crumb_href="../../category/puzzle/",
        w=1280, h=720,
        poster=(1280, 720),
        fig=('Pastel Swipe Trails: a pastel house seen from the front with a dark grey roof and a pale sky behind, a grid of square wall tiles mostly painted mint green with two still white in the middle, a small green painter with big eyes and a roller standing at the bottom right, LEVEL 1 in a pill at the top and FACE 1/2 above a progress bar at the bottom',
             'Pastel Swipe Trails: بيت باستيل من قدّامه، بسقف رمادي غامق وسما فاتحة وراه، وشبكة بلاطات مربعة معظمها متلوّن أخضر فستقي وبلاطتين لسه أبيض في النص، ورسّام صغير أخضر بعينين كبيرتين ورول واقف تحت على اليمين، وLEVEL 1 في كبسولة فوق وFACE 1/2 فوق شريط تقدّم تحت',
             "Pastel Swipe Trails : une maison pastel vue de face avec un toit gris foncé et un ciel pâle derrière, une grille de carreaux dont la plupart sont peints en vert menthe et deux encore blancs au milieu, un petit peintre vert aux grands yeux avec un rouleau en bas à droite, LEVEL 1 dans une pastille en haut et FACE 1/2 au-dessus d'une barre de progression en bas"),
        genre_en="Puzzle",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – phone and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – téléphone et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Swipe quickly across the screen to walk the painter and paint the tiles; a slow drag does nothing", "اسحب بسرعة على الشاشة عشان الرسّام يمشي ويلوّن البلاطات؛ السحب البطيء مابيعملش حاجة", "Balayez rapidement l'écran pour faire marcher le peintre et peindre les carreaux ; un glissement lent ne fait rien"),
        control2=("Keep your flicks on the wall: a flick downwards walks the painter off the front of the house, and a flick upwards brings him back", "خلّي فليكاتك على الحيطة: الفليكة لتحت بتطلّع الرسّام من قدّام البيت، وفليكة لفوق بترجّعه", "Gardez vos gestes vers le mur : un geste vers le bas fait sortir le peintre devant la maison, un geste vers le haut le ramène"),
        h1={"en": 'Pastel Swipe Trails: one pastel house, two walls of white tiles, and a flick that has to be fast',
            "ar": 'Pastel Swipe Trails: بيت باستيل وحيطة بلاطات أبيض وفليكة لازم تكون سريعة',
            "fr": 'Pastel Swipe Trails : une maison pastel, deux murs de carreaux blancs, et un geste qui doit être rapide'},
    ),

    "jungle-run": dict(
        title="Jungle Run",
        alt="jungle run",
        category=("Arcade", "أركيد", "Arcade"),
        crumb_href="../../category/arcade/",
        embed="https://html5.gamemonetize.co/jjz8bm7tz6gyjp5anavqu0bux8fuseto/",
        w=1280, h=720,
        poster=(1280, 720),
        fig=('Jungle Run: a low-poly jungle temple path seen from behind a running adventurer in a wide straw hat and an orange backpack, a long stone walkway stretching away towards a stone gateway arch, low brick walls and pale flat ledges on both sides, thick round-canopy trees and a striped waterfall running down the walls',
             'Jungle Run: مسار معبد في غابة ثلاثية الأبعاد من ورا مغامر بيجري لابس قبعة قش عريضة وشنطة ضهر برتقالي، وممشى حجري طويل بيمتد ناحية بوابة حجرية، وحواجز طوب واطية وأسطح فاتحة على الجنبين، وشجر مدوّر كثيف وشلال مخطط بينزل على الحيطة',
             "Jungle Run : un chemin de temple dans une jungle en blocs facettés, vu de derrière un aventurier qui court, chapeau de paille et sac à dos orange, une longue allée de pierre qui s'étire vers une arche de pierre, des murets de briques et des corniches claires de chaque côté, des arbres à canopée ronde et une cascade rayée qui descend sur les murs"),
        genre_en="Arcade",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – phone and desktop", "المتصفّح – هاتف وحاسب", "Navigateur – téléphone et ordinateur"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Swipe left or right to change lane and to turn at a junction, swipe up to jump and swipe down to slide; on a keyboard the arrow keys or A and D do the same, with space to jump", "اسحب شمال أو يمين لتغيير الحارة واللفّ عند المفترق، واسحب لفوق عشان تنطّ ولتحت عشان تتزحلق؛ وعلى الكيبورد أسهم الاتجاهات أو A وD، وspace للقفز", "Balayez à gauche ou à droite pour changer de voie et tourner à une intersection, vers le haut pour sauter et vers le bas pour glisser ; au clavier les flèches ou A et D, avec espace pour sauter"),
        control2=("The run starts on its own and the speed climbs, so the same obstacle arrives sooner the longer you survive", "الجولة بتبدأ لوحدها والسرعة بتزيد، فالحاجز نفسه بييجي أسرع كل ما تعيش أطول", "La course démarre toute seule et la vitesse monte, donc le même obstacle arrive plus vite plus vous survivez longtemps"),
        h1={"en": 'Jungle Run: three lanes, a stone path above a canyon, and a distance counter that does not stop',
            "ar": 'Jungle Run: تلات حارات ومسار حجر فوق وادي وعدّاد مسافة ما بيقفش',
            "fr": "Jungle Run : trois voies, un chemin de pierre au-dessus d'un canyon, et un compteur qui ne s'arrête pas"},
    ),

    "stronghold-saladin-online": dict(
        title="Stronghold Saladin Online",
        alt="stronghold saladin online",
        category=("Strategy", "استراتيجية", "Stratégie"),
        crumb_href="../../category/strategy/",
        embed="https://boxgames.online/play/saladin/castle",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Stronghold Saladin Online: two low-poly armies locked together on a grassy plain, soldiers with green rings and soldiers with red rings standing inside each other's reach, spearmen holding pikes straight up, horsemen carrying red and white banners, a dead horse on the ground, archers in the foreground with their bows drawn, and the battle HUD across the top showing gold, both armies' soldier counts and a five-minute timer",
             "Stronghold Saladin Online: جيشين ثلاثي الأبعاد متلاحمين على أرض عشبية، جنود بحلقات خضرا وجنود بحلقات حمرا واقفين في مدى بعض، رمّاحين شايلين رماح لفوق، فرسان شايلين بيارق حمرا وبيضا، حصان ميت على الأرض، رماة في المقدمة ساحبين أقواسهم، وشريط الحالة فوق بيوضّح الدهب وعدد جنود الجيشين وعداد خمس دقايق",
             "Stronghold Saladin Online : deux armées en blocs facettés au corps à corps sur une plaine herbeuse, des soldats aux anneaux verts et des soldats aux anneaux rouges à portée les uns des autres, des piquiers tenant leurs piques dressées, des cavaliers portant des bannières rouges et blanches, un cheval mort au sol, des archers au premier plan l'arc tendu, et l'interface de bataille en haut avec l'or, l'effectif des deux armées et un chronomètre de cinq minutes"),
        genre_en="Strategy",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – desktop and phone", "المتصفّح – حاسب وهاتف", "Navigateur – ordinateur et téléphone"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Point and click or tap on the field to move and attack, and the buttons along the bottom give the orders: Charge!, Hold the camp, Raise more, Select army and Saladin's call", "اضغط أو المس أرض المعركة للتحرك والهجوم، والأزرار اللي تحت بتدي الأوامر: Charge! وHold the camp وRaise more وSelect army وSaladin's call", "Cliquez ou touchez le champ pour déplacer et attaquer, et les boutons du bas donnent les ordres : Charge!, Hold the camp, Raise more, Select army et Saladin's call"),
        control2=("Each unit costs supply from a pool that refills, so the army you can raise in six minutes is a budget decision, not a wish list", "كل وحدة بتاخد من رصيد الإمداد اللي بيترجع، فالجيش اللي تعرفه في ست دقايق قرار ميزانية مش قائمة أمنيات", "Chaque unité coûte de l'approvisionnement puisé dans une réserve qui se recharge : l'armée levée en six minutes est un budget, pas une liste de souhaits"),
        h1={"en": "Stronghold Saladin Online: two armies, six minutes, and a supply pool that decides the fight",
            "ar": "صلاح الدين اون لاين: جيشين وست دقايق ورصيد إمداد بيحدد المعركة",
            "fr": "Stronghold Saladin Online : deux armées, six minutes, et une réserve d'approvisionnement qui décide du combat"},
    ),
    "traffic-tuners": dict(
        title="Traffic Tuners",
        alt="traffic tuners",
        category=("Racing", "\u0633\u0628\u0627\u0642", "Course"),
        crumb_href="../../category/racing/",
        embed="https://html5.gamemonetize.co/iisu1u5h78nrg3t6ep756sl3i6slnlyw/",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Traffic Tuners in a run on Sunset Highway: an orange sports car in the centre lane at 179 km/h, a blue sedan and a grey van in the traffic ahead, palm trees along both sides of the road, the sun setting over the water behind them, and the heads-up display reading 193 metres, 364 coins and level 1 of 5",
             "Traffic Tuners في جولة على طريق الغروب: عربية رياضية برتقالية في الحارة الوسطى على سرعة 179 كم/س، وأمامها سيدان أزرق وفان رمادي وسط الزحام، ونخل على جنبي الطريق، والشمس غاربة فوق المية وراهم، وعلى الشاشة 193 مترًا و364 عملة والمستوى 1 من 5",
             "Traffic Tuners pendant une course sur Sunset Highway : une voiture de sport orange dans la voie centrale à 179 km/h, une berline bleue et une camionnette grise dans le trafic devant, des palmiers de chaque côté de la route, le soleil couchant sur l'eau derrière eux, et l'affichage indiquant 193 mètres, 364 pièces et le niveau 1 sur 5"),
        genre_en="Racing",
        players=("1 player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "1 joueur"),
        platform=("Browser \u2013 mobile and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u062d\u0627\u0633\u0628", "Navigateur \u2013 mobile et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Keyboard or finger", "\u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d \u0623\u0648 \u0625\u0635\u0628\u0639", "Clavier ou doigt"),
        control2=("Arrows or WASD to drive and steer, Space to brake", "\u0627\u0644\u0623\u0633\u0647\u0645 \u0623\u0648 WASD \u0644\u0644\u0642\u064a\u0627\u062f\u0629 \u0648\u0627\u0644\u062a\u0648\u062c\u064a\u0647\u060c \u0648\u0627\u0644\u0645\u0633\u0627\u0641\u0629 \u0644\u0644\u0641\u0631\u0645\u0644\u0629", "Fl\u00e8ches ou WASD pour conduire et diriger, Espace pour freiner"),
    ),
    "roadracer2": dict(
        title="Road Racer 2",
        alt="road racer 2",
        category=("Racing", "\u0633\u0628\u0627\u0642\u0627\u062a", "Course"),
        crumb_href="../../category/racing/",
        embed="https://html5.gamemonetize.co/zru2a1xcmbfoa11pq8nqlce2dzfes58a/",
        w=800, h=600,
        poster=(1600, 1200),
        fig=("Road Racer 2 in play: a blue car near the bottom of a two-lane road seen from above, two red traffic cars ahead of it, a dashed white centre line, red and white kerb stripes along both edges, a faint dot grid on the dark ground either side, and the display reading SCORE: 202 top left and HIGH SCORE: 0 top right",
             "Road Racer 2 في اللعب: عربية زرقا قريب من تحت طريق بحارتين منظور من فوق، وقدامها عربيتان حمراوان وسط الزحام، وخط أبيض متقطّع في النص، وشرايط حمرا وبيضا على جنبي الطريق، وشبكة نقط باهتة على الأرض الغامقة على الجناب، وعلى الشاشة SCORE: 202 فوق على الشمال وHIGH SCORE: 0 فوق على اليمين",
             "Road Racer 2 en jeu : une voiture bleue près du bas d'une route à deux voies vue de dessus, deux voitures rouges devant elle dans le trafic, une ligne blanche discontinue au centre, des bandes rouges et blanches le long des deux bords, un fin quadrillage de points sur le sol sombre alentour, et l'affichage SCORE: 202 en haut à gauche et HIGH SCORE: 0 en haut à droite"),
        genre_en="Racing",
        players=("1 player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "1 joueur"),
        platform=("Browser \u2013 mobile and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u062d\u0627\u0633\u0628", "Navigateur \u2013 mobile et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Keyboard or finger", "\u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d \u0623\u0648 \u0625\u0635\u0628\u0639", "Clavier ou doigt"),
        control2=("Left and right arrows to steer, or a tap on either side of the screen", "\u0627\u0644\u0633\u0647\u0645 \u0627\u0644\u064a\u0645\u064a\u0646 \u0648\u0627\u0644\u0634\u0645\u0627\u0644 \u0644\u0644\u062a\u0648\u062c\u064a\u0647\u060c \u0623\u0648 \u0644\u0645\u0633\u0629 \u0639\u0644\u0649 \u0623\u064a \u062c\u0646\u0628 \u0645\u0646 \u0627\u0644\u0634\u0627\u0634\u0629", "Fl\u00e8ches gauche et droite pour diriger, ou une touche sur l'un des c\u00f4t\u00e9s de l'\u00e9cran"),
    ),
    "escapethepolice": dict(
        title="Escape the Police",
        alt="escape the police",
        category=("Racing", "\u0633\u0628\u0627\u0642\u0627\u062a", "Course"),
        crumb_href="../../category/racing/",
        embed="https://html5.gamemonetize.co/2lzr44fn0gin4uqxgjfqcbqt1ul43r6h/",
        w=800, h=600,
        poster=(1600, 1200),
        fig=("Escape the Police in play: a three-lane road seen from above with blue tarmac, dashed white lane lines and solid yellow edges, green grass either side, a glowing cyan player car at the bottom with a red car and a purple car beside it, a red and a yellow car ahead, and the display reading Score: 70, a gold key at 0 and Speed: 7",
             "Escape the Police في اللعب: طريق بتلات حارات منظور من فوق، أسفلت أزرق وخطوط بيضا متقطّعة وحدود صفرا، ونجيلة خضرا على الجناب، وعربية اللاعب سماوي مضوّية تحت في النص وجنبها عربية حمرا وموف، وقدامها حمرا وصفرا، وعلى الشاشة Score: 70 ومفتاح ذهبي عند 0 وSpeed: 7",
             "Escape the Police en jeu : une route à trois voies vue de dessus, bitume bleu, lignes blanches discontinues et bords jaunes pleins, herbe verte de chaque côté, une voiture de joueur cyan lumineuse en bas avec une voiture rouge et une violette à côté, une rouge et une jaune devant, et l'affichage Score: 70, une clé dorée à 0 et Speed: 7"),
        genre_en="Racing",
        players=("1 player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "1 joueur"),
        platform=("Browser \u2013 desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u062d\u0627\u0633\u0628", "Navigateur \u2013 ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Keyboard", "\u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d", "Clavier"),
        control2=("WASD or the arrow keys to move", "WASD \u0623\u0648 \u0627\u0644\u0623\u0633\u0647\u0645 \u0644\u0644\u062d\u0631\u0643\u0629", "WASD ou les fl\u00e8ches pour se d\u00e9placer"),
    ),
    "car-parking-parkverse": dict(
        title="Car Parking: ParkVerse",
        alt="car parking parkverse",
        category=("Racing", "\u0633\u0628\u0627\u0642\u0627\u062a", "Course"),
        crumb_href="../../category/racing/",
        embed="https://html5.gamemonetize.co/qgl6l10121ydiwvsjdrxa6tmy93yn2xn/",
        w=800, h=600,
        poster=(1600, 1200),
        fig=("Car Parking: ParkVerse on level one: an orange Mini Cooper S seen from behind in the middle of a paved city car park, a red and a teal car parked in marked bays beside it, palms and lamp posts at the edge of the lot, and towers behind",
             "Car Parking: ParkVerse في المستوى الأول: ميني كوبر S برتقالية منظور من ورا في وسط جراج مدينة مفروش، وجنبها عربية حمرا وتيركواز مركونة في خانات مرسومة، ونخل وأعمدة نور على حرف الجراج، وأبراج ورا",
             "Car Parking: ParkVerse au niveau un : une Mini Cooper S orange vue de derri\u00e8re au milieu d'un parking de ville bitum\u00e9, une voiture rouge et une bleu canard gar\u00e9es dans des places trac\u00e9es \u00e0 c\u00f4t\u00e9, des palmiers et des lampadaires au bord du parking, et des tours derri\u00e8re"),
        genre_en="Racing",
        players=("1 player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "1 joueur"),
        platform=("Browser \u2013 mobile and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u062d\u0627\u0633\u0628", "Navigateur \u2013 mobile et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Mouse, finger or keyboard", "\u0641\u0623\u0631\u0629 \u0623\u0648 \u0625\u0635\u0628\u0639 \u0623\u0648 \u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d", "Souris, doigt ou clavier"),
        control2=("WASD or the arrow keys to drive and steer, measured in play", "WASD \u0623\u0648 \u0627\u0644\u0623\u0633\u0647\u0645 \u0644\u0644\u0642\u064a\u0627\u062f\u0629 \u0648\u0627\u0644\u062a\u0648\u062c\u064a\u0647\u060c \u0645\u0642\u064a\u0633 \u0641\u064a \u0627\u0644\u0644\u0639\u0628", "WASD ou les fl\u00e8ches pour conduire et diriger, mesur\u00e9 en jeu"),
    ),
    "light-heist-laser-lab": dict(
        title="Light Heist: Laser Lab",
        alt="light heist laser lab",
        category=("Puzzle", "\u0623\u0644\u063a\u0627\u0632", "Puzzle"),
        crumb_href="../../category/puzzle/",
        embed="https://html5.gamemonetize.co/xmsanq03dlcckj3sqa9i6t1a08udrfqk/",
        w=960, h=600,
        poster=(960, 600),
        fig=("Light Heist: Laser Lab in its tutorial level: a grid of dark wall panels edged in cyan light, a golden crystal floating in the middle over a glow, two vertical red laser beams across the room, a small robot guard with a glowing blue eye at the bottom left, a portal with a yellow diamond in the top right, and the screen reading LAB 01 / THE QUIET JOB with WASD / ARROWS MOVE at the top left and RESTART and PAUSE at the top right",
             "Light Heist: Laser Lab \u0641\u064a \u0645\u0633\u062a\u0648\u0649 \u0627\u0644\u0634\u0631\u062d: \u0634\u0628\u0643\u0629 \u0623\u0644\u0648\u0627\u062d \u062d\u064a\u0637\u0629 \u063a\u0627\u0645\u0642\u0629 \u0645\u062d\u062f\u0651\u062f\u0629 \u0628\u0636\u0648\u0621 \u0633\u0645\u0627\u0648\u064a\u060c \u0648\u0643\u0631\u064a\u0633\u062a\u0627\u0644\u0629 \u0630\u0647\u0628\u064a\u0629 \u0639\u0627\u064a\u0645\u0629 \u0641\u064a \u0627\u0644\u0646\u0635 \u0641\u0648\u0642 \u0648\u0647\u062c\u060c \u0648\u0634\u0639\u0627\u0639\u0627 \u0644\u064a\u0632\u0631 \u0623\u062d\u0645\u0631\u0627\u0646 \u0648\u0627\u0642\u0641\u0627\u0646 \u0641\u064a \u0627\u0644\u0623\u0648\u0636\u0629\u060c \u0648\u0631\u0648\u0628\u0648\u062a \u062d\u0627\u0631\u0633 \u0635\u063a\u064a\u0631 \u0628\u0639\u064a\u0646 \u0632\u0631\u0642\u0627 \u0645\u0636\u0648\u0651\u064a\u0629 \u062a\u062d\u062a \u0639\u0644\u0649 \u0627\u0644\u0634\u0645\u0627\u0644\u060c \u0648\u0628\u0648\u0627\u0628\u0629 \u0641\u064a\u0647\u0627 \u0645\u0639\u064a\u0651\u0646 \u0623\u0635\u0641\u0631 \u0641\u0648\u0642 \u0639\u0644\u0649 \u0627\u0644\u064a\u0645\u064a\u0646\u060c \u0648\u0639\u0644\u0649 \u0627\u0644\u0634\u0627\u0634\u0629 LAB 01 / THE QUIET JOB \u0648WASD / ARROWS MOVE \u0641\u0648\u0642 \u0639\u0644\u0649 \u0627\u0644\u0634\u0645\u0627\u0644 \u0648RESTART \u0648PAUSE \u0641\u0648\u0642 \u0639\u0644\u0649 \u0627\u0644\u064a\u0645\u064a\u0646",
             "Light Heist: Laser Lab dans son niveau tutoriel : une grille de panneaux muraux sombres cern\u00e9s de lumi\u00e8re cyan, un cristal dor\u00e9 qui flotte au centre au-dessus d'une lueur, deux faisceaux laser rouges verticaux dans la salle, un petit robot garde \u00e0 l'\u0153il bleu lumineux en bas \u00e0 gauche, un portail au losange jaune en haut \u00e0 droite, et l'\u00e9cran indiquant LAB 01 / THE QUIET JOB avec WASD / ARROWS MOVE en haut \u00e0 gauche et RESTART et PAUSE en haut \u00e0 droite"),
        genre_en="Puzzle",
        players=("1 player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "1 joueur"),
        platform=("Browser \u2013 desktop with a keyboard", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u062d\u0627\u0633\u0648\u0628 \u0628\u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d", "Navigateur \u2013 ordinateur avec clavier"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Keyboard", "\u0644\u0648\u062d\u0629 \u0645\u0641\u0627\u062a\u064a\u062d", "Clavier"),
        control2=("WASD or the arrow keys to move, R to restart, Escape to pause", "WASD \u0623\u0648 \u0627\u0644\u0623\u0633\u0647\u0645 \u0644\u0644\u062d\u0631\u0643\u0629\u060c \u0648R \u0644\u0644\u0625\u0639\u0627\u062f\u0629\u060c \u0648Escape \u0644\u0644\u0625\u064a\u0642\u0627\u0641", "WASD ou les fl\u00e8ches pour bouger, R pour recommencer, \u00c9chap pour la pause"),
    ),
    "zombie-drop-2": dict(
        title="Zombie Drop 2",
        alt="zombie drop 2",
        category=("Puzzle", "\u0623\u0644\u063a\u0627\u0632", "Puzzle"),
        crumb_href="../../category/puzzle/",
        embed="https://html5.gamemonetize.co/1vw7b9870yqbvqlay8ul0jvidy9gf25w/",
        w=1280, h=720,
        poster=(1280, 720),
        fig=("Zombie Drop 2 on level one: a green cartoon zombie in a red shirt standing on top of a stack of wooden crates, a purple bone-shaped block inside the stack, a teal metal platform with a gauge below, three speech bubbles reading TAP BLOCKS TO BREAK THEM, LAND ON THE METAL PLATFORM and REMOVE EVERY BLOCK, a BLOCKS 7 counter and three stars at the top left, a TAP TO SHOCK THE ZOMBIE button at the top right, pause and home buttons at the bottom left, and LEVEL 1 in the middle",
             "Zombie Drop 2 \u0641\u064a \u0627\u0644\u0645\u0633\u062a\u0648\u0649 \u0627\u0644\u0623\u0648\u0644: \u0632\u0648\u0645\u0628\u064a \u0643\u0631\u062a\u0648\u0646\u064a \u0623\u062e\u0636\u0631 \u0628\u0642\u0645\u064a\u0635 \u0623\u062d\u0645\u0631 \u0648\u0627\u0642\u0641 \u0641\u0648\u0642 \u0643\u0648\u0645 \u0628\u0644\u0648\u0643\u0627\u062a \u062e\u0634\u0628\u064a\u0629\u060c \u0648\u062c\u0648\u0647 \u0627\u0644\u0643\u0648\u0645\u0629 \u0628\u0644\u0648\u0643\u0629 \u0628\u0646\u0641\u0633\u062c\u064a\u0629 \u0639\u0644\u0649 \u0634\u0643\u0644 \u0639\u0638\u0645\u0629\u060c \u0648\u062a\u062d\u062a\u0647\u0627 \u0645\u0646\u0635\u0629 \u0645\u0639\u062f\u0646\u064a\u0629 \u062a\u064a\u0631\u0643\u0648\u0627\u0632 \u0641\u064a\u0647\u0627 \u0639\u062f\u0651\u0627\u062f\u060c \u0648\u062a\u0644\u0627\u062a \u0641\u0642\u0627\u0639\u0627\u062a \u0645\u0643\u062a\u0648\u0628 \u0641\u064a\u0647\u0627 \u0643\u0633\u0651\u0631 \u0627\u0644\u0628\u0644\u0648\u0643\u0627\u062a \u0648\u0646\u0632\u0651\u0644 \u0627\u0644\u0632\u0648\u0645\u0628\u064a \u0639\u0644\u0649 \u0627\u0644\u0645\u0646\u0635\u0629 \u0648\u0634\u064a\u0644 \u0643\u0644 \u0627\u0644\u0628\u0644\u0648\u0643\u0627\u062a\u060c \u0648\u0641\u0648\u0642 \u0639\u0644\u0649 \u0627\u0644\u0634\u0645\u0627\u0644 \u0639\u062f\u0651\u0627\u062f BLOCKS 7 \u0648\u062a\u0644\u0627\u062a \u0646\u062c\u0648\u0645\u060c \u0648\u0641\u0648\u0642 \u0639\u0644\u0649 \u0627\u0644\u064a\u0645\u064a\u0646 \u0632\u0631 TAP TO SHOCK THE ZOMBIE\u060c \u0648\u062a\u062d\u062a \u0639\u0644\u0649 \u0627\u0644\u0634\u0645\u0627\u0644 \u0623\u0632\u0631\u0627\u0631 \u0627\u0644\u0625\u064a\u0642\u0627\u0641 \u0648\u0627\u0644\u0631\u0626\u064a\u0633\u064a\u0629\u060c \u0648\u0641\u064a \u0627\u0644\u0646\u0635 LEVEL 1",
             "Zombie Drop 2 au niveau un : un zombie cartoon vert en chemise rouge debout sur une pile de caisses en bois, un bloc violet en forme d'os dans la pile, une plateforme m\u00e9tallique bleu canard avec une jauge en dessous, trois bulles indiquant TAP BLOCKS TO BREAK THEM, LAND ON THE METAL PLATFORM et REMOVE EVERY BLOCK, un compteur BLOCKS 7 et trois \u00e9toiles en haut \u00e0 gauche, un bouton TAP TO SHOCK THE ZOMBIE en haut \u00e0 droite, pause et accueil en bas \u00e0 gauche, et LEVEL 1 au milieu"),
        genre_en="Puzzle",
        players=("1 player", "\u0644\u0627\u0639\u0628 \u0648\u0627\u062d\u062f", "1 joueur"),
        platform=("Browser \u2013 mobile and desktop", "\u0627\u0644\u0645\u062a\u0635\u0641\u0651\u062d \u2013 \u0647\u0627\u062a\u0641 \u0648\u062d\u0627\u0633\u0628", "Navigateur \u2013 mobile et ordinateur"),
        price=("Completely free", "\u0645\u062c\u0627\u0646\u064a \u0628\u0627\u0644\u0643\u0627\u0645\u0644", "Enti\u00e8rement gratuit"),
        control=("Tap or click", "\u062f\u0648\u0633 \u0623\u0648 \u0646\u0642\u0631\u0629 \u0628\u0627\u0644\u0645\u0627\u0648\u0633", "Tap ou clic"),
        control2=("Tap the blocks to break them; pause, home, restart and the level arrows are buttons on screen", "\u062f\u0648\u0633 \u0639\u0644\u0649 \u0627\u0644\u0628\u0644\u0648\u0643\u0627\u062a \u0639\u0634\u0627\u0646 \u062a\u062a\u0643\u0633\u0631\u061b \u0648\u0627\u0644\u0625\u064a\u0642\u0627\u0641 \u0648\u0627\u0644\u0631\u0626\u064a\u0633\u064a\u0629 \u0648\u0627\u0644\u0625\u0639\u0627\u062f\u0629 \u0648\u0623\u0633\u0647\u0645 \u0627\u0644\u0645\u0633\u062a\u0648\u0649 \u0623\u0632\u0631\u0627\u0631 \u0639\u0644\u0649 \u0627\u0644\u0634\u0627\u0634\u0629", "Tapez les blocs pour les casser ; pause, accueil, recommencer et les fl\u00e8ches de niveau sont des boutons \u00e0 l'\u00e9cran"),
    ),
    "viper-olith": dict(
        title="Viper Olith",
        alt="viper olith",
        category=("Puzzle", "ألغاز", "Puzzle"),
        crumb_href="../../category/puzzle/",
        cat_slug="puzzle",
        embed="https://html5.gamemonetize.co/64cosd40hqlrlzb4zdc9qcgdzpxbg3p0/",
        w=800, h=600,
        poster=(1200, 900),
        fig=("Viper Olith at level 1, First light: the Viper Olith logo with a snake's head curled into the letter O, Level 1 and First light under it with three red hearts, a coin counter reading 20 beside a back arrow at the top left and a settings gear at the top right, a stone cube standing on a cracked pedestal in a jungle, its faces carved with grooves holding snakes in yellow, green, light green, blue and red, stone carvings in the background, the footer reading Rotate the cube to find clear paths with Drag to rotate under it, and the buttons Undo, Hint and Restart along the bottom",
             "Viper Olith في المستوى الأول First light: شعار Viper Olith وراس تعبان ملتفّة جوّه حرف الـO، وتحته Level 1 وFirst light وتلات قلوب حمرا، وعداد عملات مكتوب فيه 20 جنب سهم رجوع فوق على الشمال وجير إعدادات فوق على اليمين، ومكعب حجر واقف على قاعدة مشقّقة في الغابة، ووشوشه محفورة بمجاري فيها تعابين أصفر وأخضر وأخضر فاتح وأزرق وأحمر، ونقش حجر في الخلفية، وفي الآخر مكتوب Rotate the cube to find clear paths وتحتها Drag to rotate، والأزرار Undo وHint وRestart على طول تحت",
             "Viper Olith au niveau 1, First light : le logo Viper Olith avec une tête de serpent enroulée dans la lettre O, Level 1 et First light en dessous avec trois cœurs rouges, un compteur de pièces à 20 près d'une flèche de retour en haut à gauche et un engrenage de réglages en haut à droite, un cube de pierre posé sur un socle fissuré dans la jungle, ses faces creusées de rainures où dorment des serpents jaune, vert, vert clair, bleu et rouge, des sculptures de pierre en arrière-plan, la ligne Rotate the cube to find clear paths avec Drag to rotate juste en dessous, et les boutons Undo, Hint et Restart en bas"),
        genre_en="Puzzle",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – computer, drag with the mouse", "المتصفّح – حاسوب، والسحب بالفأرة", "Navigateur – ordinateur, glissement à la souris"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse", "فأرة", "Souris"),
        control2=("Drag across the cube to rotate it, and Undo, Hint and Restart sit along the bottom", "اسحب على المكعب عشان تلفّه، وUndo وHint وRestart تحت الشاشة", "Faites glisser sur le cube pour le tourner ; Undo, Hint et Restart tiennent le bas de l'écran"),
    ),
    "liquid-sort-loop-puzzle": dict(
        title="Liquid Loop: Color Sort",
        alt="liquid sort loop puzzle",
        category=("Puzzle", "ألغاز", "Puzzle"),
        crumb_href="../../category/puzzle/",
        cat_slug="puzzle",
        embed="https://html5.gamemonetize.co/lp90c9pvy5hevxosrahge3ex6cxdd4j6/",
        w=720, h=1234,
        poster=(720, 1234),
        fig=("Liquid Loop: Color Sort at level 1: a dark blue screen with Level 1 and Tutorial at the top left, a water drop counter reading 0/6 beside it and a pause button at the top right, a rounded conveyor loop drawn with arrows all the way round it, two glass bottles standing on the belt with red liquid over a dark layer, the line Tap a bottle to pour! with a pointing hand under the bottles, and four round booster buttons along the bottom with small +1, +1, +2 and +1 badges",
             "Liquid Loop: Color Sort في المستوى الأول: شاشة كحلي غامق وفيها Level 1 وTutorial فوق على الشمال، وعداد نقط ميّة مكتوب فيه 0/6 جنبه، وزرار إيقاف فوق على اليمين، وسير متحرك على شكل مستطيل بحواف مدوّرة وعليه أسهم حوالي كل الطريق، وإزازتين زجاج واقفين على السير فيهم أحمر فوق طبقة غامقة، وتحتهم مكتوب Tap a bottle to pour! مع إيد بتشاور، وتحت على طول أربع أزرار مدوّرة وعليها شارات صغيرة +1 و+1 و+2 و+1",
             "Liquid Loop : Color Sort au niveau 1 : un écran bleu sombre avec Level 1 et Tutorial en haut à gauche, un compteur de gouttes à 0/6 à côté et un bouton pause en haut à droite, une boucle de tapis roulant dessinée avec des flèches sur tout le tour, deux flacons de verre posés sur le tapis avec du liquide rouge au-dessus d'une couche sombre, la ligne Tap a bottle to pour! avec une main qui pointe sous les flacons, et quatre boutons ronds en bas avec de petits badges +1, +1, +2 et +1"),
        genre_en="Puzzle",
        players=("1 player", "لاعب واحد", "1 joueur"),
        platform=("Browser – computer, click with the mouse", "المتصفّح – حاسوب، والنقر بالفأرة", "Navigateur – ordinateur, clic à la souris"),
        price=("Completely free", "مجاني بالكامل", "Entièrement gratuit"),
        control=("Mouse", "فأرة", "Souris"),
        control2=("Click a bottle to pour it and its top layer rides the belt; a pause button sits at the top right", "دوس على إزازة عشان تسكبها وطبقتها اللي فوق بتمشي على السير، وزرار إيقاف فوق على اليمين", "Cliquez un flacon pour le verser, sa couche du dessus roule sur le tapis ; un bouton pause est en haut à droite"),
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

def allowance_evidence(slug):
    """What a check actually observed, as the allowance file records it.

    Empty means nobody watched the game being played on the device the row
    lists, so the row cannot support a capability claim on the page.
    """
    parts = _allowance_parts(slug)
    if parts and len(parts) > 5:
        return parts[5].strip()
    return ""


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
    "en": "Free • Runs in the browser on a computer",
    "ar": "مجانية • بدون تحميل • تعمل في المتصفّح على حاسب",
    "fr": "Gratuit • Sans téléchargement • Se joue dans le navigateur sur ordinateur",
}
NEEDS = {
    "en": "Needs a keyboard - play this one on a computer.",
    "ar": "تحتاج لوحة مفاتيح - العبها على حاسب.",
    "fr": "Nécessite un clavier - à jouer sur ordinateur.",
}
# A game whose only input is a mouse must not tell a phone it needs a keyboard.
NEEDS_MOUSE = {
    "en": "Needs a mouse - play this one on a computer.",
    "ar": "تحتاج فأرة - العبها على حاسب.",
    "fr": "Nécessite une souris - à jouer sur ordinateur.",
}

# The third state, and the two shapes it takes. A badge that tells the visitor
# something true and still lets them start the game: the touch game where the
# keyboard is only the desktop path, and the keyboard game the publisher still
# lists for phones. Neither of these gates anything.
INFO_TOUCH = {
    "en": "Plays on touch - the keyboard is optional",
    "ar": "تعمل باللمس - لوحة المفاتيح اختيارية",
    "fr": "Se joue au doigt - le clavier est facultatif",
}
INFO_KEYS = {
    "en": "Needs a keyboard - best on a computer",
    "ar": "تحتاج لوحة مفاتيح - الأفضل على حاسب",
    "fr": "Nécessite un clavier - mieux sur ordinateur",
}
# Absolute, in the poster's top inline-start corner: it must not reflow the Play
# button (measured at 390x844 and 320x568 the circle stays at its own y), and the
# poster is a still, so a corner label is the one place that covers no control.
INFO_CSS = ('.poster .ctl-note{position:absolute;top:8px;inset-inline-start:8px;z-index:3;'
            'font-size:11.5px;font-weight:700;border-radius:999px;padding:4px 10px;'
            'max-width:calc(100% - 16px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;'
            'color:#bff3e8;background:rgba(13,7,36,.82);border:1px solid rgba(45,212,191,.55)}'
            '.poster .ctl-note.warn{color:#ffd9a0;border-color:rgba(255,202,40,.55)}')

# The third state, and the two shapes it takes. A badge that tells the visitor
# something true and still lets them start the game: the touch game where the
# keyboard is only the desktop path, and the keyboard game the publisher still
# lists for phones. Neither of these gates anything.
INFO_TOUCH = {
    "en": "Plays on touch - the keyboard is optional",
    "ar": "تعمل باللمس - لوحة المفاتيح اختيارية",
    "fr": "Se joue au doigt - le clavier est facultatif",
}
INFO_KEYS = {
    "en": "Needs a keyboard - best on a computer",
    "ar": "تحتاج لوحة مفاتيح - الأفضل على حاسب",
    "fr": "Nécessite un clavier - mieux sur ordinateur",
}


def needs_text(slug):
    """The requirement line, worded for the input the allowance actually allows."""
    parts = _allowance_parts(slug)
    toks = {x.strip() for x in parts[1].split(",") if x.strip()} if parts and len(parts) > 1 else set()
    return NEEDS_MOUSE if toks == {"mouse"} else NEEDS

KEYS = {"keyboard", "arrows"}


def control_state(slug):
    """The badge state the allowance implies, and the only place it is decided.

    blocked  no touch path and a desktop-only platform: the page says so before the
             tap and, below the desktop breakpoint, does not start the game.
    touch    a finger token and a keyboard token: solo play works on touch and the
             keyboard is the optional path (a second player, or a desktop). The page
             says so and still starts.
    keys     a keyboard token and no finger token, but the allowance still lists a
             phone platform: the page warns and still starts. Blocking a game the
             publisher lists for phones is the publisher's call, not ours.
    none     everything else: nothing to warn about.
    """
    parts = _allowance_parts(slug)
    if parts is None:
        return "none"
    toks = {x.strip() for x in parts[1].split(",") if x.strip()}
    plat = {x.strip() for x in parts[2].split(",") if x.strip()} if len(parts) > 2 else set()
    if "finger" not in toks and plat == {"desktop"}:
        return "blocked"
    if toks & KEYS:
        if "finger" not in toks:
            return "keys"
        # A touch claim says what a phone can do, so it needs a check behind it.
        # No evidence cell, no badge: the page says nothing rather than something
        # nobody verified. The game still starts on every device.
        return "touch" if allowance_evidence(slug) else "none"
    return "none"


def state_note(slug, lang):
    """The non-blocking badge markup for the two informational states, or ''."""
    st = control_state(slug)
    if st == "touch":
        return '<span class="ctl-note">%s</span>' % INFO_TOUCH[lang]
    if st == "keys":
        return '<span class="ctl-note warn">%s</span>' % INFO_KEYS[lang]
    return ""

KEYS = {"keyboard", "arrows"}


def control_state(slug):
    """The badge state the allowance implies, and the only place it is decided.

    blocked  no touch path and a desktop-only platform: the page says so before the
             tap and, below the desktop breakpoint, does not start the game.
    touch    a finger token and a keyboard token: solo play works on touch and the
             keyboard is the optional path (a second player, or a desktop). The page
             says so and still starts.
    keys     a keyboard token and no finger token, but the allowance still lists a
             phone platform: the page warns and still starts. Blocking a game the
             publisher lists for phones is the publisher's call, not ours.
    none     everything else: nothing to warn about.
    """
    parts = _allowance_parts(slug)
    if parts is None:
        return "none"
    toks = {x.strip() for x in parts[1].split(",") if x.strip()}
    plat = {x.strip() for x in parts[2].split(",") if x.strip()} if len(parts) > 2 else set()
    if "finger" not in toks and plat == {"desktop"}:
        return "blocked"
    if toks & KEYS:
        if "finger" not in toks:
            return "keys"
        # A touch claim says what a phone can do, so it needs a check behind it.
        # No evidence cell, no badge: the page says nothing rather than something
        # nobody verified. The game still starts on every device.
        return "touch" if allowance_evidence(slug) else "none"
    return "none"


def state_note(slug, lang):
    """The non-blocking badge line for the two informational states."""
    st = control_state(slug)
    if st == "touch":
        return '<span class="ctl-note">%s</span>' % INFO_TOUCH[lang]
    if st == "keys":
        return '<span class="ctl-note warn">%s</span>' % INFO_KEYS[lang]
    return ""
PLAYREQ_CSS = ('.poster .play-req{position:relative;z-index:1;font-size:12.5px;font-weight:700;'
               'color:#ffd9a0;background:rgba(255,202,40,.16);border:1px solid rgba(255,202,40,.5);'
               'border-radius:999px;padding:5px 12px;margin:0 10px;text-align:center;max-width:92%}')

POSTER_CQ = ('<style data-cq="posterfit">@container (max-width:460px){.poster{gap:9px}.poster .play-circle{width:clamp(30px,17%,54px)}.poster .play-sub{font-size:11.5px}}</style>')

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

# A tag link on the games the tag covers, so the tag page is reachable from the pages
# it lists, not only from the shelf and the home row.
TAGS = {"boxing-stars": "box-games", "punch-boxing-for-dummy": "box-games",
        "boxing-hero-punch-champions": "box-games"}
TAGLBL = {"en": "More box games", "ar": "\u0627\u0644\u0645\u0632\u064a\u062f \u0645\u0646 \u0623\u0644\u0639\u0627\u0628 \u0628\u0648\u0643\u0633 \u062c\u064a\u0645", "fr": "Plus de jeux de boxe"}


CATS = None
CAT_SLUG = {"Action": "action", "Arcade": "arcade", "Puzzle": "puzzle", "Sports": "sports",
            "Racing": "racing", "Shooting": "shooting", "Strategy": "strategy",
            "Two Player": "two-player"}


def _cat(slug, dest):
    """The category slug this game's pages are filed under.

    A spec names its category as display text ("Action & Arcade"), which is not the slug the
    shell and the category pages use, and reading spec["cat"] stopped the rebuild on the
    first game it reached. The page being rebuilt carries the slug in its own breadcrumb, and
    the catalogue carries it for every game that has a page; a game with neither falls back to
    its spec's own label, and says so rather than filing it somewhere silent.
    """
    global CATS
    spec = SPECS.get(slug) or {}
    if spec.get("cat_slug"):
        return spec["cat_slug"]
    if dest.exists():
        m = re.search(r"/category/([a-z-]+)/", dest.read_text(encoding="utf-8"))
        if m:
            return m.group(1)
    if CATS is None:
        data = json.loads((ROOT / "tools" / "gen" / "catalogue.json").read_text(encoding="utf-8"))
        CATS = {g["slug"]: g["cat"] for g in data.get("games", []) if g.get("cat")}
    if CATS.get(slug):
        return CATS[slug]
    label = (SPECS[slug].get("category") or ("",))[0]
    if label in CAT_SLUG:
        return CAT_SLUG[label]
    print(f"  {slug}: no category on a page or in the catalogue, filing it under arcade")
    return "arcade"


PROSE_FLOOR = 550


def _article_words(html):
    import article_block
    art = article_block.extract(html)
    if art is None:
        return 0
    ps = re.findall(r"<p[^>]*>(.*?)</p>", art, re.S)
    return sum(len(re.sub(r"<[^>]+>", " ", x).split()) for x in ps)


def _replace_div(html, cls, new_html):
    """Swap one <div class="cls"> element for new_html, counting nested divs.

    A regex stops at the first inner </div>, which on these pages would cut the controls
    box in half and leave its second row behind.
    """
    m = re.search(r'<div class="%s"[^>]*>' % re.escape(cls), html)
    if not m:
        return html
    depth = 0
    for d in re.finditer(r"<div\b|</div>", html[m.start():]):
        depth += -1 if d.group(0) == "</div>" else 1
        if depth == 0:
            end = m.start() + d.end()
            return html[:m.start()] + new_html + html[end:]
    return html


def _land_copy(slug, lang, path):
    """Land tmpcopy/<slug>/<lang>.txt in the shell the pack builder just wrote.

    build_pack_pages leaves the article and the FAQ out on purpose, because a pack row
    carries no prose. A page that ships like that is a page with nothing on it, which is
    worse than a page that is late, so this step is not optional: no copy file means the
    build stops, and a landed article under PROSE_FLOOR stops it too.

    Main, 16 Dec 2026: "صفحة فاضية تتنشر = عيب أخطر من أي تأخير."
    """
    copy = parse_copy(slug, lang)
    if copy is None:
        raise SystemExit("REFUSED: %s/%s has no copy file in tmpcopy/ - a page with no prose does not ship" % (slug, lang))
    p = pathlib.Path(path)
    s = p.read_text(encoding="utf-8")
    if '<div class="article">' in s:
        # a page that already carries prose keeps it; this step only fills an empty shell
        pass
    else:
        block = '<div class="article">%s</div>\n<div class="faq">%s</div>\n' % (copy["ARTICLE"], copy["FAQ"])
        i = s.find('<div class="faq">')
        if i < 0:
            i = s.rfind("</main>")
        if i < 0:
            raise SystemExit("REFUSED: %s/%s has no anchor for the article" % (slug, lang))
        s = s[:i] + block + s[i:]
        if '<p class="b2-glede">' not in s:
            m = re.search(r"</h1>", s)
            if m:
                s = s[:m.end()] + '<p class="b2-glede">%s</p>' % copy["LEDE"] + s[m.end():]
    # the info card came from the donor page, so it claimed the donor's platform and the
    # donor's publisher: "Phone and computer" on a game that needs a mouse, and GamePix on a
    # GameMonetize embed. Both are facts about THIS game and come from its spec and its URL.
    idx = {"en": 0, "ar": 1, "fr": 2}[lang]
    plat = (SPECS[slug].get("platform") or (None, None, None))[idx]
    if plat:
        for lab in ("Plays on", "\u064a\u0639\u0645\u0644 \u0639\u0644\u0649", "Fonctionne sur"):
            s = re.sub(r'(<th scope="row"[^>]*>%s</th><td[^>]*>)(.*?)(</td>)' % re.escape(lab),
                       lambda m: m.group(1) + plat + m.group(3), s, count=1)
    spec = SPECS[slug]
    # the facts grid and the controls box are the donor's too: one said the game runs on
    # "mobile and desktop" while the card said desktop, and the controls told the reader to
    # "Pick Campaigns or Pass & Play", which is the donor's title screen, not this game's.
    fxplat = (spec.get("platform") or (None, None, None))[idx]
    if fxplat:
        s = re.sub(r'(<div><b>(?:Platform|Plateforme|\u0627\u0644\u0645\u0646\u0635\u0629)</b><span>)[^<]*(</span></div>)',
                   lambda m: m.group(1) + fxplat + m.group(2), s, count=1)
    ctl = (spec.get("control") or (None, None, None))[idx]
    ctl2 = (spec.get("control2") or (None, None, None))[idx]
    if ctl and ctl2:
        head = {"en": "Controls", "ar": "\u0627\u0644\u062a\u062d\u0643\u0651\u0645", "fr": "Commandes"}[lang]
        box = ('<div class="b2-ctl"><h2>%s</h2>\n      <div class="ctrl"><span>\U0001f5b1\ufe0f</span><span>%s</span></div>\n'
               '      <div class="ctrl"><span>\U0001f5b1\ufe0f</span><span>%s</span></div></div>\n') % (head, ctl, ctl2)
        s = _replace_div(s, "b2-ctl", box)
    host = re.sub(r"^https?://", "", SPECS[slug].get("embed", "")).split("/")[0]
    pub = {"play.gamepix.com": "GamePix", "html5.gamemonetize.co": "GameMonetize",
           "html5.gamemonetize.games": "GameMonetize", "boxgames.online": "Box Games"}.get(host)
    if pub:
        for lab in ("Publisher", "\u0627\u0644\u0646\u0627\u0634\u0631", "\u00c9diteur"):
            s = re.sub(r'(<th scope="row"[^>]*>%s</th><td[^>]*>)(.*?)(</td>)' % re.escape(lab),
                       lambda m: m.group(1) + pub + m.group(3), s, count=1)
    s = re.sub(r"<title>.*?</title>", lambda m: "<title>%s</title>" % copy["TITLE"].replace("&", "&amp;"), s, count=1, flags=re.S)
    s = re.sub(r'<meta name="description" content="[^"]*"(?=>)',
               lambda m: '<meta name="description" content="%s"' % copy["DESC"].replace('"', "&quot;"), s, count=1)
    p.write_text(s, encoding="utf-8")
    words = _article_words(s)
    if words < PROSE_FLOOR:
        raise SystemExit("REFUSED: %s/%s landed %d article words, the floor is %d" % (slug, lang, words, PROSE_FLOOR))
    print("    %s words %d" % (lang, words))
    return path


def _input_emoji(text):
    """A touch claim gets the finger, anything else the keyboard, so the Controls box matches the row."""
    touch = ("tap", "doigt", "finger", "touch", "دوس", "لمس", "إصبع")
    return "\U0001F446" if any(k in text.lower() for k in touch) else "\u2328\ufe0f"


def fix_figure_aspect(s):
    """Give every figure image height:auto.

    The width and height attributes on an <img> are presentational hints, so a
    max-width alone shrinks the width and leaves the height at its pixel value:
    a 1280x720 shot drew at 640x720, and a 540x960 shot at 360x960 (measured on
    the live pages, 20 Dec 2026). A page built here must never ship that.
    """
    n = [0]

    def one(m):
        tag = m.group(0)
        st = re.search(r'style="([^"]*)"', tag)
        if st:
            if "height:auto" in st.group(1):
                return tag
            n[0] += 1
            return tag[:st.start(1)] + st.group(1).rstrip(";") + ";height:auto" + tag[st.end(1):]
        n[0] += 1
        return tag[:-1] + ' style="height:auto">'

    return re.sub(r"<figure><img[^>]*>", one, s), n[0]


def build(slug, lang, dry=False):
    """Build one page on the new shell.

    The old .tpl templates carried class="layout", so every page they wrote came out in the
    shape the site no longer uses. A page that already exists keeps its own prose word for
    word through shell_page; a game with no page yet goes through build_pack_pages, which is
    the same shell without prose. One path for the shape, whatever the provider.
    """
    # A slug exclusions.py refuses is not built at all. noindex_gate already forces such a page to
    # noindex, but a page that exists is crawled and counted even when it is noindex (Main, 15 Dec
    # 2026: "a full refusal, not just a noindex"). This builder reads the registry directly, so it
    # never sees a desk file that could have caught the exclusion earlier.
    import exclusions
    bad, why = exclusions.blocked(slug)
    if bad:
        raise SystemExit("REFUSED: %s is excluded (%s) - no page is written" % (slug, why))
    spec = SPECS[slug]
    dest = ROOT / OUT[lang] / slug / "index.html"
    # build_pack_pages refuses a row without controls/platform (Main, 16 Dec 2026), and the
    # spec already holds both per language: pass them through instead of letting the shell
    # inherit the donor's Controls box.
    _lg = (("en", 0), ("ar", 1), ("fr", 2))
    row = {"slug": slug, "cat": _cat(slug, dest), "u": spec["embed"], "title": spec["title"],
           "w": spec["w"], "h": spec["h"], "host": spec.get("host", ""),
           "controls": {lg: [(_input_emoji(spec["control"][i]), spec["control"][i]),
                             (_input_emoji(spec["control2"][i]), spec["control2"][i])]
                        for lg, i in _lg},
           "platform": {lg: spec["platform"][i] for lg, i in _lg}}
    import shell_page
    if dest.exists():
        out = shell_page.build(slug, lang, ROOT, row=row, source=dest)
        print(f"  {lang}: {out} (new shell, prose kept)")
        return out
    import build_pack_pages
    out = build_pack_pages.build(row, lang)
    out = _land_copy(slug, lang, out)
    print(f"  {lang}: {out} (new shell, prose landed)")
    return out


# A provider that declares a box no game has. Each entry is a size verified by hand against the
# game itself (orientation from the provider's own API, aspect from its own screenshots), never a
# guess: the build refuses an implausible box unless the slug is listed here (Main, 16 Dec 11:11).
IMPLAUSIBLE_BOX_FIX = {
    # Playgama says w=1&h=10 for steal-a-bird. Its API says orientation=landscape and its own
    # screenshot is 1877x991 (1.894); 16:9 is also the house norm (213 of 643 pages). Verified and
    # fixed 16 Dec 2026 - do not send this page back to the declared size.
    'steal-a-bird': (16, 9),
}


def _legacy_build(slug, lang, dry=False):
    spec = SPECS[slug]
    p = parse_copy(slug, lang)
    if p is None:
        print(f"  {lang}: no copy file, skipped")
        return None
    # The template is the shell every page is copied from. It lives outside the site tree
    # on purpose: in the tree it was a page that had to 404, and one careless build could
    # have shipped it. It carries a .tpl extension so the path-fixing steps, which walk
    # every .html file looking for pages, cannot rewrite its relative links for a depth it
    # does not sit at. TEMPLATE_SLUG still names the strings inside it that get swapped.
    tpl = ROOT / "tools" / "gen" / "template" / ("%s.tpl" % lang)
    s = tpl.read_text(encoding="utf-8")
    # the template's own name lives in the nav, breadcrumb, h1 and stage title too
    s = s.replace(TEMPLATE_SLUG, slug)
    # the name appears once in the h1, not twice: "X online – play free, no download"
    H1 = {"en": "%s online – play free in your browser",
          "ar": "%s عبر الإنترنت – العب مجاناً وبدون تحميل",
          "fr": "%s en ligne – jouez gratuitement, sans téléchargement"}[lang]
    # a spec may carry its own h1 per language, for a game whose page must not repeat the
    # generic claim (arrowmiz has a real Play listing, so "بدون تحميل" is wrong for it)
    H1 = (spec.get("h1") or {}).get(lang) or (H1 % spec["title"])
    s = re.sub(r"<h1>.*?</h1>", lambda m: "<h1>%s</h1>" % H1, s, count=1, flags=re.S)
    s = s.replace(TEMPLATE_TITLE, spec["title"])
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

    state = control_state(slug)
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
    # a poster keeps its filename when the art is replaced, so the CDN keeps serving the old bytes.
    # The file's own modification time rides along as a version, which busts the cache on every change.
    _poster = ROOT / "assets" / "shots" / ("%s-1-v1.webp" % slug)
    if _poster.exists():
        _v = int(_poster.stat().st_mtime)
        s = s.replace('src="../../assets/shots/%s-1-v1.webp"' % slug,
                      'src="../../assets/shots/%s-1-v1.webp?v=%d"' % (slug, _v))
        s = s.replace('src="../../../assets/shots/%s-1-v1.webp"' % slug,
                      'src="../../../assets/shots/%s-1-v1.webp?v=%d"' % (slug, _v))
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
    if state == "blocked":
        once(r'<span class="play-sub">[^<]*</span>',
             '<span class="play-sub">%s</span>' % CAPTION[lang], "stage caption")
        once(r'<span class="play-circle">',
             '<span class="play-req">%s</span>\n        <span class="play-circle">' % needs_text(slug)[lang],
             "stage requirement line")
        if PLAYREQ_CSS not in s:
            s = s.replace('</style>', PLAYREQ_CSS + '</style>', 1)
        if 'data-cq="posterfit"' not in s:
            s = s.replace('</head>', POSTER_CQ + '</head>', 1)
    # a computer-only game is not launchable on a phone at all: no circle, no frame
    if allowance_platform(slug) == {"desktop"}:
        once(r'(<span class="play-sub">[^<]*</span>)',
             lambda m: m.group(1) + '\n        <span class="gate"><b>%s</b><span>%s</span></span>' % (needs_text(slug)[lang], OPEN[lang]),
             "phone gate")
        if GATE_CSS not in s:
            s = s.replace('</style>', GATE_CSS + '</style>', 1)
        once(r'</body>', GATE_JS + '\n</body>', "gate guard")
    # the informational states: a badge in the poster, and the Play button stays
    if state in ("touch", "keys"):
        once(r'<span class="play-circle">', state_note(slug, lang) + '\n        <span class="play-circle">', "stage note")
        if INFO_CSS not in s:
            s = s.replace('</style>', INFO_CSS + '</style>', 1)
    once(r'(<span class="chip">)[^<]*(</span>)', lambda m: m.group(1) + spec["category"][LANGS.index(lang)] + m.group(2), "stage chip")
    if spec.get("crumb_href"):
        # only the crumb inside the breadcrumb nav; the header and footer carry category links too
        pat = r'(<nav class="crumbs"[^>]*>.*?)<a href="\.\./\.\./category/[a-z-]+/">[^<]*</a>'
        m = re.search(pat, s, flags=re.S)
        if not m:
            raise SystemExit(f"{slug}:{lang}: no breadcrumb crumb to rewrite")
        lab = spec.get("crumb_label", spec["category"])
        s = s[:m.start()] + m.group(1) + '<a href="%s">%s</a>' % (spec["crumb_href"], lab[LANGS.index(lang)]) + s[m.end():]
    # the embed
    pp = "../../../play-ext" if lang in ("ar", "fr") else "../../play-ext"
    # the whole embed URL is one value: encode ? and & inside it as well, or play-ext reads the
    # tail of the game's own query as its own parameters (107 pages carried that defect).
    # A provider can report a nonsense box: Playgama's export for steal-a-bird says w=1&h=10, which
    # squeezed the whole page into a 1:10 strip on a phone (Mohamed, 16 Dec). An implausible box is
    # NEVER generalised into 16:9: it stops the build for that page until someone reviews the
    # orientation and records the verified size below (Main, 16 Dec 11:11).
    _w, _h = int(spec["w"]), int(spec["h"])
    if _w <= 0 or _h <= 0 or not (0.25 <= _w / _h <= 4.0):
        fixed = IMPLAUSIBLE_BOX_FIX.get(slug)
        if not fixed:
            raise SystemExit(
                '%s/%s: the provider declares %dx%d (ratio %.3f), which is implausible. Refusing '
                'to build this page - check the game and add its verified size to '
                'IMPLAUSIBLE_BOX_FIX before publishing.' % (slug, lang, _w, _h, _w / float(_h)))
        print('BOX %s/%s: provider declares %dx%d, using the recorded %dx%d'
              % (slug, lang, _w, _h, fixed[0], fixed[1]))
        _w, _h = fixed
    src = ("%s/?u=%s&t=%s&w=%d&h=%d&l=%s&nr=1"
           % (pp, quote(spec["embed"], safe=""), quote_plus(spec["title"]),
              _w, _h, lang))
    once(r'data-src="[^"]*play-ext[^"]*"', 'data-src="%s"' % src, "embed")
    once(r'(<iframe id="gameFrame"[^>]*?title=")[^"]*(")', lambda m: m.group(1) + spec["title"] + m.group(2), "frame title")
    # copy blocks
    once(r'(<p class="lede">).*?(</p>)', lambda m: m.group(1) + p["LEDE"] + m.group(2), "lede")
    tg = TAGS.get(slug)
    if tg:
        once(r'(<p class="lede">.*?</p>)',
             lambda m: m.group(1) + '\n  <p class="taglink" style="margin:10px 0 0;font-size:13.5px">'
             '<a style="color:var(--acc);font-weight:600" href="/%stag/%s/">%s</a></p>'
             % ("" if lang == "en" else lang + "/", tg, TAGLBL[lang]),
             "tag link")
    if '<p class="altnames">' in s:
        raise SystemExit(f"{slug}:{lang}: the raw altnames line is back in the template; it is not page content")
    once(r'<div class="article">.*?\n</div>', '<div class="article">\n' + p["ARTICLE"] + '\n</div>', "article")
    once(r'<div class="faq">.*?\n</div>', '<div class="faq">\n' + p["FAQ"] + '\n</div>', "faq")
    # a figure of the poster, the way every other game page carries one
    alt = spec["fig"][LANGS.index(lang)]
    apre = "../../../assets" if lang in ("ar", "fr") else "../../assets"
    # The alt text belongs in the alt attribute and nowhere else. Printing it again as a
    # figcaption put a machine-written description of the screenshot into the article body for a
    # visitor to read, on every page this builder writes.
    fig = ('<figure><img src="' + apre + '/shots/%s-1-v1.webp" width="%d" height="%d" loading="lazy" alt="%s" '
           'style="max-width:min(%dpx,100%%);height:auto"></figure>\n'
           % (slug, spec["poster"][0], spec["poster"][1], alt, spec["poster"][0]))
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
    # the icon has to follow the words: a finger-only game must not show a mouse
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
    ctrl_row = ""
    ctrl_card = ""
    if "control" in spec:
        first = spec["control"][li]
        ctrl = ('<div class="ctrl"><span>%s</span><span>%s</span></div>\n      <div class="ctrl"><span>%s</span><span>%s</span></div>'
                % (icon_for(first), first, icon_for(spec["control2"][li]), spec["control2"][li]))
        ctrl_row = '      <div class="info-row"><b>%s</b><span>%s</span></div>\n' % (h_controls, spec["control"][li])
        ctrl_card = '    <div class="info-card">\n      <h2>%s</h2>\n      %s\n    </div>\n' % (h_controls, ctrl)
    aside = ('<aside class="side">\n    <div class="info-card">\n      <h2>%s</h2>\n'
             '      <div class="info-row"><b>%s</b><span>%s</span></div>\n'
             '      <div class="info-row"><b>%s</b><span>%s</span></div>\n'
             '      <div class="info-row"><b>%s</b><span>%s</span></div>\n'
             '      <div class="info-row"><b>%s</b><span>%s</span></div>\n'
             '%s    </div>\n%s  </aside>'
             % (h_about, h_cat, spec["category"][li], h_players, spec["players"][li],
                h_platform, spec["platform"][li], h_price, spec["price"][li],
                ctrl_row, ctrl_card))
    once(r'<aside class="side">.*?</aside>', aside, "aside")
    # The info table sits directly under the game, in the page's language, built from the same
    # values the aside carries: category, players, platform, price, controls, plus who publishes
    # it. A field the spec does not carry is left out of the table rather than filled in.
    h_pub = {"en": "Publisher", "ar": "\u0627\u0644\u0646\u0627\u0634\u0631", "fr": "\u00c9diteur"}[lang]
    trows = [(h_cat, spec["category"][li]), (h_players, spec["players"][li]),
             (h_platform, spec["platform"][li]), (h_price, spec["price"][li])]
    if "control" in spec:
        trows.append((h_controls, spec["control"][li]))
    # a value that only says the publisher did not list it is an empty field with an excuse in
    # it: the row goes, the same rule the aside follows
    trows = [(a, b) for a, b in trows if b.strip() not in
             ("Not listed by the publisher", "\u063a\u064a\u0631 \u0645\u0630\u0643\u0648\u0631 \u0645\u0646 \u0627\u0644\u0646\u0627\u0634\u0631",
              "Non pr\u00e9cis\u00e9 par l'\u00e9diteur")]
    own = str(spec.get("embed", "")).startswith(("/", "own", "from-box-games"))
    trows.append((h_pub, "Box Games" if own else "GamePix"))
    _cell = ('padding:8px 12px;text-align:start;vertical-align:top;'
             'border-top:1px solid var(--line)')
    info_table = ('<table class="b2-info" style="width:min(calc(100%% - 24px),760px);margin:10px auto 0;'
                  'border-collapse:collapse;background:var(--card);border:1px solid var(--line);'
                  'border-radius:12px;overflow:hidden;font-size:14px">'
                  '<caption style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">%s</caption>'
                  '<tbody>%s</tbody></table>' % (
                      h_about,
                      "".join('<tr><th scope="row" style="%s;font-weight:600;color:var(--dim);white-space:nowrap;width:38%%;%s">%s</th>'
                              '<td style="%s;color:var(--txt)">%s</td></tr>'
                              % (_cell, "" if i else "border-top:0", a, _cell, b)
                              for i, (a, b) in enumerate(trows))))
    # the owned layout already states every one of these facts in its info cards
    if 'class="info-card"' in s:
        info_table = ""
    if '<div class="b2-gh">' in s:
        # Main, 14 Dec 2026: the game's own name comes before its information table in the DOM,
        # so a phone meets the name first instead of Genre / Plays on / Screen / Price. Same
        # bytes, order swapped; fix_title_before_table.py applies the same order to pages
        # already built.
        _gh = re.search(r'<div class="b2-gh">.*?</div></div>', s, flags=re.S)
        s = s[:_gh.end()] + info_table + s[_gh.end():]
    elif '<div class="article">' in s:
        s = s.replace('<div class="article">', info_table + '<div class="article">', 1)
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
                crumb["name"] = spec.get("crumb_label", spec["category"])[LANGS.index(lang)]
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
    # A page cloned from the template keeps the template's old header shell, and no chrome pass
    # will dress it because they only look for a page that already has the b2 bar. Put the bar on
    # here, from a page b2.py built, so this family ships the same chrome as every other page.
    s = b2chrome.apply(s, lang, slug)
    s, _aspect_fixed = fix_figure_aspect(s)
    if _aspect_fixed:
        print(f"  {lang}: {_aspect_fixed} figure image(s) given height:auto")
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
