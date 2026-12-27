"""The full article about Rocket Car Champion on the «From Box Games» hub (27 Dec 2026, Mohamed).
Writes data/v3/legacy/{,ar/,fr/}from-box-games/rocket-car-champion/index.html from the Mushafi page's frame.
The download links are not written here: build.py fills the <div class="pl-slot"> from PLATFORMS / STORE, so a new
link given there shows on the game page and in this article at once.
    python3 generator/v3/rcc_article.py"""
import html, json, re
from pathlib import Path

SLUG = 'rocket-car-champion'
PRE = {'en': '', 'ar': 'ar/', 'fr': 'fr/'}
e = lambda s: html.escape(s, quote=True)
IMG = lambda n: f'/assets/own/rcc-{n}-a1.webp'


def fig(n, alt):
    return f'<figure class="ow-fig"><img src="{IMG(n)}" alt="{e(alt)}" width="960" height="540" loading="lazy"></figure>'


A = {}
A['ar'] = dict(
    title='Rocket Car Champion: كل ما تريد معرفته عن لعبة كرة القدم بالسيارات من Box Games',
    h1='Rocket Car Champion: الدليل الكامل للعبة كرة القدم بالسيارات',
    desc='كل شيء عن Rocket Car Champion من Box Games: أطوار اللعب، والأونلاين وغرف الأصدقاء، والكؤوس والمواسم، وملعب التدريب والحركات السرية، والجراج والملاعب، وروابط اللعب والتحميل لأندرويد وويندوز وماك.',
    lede='لعبة كرة قدم بالسيارات من تطوير Box Games: مباريات من فرد ضد فرد إلى ثلاثة ضد ثلاثة، وأونلاين مع أصحابك، وكؤوس ومواسم، وملعب تدريب، وجراج لتزويق سيارتك. تعمل في المتصفح وعلى أندرويد وويندوز وماك.',
    play='العب الآن في المتصفح', page='صفحة اللعبة على الموقع',
    links_h='روابط اللعب والتحميل',
    body=f'''<h2>ما هي Rocket Car Champion</h2>
<p>Rocket Car Champion لعبة رياضية من تطوير فريق Box Games، تجمع بين كرة القدم وقيادة السيارات في مباراة واحدة سريعة. في الملعب لا يوجد لاعبون يجرون خلف الكرة، بل سيارات قوية تقفز وتنطلق بالنيترو وتطير في الهواء لتدفع كرة معدنية ضخمة نحو المرمى. صنعنا اللعبة لتكون سهلة البداية لمن يجرّبها أول مرة، وعميقة بما يكفي لمن يريد إتقان التسديدات الهوائية واللعب من على الحوائط.</p>
<p>تبدأ اللعبة بمقدمة سينمائية داخل ستاد ممتلئ، ثم تصل إلى القائمة الرئيسية حيث تقف سيارتك في منتصف الشاشة، وحولها أزرار اللعب: ابدأ مباراة، والأونلاين، والكؤوس، والملاعب، والجراج، والتدريب، والموسم، والمهام، والإعدادات.</p>
{fig('action', 'مقدمة Rocket Car Champion: ثلاث سيارات تنطلق بالنيترو نحو الكرة')}
<h2>كيف تُلعب المباراة</h2>
<p>الهدف بسيط: أدخل الكرة في مرمى المنافس أكثر منه قبل نهاية الدقائق الثلاث. تقود سيارتك في كل الاتجاهات، وتقفز لتلمس الكرة وهي في الهواء، وتضغط النيترو لتنطلق أو لتطير خلفها، ويظهر عدّاد النيترو في زاوية الشاشة لتعرف كم بقي معك. وعند الدوران بسرعة يمكنك استخدام الفرامل لتنفيذ انزلاق يغيّر اتجاه السيارة في لحظة، وهي حركة تنقذك كثيرًا عند العودة للدفاع.</p>
<p>وتحت الكرة دائرة بيضاء تضيق كلما اقتربت من الأرض، ودائرة ذهبية في المكان الذي ستسقط فيه، فتعرف أين تقف قبل أن تنزل الكرة. هذه العلامة تختصر على المبتدئ وقتًا طويلًا من التخمين، وتمنح المحترف فرصة لتجهيز تسديدته مبكرًا.</p>
{fig('match', 'مباراة في Rocket Car Champion: النتيجة والوقت أعلى الشاشة وعدّاد النيترو في الزاوية')}
<h2>أطوار المباراة ومستويات الصعوبة</h2>
<p>قبل كل مباراة تختار شكلها كما تحب: فرد ضد فرد، أو اثنان ضد اثنين، أو ثلاثة ضد ثلاثة. وتختار مستوى الخصم من أربعة مستويات: سهل، ومتوسط، وصعب، وأسطوري. المستوى السهل مناسب للتعرف على التحكم، أما الأسطوري فيحتاج إلى قراءة جيدة للكرة واستخدام ذكي للنيترو. ومن الشاشة نفسها يمكنك مراجعة الحركات السرية قبل أن تبدأ.</p>
{fig('setup', 'شاشة تجهيز المباراة: نوع المباراة ومستوى الخصم والطور')}
<h2>الأونلاين وغرف الأصدقاء</h2>
<p>في طور الأونلاين تلعب أمام لاعبين حقيقيين. ويمكنك إنشاء غرفة خاصة ومشاركة رمزها مع أصدقائك ليدخلوا المباراة نفسها، سواء كانوا يلعبون من الهاتف أو من الكمبيوتر أو من المتصفح. وسرعة السيارات وحركة الكرة متساوية لكل اللاعبين في المباراة الأونلاين، فلا تتفوق نسخة على أخرى.</p>
<h2>الكؤوس والموسم والمهام اليومية</h2>
<p>لمن يحب التحدي المستمر، في اللعبة كؤوس تخوض فيها سلسلة من المباريات، وموسم يتقدم فيه مستواك مع كل مباراة. وفي شاشة المهام تجد هدية يومية تكبر كل يوم تدخل فيه اللعبة على مدار سبعة أيام، من خمسين عملة في اليوم الأول حتى خمسمئة عملة في اليوم السابع، إلى جانب مهام اليوم مثل لعب مباريات البطولة، ولعب عدد من المباريات، وتنفيذ الانزلاقات، ولكل مهمة مكافأة من العملات.</p>
{fig('missions', 'شاشة المهام: الهدية اليومية لسبعة أيام ومهام اليوم ومكافآتها')}
<h2>ملعب التدريب والحركات السرية</h2>
<p>ملعب التدريب مكان مستقل تتعلم فيه بلا ضغط. في «تعلّم الأساسيات» تتعرف على القيادة والقفز والنيترو، وفي «الحركات السرية» تتعلم الحركات المتقدمة التي يستخدمها اللاعبون المحترفون. وفي «اللعب الحر» تطلب الكرة كما تريد: على سقف السيارة، أو عالية، أو على الحائط، أو قادمة نحو مرماك، مع نيترو مفتوح وعدّاد للمساتك في الهواء. أما «تحدي التسديد» فثمانية مستويات تبدأ بالكرة الثابتة وتنتهي بالكرات العالية والقادمة نحوك، في كل مستوى خمس تسديدات، وتحتاج إلى ثلاثة أهداف لفتح المستوى التالي.</p>
{fig('training', 'ملعب التدريب: الحركات السرية واللعب الحر وتعلّم الأساسيات وتحدي التسديد')}
<h2>الجراج والسيارات</h2>
<p>في «الجراج والستايل» تختار سيارتك وتغيّر ألوانها وتضيف إليها قطعًا تميّزها، وكل ذلك بالعملات التي تكسبها من المباريات والمهام. وتضم اللعبة مجموعة كبيرة من السيارات، منها سيارات العضلات مثل «ثندر»، والسيارات الجبلية والفورمولا، وأخرى طريفة مثل التاكسي والميكروباص والتوك توك والطبق الطائر. وكل التصميمات أصلية من Box Games، وليست نسخًا من سيارات حقيقية.</p>
{fig('menu', 'القائمة الرئيسية في Rocket Car Champion مع سيارة ثندر')}
<h2>الملاعب والأجواء</h2>
<p>تُلعب المباريات في ملاعب مختلفة التصميم، لكل منها شكله الخاص، مثل «ملعب العاصمة» بمدرجين وسقف من الصلب، و«ملعب البطولة» وسط أضواء المدينة. ويتغير وقت المباراة بين النهار والليل تحت الأضواء الكاشفة، وقد تهطل الأمطار أثناء اللعب. ويملأ المدرجات جمهور يتفاعل مع كل فرصة وهدف، ويرافق المباراة باللغة العربية معلّق مصري متحمس يشرح اللعب ويصرخ مع كل هدف، كما تتوفر اللعبة باللغة الإنجليزية.</p>
{fig('arena', 'شاشة اختيار الملعب: ملعب العاصمة بمدرجين وسقف من الصلب')}
<h2>التحكم</h2>
<p>على الكمبيوتر تقود بالأسهم أو بالأزرار W وA وS وD، وتقفز بالمسافة، وتستخدم النيترو بزر Shift، وتغيّر الكاميرا بزر C، وتدعم اللعبة ذراع التحكم أيضًا. وعلى الهاتف تظهر أزرار لمس للقيادة والقفز والنيترو والفرامل، ويمكنك تعديل التحكم من الإعدادات.</p>
<h2>التحديثات</h2>
<p>نواصل تطوير اللعبة وإضافة سيارات وملاعب وتحسينات بحسب آراء اللاعبين، وفي القائمة الرئيسية قسم «التحديثات» الذي يعرض الجديد في كل نسخة. ونسخ ويندوز وماك تنبّهك تلقائيًا عند صدور تحديث جديد.</p>
<h2>أسئلة شائعة</h2>
<h3>هل اللعبة مجانية؟</h3>
<p>نعم، Rocket Car Champion مجانية في المتصفح وعلى كل المنصات.</p>
<h3>هل أحتاج إلى تحميل للعب؟</h3>
<p>لا، يمكنك اللعب فورًا في المتصفح من صفحة اللعبة على الموقع، والتحميل اختياري لمن يريد نسخة على جهازه.</p>
<h3>هل يمكن اللعب مع أصدقائي؟</h3>
<p>نعم، أنشئ غرفة في الأونلاين وشارك رمزها، ويمكن لكل صديق الدخول من الجهاز الذي يناسبه.</p>
<h3>هل تعمل على الآيفون؟</h3>
<p>يمكن اللعب على الآيفون والآيباد من المتصفح مباشرة من صفحة اللعبة.</p>''')

A['en'] = dict(
    title='Rocket Car Champion: everything about the car football game by Box Games',
    h1='Rocket Car Champion: the complete guide to the car football game',
    desc='Everything about Rocket Car Champion by Box Games: match types, online play and friend rooms, cups and seasons, the training ground and secret moves, the garage and arenas, and play and download links for Android, Windows and Mac.',
    lede='A car football game made by Box Games: matches from 1v1 to 3v3, online with friends, cups and seasons, a training ground and a garage to style your car. It runs in the browser and on Android, Windows and Mac.',
    play='Play now in the browser', page='The game page on the site',
    links_h='Play and download links',
    body=f'''<h2>What Rocket Car Champion is</h2>
<p>Rocket Car Champion is a sports game made by the Box Games team that mixes football with driving. There are no players running after the ball: powerful cars jump, fire their boost and fly to push a giant metal ball into the goal. We made it easy to pick up the first time, and deep enough for anyone who wants to master aerial shots and wall plays.</p>
<p>The game opens with a cinematic intro in a packed stadium, then the main menu: your car in the middle, with Play, Online, Cups, Arenas, Garage &amp; Style, Training, Season, Missions and Settings around it.</p>
{fig('action', 'Rocket Car Champion intro: three cars boosting toward the ball')}
<h2>How a match works</h2>
<p>Score more goals than your rival before the three minutes run out. You drive, jump to meet the ball in the air and use boost to speed up or fly after it; a boost meter in the corner shows what you have left. Braking while turning makes the car drift and change direction at once, which often saves you when you rush back to defend.</p>
<p>A white ring under the ball shrinks as it comes down, and a gold ring marks where it will land, so you know where to be before it drops.</p>
{fig('match', 'A match in Rocket Car Champion: score and clock at the top, boost meter in the corner')}
<h2>Match types and difficulty</h2>
<p>Before each match you choose 1v1, 2v2 or 3v3, and the opponent level: Easy, Medium, Hard or Legend. Easy is right for learning the controls; Legend needs good ball reading and smart use of boost. The same screen lets you review the secret moves before you start.</p>
{fig('setup', 'Match setup: match type, opponent level and mode')}
<h2>Online play and friend rooms</h2>
<p>Online mode puts you against real players. You can create a private room and share its code so friends join the same match from a phone, a computer or the browser. Car speed and ball physics are the same for everyone in an online match.</p>
<h2>Cups, season and daily missions</h2>
<p>Cups give you a run of matches to win, and the season moves your level up with every match. The Missions screen has a daily gift that grows each day you play over seven days, from 50 coins on day one to 500 on day seven, plus daily missions such as playing tournament matches, playing matches and doing drifts, each with a coin reward.</p>
{fig('missions', 'Missions: the seven-day daily gift and today’s missions')}
<h2>Training ground and secret moves</h2>
<p>The training ground lets you practise without pressure: Learn the basics, Secret moves for advanced tricks, and Free play where you ask for the ball on your roof, high, on the wall or coming at your goal, with unlimited boost and an air-touch counter. The shooting challenge has eight levels of five shots, from a still ball to high and incoming balls; three goals open the next level.</p>
{fig('training', 'Training ground: secret moves, free play, the basics and the shooting challenge')}
<h2>Garage and cars</h2>
<p>In Garage &amp; Style you pick your car, change its colours and add parts with the coins you earn. The line-up includes muscle cars like Thunder, off-roaders and a formula car, plus fun ones like a taxi, a minibus, a tuk-tuk and a flying saucer. Every design is an original Box Games creation.</p>
{fig('menu', 'The main menu with the Thunder muscle car')}
<h2>Arenas and atmosphere</h2>
<p>Each arena has its own design, like Capital Arena with two tiers and a steel roof, or Championship Arena among the city lights. Matches change between day and night under floodlights, and rain can fall while you play. The crowd reacts to every chance, and in Arabic an excited Egyptian commentator calls the game; the game is also in English.</p>
{fig('arena', 'Arena select: Capital Arena with two tiers and a steel roof')}
<h2>Controls</h2>
<p>On computer: arrows or W A S D to drive, Space to jump, Shift for boost and C for the camera; controllers work too. On phone: touch buttons to drive, jump, boost and brake, adjustable in the settings.</p>
<h2>Updates</h2>
<p>We keep adding cars, arenas and improvements based on what players tell us. The Updates button in the main menu shows what is new, and the Windows and Mac versions tell you when an update is out.</p>
<h2>Questions people ask</h2>
<h3>Is it free?</h3>
<p>Yes, Rocket Car Champion is free in the browser and on every platform.</p>
<h3>Do I need to download it?</h3>
<p>No. You can play right away in the browser on the game page; downloading is optional.</p>
<h3>Can I play with friends?</h3>
<p>Yes. Create a room online and share its code; each friend joins from the device they like.</p>''')

A['fr'] = dict(
    title='Rocket Car Champion : tout sur le jeu de football en voitures de Box Games',
    h1='Rocket Car Champion : le guide complet du jeu de football en voitures',
    desc='Tout sur Rocket Car Champion de Box Games : types de matchs, jeu en ligne et salons entre amis, coupes et saisons, terrain d’entraînement et gestes secrets, garage et stades, et liens pour jouer et télécharger sur Android, Windows et Mac.',
    lede='Un jeu de football en voitures créé par Box Games : matchs du 1 contre 1 au 3 contre 3, en ligne avec tes amis, coupes et saisons, terrain d’entraînement et garage pour styliser ta voiture. Dans le navigateur et sur Android, Windows et Mac.',
    play='Jouer maintenant dans le navigateur', page='La page du jeu sur le site',
    links_h='Liens pour jouer et télécharger',
    body=f'''<h2>Qu’est-ce que Rocket Car Champion</h2>
<p>Rocket Car Champion est un jeu de sport créé par l’équipe Box Games, entre football et conduite. Pas de joueurs qui courent : des voitures puissantes sautent, déclenchent leur turbo et volent pour pousser un ballon métallique géant dans le but. Facile à prendre en main, et assez profond pour ceux qui veulent maîtriser les tirs aériens et le jeu sur les murs.</p>
<p>Le jeu s’ouvre sur une intro cinématique dans un stade plein, puis le menu : ta voiture au centre, avec Jouer, En ligne, Coupes, Stades, Garage et style, Entraînement, Saison, Missions et Réglages autour.</p>
{fig('action', 'Intro de Rocket Car Champion : trois voitures en turbo vers le ballon')}
<h2>Comment se joue un match</h2>
<p>Marque plus de buts que ton adversaire avant la fin des trois minutes. Tu conduis, tu sautes pour toucher le ballon en l’air et tu utilises le turbo pour accélérer ou voler ; une jauge dans le coin montre ce qu’il te reste. Freiner en tournant fait déraper la voiture et change sa direction d’un coup.</p>
<p>Un cercle blanc sous le ballon se resserre quand il descend, et un cercle doré indique où il va tomber.</p>
{fig('match', 'Un match : score et chrono en haut, jauge de turbo dans le coin')}
<h2>Types de matchs et difficulté</h2>
<p>Avant chaque match, tu choisis 1 contre 1, 2 contre 2 ou 3 contre 3, et le niveau de l’adversaire : Facile, Moyen, Difficile ou Légende. Le même écran permet de revoir les gestes secrets.</p>
{fig('setup', 'Préparation du match : type, niveau de l’adversaire et mode')}
<h2>En ligne et salons entre amis</h2>
<p>Le mode en ligne t’oppose à de vrais joueurs. Crée un salon privé et partage son code pour que tes amis rejoignent le même match depuis un téléphone, un ordinateur ou le navigateur. Vitesse et ballon sont les mêmes pour tous.</p>
<h2>Coupes, saison et missions du jour</h2>
<p>Les coupes enchaînent les matchs à gagner, et la saison fait monter ton niveau à chaque match. L’écran Missions offre un cadeau quotidien qui grandit sur sept jours, de 50 pièces le premier jour à 500 le septième, et des missions du jour comme jouer des matchs de tournoi ou faire des dérapages, chacune récompensée en pièces.</p>
{fig('missions', 'Missions : le cadeau quotidien sur sept jours et les missions du jour')}
<h2>Terrain d’entraînement et gestes secrets</h2>
<p>Apprends les bases, découvre les gestes secrets, ou passe en jeu libre pour demander le ballon sur ton toit, en hauteur, sur le mur ou vers ton but, avec turbo illimité. Le défi de tirs compte huit niveaux de cinq tirs ; trois buts ouvrent le suivant.</p>
{fig('training', 'Terrain d’entraînement : gestes secrets, jeu libre, bases et défi de tirs')}
<h2>Garage et voitures</h2>
<p>Dans Garage et style, choisis ta voiture, change ses couleurs et ajoute des pièces avec les pièces d’or gagnées. On y trouve des muscle cars comme Thunder, des tout-terrain, une formule, mais aussi un taxi, un minibus, un tuk-tuk et une soucoupe volante. Tous les modèles sont des créations originales de Box Games.</p>
{fig('menu', 'Le menu principal avec la muscle car Thunder')}
<h2>Stades et ambiance</h2>
<p>Chaque stade a son propre design, comme le Capital Arena à deux tribunes et toit d’acier, ou le Championship Arena au milieu des lumières de la ville. Les matchs passent du jour à la nuit sous les projecteurs, la pluie peut tomber, et le public réagit à chaque occasion. En arabe, un commentateur égyptien enthousiaste accompagne le match ; le jeu existe aussi en anglais.</p>
{fig('arena', 'Choix du stade : le Capital Arena à deux tribunes et toit d’acier')}
<h2>Commandes</h2>
<p>Sur ordinateur : flèches ou W A S D pour conduire, Espace pour sauter, Maj pour le turbo, C pour la caméra ; la manette fonctionne aussi. Sur téléphone : boutons tactiles pour conduire, sauter, le turbo et freiner.</p>
<h2>Mises à jour</h2>
<p>Nous ajoutons régulièrement des voitures, des stades et des améliorations. Le bouton Mises à jour du menu montre les nouveautés, et les versions Windows et Mac te préviennent quand une mise à jour sort.</p>
<h2>Questions fréquentes</h2>
<h3>Le jeu est-il gratuit ?</h3>
<p>Oui, gratuit dans le navigateur et sur toutes les plateformes.</p>
<h3>Faut-il le télécharger ?</h3>
<p>Non, tu peux jouer tout de suite dans le navigateur sur la page du jeu.</p>''')

KIND = {'en': 'Game · Browser, Android, Windows, Mac', 'ar': 'لعبة · المتصفح وأندرويد وويندوز وماك', 'fr': 'Jeu · Navigateur, Android, Windows, Mac'}

for l, pre in PRE.items():
    d = A[l]
    src = Path(f'data/v3/legacy/{pre}from-box-games/mushafi/index.html').read_text(encoding='utf-8')
    s = src.replace('/from-box-games/mushafi/', f'/from-box-games/{SLUG}/')
    url = f'https://boxgames.online/{pre}from-box-games/{SLUG}/'
    s = re.sub(r'<title>[^<]*</title>', f'<title>{e(d["title"])}</title>', s, count=1)
    for pat, val in [(r'<meta name="description" content="[^"]*"', f'<meta name="description" content="{e(d["desc"])}"'),
                     (r'<meta property="og:title" content="[^"]*"', f'<meta property="og:title" content="{e(d["title"])}"'),
                     (r'<meta property="og:description" content="[^"]*"', f'<meta property="og:description" content="{e(d["desc"])}"'),
                     (r'<meta name="twitter:title" content="[^"]*"', f'<meta name="twitter:title" content="{e(d["title"])}"'),
                     (r'<meta name="twitter:description" content="[^"]*"', f'<meta name="twitter:description" content="{e(d["desc"])}"'),
                     (r'<meta property="og:image" content="[^"]*"', '<meta property="og:image" content="https://boxgames.online/assets/content/rocket-car-champion/cover-official-a1.webp"'),
                     (r'<meta name="twitter:image" content="[^"]*"', '<meta name="twitter:image" content="https://boxgames.online/assets/content/rocket-car-champion/cover-official-a1.webp"')]:
        s = re.sub(pat, val, s)
    s = re.sub(r'<meta property="og:image:alt" content="[^"]*"', f'<meta property="og:image:alt" content="Rocket Car Champion"', s)
    game = f'/{pre}game/{SLUG}/'
    links = (f'<h2>{e(d["links_h"])}</h2><div class="pl-slot" data-slug="{SLUG}"></div>'
             f'<p><a href="{game}">{e(d["page"])}</a></p>')
    ld = {'@context': 'https://schema.org', '@type': 'VideoGame', 'name': 'Rocket Car Champion', 'url': url, 'inLanguage': l,
          'description': d['desc'], 'genre': ['Sports', 'Racing'], 'gamePlatform': ['Web browser', 'Android', 'Windows', 'macOS'],
          'operatingSystem': 'Android, Windows, macOS, Web', 'applicationCategory': 'GameApplication',
          'playMode': ['SinglePlayer', 'MultiPlayer'], 'image': 'https://boxgames.online/assets/content/rocket-car-champion/cover-official-a1.webp',
          'author': {'@type': 'Organization', 'name': 'Box Games', 'url': 'https://boxgames.online/'},
          'publisher': {'@type': 'Organization', 'name': 'Box Games', 'url': 'https://boxgames.online/'},
          'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'USD'}}
    cta = f'<p class="ow-cta"><a class="ow-btn" href="{game}">{e(d["play"])}</a></p>'
    main = (f'<main class="ow"><div class="ow-head"><img alt="Rocket Car Champion" src="{IMG("icon-256")}"><div><h1>{e(d["h1"])}</h1>'
            f'<span class="ow-kind">{e(KIND[l])}</span></div></div><p class="ow-lede">{e(d["lede"])}</p>{cta}'
            f'<div class="ow-more">{fig("stadium", "Rocket Car Champion")}{links}{d["body"]}{links}</div>'
            f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script></main>')
    s = re.sub(r'<main class="ow">.*?</main>', lambda m: main, s, count=1, flags=re.S)
    out = Path(f'data/v3/legacy/{pre}from-box-games/{SLUG}/index.html')
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(s, encoding='utf-8')
    print(l, 'words', len(re.sub(r'<[^>]+>', ' ', d['body']).split()))
