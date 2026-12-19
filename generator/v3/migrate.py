"""One-time: turn the old inputs into the new template's own data, so the repo holds everything it builds from.
   data/v3/games/<slug>.json   one game, three languages, only the fields the template uses
   data/v3/legacy/...          the old pages whose words the new template keeps (static pages, lists, From Box Games, 404)
   python3 migrate.py <old-src> <repo>"""
import json, re, shutil, sys, pathlib
src, repo = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2])
LANGS, PRE = ['en', 'ar', 'fr'], {'en': '', 'ar': 'ar/', 'fr': 'fr/'}
KEEP = ['TITLE', 'DESC', 'CANONICAL', 'HREFLANG', 'OG_TITLE', 'OG_DESC', 'OG_URL', 'OG_IMAGE', 'OG_IMAGE_ALT', 'TW_TITLE', 'TW_DESC',
        'TW_IMAGE', 'TW_IMAGE_ALT', 'JSONLD', 'BUILD', 'H1', 'CHIP', 'FRAME', 'POSTER', 'PROSE', 'CTRL', 'CUE']
rows = {l: json.load(open(src / f'data/template-v2/pages-{l}.json', encoding='utf-8'))['rows'] for l in LANGS}
out = repo / 'data/v3/games'; out.mkdir(parents=True, exist_ok=True)
n = 0
for key in rows['en']:
    m = re.match(r'game/([^/]+)/index\.html$', key)
    if not m:
        continue
    slug = m.group(1)
    g = {'slug': slug}
    for l in LANGS:
        r = rows[l].get(PRE[l] + key)
        if r:
            d = {k: r[k] for k in KEEP if r.get(k)}
            stage = r.get('STAGE', '')
            if not d.get('FRAME') and stage:   # the player is inside STAGE on some pages: keep only the frame tag
                fr = re.search(r'<iframe[^>]*data-src=[^>]*>', stage)
                if fr:
                    d['FRAME'] = fr.group(0)
            if not d.get('POSTER'):
                imgs = re.findall(r'<img[^>]*class="poster-(?:logo|bg)"[^>]*>', r.get('STAGE_POSTER', '') + stage)
                if imgs:
                    d['POSTER'] = ''.join(imgs)
            g[l] = d
    extra = src / 'data/games' / f'{slug}.json'
    if extra.exists():
        try:
            e = json.load(open(extra, encoding='utf-8'))
            g['extra'] = {k: e[k] for k in ('category', 'icon', 'embed') if k in e}
        except Exception:
            pass
    json.dump(g, open(out / f'{slug}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    n += 1
print('games', n)
leg = repo / 'data/v3/legacy'
paths = ['about', 'faq', 'privacy', 'terms', 'cookie-policy', 'contact', 'games', 'games-without-download', 'computer-games', 'games-like',
         'tag', 'search', 'from-box-games', '404.html', 'game/2048-cube', 'game/box-games-jawahir']
k = 0
for l in LANGS:
    for p in paths:
        base = src / PRE[l] / p
        files = [base] if p.endswith('.html') else ([base / 'index.html'] + sorted(base.glob('*/index.html')) if base.is_dir() else [])
        for f in files:
            if f.exists() and f.is_file():
                rel = f.relative_to(src)
                dst = leg / rel; dst.parent.mkdir(parents=True, exist_ok=True); shutil.copy(f, dst); k += 1
print('legacy pages', k)
