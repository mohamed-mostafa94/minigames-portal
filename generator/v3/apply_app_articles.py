"""Writes app_articles.py into the legacy app pages (26 Dec 2026). Run from the repo root: python3 generator/v3/apply_app_articles.py"""
import json, re, sys, html
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent))
from app_articles import APPS, GP
PRE = {'en': '', 'ar': 'ar/', 'fr': 'fr/'}
SHOT = {'en': 'screenshot', 'ar': 'لقطة شاشة من', 'fr': "capture d'écran de"}
NAME = {'nazim': {'en': 'Nazim', 'ar': 'نظيم', 'fr': 'Nazim'}, 'mushafi': {'en': 'Mushafi', 'ar': 'مصحفي', 'fr': 'Mushafi'},
        'towam': {'en': 'Tawam', 'ar': 'توأم', 'fr': 'Tawam'}}
GPL = {'en': 'Get it on Google Play', 'ar': 'حمّله من جوجل بلاي', 'fr': 'Disponible sur Google Play'}
SOON = {'en': 'Coming soon to Google Play', 'ar': 'قريباً على جوجل بلاي', 'fr': 'Bientôt sur Google Play'}
e = lambda s: html.escape(s, quote=True)
for slug, a in APPS.items():
    for l, pre in PRE.items():
        p = Path(f'data/v3/legacy/{pre}from-box-games/{slug}/index.html')
        s = p.read_text(encoding='utf-8'); d = a[l]; nm = NAME[slug][l]
        url = f'https://boxgames.online/{pre}from-box-games/{slug}/'
        s = re.sub(r'<title>[^<]*</title>', f'<title>{e(d["title"])}</title>', s, count=1)
        for pat, val in [(r'<meta name="description" content="[^"]*"', f'<meta name="description" content="{e(d["desc"])}"'),
                         (r'<meta property="og:title" content="[^"]*"', f'<meta property="og:title" content="{e(d["title"])}"'),
                         (r'<meta property="og:description" content="[^"]*"', f'<meta property="og:description" content="{e(d["desc"])}"'),
                         (r'<meta property="og:url" content="[^"]*"', f'<meta property="og:url" content="{url}"'),
                         (r'<meta name="twitter:title" content="[^"]*"', f'<meta name="twitter:title" content="{e(d["title"])}"'),
                         (r'<meta name="twitter:description" content="[^"]*"', f'<meta name="twitter:description" content="{e(d["desc"])}"')]:
            s = re.sub(pat, val, s)
        m = re.search(r'<main class="ow">.*?</main>', s, re.S)
        main = m.group(0)
        head = re.search(r'<div class="ow-head">.*?</div></div>', main, re.S).group(0)
        head = re.sub(r'<h1>[^<]*</h1>', f'<h1>{e(d["h1"])}</h1>', head)
        head = head.replace('<img src=', f'<img alt="{e(nm)}" src=', 1).replace(' alt=""', '', 1)
        shots = re.search(r'<div class="ow-shots">.*?</div>', main, re.S)
        shots = shots.group(0) if shots else ''
        n = [0]
        def alt(m_):
            n[0] += 1
            t = f'{nm} {SHOT[l]} {n[0]}' if l == 'en' else f'{SHOT[l]} {nm} {n[0]}'
            return f'alt="{e(t)}"'
        shots = re.sub(r'alt=""', alt, shots)
        if a['live']:
            cta = f'<p class="ow-cta"><a class="ow-btn ow-gp" href="{GP}{a["pkg"]}" target="_blank" rel="noopener">{e(GPL[l])}</a></p>'
        else:
            cta = f'<p class="ow-cta"><span class="ow-soon">{e(SOON[l])}</span></p>'
        ld = {'@context': 'https://schema.org', '@type': 'SoftwareApplication', 'name': nm, 'operatingSystem': 'Android',
              'applicationCategory': a['cat'], 'description': d['desc'], 'url': url, 'inLanguage': l,
              'publisher': {'@type': 'Organization', 'name': 'Box Games', 'url': 'https://boxgames.online/'},
              'offers': {'@type': 'Offer', 'price': '0', 'priceCurrency': 'USD'}}
        if a['live']:
            ld['downloadUrl'] = f'{GP}{a["pkg"]}'; ld['installUrl'] = f'{GP}{a["pkg"]}'
        new = (f'<main class="ow">{head}<p class="ow-lede">{e(d["lede"])}</p>{cta}{shots}'
               f'<div class="ow-more">{d["body"]}</div>{cta}'
               f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script></main>')
        s = s.replace(main, new)
        p.write_text(s, encoding='utf-8')
        words = len(re.sub(r'<[^>]+>', ' ', d['body']).split())
        print(slug, l, 'words', words)
