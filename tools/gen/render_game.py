#!/usr/bin/env python3
"""Render one game page from its record.

The page is a template plus a record. Nothing about a game lives in the template:
title, h1, description, cover, embed, category and the body copy all come from
data/games/<slug>.json. A language with no field in the record is not rendered.

Usage: python3 tools/gen/render_game.py ball-sort-puzzle [--out-root .]
"""
import json, os, sys, html

TPL = os.path.join(os.path.dirname(__file__), 'templates', 'game.html')
DATA = os.path.join(os.path.dirname(__file__), '..', '..', 'data', 'games')

UI = {
 'en': dict(dir='ltr', all='All games', ours='From Box Games', search='Search',
            play='Play', related='More puzzle games', consent='We use analytics and a game ad network. Choose what may load.',
            ok='Accept all', mn='Analytics only', no='Reject', footer='Box Games - free browser games, no download.',
            notice='This game plays with a mouse or touch. Tap Play to start.', kb='This game needs a keyboard. Open it on a computer.',
            crumb_game='Game'),
 'ar': dict(dir='rtl', all='كل الألعاب', ours='من بوكس جيمز', search='بحث',
            play='العب', related='ألعاب ألغاز أخرى', consent='نستخدم أدوات تحليل وشبكة إعلانات. اختر ما يُحمَّل.',
            ok='قبول الكل', mn='تحليلات فقط', no='رفض', footer='بوكس جيمز - ألعاب مجانية في المتصفح بلا تحميل.',
            notice='اللعبة بالفأرة أو اللمس. اضغط العب للبدء.', kb='اللعبة دي محتاجة كيبورد. افتحها على كمبيوتر.',
            crumb_game='لعبة'),
 'fr': dict(dir='ltr', all='Tous les jeux', ours='From Box Games', search='Recherche',
            play='Jouer', related="D'autres jeux de puzzle", consent='Nous utilisons des mesures et un réseau publicitaire. Choisissez ce qui peut se charger.',
            ok='Tout accepter', mn='Mesure seule', no='Refuser', footer='Box Games - jeux gratuits dans le navigateur, sans téléchargement.',
            notice='Ce jeu se joue à la souris ou au doigt. Touchez Jouer pour commencer.', kb='Ce jeu demande un clavier. Ouvrez-le sur un ordinateur.',
            crumb_game='Jeu'),
}
PATHS = {'en': '/game/{slug}/', 'ar': '/ar/game/{slug}/', 'fr': '/fr/game/{slug}/'}
CAT_NAMES = {'puzzle': {'en': 'Puzzle', 'ar': 'ألغاز', 'fr': 'Puzzle'},
             'racing': {'en': 'Racing', 'ar': 'سباق', 'fr': 'Course'},
             'action': {'en': 'Action', 'ar': 'أكشن', 'fr': 'Action'},
             'arcade': {'en': 'Arcade', 'ar': 'أركيد', 'fr': 'Arcade'},
             'shooting': {'en': 'Shooting', 'ar': 'تصويب', 'fr': 'Tir'},
             'sports': {'en': 'Sports', 'ar': 'رياضة', 'fr': 'Sport'},
             'strategy': {'en': 'Strategy', 'ar': 'استراتيجية', 'fr': 'Stratégie'},
             'two-player': {'en': 'Two player', 'ar': 'لاعبان', 'fr': 'Deux joueurs'}}

def load(slug):
    p = os.path.join(DATA, slug + '.json')
    if not os.path.exists(p):
        sys.exit('no record for %s at %s' % (slug, p))
    return json.load(open(p, encoding='utf-8'))

def icon_for(slug, root='.'):
    import glob
    for pat in ('assets/icons/v2/%s-240.webp', 'assets/icons/%s-240.webp', 'assets/icons/%s-240.v*.webp', 'assets/icons/%s-240*.webp'):
        hits = sorted(glob.glob(os.path.join(root, pat % slug)))
        if hits:
            rel = os.path.normpath(hits[-1]).replace(os.sep, '/')
            return '/' + rel.lstrip('./')
    return None

def related(rec, catalogue, n=4):
    out = []
    for g in catalogue.get('games', []):
        if g['slug'] == rec['slug'] or g['cat'] != rec['category']:
            continue
        if icon_for(g['slug']):
            out.append(g)
        if len(out) >= n:
            break
    return out

def embed_src(rec, lang):
    from urllib.parse import quote
    e = rec['embed']
    return '/play-ext/?u=%s&t=%s&w=%s&h=%s&l=%s&nr=1' % (
        quote(e['game_url'], safe=''), quote(rec['name'][lang], safe=''), e['w'], e['h'], lang)

def render(rec, lang, catalogue):
    ui = UI[lang]
    if lang not in rec['title'] or lang not in rec['description'] or lang not in rec.get('sections', {}):
        sys.exit('record %s has no %s fields; refusing to render a fallback language' % (rec['slug'], lang))
    slug = rec['slug']
    path = PATHS[lang].format(slug=slug)
    alts = '\n'.join('<link rel="alternate" hreflang="%s" href="https://boxgames.online%s">' % (l, PATHS[l].format(slug=slug)) for l in PATHS)
    crumbs = '<a href="/">Box Games</a> &rsaquo; <a href="/category/%s/">%s</a> &rsaquo; %s' % (
        rec['category'], CAT_NAMES.get(rec['category'], {}).get(lang, rec['category']), html.escape(rec['name'][lang]))
    if rec.get('needs_keyboard'):
        notice = '<div class="notice"><span class="dot"></span><div>%s<small>%s</small></div></div>' % (ui['kb'], ui['notice'])
    else:
        notice = '<div class="notice"><span class="dot"></span><div>%s</div></div>' % ui['notice']
    cards = '\n'.join('<a class="card" href="%s"><img src="%s" alt="%s" loading="lazy"><span>%s</span></a>'
                      % (PATHS[lang].format(slug=g['slug']), icon_for(g['slug']), html.escape(g['name'].get(lang, g['name']['en'])), html.escape(g['name'].get(lang, g['name']['en'])))
                      for g in related(rec, catalogue))
    parts = ['<h1>%s</h1>' % html.escape(rec['h1'][lang])]
    cat = CAT_NAMES.get(rec['category'], {}).get(lang, rec['category'])
    parts.append('<div class="b2-k">%s</div>' % html.escape(cat))
    for blk in rec['sections'][lang]:
        if blk['kind'] == 'table':
            rows = ''.join('<tr><th>%s</th><td>%s</td></tr>' % (html.escape(a), html.escape(b)) for a, b in blk['rows'])
            parts.append('<table>%s</table>' % rows)
        else:
            if not blk.get('p'):
                continue
            parts.append('<h2>%s</h2>' % html.escape(blk['h']))
            parts.extend('<p>%s</p>' % html.escape(t) for t in blk['p'])
    content = '\n'.join(parts)
    out = open(TPL, encoding='utf-8').read()
    rep = {
        '{{LANG}}': lang, '{{DIR}}': ui['dir'], '{{TITLE}}': html.escape(rec['title'][lang]),
        '{{DESC}}': html.escape(rec['description'][lang]), '{{CANONICAL}}': 'https://boxgames.online' + path,
        '{{HREFLANG}}': alts, '{{COVER}}': rec['cover']['src'], '{{COVER_W}}': str(rec['cover']['w']),
        '{{COVER_H}}': str(rec['cover']['h']), '{{COVER_ALT}}': html.escape(rec['name'][lang] + ' cover'),
        '{{PLAY_LABEL}}': ui['play'], '{{NOTICE}}': notice, '{{CONTENT}}': content,
        '{{EMBED_SRC}}': html.escape(embed_src(rec, lang)),
        '{{NAV_ALL}}': ui['all'], '{{NAV_OURS}}': ui['ours'], '{{NAV_SEARCH}}': ui['search'],
        '{{CRUMBS}}': crumbs, '{{RELATED_TITLE}}': ui['related'], '{{CARDS}}': cards,
        '{{FOOTER_TEXT}}': ui['footer'], '{{CONSENT_TEXT}}': ui['consent'],
        '{{CONSENT_OK}}': ui['ok'], '{{CONSENT_MIN}}': ui['mn'], '{{CONSENT_NO}}': ui['no'],
    }
    for k, v in rep.items():
        out = out.replace(k, v)
    return path, out

def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    slug = sys.argv[1]
    root = sys.argv[3] if len(sys.argv) > 3 and sys.argv[2] == '--out-root' else '.'
    rec = load(slug)
    catalogue = json.load(open(os.path.join(os.path.dirname(__file__), 'catalogue.json'), encoding='utf-8'))
    for lang in ('en', 'ar', 'fr'):
        path, page = render(rec, lang, catalogue)
        dest = os.path.join(root, path.strip('/'), 'index.html')
        os.makedirs(os.path.dirname(dest), exist_ok=True)
        open(dest, 'w', encoding='utf-8').write(page)
        print('wrote %s (%d bytes)' % (dest, len(page)))

if __name__ == '__main__':
    main()
