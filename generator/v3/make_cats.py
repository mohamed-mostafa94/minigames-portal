"""Builds categories.json from cats_en/ar/fr.py: each category text gets a list of
real games from that category and a short FAQ, so every text runs past 500 words.
Run:  python3 make_cats.py --src ../boxgames-source-20261219"""
import argparse, hashlib, html, importlib, json, re, sys
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
ap = argparse.ArgumentParser(); ap.add_argument('--src', default=str(HERE.parent / 'boxgames-source-20261219'))
SRC = Path(ap.parse_args().src)
LANGS, PRE = ['en', 'ar', 'fr'], {'en': '', 'ar': 'ar/', 'fr': 'fr/'}
CHIP2CAT = {'action': 'action', 'action & arcade': 'action', 'arcade': 'arcade', 'fun': 'arcade', 'puzzle': 'puzzle',
            'puzzle & brain': 'puzzle', 'racing': 'racing', 'shooting': 'shooting', 'sports': 'sports',
            'strategy': 'strategy', 'two player': 'two-player'}
untag = lambda s: html.unescape(re.sub(r'<[^>]+>', '', s or '')).strip()

def short(n):  # "Basket Champs online – play free, no download" -> "Basket Champs"
    n = re.split(r'\s+(online|en ligne|أونلاين)\b|\s[–—-]\s|:\s', n)[0].strip()
    return n if '{' not in n and '+' not in n[:2] else ''

rows = {l: json.load(open(SRC / f'data/template-v2/pages-{l}.json', encoding='utf-8'))['rows'] for l in LANGS}
names = {c: {l: [] for l in LANGS} for c in set(CHIP2CAT.values())}
for key, r in sorted(rows['en'].items(), key=lambda kv: hashlib.md5(kv[0].encode()).hexdigest()):
    m = re.match(r'game/([^/]+)/index\.html$', key)
    if not m or 'H1' not in r:
        continue
    cat = CHIP2CAT.get(untag(r.get('CHIP', '')).lower(), 'arcade')
    href = {l: f'/{PRE[l]}game/{m.group(1)}/' for l in LANGS}
    for l in LANGS:
        rr = rows[l].get(PRE[l] + key)
        n = short(untag((rr or r).get('H1', ''))) or short(untag(r['H1']))
        if n:
            names[cat][l].append((n, href[l]))

LIST = {
 'en': ('More {cat} games to try', 'Beyond the games mentioned above, the {cat} category also includes {list}, and many more. Each of them opens on its own page with a Play button, a full screen mode and a short guide to the controls.'),
 'ar': ('ألعاب {cat} أخرى تستحق التجربة', 'إلى جانب الألعاب المذكورة أعلاه، يضم قسم {cat} أيضًا {list}، وغيرها الكثير. وتُفتح كل واحدة منها في صفحة خاصة بها فيها زر تشغيل ووضع ملء الشاشة ودليل مختصر لطريقة التحكم.'),
 'fr': ('D\'autres jeux de la catégorie {cat}', 'En plus des jeux cités plus haut, la catégorie {cat} comprend aussi {list}, et bien d\'autres. Chacun s\'ouvre sur sa propre page, avec un bouton Jouer, un mode plein écran et un court guide des commandes.'),
}
AND = {'en': ' and ', 'ar': ' و', 'fr': ' et '}
FAQ = {
 'en': ('Frequently asked questions', [
  ('Are the {cat} games on Box Games free?', 'Yes. Every {cat} game on the site is free to play. There is no payment, no subscription and no account; the site is supported by the advertising shown around the games.'),
  ('Do I need to download anything to play?', 'No. The games run directly in your browser, on a phone, a tablet or a computer. Open a game page, press Play and the game starts within seconds.'),
  ('Can I play {cat} games on my phone?', 'Yes. Most {cat} games work with a touch screen as well as with a keyboard and mouse. On a phone the game opens in full screen, and the page of each game tells you if it is made for one kind of device only.'),
  ('How do I find a specific game?', 'Use the search box at the top of every page to find a game by its name, or press the dice button to open a random game from the whole library.')]),
 'ar': ('أسئلة شائعة', [
  ('هل ألعاب {cat} على بوكس جيمز مجانية؟', 'نعم، كل ألعاب {cat} على الموقع مجانية بالكامل؛ فلا دفع ولا اشتراك ولا حساب، ويعتمد الموقع على الإعلانات التي تظهر حول الألعاب.'),
  ('هل أحتاج إلى تحميل أي شيء لكي ألعب؟', 'لا، تعمل الألعاب مباشرةً في متصفحك على الهاتف أو الجهاز اللوحي أو الكمبيوتر. افتح صفحة اللعبة واضغط «العب» لتبدأ اللعبة خلال ثوانٍ.'),
  ('هل يمكنني لعب ألعاب {cat} على الهاتف؟', 'نعم، تعمل معظم ألعاب {cat} بشاشة اللمس كما تعمل بلوحة المفاتيح والفأرة. وعلى الهاتف تُفتح اللعبة على الشاشة كاملةً، وتوضّح صفحة كل لعبة إن كانت مصممة لنوع واحد من الأجهزة فقط.'),
  ('كيف أعثر على لعبة معينة؟', 'استخدم مربع البحث أعلى أي صفحة للعثور على اللعبة باسمها، أو اضغط زر النرد لفتح لعبة عشوائية من المكتبة كلها.'),
  ('هل يحفظ الموقع تقدّمي في اللعبة؟', 'تحفظ ألعاب كثيرة تقدّمك داخل المتصفح نفسه على جهازك، فيمكنك العودة لاحقًا ومتابعة اللعب من حيث توقفت ما دمت تستخدم المتصفح نفسه.')]),
 'fr': ('Questions fréquentes', [
  ('Les jeux de la catégorie {cat} sont-ils gratuits ?', 'Oui. Tous les jeux de la catégorie {cat} sont gratuits : aucun paiement, aucun abonnement, aucun compte. Le site est financé par la publicité affichée autour des jeux.'),
  ('Faut-il télécharger quelque chose pour jouer ?', 'Non. Les jeux fonctionnent directement dans votre navigateur, sur téléphone, tablette ou ordinateur. Ouvrez la page d\'un jeu, appuyez sur Jouer et la partie démarre en quelques secondes.'),
  ('Puis-je jouer sur mon téléphone ?', 'Oui. La plupart des jeux de la catégorie {cat} se jouent à l\'écran tactile comme au clavier et à la souris. Sur mobile, le jeu s\'ouvre en plein écran, et la page de chaque jeu indique s\'il est fait pour un seul type d\'appareil.'),
  ('Comment trouver un jeu précis ?', 'Utilisez la barre de recherche en haut de chaque page pour trouver un jeu par son nom, ou appuyez sur le dé pour ouvrir un jeu au hasard dans toute la bibliothèque.')]),
}
CATWORD = {'en': lambda n: n.lower() if n != 'Two player' else 'two-player', 'ar': lambda n: n, 'fr': lambda n: n.lower() if n != 'Jeux à deux' else 'jeux à deux'}
HOMEWORD = {'en': 'online', 'ar': 'أونلاين', 'fr': 'en ligne'}

def wc(h):
    return len(re.sub(r'<[^>]+>', ' ', h).split())

out, faqs = {}, {}
for l in LANGS:
    C = importlib.import_module('cats_' + l).C
    for k, v in C.items():
        v = dict(v)
        body = v['body']
        cw = CATWORD[l](v['name']) if k != '_home' else HOMEWORD[l]
        if k != '_home':
            pool = [(n, h) for n, h in names[k][l] if n not in body][:14]
            links = [f'<a href="{h}">{html.escape(n)}</a>' for n, h in pool]
            if len(links) < 2:
                links = []
            lst = ((', ' if l != 'ar' else '، ').join(links[:-1]) + AND[l] + links[-1]) if links else ''
            h3, p = LIST[l]
            if links: body += f'<h3>{h3.format(cat=cw)}</h3><p>{p.format(cat=cw, list=lst)}</p>'
        qh, qs = FAQ[l]
        if k == '_home':
            qs = [(q.replace(' {cat}', '').replace('{cat} ', ''), a.replace(' {cat}', '').replace('{cat} ', '')) for q, a in qs]
        qa = [(q.format(cat=cw), a.format(cat=cw)) for q, a in qs]
        body += f'<h3>{qh}</h3>' + ''.join(f'<h4>{html.escape(q)}</h4><p>{html.escape(a)}</p>' for q, a in qa)
        v['body'], v['faq'] = body, qa
        n = wc(body)
        print(f'{l} {k:11} {n}', '' if n > 500 else '  <-- SHORT')
        out.setdefault(k, {})[l] = v
json.dump(out, open(HERE / 'categories.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
