#!/usr/bin/env python3
"""Box Games: one template for the whole site, in three languages.

Every page (home, the eight categories, all game pages) is built here from the data, by the same
small set of templates, in English, Arabic and French. No pass edits a built page afterwards:
change the data or a template and build again.

  python3 build.py                      # production build into ./dist
  python3 build.py --preview            # preview build: noindex everywhere, robots Disallow
  python3 build.py --out DIR --src DIR  # other folders
  python3 build.py --assets-base URL    # take images from another host (a local preview)
  python3 build.py --with-repo          # a whole site: the repo's files (assets, play-ext, static pages,
                                        # _headers, hand-made pages) copied in first, then the new pages

In the repo this folder sits at generator/v3/, and Cloudflare Pages builds with
  python3 generator/v3/build.py --with-repo --out dist          (output folder: dist)
and a preview branch with --preview added.

Inputs (read only):
  <src>/data/template-v2/pages-{en,ar,fr}.json   every game page's own head and content, kept as is
  <src>/data/games/<slug>.json                   extra data for some games (icon, category, embed)
  ./categories.json                              the category pages' titles, intros and long texts
Outputs: index pages, category pages, game pages, sitemaps, robots.txt, /assets/bx.*.
"""
import html, json, pathlib, re, shutil, sys, hashlib

HERE = pathlib.Path(__file__).resolve().parent
ARGS = sys.argv[1:]
def arg(name, default):
    return ARGS[ARGS.index(name) + 1] if name in ARGS else default
_repo = HERE.parent.parent if (HERE.parent.parent / 'data/template-v2').exists() else HERE.parent / 'boxgames-source-20261219'
SRC = pathlib.Path(arg('--src', _repo))
WITH_REPO = '--with-repo' in ARGS
V3 = SRC / 'data/v3'                       # the template's own data, in the repo (see migrate.py)
LEG = V3 / 'legacy' if (V3 / 'legacy').exists() else SRC   # old pages whose words are kept
OUT = pathlib.Path(arg('--out', HERE / 'dist'))
PREVIEW = '--preview' in ARGS
ASSET_BASE = arg('--assets-base', '')          # '' = the site's own /assets
PLAYER = arg('--player', 'ext')                # ext: the site's /play-ext/ wrapper; direct: the publisher's frame
SITE = 'https://boxgames.online'
ADMIN_PATH = 'almostafa'   # the admin page's address (not in robots.txt, so the address is not advertised)
LANGS = ['en', 'ar', 'fr']
PRE = {'en': '', 'ar': 'ar/', 'fr': 'fr/'}
CATS = ['action', 'arcade', 'puzzle', 'racing', 'shooting', 'sports', 'strategy', 'two-player']
# --- Arabic titles: Mohamed's rule is "the Arabic name first, the English name beside it"
# (his example: «لعبة كمين القافلة - Trap The Convoy عبر الإنترنت»). Main 23 Dec 05:55.
_AR_RE = re.compile(r'[\u0600-\u06FF]')
_LAT_RE = re.compile(r'[A-Za-z]')
_AR_TRIM = ' \t،:؛,;|-–—'

def ar_split_title(t):
    """(the Latin game name at the head, the Arabic text after it) — or None when the title is not that shape"""
    m = _AR_RE.search(t)
    if not m:
        return None
    head = t[:m.start()].rstrip(_AR_TRIM).strip()
    rest = t[m.start():].lstrip(_AR_TRIM).strip()
    if not head or not rest or not _LAT_RE.search(head) or _AR_RE.search(head):
        return None
    if ',' in head or '،' in head:          # a name that carries a comma is not moved (Main 23 Dec 05:55)
        return None
    if head.lower() in rest.lower():        # the name is repeated in the Arabic text: leave the title alone
        return None
    return head, rest

def ar_title(t):
    """an Arabic title, Arabic first: the Latin name moves to the end after a dash"""
    t = html.unescape(t).strip()
    sp = ar_split_title(t)
    return f'{sp[1]} - {sp[0]}' if sp else t

def ar_card(t):
    """the Arabic name for a card, read out of the Arabic title. None when it cannot be read cleanly."""
    t = html.unescape(t).strip()
    sp = ar_split_title(t)
    name = sp[1] if sp else t
    if not _AR_RE.search(name) or _LAT_RE.search(name):
        return None
    if len(name) > 40 or '،' in name or ':' in name:
        return None
    return name.strip()

CHIP2CAT = {'action': 'action', 'action & arcade': 'action', 'arcade': 'arcade', 'fun': 'arcade', '': 'arcade',
            'puzzle': 'puzzle', 'puzzle & brain': 'puzzle', 'racing': 'racing', 'shooting': 'shooting',
            'sports': 'sports', 'strategy': 'strategy', 'two player': 'two-player'}
STATIC = ['about', 'faq', 'privacy', 'terms', 'cookie-policy', 'contact']
# 23 Dec 2026: pages the site has and Google may index, but which no sitemap listed (measured live:
# all 200 + index,follow). /jeux-en-ligne-pc/ exists in French only; its English twin is a 404.
EXTRA_PAGES = {'en': ['embed', 'from-box-games/arrowmiz'],
               'ar': ['embed', 'from-box-games/arrowmiz'],
               'fr': ['embed', 'from-box-games/arrowmiz', 'jeux-en-ligne-pc']}
# 23 Dec 2026: root-level pages that carry no language prefix (measured live: 200, own title and h1,
# no canonical and no noindex), so they are listed once as absolute URLs instead of per language.
ROOT_EXTRA = ['play/saladin/castle']

T = json.load(open(HERE / 'strings.json', encoding='utf-8'))
CATDATA = json.load(open(HERE / 'categories.json', encoding='utf-8'))
SUBTAGS = json.load(open(HERE / 'subtags.json', encoding='utf-8')).get('cats', {}) if (HERE / 'subtags.json').exists() else {}
esc = lambda s: html.escape(str(s), quote=True)
untag = lambda s: html.unescape(re.sub(r'<[^>]+>', '', s or '')).strip()


# ---- control-row icons (Mohamed, 20 Dec 2026): inline SVG, not an emoji glyph ----
_SVG = ('<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" '
        'stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">%s</svg>')
ICON_MOUSE = _SVG % '<rect x="6" y="2.5" width="12" height="19" rx="6"/><path d="M12 2.5v5.5"/>'
ICON_KEYBOARD = _SVG % '<rect x="2" y="6" width="20" height="12" rx="2.5"/><path d="M6 10h.01M9.5 10h.01M13 10h.01M16.5 10h.01M8 14h8"/>'
ICON_TOUCH = _SVG % '<rect x="9.4" y="2.8" width="5.2" height="9.4" rx="2.6"/><rect x="4" y="15.6" width="16" height="5" rx="1.8"/>'
ICON_GAMEPAD = _SVG % ('<path d="M7.5 7h9a5.5 5.5 0 0 1 5.4 4.5l.6 3.6A3 3 0 0 1 19.6 19c-1 0-1.7-.5-2.4-1.3l-1-1.2H7.8l-1 1.2C6.1 18.5 5.4 19 4.4 19a3 3 0 0 1-2.9-3.9l.6-3.6A5.5 5.5 0 0 1 7.5 7z"/>'
                '<path d="M7 10.5v3M5.5 12h3"/><circle cx="16" cy="11" r=".9" fill="currentColor" stroke="none"/><circle cx="18" cy="13.4" r=".9" fill="currentColor" stroke="none"/>')
ICON_PHONE = _SVG % '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M10.5 5.5h3"/>'
ICON_BY_GLYPH = {'\U0001F5B1': ICON_MOUSE, '\u2328': ICON_KEYBOARD, '\U0001F446': ICON_TOUCH,
                 '\U0001F3AE': ICON_GAMEPAD, '\U0001F4F1': ICON_PHONE, '\U0001F4BB': ICON_KEYBOARD}


def icon_for(glyph, text=''):
    """The SVG for a migrated control row; falls back on the words when the glyph is unknown."""
    g = html.unescape((glyph or '')).replace('\ufe0f', '').strip()
    if g in ICON_BY_GLYPH:
        return ICON_BY_GLYPH[g]
    low = (text or '').lower()
    for word, icon in (('mouse', ICON_MOUSE), ('keyboard', ICON_KEYBOARD), ('key', ICON_KEYBOARD),
                       ('finger', ICON_TOUCH), ('tap', ICON_TOUCH), ('touch', ICON_TOUCH),
                       ('phone', ICON_PHONE), ('mobile', ICON_PHONE)):
        if word in low:
            return icon
    return ICON_GAMEPAD


def ctrl_row(text, icon=None):
    text = (text or '').strip()
    if not text:
        return ''
    return '<div class="ctrl"><span>%s</span><span>%s</span></div>' % (icon or ICON_GAMEPAD, html.escape(text))


GLEDE_DERIVED = []


def dedupe_h2(prose, title, lang='en'):
    """Stop the page title repeating itself. Measured 20 Dec 2026: 275 of 2049 game pages (en 98,
    ar 79, fr 98) opened with the h1 and then an h2 inside the article that began with the same words,
    so the reader saw the title twice. Strip the repeated words; keep the rest of the heading. English
    and French headings start with a capital, Arabic is left exactly as authored (Mohamed, 20 Dec)."""
    t = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', title or ''))).strip()
    if not t:
        return prose
    m = re.search(r'<h2\b[^>]*>(.*?)</h2>', prose or '', re.S)
    if not m:
        return prose
    head = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', m.group(1)))).strip()
    if not head.lower().startswith(t.lower()):
        return prose
    rest = head[len(t):].lstrip(' :\u2014-\u2013\u060c').strip()
    if lang in ('en', 'fr') and rest:
        rest = rest[0].upper() + rest[1:]
    if len(rest) >= 8:
        return prose[:m.start()] + '<h2 class="sec">%s</h2>' % html.escape(rest) + prose[m.end():]
    return prose[:m.start()] + prose[m.end():]


def glede_of(r, prose):
    """The opening line, only when someone wrote one. Never derived (main, 20 Dec 2026)."""
    return (r.get('GLEDE') or '').strip()


def A(path):
    """An asset URL: the site's own, or from ASSET_BASE in a preview."""
    path = '/' + path.lstrip('/')
    return (ASSET_BASE.rstrip('/') + path) if ASSET_BASE and not path.startswith('/assets/bx') else path


# ------------------------------------------------------------------ games
SKIPPED = []
PC = set()      # games that need a keyboard or a mouse
CATALOGUE = {}
EXTRA = {}


IMG_SKIPPED = []   # pictures an edit named that are not in the repo: never written into a page (Main 23 Dec 06:08)

def add_figs(prose, figs, where='end'):
    """Pictures an admin edit adds: they go in, nothing comes out, and nothing else in the text is touched.
    where: 'end' (default) | 'start' | 'after:N' (after the Nth </p>). Main 23 Dec 06:08."""
    if not figs:
        return prose
    if where == 'start':
        return figs + prose
    if isinstance(where, str) and where.startswith('after:'):
        try:
            n = int(where.split(':', 1)[1])
        except ValueError:
            n = 0
        if n > 0:
            i = 0
            for _ in range(n):
                j = prose.find('</p>', i)
                if j < 0:
                    i = -1
                    break
                i = j + 4
            if i > 0:
                return prose[:i] + figs + prose[i:]
    return prose + figs

def added_game(a):
    """a game added from the admin page: turned into the same fields every other game page has"""
    slug = a['slug']
    out = {'slug': slug, 'extra': {'category': a.get('cat'), 'icon': {'240': a.get('icon')}, 'embed': a.get('embed'), 'cover': a.get('cover') or '',
                                    'cover_lang': a.get('cover_lang') or {}, 'icon_lang': a.get('icon_lang') or {}}}
    from urllib.parse import quote
    for l in LANGS:
        url = f'{SITE}/{PRE[l]}game/{slug}/'
        name = (a.get('name') or {}).get(l) or a['name']['en']
        title = (a.get('title') or {}).get(l) or name
        if l == 'ar':
            title = ar_title(title)
        desc = (a.get('desc') or {}).get(l) or ''
        body = (a.get('body') or {}).get(l) or ''
        ctrl = (a.get('controls') or {}).get(l) or ''
        # the fields Mohamed asked for by name (20 Dec): faq, facts, images, cover, share image, credit
        faq = (a.get('faq') or {}).get(l) or []
        facts = (a.get('facts') or {}).get(l) or []
        imgs = (a.get('images') or {}).get(l) or []
        credit = (a.get('credit') or {}).get(l) or ''
        cover = (a.get('cover_lang') or {}).get(l) or a.get('cover') or ''
        share = (a.get('share_lang') or {}).get(l) or a.get('share') or ''
        icon = (a.get('icon_lang') or {}).get(l) or a.get('icon') or ''
        absu = lambda p: (SITE + p) if p.startswith('/') else p
        figs = ''.join(
            f'<figure><img src="{html.escape(im.get("path", ""), quote=True)}" alt="{html.escape(im.get("alt", ""), quote=True)}" loading="lazy" decoding="async">'
            + (f'<figcaption>{html.escape(im.get("caption", ""))}</figcaption>' if im.get('caption') else '') + '</figure>'
            for im in imgs if isinstance(im, dict) and im.get('path'))
        cred_p = f'<p class="b2-credit">{html.escape(credit)}</p>' if credit else ''
        alts = ''.join(f'<link rel="alternate" hreflang="{x}" href="{SITE}/{PRE[x]}game/{slug}/">' for x in LANGS) + \
            f'<link rel="alternate" hreflang="x-default" href="{SITE}/game/{slug}/">'
        ld = {"@context": "https://schema.org", "@type": "VideoGame", "name": name, "url": url, "description": desc, "inLanguage": l,
              "genre": a.get('cat'), "gamePlatform": ["Web Browser"], "applicationCategory": "Game", "operatingSystem": "Web Browser",
              "image": SITE + icon}
        emb = a['embed'] + (('&' if '?' in a['embed'] else '?') + 'lang=' + ('ar' if l == 'ar' else 'en') if slug in GAME_LANG else '')   # 31 Dec 2026 (Mohamed): the game opens in the language of the page
        src = '../../' + ('../' if l != 'en' else '') + f'play-ext/?u={quote(emb, safe="")}&t={quote(name)}&w={a.get("w", 800)}&h={a.get("h", 600)}&l={l}&nr=1'
        paras = ''.join(f'<p>{html.escape(x.strip())}</p>' for x in body.split('\n\n') if x.strip()) if '<' not in body else clean_body(body)
        # 22 Dec 2026 (main, from the live measurement): every admin-added game shipped with a
        # 3-row info table because added_game() hard-coded CHIP='' and never set CONTROLS.
        # The genre row reads CHIP and the plays row reads CONTROLS, so the two rows could never
        # appear on an added game whatever its record held. Measured live: the 7 added games had
        # 3 rows, 2048 (old pipeline) had 5. The data was already there; the row was missing.
        _chip = ''
        try:
            _chip = (CATDATA.get(a.get('cat')) or {}).get(l, {}).get('name') or ''
        except Exception:
            _chip = ''
        _ctrls = [{'text': _x.strip()} for _x in re.split(r'[·|•]', ctrl) if _x.strip()]
        out[l] = {
            'TITLE': f'<title>{html.escape(title)}</title>', 'DESC': f'<meta name="description" content="{html.escape(desc, quote=True)}">',
            'CANONICAL': f'<link rel="canonical" href="{url}">', 'HREFLANG': alts,
            'OG_TITLE': f'<meta property="og:title" content="{html.escape(title, quote=True)}">',
            'OG_DESC': f'<meta property="og:description" content="{html.escape(desc, quote=True)}">',
            'OG_URL': f'<meta property="og:url" content="{url}">', 'OG_IMAGE': f'<meta property="og:image" content="{html.escape(absu(_og_for(slug, share, cover, a)), quote=True)}">',
            'JSONLD': f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>',
            'H1': f'<h1>{html.escape((a.get("h1") or {}).get(l) or title)}</h1>',
            'FRAME': f'<iframe data-src="{html.escape(src, quote=True)}" data-gw="{a.get("w", 800)}" data-gh="{a.get("h", 600)}"></iframe>',
            'POSTER': (f'<img class="poster-bg" src="{html.escape(cover, quote=True)}"><img class="poster-logo" src="{icon}">'
                       if cover else f'<img class="poster-logo" src="{icon}">'),
            'PROSE': f'<div class="article">{paras}{figs}{cred_p}</div>',
            'FAQ': faq, 'FACTS': facts, 'IMAGES': imgs,
            'CTRL': f'<div class="ctrl"><span>🎮</span><span>{html.escape(ctrl)}</span></div>' if ctrl else '',
            'CHIP': _chip, 'CONTROLS': _ctrls}
    return out


def handmade_row(l, slug):
    """a game page written by hand (no data row): its head, title, player and text, read from the page itself"""
    f = LEG / PRE[l] / 'game' / slug / 'index.html'
    if not f.exists():
        return None
    src = f.read_text(encoding='utf-8')
    hd = src.split('</head>')[0]
    keep = ''.join(re.findall(r'<title>.*?</title>|<meta name="description"[^>]*>|<link rel="(?:canonical|alternate)"[^>]*>'
                              r'|<meta property="og:(?!type|site_name)[^"]*"[^>]*>|<meta name="twitter:[^"]*"[^>]*>'
                              r'|<script type="application/ld\+json">.*?</script>', hd, re.S))
    h1 = re.search(r'<h1[^>]*>.*?</h1>', src, re.S)
    fr = re.search(r'<iframe[^>]*id="gameFrame"[^>]*>', src)
    if not (h1 and fr):
        return None
    icon = re.search(r'/assets/icons/v2/' + re.escape(slug) + r'-240[^"?]*', src)
    poster = f'<img class="poster-logo" src="{icon.group(0)}">' if icon else ''
    i = src.find('<div class="article">')
    art = ''
    if i >= 0:
        depth, j = 0, i
        for x in re.finditer(r'<(/?)div\b[^>]*>', src[i:]):
            depth += -1 if x.group(1) else 1
            if depth == 0:
                art = src[i:i + x.end()]; break
    return {'TITLE': keep, 'H1': h1.group(0), 'FRAME': fr.group(0), 'POSTER': poster, 'PROSE': art, 'CTRL': '', 'CHIP': ''}
# the image files that really exist (git ls-tree -r --name-only HEAD assets > assets-list.txt);
# a page never points at a picture that is not there
_AL = HERE / 'assets-list.txt'
def _assets():
    import subprocess
    if (SRC / '.git').exists():   # the repo's own list (works in a partial checkout too)
        try:
            out = subprocess.run(['git', '-C', str(SRC), 'ls-files', 'assets'], capture_output=True, text=True, check=True).stdout
            if out.strip():
                return set('/' + x for x in out.split())
        except Exception:
            pass
    if (SRC / 'assets').is_dir() and len(list((SRC / 'assets').glob('*'))) > 20:
        return set('/' + str(p.relative_to(SRC)) for p in (SRC / 'assets').rglob('*') if p.is_file())
    return set('/' + x.strip() for x in open(_AL, encoding='utf-8')) if _AL.exists() else set()
ASSETS = _assets()
# pictures the build made a moment ago (admin-page cards, uploads) are on disk but not yet in git's list
for _d in ('assets/thumbs/a', 'assets/thumbs/v3', 'assets/thumbs/v4', 'assets/thumbs/v5', 'assets/icons/added', 'assets/content'):
    if (SRC / _d).is_dir():
        ASSETS |= set('/' + str(p.relative_to(SRC)) for p in (SRC / _d).rglob('*') if p.is_file())


def _og_for(slug, share, cover, a):
    """A game's own 1200x630 share card wins over a raw screenshot or the logo."""
    card = f'/assets/og/{slug}.jpg'
    if (SRC / card.lstrip('/')).exists():
        return card
    return share or cover or (a.get('icon') or '')


def real_img(path, slug, kind):
    if not ASSETS or path in ASSETS:
        return path
    def ver(x):
        m = re.search(r'\.v(\d+)\.', x)
        return int(m.group(1)) if m else 0
    pool = [x for x in ASSETS if x.startswith(f'/assets/{kind}/') and x.endswith('.webp')]
    for pat in (rf'/{re.escape(slug)}-240(\.|-)', rf'/{re.escape(slug)}-[a-z0-9-]*240', rf'/{re.escape(slug)}[a-z0-9-]*-240', rf'/{re.escape(slug)}-120', rf'/{re.escape(slug)}[a-z0-9-]*-120',
                rf'/{re.escape(slug)}-1-', rf'/{re.escape(slug)}[a-z0-9-]*-1-', rf'/{re.escape(slug)}'):
        hits = [x for x in pool if re.search(pat, x)]
        if hits:
            return sorted(hits, key=lambda x: ('/v2/' in x, ver(x)))[-1]
    return path
NOINDEX = set()   # held games: page built, marked noindex, left out of lists and sitemaps
ADDED = set()     # games written from the admin panel: they are not in tools/gen/catalogue.json
CHANGED = set()   # games whose admin-page record is newer than the sitemap (their lastmod becomes today)
EDITS = {}        # data/v3/edits/<slug>.json: changes made from the admin page to a game that came from the old site
TAGADD = {}       # tag slug -> games the admin page put in that tag
_PGM = None


def _pgmod():
    """generator/v3/fix_pg_frames.py: the Playgama-frame and plain-bars checks"""
    global _PGM
    if _PGM is None:
        import importlib.util
        spec = importlib.util.spec_from_file_location('fix_pg_frames', HERE / 'fix_pg_frames.py')
        _PGM = importlib.util.module_from_spec(spec); spec.loader.exec_module(_PGM)
    return _PGM


AHASH = {}        # slug -> the short hash of the logo picked on the admin page (its cards: assets/thumbs/a/<slug>-<hash>*.webp)

CLEAN_OK = {'h2', 'h3', 'h4', 'p', 'ul', 'ol', 'li', 'strong', 'b', 'em', 'i', 'a', 'figure', 'img', 'figcaption', 'blockquote', 'br', 'table', 'thead', 'tbody', 'tr', 'th', 'td'}
def clean_body(h):
    """the text written in the admin editor: only plain article tags stay, links and pictures keep their safe attributes"""
    def tag(m):
        close, name, attrs = m.group(1), m.group(2).lower(), m.group(3) or ''
        if name not in CLEAN_OK:
            return ''
        if close:
            return f'</{name}>'
        keep = []
        for k, v in re.findall(r'([a-zA-Z-]+)\s*=\s*"([^"]*)"', attrs):
            k = k.lower()
            if name == 'a' and k == 'href' and re.match(r'^(https?://|/)', v):
                keep.append(f'href="{v}"')
                if v.startswith('http') and not v.startswith(SITE):
                    keep.append('rel="noopener" target="_blank"')
            elif name == 'img' and k in ('src', 'alt', 'width', 'height') and (k != 'src' or re.match(r'^(https://|/)', v)):
                keep.append(f'{k}="{v}"')
            elif k == 'class' and re.fullmatch(r'[a-z0-9 _-]{1,60}', v):
                keep.append(f'class="{v}"')
        if name == 'img':
            keep += ['loading="lazy"', 'decoding="async"']
        return f'<{name}{(" " + " ".join(keep)) if keep else ""}>'
    h = re.sub(r'<(script|style|iframe)[^>]*>.*?</\1>', '', h or '', flags=re.S | re.I)
    return fix_html(re.sub(r'<(/?)([a-zA-Z0-9]+)([^>]*)>', tag, h))


_PREV = None
def _prev_lastmod(slug):
    """the lastmod the repo's English sitemap gives a game ('' when it has none)"""
    global _PREV
    if _PREV is None:
        # 25 Dec 2026: game URLs moved to sitemap-games.xml; reading only sitemap-en.xml found none, so every game
        # ever edited on the admin page counted as "changed" on every build (110 games stamped with today daily)
        _PREV = {}
        for name in ('sitemap-en.xml', 'sitemap-games.xml'):
            f = SRC / name
            if f.exists():
                _PREV.update(re.findall(r'<loc>https://boxgames\.online/game/([^/<]+)/</loc><lastmod>([^<]+)</lastmod>', f.read_text(encoding='utf-8')))
    return _PREV.get(slug, '')


def apply_edit(gj, ov):
    """puts the admin page's changes over a game's own data, language by language"""
    for l in LANGS:
        r = gj.get(l)
        if not r:
            continue
        ti = (ov.get('title') or {}).get(l)
        de = (ov.get('desc') or {}).get(l)
        h1 = (ov.get('h1') or {}).get(l)
        bo = (ov.get('body') or {}).get(l)
        fq = (ov.get('faq') or {}).get(l)
        ct = (ov.get('controls') or {}).get(l)
        if ti:
            ti = ar_title(ti) if l == 'ar' else html.unescape(ti).strip()
            r['TITLE'] = f'<title>{html.escape(ti)}</title>'
            for k, tagname in (('OG_TITLE', 'property="og:title"'), ('TW_TITLE', 'name="twitter:title"')):
                r[k] = f'<meta {tagname} content="{html.escape(ti, quote=True)}">'
            if not h1:      # Main 23 Dec 05:55: an Arabic page never keeps an English-only h1
                r['H1'] = f'<h1>{html.escape(ti)}</h1>'
        if de:
            r['DESC'] = f'<meta name="description" content="{html.escape(de, quote=True)}">'
            for k, tagname in (('OG_DESC', 'property="og:description"'), ('TW_DESC', 'name="twitter:description"')):
                r[k] = f'<meta {tagname} content="{html.escape(de, quote=True)}">'
        if h1:
            r['H1'] = f'<h1>{html.escape(html.unescape(h1))}</h1>'
        if bo:
            r['PROSE'] = clean_body(bo)
        im = (ov.get('images') or {}).get(l) or []
        if im:
            figs = ''.join(
                f'<figure><img src="{html.escape(x.get("path", ""), quote=True)}" alt="{html.escape(x.get("alt", ""), quote=True)}" loading="lazy" decoding="async">'
                + (f'<figcaption>{html.escape(x.get("caption", ""))}</figcaption>' if x.get('caption') else '') + '</figure>'
                for x in im if isinstance(x, dict) and x.get('path') and (not ASSETS or x['path'] in ASSETS))
            for x in im:
                if isinstance(x, dict) and x.get('path') and ASSETS and x['path'] not in ASSETS:
                    IMG_SKIPPED.append((gj.get('slug') or '', l, x['path']))
            if figs:
                r['PROSE'] = add_figs(r.get('PROSE') or '', figs, (ov.get('images_where') or {}).get(l) or 'end')
                r['IMAGES'] = list(r.get('IMAGES') or []) + [x for x in im if isinstance(x, dict) and x.get('path')]
        if fq is not None and ov.get('faq'):
            r['FAQ'] = [x for x in fq if x.get('q') and x.get('a')]
        if ct:
            r['CTRL'] = f'<div class="ctrl"><span>🎮</span><span>{html.escape(ct)}</span></div>'
            # 29 Dec 2026: a page whose migrated data carries structured CONTROLS rows renders those and
            # ignores CTRL, so the line typed on the admin page never appeared. When the admin writes the
            # control line, it wins over the migrated rows.
            r['CONTROLS'] = []
    return gj
ADDED_NAME = {}
ADDED_AT = {}
HAVE = {}         # per language: the paths this build really produces (the language switch links only to those)


def repo_rules():
    """The repo's own decisions: registry.json (removed, rejected, suspended, redirect) and
    noindex_hold.json (held by name), plus the refused themes from exclusions.py."""
    drop, held, redirects = set(), set(), []
    for f in (SRC / 'registry.json', SRC / 'tools/gen/registry.json'):
        if f.exists():
            for g in json.load(open(f, encoding='utf-8')).get('games', []):
                if g.get('status') in ('rejected', 'removed', 'suspended', 'redirect'):
                    drop.add(g.get('slug'))
                    if g.get('status') == 'redirect':
                        redirects.append(g)
    for f in (SRC / 'tools/gen/noindex_hold.json', SRC / 'generator/tools-gen/noindex_hold.json', SRC / 'noindex_hold.json'):
        if f.exists():
            held |= set((json.load(open(f, encoding='utf-8')).get('held') or {}).keys())
    cat = {}
    f = SRC / 'tools/gen/catalogue.json'
    if f.exists():
        cat = {g['slug']: g for g in json.load(open(f, encoding='utf-8')).get('games', [])}
    global CATALOGUE
    CATALOGUE = cat
    # A 301 whose target this build does not produce lands the visitor on a 404, and nothing else in the
    # pipeline ever looks at the target: _redirects is served straight by Cloudflare Pages and no build
    # step reads it. Check it here, where a mistake stops the build and shows up in the Actions run,
    # instead of leaving a dead redirect that only whoever clicks the old URL months later will find.
    def _target_page(t):
        if not t:
            return False
        if str(t).startswith('/'):          # a hand-written target such as /games/ or /category/arcade/
            return True
        return t in cat or (V3 / 'games' / (str(t) + '.json')).exists()
    dead = [(g.get('slug'), g.get('redirect_to')) for g in redirects if not _target_page(g.get('redirect_to'))]
    if dead:
        sys.exit('build stopped: redirect with no target page -> ' + ', '.join('%s -> %s' % d for d in dead))
    # _redirects is served by Cloudflare Pages straight from the repo: no build step reads it, so a line
    # typed in by hand never meets the registry that is supposed to be its source, and the old URL can end
    # up on a 404. Compare both ways and stop the build on any disagreement.
    red_file = SRC / '_redirects'
    if red_file.exists():
        want = set()
        for g in redirects:
            t = g.get('redirect_to')
            if not t:
                continue
            tgt = t if str(t).startswith('/') else '/game/%s/' % t
            ltgt = t if str(t).startswith('/') else '/:lang/game/%s/' % t
            want.add('/game/%s* %s 301' % (g['slug'], tgt))
            want.add('/:lang/game/%s* %s 301' % (g['slug'], ltgt))
        baseline = set()
        bf = SRC / 'tools/gen/redirect_baseline.txt'
        if bf.exists():
            baseline = {l.strip() for l in bf.read_text(encoding='utf-8').splitlines()
                        if l.strip() and not l.strip().startswith('#')}
        have = set()
        for line in red_file.read_text(encoding='utf-8').splitlines():
            line = line.strip()
            if line and not line.startswith('#') and re.match(r'^/(:lang/)?game/[^ ]*\* ', line):
                have.add(line)
        extra = sorted(have - want - baseline)
        missing = sorted(want - have)
        if extra or missing:
            why = []
            if extra:
                why.append('in _redirects but in neither registry.json nor the baseline: ' + ' | '.join(extra))
            if missing:
                why.append('a registry redirect with no line in _redirects: ' + ' | '.join(missing))
            sys.exit('build stopped: redirect lines disagree -> ' + ' ; '.join(why))
    themes = ('christmas', 'santa', 'easter', 'halloween', 'diwali', 'hanukkah', 'ramadan', 'eid',
              'music', 'dance', 'song', 'rhythm', 'melody', 'incredibox')
    return drop, held, themes


def load_games():
    global DROP, HELD, THEMES
    DROP, HELD, THEMES = repo_rules()
    ADCFG.update(_adcfg())
    if (V3 / 'games').is_dir():
        rows = {l: {} for l in LANGS}
        for f in sorted((V3 / 'edits').glob('*.json')) if (V3 / 'edits').is_dir() else []:
            EDITS[f.stem] = json.load(open(f, encoding='utf-8'))
        for f in sorted((V3 / 'games').glob('*.json')):
            gj = json.load(open(f, encoding='utf-8'))
            ov = gj if gj.get('added') else EDITS.get(gj.get('slug'), {})
            for tg in ov.get('tags') or []:
                TAGADD.setdefault(tg, []).append(gj['slug'])
            if ov.get('icon') and (gj.get('added') or ov.get('icon_set')):
                _cv = ov.get('cover') or ''
                _nobox = '|nobox' if _cv and _pgmod().boxed_file(_cv, ov['icon']) else ''   # same rule as thumbs_added.py
                _pgc = ('|' + _cv) if (not _nobox and '/cover-pg' in _cv) else ''   # same rule as thumbs_added.py (26 Dec)
                AHASH[gj['slug']] = hashlib.md5((ov['icon'] + _nobox + _pgc).encode()).hexdigest()[:8]
            if ov.get('at'):
                CHANGED.add(gj['slug']) if ov['at'][:10] >= _prev_lastmod(gj['slug']) else None
            if not gj.get('added') and gj.get('slug') in EDITS:
                gj = apply_edit(gj, EDITS[gj['slug']])
            if gj.get('added'):
                ADDED.add(gj['slug'])
                ADDED_AT[gj['slug']] = str(gj.get('at') or '')
                ADDED_NAME[gj['slug']] = gj.get('name') or {}
                gj = added_game(gj)
            gj = normalize_ar(gj)
            for l in LANGS:
                if gj.get(l):
                    rows[l][PRE[l] + f'game/{gj["slug"]}/index.html'] = gj[l]
            if gj.get('extra'):
                EXTRA[gj['slug']] = gj['extra']
    else:
        rows = {l: json.load(open(SRC / f'data/template-v2/pages-{l}.json', encoding='utf-8'))['rows'] for l in LANGS}
    extra = dict(EXTRA)
    for f in (SRC / 'data/games').glob('*.json') if (SRC / 'data/games').is_dir() else []:
        if f.name.count('.') > 1:
            continue
        try:
            g = json.load(open(f, encoding='utf-8'))
            extra[g.get('slug', f.stem)] = g
        except Exception:
            pass
    games = {}
    rail_icon = {}
    for key, r in rows['en'].items():
        for a, b in re.findall(r'href="/game/([^/]+)/"[^>]*><img src="(/assets/icons/[^"]+)"', r.get('RAIL_L', '') + r.get('RAIL_R', '') + r.get('STAGE', '')):
            rail_icon.setdefault(a, b)
    for key, r in rows['en'].items():
        m = re.match(r'game/([^/]+)/index\.html$', key)
        if not m:
            continue
        slug = m.group(1)
        if slug in DROP or any(w in slug for w in THEMES) or (CATALOGUE and slug not in CATALOGUE and slug not in ADDED):
            continue
        if slug in HELD:
            NOINDEX.add(slug)
        if 'esc(' in r.get('H1', '') or not (r.get('FRAME') or r.get('STAGE')):
            made = {x: handmade_row(x, slug) for x in LANGS}
            if not all(made.values()):
                SKIPPED.append(slug)  # a hand-made page we cannot read: left as it is
                continue
            for x in LANGS:
                rows[x][PRE[x] + key] = made[x]
            r = made['en']
        g = {'slug': slug, 'lang': {}}
        frame_html = r.get('FRAME') or r.get('STAGE', '')
        poster_html = r.get('POSTER') or r.get('STAGE_POSTER', '') + r.get('STAGE', '')
        chip = untag(r.get('CHIP', '')).lower()
        ex = extra.get(slug, {})
        cg = CATALOGUE.get(slug) or {}
        g['cat'] = cg.get('cat') if cg.get('cat') in CATS else ex.get('category') if ex.get('category') in CATS else CHIP2CAT.get(chip, 'arcade')
        g['cats'] = [c for c in (cg.get('listed_in') or [g['cat']]) if c in CATS] or [g['cat']]
        g['name'] = cg.get('name') or ADDED_NAME.get(slug) or {}
        icon = re.search(r'class="poster-logo"[^>]*? src="([^"]+)"', poster_html)
        icon = ('/' + re.sub(r'^(\.\./)+', '', icon.group(1))) if icon else None
        if isinstance(ex.get('icon'), dict):
            icon = ex['icon'].get('240') or icon
        g['icon'] = real_img(icon or rail_icon.get(slug) or f'/assets/icons/{slug}-120.v15.webp', slug, 'icons')
        mv = re.match(r'(/assets/icons/v2/.+-240)(?:-v\d+)?\.webp$', g['icon'])
        if mv:  # a newer drawing of the same logo, when there is one (-240-v3 beats -240-v2 beats -240)
            vs = sorted((int(m.group(1)), x) for x in ASSETS for m in [re.fullmatch(re.escape(mv.group(1)) + r'-v(\d+)\.webp', x)] if m)
            if vs:
                g['icon'] = vs[-1][1]
        shot = re.search(r'class="poster-bg"[^>]*? src="([^"]+)"', poster_html) or re.search(r'class="poster-bg" src="([^"]+)"', poster_html)
        g['shot'] = ('/' + re.sub(r'^(\.\./)+', '', shot.group(1))) if shot else ''
        if ex.get('cover'):
            g['cover'] = ex['cover']   # a game added from the panel brings its own cover picture
        g['cover_lang'] = ex.get('cover_lang') or {}   # a language with its own picture (28 Dec: the English Match 11 logo)
        g['icon_lang'] = ex.get('icon_lang') or {}
        if g['shot'] and ASSETS and g['shot'] not in ASSETS:
            g['shot'] = real_img(g['shot'], slug, 'shots') if real_img(g['shot'], slug, 'shots') in ASSETS else ''
        fr = re.search(r'data-src="([^"]+)"', frame_html)
        src = html.unescape(fr.group(1)) if fr else ''
        u = re.search(r'[?&]u=([^&]+)', src)
        from urllib.parse import unquote
        g['embed'] = unquote(u.group(1)) if u else ex.get('embed', '')
        g['ext'] = '/' + re.sub(r'^(\.\./)+', '', src) if src else ''
        wh = re.search(r'data-gw="(\d+)" data-gh="(\d+)"', frame_html)
        g['w'], g['h'] = (int(wh.group(1)), int(wh.group(2))) if wh else (16, 9)
        g['portrait'] = g['h'] > g['w']
        for l in LANGS:
            rk = PRE[l] + key
            rr = rows[l].get(rk)
            if not rr:
                continue
            g['lang'][l] = rr
            fl = re.search(r'data-src="([^"]+)"', rr.get('FRAME') or rr.get('STAGE', ''))
            g.setdefault('ext_l', {})[l] = '/' + re.sub(r'^(\.\./)+', '', html.unescape(fl.group(1))) if fl else g['ext']
        ov = EDITS.get(slug) or {}
        if ov.get('cat') in CATS:
            g['cat'] = ov['cat']
            g['cats'] = [ov['cat']] + [c for c in g['cats'] if c != ov['cat']]
        if ov.get('name'):
            g['name'] = {**g.get('name', {}), **{k: v for k, v in ov['name'].items() if v}}
        if ov.get('icon_set') and ov.get('icon'):
            g['icon'] = ov['icon']
        if len(g['lang']) == 3:
            games[slug] = g
    # games the admin page put in a sub-category: they show on that category page's tag too
    for c, v in SUBTAGS.items():
        for x in v.get('tags', []):
            for sl in TAGADD.get(x['slug'], []):
                if sl not in x['games']:
                    x['games'].append(sl)
    return games


# ------------------------------------------------------------------ shared parts
def t(l, k, *a):
    s = T[k][l]
    for i, v in enumerate(a):
        s = s.replace('{%d}' % i, str(v))
    return s


ICONS = {  # category marks, drawn here (stroke icons, one style)
    'action': '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
    'arcade': '<rect x="3" y="7" width="18" height="11" rx="5"/><path d="M8 11v3M6.5 12.5h3"/><circle cx="15.5" cy="11.5" r="1"/><circle cx="17.5" cy="13.5" r="1"/>',
    'puzzle': '<path d="M10 3h4v3a2 2 0 1 0 4 0V3h3v7h-3a2 2 0 1 0 0 4h3v7h-7v-3a2 2 0 1 0-4 0v3H3v-7h3a2 2 0 1 0 0-4H3V3z"/>',
    'racing': '<path d="M4 15l2-6h12l2 6v3H4z"/><circle cx="7.5" cy="18" r="1.6"/><circle cx="16.5" cy="18" r="1.6"/><path d="M7 9l1.5-3h7L17 9"/>',
    'shooting': '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
    'sports': '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18M5.6 5.6c3.5 3.5 3.5 9.3 0 12.8M18.4 5.6c-3.5 3.5-3.5 9.3 0 12.8"/>',
    'strategy': '<path d="M6 21h12M8 21v-3h8v3M9 18l-1-7h8l-1 7M7 11V5l2 1.5L12 4l3 2.5L17 5v6"/>',
    'two-player': '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2.5 20a5.5 5.5 0 0 1 11 0M10.5 20a5.5 5.5 0 0 1 11 0"/>',
    'home': '<path d="M3 11 12 4l9 7v9h-6v-6H9v6H3z"/>',
    'all': '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    'pc': '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
    'star': '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    'dice': '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2"/><circle cx="15" cy="15" r="1.2"/><circle cx="15" cy="9" r="1.2"/><circle cx="9" cy="15" r="1.2"/>',
}
def ico(k, cls='ic'):
    return f'<svg class="{cls}" viewBox="0 0 24 24" aria-hidden="true">{ICONS[k]}</svg>'


def href(l, path=''):
    return '/' + PRE[l] + path


_DANGLE = re.compile(r'(?:\s+(?:في|من|إلى|على|عن|مع|و|and|or|the|a|of|in|to|out of|into|with|for|de|des|du|la|le|les|en|et|dans|à|au|un|une|par|pour|sur))+\s*$|[\s،,:;\-–—]+$', re.I)
_SEP = re.compile(r'\s*(?:،|,|:| - | – | — |\|)\s*')


def clean_title(t):
    """21 Dec 2026: 25 game titles were cut in mid-phrase when they were written («... مجاناً في», «... gratuitement en»,
    «... out of»). A title that ends on a dangling word loses that word; when what is left still reads as a cut
    phrase, it ends at its last separator instead."""
    t = (t or '').strip()
    if not t or not _DANGLE.search(t):
        return t
    cut = t
    for _ in range(4):
        nxt = _DANGLE.sub('', cut).strip()
        if nxt == cut:
            break
        cut = nxt
    if re.search(r'(?:مجاناً|مجانا|gratuitement|gratuit|free|online|en ligne|أونلاين)$', cut, re.I):
        return cut
    parts = [m.start() for m in _SEP.finditer(t)]
    for i in reversed(parts):
        if i >= 20:
            return t[:i].strip()
    return cut


def clean_desc(d):
    """a description over 165 characters is cut by Google in mid-sentence: end it at its last full stop or comma before 160"""
    d = (d or '').strip()
    if len(d) <= 165:
        return d
    cut = d[:160]
    for sep in ('. ', '، ', ', ', '؛ ', '; ', ': '):
        i = cut.rfind(sep)
        if i >= 90:
            return cut[:i].rstrip('،,;:؛ ') + ('.' if sep != '. ' else '.')
    return cut[:cut.rfind(' ')].rstrip('،,;:؛ ') + '…'


def head(l, *, title, desc, canonical_path, alt_paths, extra_head='', og_image=None, raw=None, noindex=False):
    """raw: a game page's own head strings, kept word for word."""
    # 22 Dec 2026 (main): max-snippet:-1 — the whole snippet is ours to show, not a 160-char cut.
    # The held-page flag is decided here, at generation time. It used to be a string replace on
    # the finished HTML, which silently stopped matching the moment the index string changed -
    # and 27 held games went live as index,follow with nobody noticing.
    if PREVIEW:
        robots = '<meta name="robots" content="noindex,nofollow">'
    elif noindex:
        robots = '<meta name="robots" content="noindex,follow">'
    else:
        robots = '<meta name="robots" content="index,follow,max-snippet:-1,max-image-preview:large,max-video-preview:-1">'
    css = f'<link rel="stylesheet" href="/assets/bx.{ASSET_HASH["css"]}.css">'
    keep_site = ('<link rel="preconnect" href="https://playgama.com"><link rel="dns-prefetch" href="https://playgama.com">'
                 '<link rel="stylesheet" href="/assets/box-privacy.v1.css">'
                 '<link rel="manifest" href="/site.webmanifest"><link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon-180.png">'
                 "<script>(function(){try{document.addEventListener('click',function(e){var a=e.target&&e.target.closest?e.target.closest('a[href]'):null;if(!a)return;"
                 "var h=a.getAttribute('href')||'';var m=h.match(/^\\/(ar|fr)(\\/|$)/);if(m)localStorage.setItem('bg_lang',m[1]);"
                 "else if(h.charAt(0)==='/')localStorage.setItem('bg_lang','en');},true);if(localStorage.getItem('bg_lang'))return;"
                 "if((navigator.language||'').slice(0,2).toLowerCase()!=='ar')return;var p=location.pathname;if(p.indexOf('/ar/')===0||p==='/ar')return;"
                 "location.replace('/ar'+p+location.search);}catch(e){}})();</script>"
                 "<script>(function(){function go(){var im=document.querySelectorAll('img[data-src]');if(!im.length)return;"
                 "if(!('IntersectionObserver' in window)){for(var i=0;i<im.length;i++){im[i].src=im[i].getAttribute('data-src');}return;}"
                 "var io=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;var t=e.target;"
                 "t.src=t.getAttribute('data-src');t.removeAttribute('data-src');io.unobserve(t);});},{rootMargin:'200px'});"
                 "for(var i=0;i<im.length;i++){io.observe(im[i]);}}"
                 "if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();})();</script>")
    boot = ("<script>(function(){try{var t=localStorage.getItem('bg_theme');if(t==='light'||t==='dark')document.documentElement.dataset.theme=t;}catch(e){}})();</script>")
    common = (f'<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">{robots}'
              f'<meta name="color-scheme" content="dark light"><meta name="theme-color" content="#0B0E12">'
              f'<link rel="icon" href="/assets/mark.v3.svg" type="image/svg+xml"><link rel="icon" href="/assets/favicon-48.png" sizes="48x48">'
              f'<link rel="apple-touch-icon" href="/assets/favicon-192.png">'
              f'<link rel="preload" href="/assets/fonts/cairo-arabic.woff2" as="font" type="font/woff2" crossorigin>' if l == 'ar' else
              f'<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">{robots}'
              f'<meta name="color-scheme" content="dark light"><meta name="theme-color" content="#0B0E12">'
              f'<link rel="icon" href="/assets/mark.v3.svg" type="image/svg+xml"><link rel="icon" href="/assets/favicon-48.png" sizes="48x48">'
              f'<link rel="apple-touch-icon" href="/assets/favicon-192.png">')
    if raw:
        raw = dict(raw)
        if raw.get('TITLE'):
            mt = re.search(r'<title>(.*?)</title>', raw['TITLE'], re.S)
            if mt:
                cur = html.unescape(mt.group(1)).strip()
                fixed = clean_title(cur)
                if fixed != cur:
                    # the og:title often holds the full sentence the title was cut from: use it when it is not too long
                    og = re.search(r'content="([^"]*)"', raw.get('OG_TITLE', ''))
                    og = html.unescape(og.group(1)).strip() if og else ''
                    if og.startswith(cur) and len(og) <= 80 and clean_title(og) == og:
                        fixed = og
                    raw['TITLE'] = raw['TITLE'].replace(mt.group(0), f'<title>{esc(fixed)}</title>', 1)
        if raw.get('DESC'):
            raw['DESC'] = re.sub(r'(<meta name="description" content=")([^"]*)(")', lambda m: m.group(1) + esc(clean_desc(html.unescape(m.group(2)))) + m.group(3), raw['DESC'], count=1)
        keep = ''.join(raw.get(k, '') for k in ('TITLE', 'DESC', 'CANONICAL', 'HREFLANG', 'OG_TITLE', 'OG_DESC', 'OG_URL', 'OG_IMAGE', 'OG_IMAGE_ALT',
                                                'TW_TITLE', 'TW_DESC', 'TW_IMAGE', 'TW_IMAGE_ALT', 'JSONLD', 'BUILD'))
        keep = keep.replace('<meta property="og:title"', '<meta property="og:type" content="website"><meta property="og:site_name" content="Box Games"><meta property="og:title"', 1)
        return f'<!doctype html><html lang="{l}" dir="{"rtl" if l == "ar" else "ltr"}"><head>{common}{keep}<meta name="twitter:card" content="summary_large_image">{css}{keep_site}{boot}{extra_head}</head>'
    alts = ''.join(f'<link rel="alternate" hreflang="{x}" href="{SITE}/{PRE[x]}{alt_paths}">' for x in LANGS) + \
           f'<link rel="alternate" hreflang="x-default" href="{SITE}/{alt_paths}">'
    desc = clean_desc(desc)
    og = og_image or f'{SITE}/assets/og/home.jpg'   # the card lives at assets/og/home.jpg; og-home.jpg never existed (20 Dec)
    return (f'<!doctype html><html lang="{l}" dir="{"rtl" if l == "ar" else "ltr"}"><head>{common}'
            f'<title>{esc(title)}</title><meta name="description" content="{esc(desc)}">'
            f'<link rel="canonical" href="{SITE}/{canonical_path}">{alts}'
            f'<meta property="og:type" content="website"><meta property="og:site_name" content="Box Games"><meta property="og:title" content="{esc(title)}">'
            f'<meta property="og:description" content="{esc(desc)}"><meta property="og:url" content="{SITE}/{canonical_path}"><meta property="og:image" content="{og}">'
            f'<meta name="twitter:card" content="summary_large_image">{css}{keep_site}{boot}{extra_head}</head>')


def header(l, alt_path, active=''):
    def _langlink(x):
        cur = ' aria-current="true"' if x == l else ''
        if alt_path not in HAVE.get(x, ()):
            # that page does not exist in this language (measured 20 Dec: /fr/games-without-download/, /games-like/2048/ ...):
            # show the language as unavailable instead of a link that lands on a 404
            return (f'<span class="lng-off" hreflang="{x}" lang="{x}" aria-disabled="true" '
                    f'style="opacity:.4;cursor:default;text-decoration:line-through" title="{T["lang_short"][x]} — unavailable">{T["lang_short"][x]}</span>')
        return f'<a href="/{PRE[x]}{alt_path}" hreflang="{x}" lang="{x}"{cur}>{T["lang_short"][x]}</a>'
    langs = ''.join(_langlink(x) for x in LANGS)
    pills = ''.join(f'<a class="pill{" on" if active == c else ""}" href="{href(l, f"category/{c}/")}">{ico(c)}<span>{esc(CATDATA[c][l]["name"])}</span></a>' for c in CATS)
    return (f'<header class="hd"><div class="hd-in">'
            f'<a class="brand" href="{href(l)}" aria-label="Box Games"><img src="/assets/mark.v3.svg" width="32" height="32" alt=""><b>Box <span>Games</span></b></a>'
            f'<form class="srch" role="search" action="{href(l)}" onsubmit="return false"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>'
            f'<input type="search" id="q" placeholder="{esc(t(l, "search"))}" aria-label="{esc(t(l, "search"))}" autocomplete="off"><div class="srch-res" id="qres" hidden></div></form>'
            f'<div class="hd-act"><button class="ibtn" id="rnd" type="button" title="{esc(t(l, "random"))}" aria-label="{esc(t(l, "random"))}">{ico("dice")}</button>'
            f'<button class="ibtn" id="thm" type="button" title="{esc(t(l, "theme"))}" aria-label="{esc(t(l, "theme"))}"><svg class="ic sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg><svg class="ic moon" viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/></svg></button>'
            f'<nav class="lng" aria-label="Language">{langs}</nav></div></div>'
            f'<nav class="pills" aria-label="{esc(t(l, "categories"))}"><a class="pill{" on" if active == "home" else ""}" href="{href(l)}">{ico("home")}<span>{esc(t(l, "home"))}</span></a>'
            f'<a class="pill pill-x{" on" if active == "games" else ""}" href="{href(l, "games/")}">{ico("all")}<span>{esc(t(l, "all_games"))}</span></a>'
            f'<a class="pill pill-x{" on" if active == "computer-games" else ""}" href="{href(l, "computer-games/")}">{ico("pc")}<span>{esc(t(l, "pc_games"))}</span></a>{pills}</nav></header>')


OWN_HUB = {'en': 'From Box Games', 'ar': 'أعمالنا', 'fr': 'Par Box Games'}   # 26 Dec 2026: the hub had no link anywhere
# 26 Dec 2026: our own games that are out on Google Play; their game pages show a Google Play button on Android phones
STORE = {'arrowmiz': 'com.techtopapp.arrowmaze', 'alnaji': 'app.alnaji.survivor'}
GP_TXT = {'en': 'Get the app', 'ar': 'حمّل التطبيق', 'fr': "Télécharger l'app"}
# 26 Dec 2026: our own games still in Google Play testing; their pages and their hub cards say «coming soon»
STORE_SOON = {'stronghold-saladin-online', 'box-games-jawahir', 'rocket-car-champion', 'match-11'}
# 27 Dec 2026 (Mohamed): own games that also come for computers. Each platform: a link once it is out, None = «coming soon».
# Android goes through STORE (Google Play id) / STORE_SOON above. To publish a build, put its link here.
# An 'android' link here is a direct APK, used until the game has a Google Play id. 'mb' is shown next to the word download.
# 29 Dec 2026 (Mohamed): Scrap Kings has its three builds now; 'exe' is the program's name in the Windows zip.
GAME_LANG = {'scrap-kings'}   # own games that read ?lang=ar / ?lang=en
PLATFORMS = {'scrap-kings': {'android': '/api/get/CarWarScrapKings.apk', 'windows': '/api/get/CarWarScrapKings-windows.zip', 'mac': '/api/get/CarWarScrapKings-mac.zip', 'linux': '/api/get/CarWarScrapKings-linux.zip',
                             'ver': '1.1.0', 'mb': {'android': 312, 'windows': 175, 'mac': 198, 'linux': 165}, 'exe': 'Car-War-Scrap-Kings.exe', 'how': {   # 29 Dec 2026: Linux / Steam Deck and Android TV added
                                 'en': ['Linux and Steam Deck: unzip the file and open Car-War-Scrap-Kings.x86_64. If it does not start, open its properties and allow it to run as a program.', 'Android TV and Google TV: open this page on the TV or send it the APK file, install it, and pair the controllers by Bluetooth.'],
                                 'ar': ['لينكس وستيم ديك: فك الضغط وافتح Car-War-Scrap-Kings.x86_64. لو لم يعمل فافتح خصائص الملف واسمح بتشغيله كبرنامج.', 'تلفزيون أندرويد وGoogle TV: افتح هذه الصفحة من التلفزيون أو انقل إليه ملف APK، ثم ثبّته ووصّل الأذرع بالبلوتوث.'],
                                 'fr': ["Linux et Steam Deck : décompressez le fichier et ouvrez Car-War-Scrap-Kings.x86_64. S'il ne démarre pas, autorisez son exécution dans ses propriétés.", "Android TV et Google TV : ouvrez cette page sur la télévision ou envoyez-lui le fichier APK, installez-le et associez les manettes en Bluetooth."]}},
             'rocket-car-champion': {'android': '/api/get/RocketCarChampion.apk', 'windows': '/api/get/RocketCarChampion-windows.zip', 'mac': '/api/get/RocketCarChampion-mac.zip',
                                     'ver': '1.0.13', 'mb': {'android': 198, 'windows': 75, 'mac': 100}}}
# 29 Dec 2026 (Mohamed): games whose bar has the «whole screen, no side ads» button on a computer
WIDE = {'rocket-car-champion'}
PL_MB = {'en': 'Download · %d MB', 'ar': 'تحميل · %d ميجا', 'fr': 'Télécharger · %d Mo'}
PL_HOW = {
    'en': ('How to install', ['Android: open the APK file, and if the phone asks, allow installing from this source.', 'Windows: unzip the file and open RocketCarChampion.exe. If a blue window appears, choose More info, then Run anyway.',
                              'Mac: unzip the file and open the game. If the Mac blocks it, go to System Settings, Privacy & Security, then Open Anyway.'], 'Version'),
    'ar': ('طريقة التثبيت', ['أندرويد: افتح ملف APK، ولو طلب الموبايل السماح بالتثبيت من هذا المصدر فاضغط سماح.', 'ويندوز: فك الضغط عن الملف وافتح RocketCarChampion.exe. لو ظهرت نافذة زرقاء فاختر «مزيد من المعلومات» ثم «تشغيل على أي حال».',
                              'ماك: فك الضغط وافتح اللعبة. لو منعها الجهاز فادخل على إعدادات النظام، ثم الخصوصية والأمان، ثم «فتح على أي حال».'], 'الإصدار'),
    'fr': ("Comment l'installer", ["Android : ouvrez le fichier APK et, si le téléphone le demande, autorisez l'installation depuis cette source.", 'Windows : décompressez le fichier et ouvrez RocketCarChampion.exe. Si une fenêtre bleue apparaît, choisissez Informations complémentaires, puis Exécuter quand même.',
                                   'Mac : décompressez le fichier et ouvrez le jeu. Si le Mac le bloque, allez dans Réglages Système, Confidentialité et sécurité, puis Ouvrir quand même.'], 'Version'),
}
OWN_LOGO = {'rocket-car-champion', 'scrap-kings'}
OWN_ARTICLE = {'rocket-car-champion', 'scrap-kings'}   # 27 Dec 2026: a full article about the game on the hub
READ_TXT = {'en': 'Everything about the game ›', 'ar': 'كل شيء عن اللعبة ›', 'fr': 'Tout sur le jeu ›'}   # the bar and the hub card show the game's own logo, not the card picture
PL_TXT = {
    'head': {'en': 'Download the game', 'ar': 'حمّل اللعبة', 'fr': 'Télécharger le jeu'},
    'web': {'en': 'Browser', 'ar': 'المتصفح', 'fr': 'Navigateur'},
    'android': {'en': 'Android', 'ar': 'أندرويد', 'fr': 'Android'},
    'windows': {'en': 'Windows', 'ar': 'ويندوز', 'fr': 'Windows'},
    'mac': {'en': 'Mac', 'ar': 'ماك', 'fr': 'Mac'},
    'linux': {'en': 'Linux, Steam Deck', 'ar': 'لينكس وستيم ديك', 'fr': 'Linux, Steam Deck'},
    'play': {'en': 'Play now, no download', 'ar': 'العب الآن بدون تحميل', 'fr': 'Jouer sans téléchargement'},
    'gp': {'en': 'Google Play', 'ar': 'من جوجل بلاي', 'fr': 'Sur Google Play'},
    'get': {'en': 'Download', 'ar': 'تحميل', 'fr': 'Télécharger'},
    'soon': {'en': 'Coming soon', 'ar': 'قريباً', 'fr': 'Bientôt'},
    'you': {'en': 'Your device', 'ar': 'جهازك', 'fr': 'Ton appareil'},
}
PL_ICON = {
    'web': '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg>',
    'android': '<svg viewBox="0 0 24 24"><path d="M6 10h12v8a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1zM6 9a6 6 0 0 1 12 0zM8 4 9.5 6.5M16 4l-1.5 2.5M4 11v5M20 11v5M9 19v2M15 19v2"/></svg>',
    'linux': '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M7 9l3 2.5L7 14M12.5 14H16M8 21h8"/></svg>',
    'windows': '<svg viewBox="0 0 24 24"><path d="M3 5.5 10.5 4.5v7H3zM12 4.3 21 3v8.5h-9zM3 12.5h7.5v7L3 18.5zM12 12.5h9V21l-9-1.3z"/></svg>',
    'mac': '<svg viewBox="0 0 24 24"><path d="M15.5 3c.2 1.4-.4 2.7-1.2 3.6-.9.9-2 1.5-3.2 1.4-.2-1.3.4-2.6 1.2-3.5.8-.9 2.1-1.5 3.2-1.5zM19.5 16.6c-.5 1.2-.8 1.7-1.5 2.7-1 1.4-2.3 3.1-4 3.1-1.5 0-1.9-1-3.9-1s-2.5 1-4 1c-1.7 0-2.9-1.6-3.9-3C-0.6 15.6 1.5 8.8 6 8.7c1.5 0 2.5 1 3.8 1 1.2 0 2-1 3.9-1 1.3 0 2.7.7 3.7 1.9-3.3 1.8-2.7 6.6.1 6z"/></svg>',
}


def platforms_block(l, g, web_href=None):
    """27 Dec 2026: a download tile for each platform of our own multi-platform games; the visitor's own device is marked"""
    plat = PLATFORMS.get(g['slug'])
    if plat is None:
        return ''
    def tile(key, inner, href_=None, soon=False):
        tag = f'<a class="pl-t" href="{href_}"' + (' download' if href_.startswith('/') else ' target="_blank" rel="noopener"') if href_ else '<div class="pl-t' + (' pl-soon' if soon else '') + '"'
        if href_:
            tag += ''
        close = '</a>' if href_ else '</div>'
        return (f'{tag} data-pl="{key}">{PL_ICON[key]}<b>{esc(PL_TXT[key][l])}</b><span>{esc(inner)}</span>'
                f'<i class="pl-you">{esc(PL_TXT["you"][l])}</i>{close}')
    web = (f'<a class="pl-t pl-go" data-pl="web" href="{web_href}">{PL_ICON["web"]}<b>{esc(PL_TXT["web"][l])}</b><span>{esc(PL_TXT["play"][l])}</span>'
           f'<i class="pl-you">{esc(PL_TXT["you"][l])}</i></a>') if web_href else \
          (f'<button type="button" class="pl-t pl-go" data-pl="web" onclick="var p=document.getElementById(\'play\');if(p){{p.scrollIntoView({{block:\'center\'}});p.click()}}">'
           f'{PL_ICON["web"]}<b>{esc(PL_TXT["web"][l])}</b><span>{esc(PL_TXT["play"][l])}</span><i class="pl-you">{esc(PL_TXT["you"][l])}</i></button>')
    def own(k):
        mb = (plat.get('mb') or {}).get(k)
        return tile(k, PL_MB[l] % mb if mb else PL_TXT['get'][l], plat[k]) if plat.get(k) else tile(k, PL_TXT['soon'][l], soon=True)
    gp = STORE.get(g['slug'])
    andr = tile('android', PL_TXT['gp'][l], f'https://play.google.com/store/apps/details?id={gp}') if gp else own('android')
    pcs = ''.join(own(k) for k in ('windows', 'mac') + (('linux',) if plat.get('linux') else ()))   # only a game with a Linux build shows that tile
    how = ''
    if any(str(plat.get(k) or '').startswith('/') for k in ('android', 'windows', 'mac')):
        ht, hl, hv = PL_HOW[l]
        hl = [x.replace('RocketCarChampion.exe', plat.get('exe', 'RocketCarChampion.exe')) for x in hl] + plat.get('how', {}).get(l, [])
        how = '<style>.pl-how{margin-top:12px;font-size:14px}.pl-how summary{cursor:pointer;font-weight:700;padding:6px 0}.pl-how summary span{font-weight:400;color:var(--dim)}.pl-how ul{margin:6px 0 0;padding-inline-start:20px;line-height:1.8}</style>' + f'<details class="pl-how"><summary>{esc(ht)} <span>({esc(hv)} <bdi>{esc(plat["ver"])}</bdi>)</span></summary><ul>' + ''.join(f'<li>{esc(x)}</li>' for x in hl) + '</ul></details>'
    # 29 Dec 2026: the quotes inside [data-pl="..."] used to end the Python text, so the page asked for [data-pl=+k+], failed, and never marked the visitor's device
    js = ('''<script>(function(){var u=navigator.userAgent,k=/Android/i.test(u)?'android':/iPhone|iPad|iPod/i.test(u)?'web':/Mac/i.test(u)?(navigator.maxTouchPoints>1?'web':'mac'):/Win/i.test(u)?'windows':/Linux/i.test(u)?'linux':'web','''
          '''q=function(n){return document.querySelector('.pl-grid [data-pl="'+n+'"]')},e=q(k)||q('web');if(e)e.classList.add('is-you')})()</script>''')
    five = '<style>@media (min-width:601px){.pl-grid.pl-5{grid-template-columns:repeat(5,1fr)}}@media (max-width:600px){.pl-5 .pl-go{grid-column:span 2}}</style>' if plat.get('linux') else ''
    more = (f'<p class="ow-read"><a href="{href(l, "from-box-games/" + g["slug"] + "/")}">{esc(READ_TXT[l])}</a></p>'
            if g['slug'] in OWN_ARTICLE and not web_href else '')
    return f'<section class="pl-box" aria-label="{esc(PL_TXT["head"][l])}"><h2>{esc(PL_TXT["head"][l])}</h2>{five}<div class="pl-grid{" pl-5" if five else ""}">{web}{andr}{pcs}</div>{how}{more}</section>{js}'

# 28 Dec 2026 (Mohamed): on phones the words broke the button row, so the button is the store icon alone and a tap shows the words
SOON_JS = ("var o=document.querySelector('.toast'),t=document.createElement('div');if(o)o.remove();t.className='toast';t.setAttribute('role','status');"
           "t.textContent=this.dataset.t;(document.fullscreenElement||document.body).appendChild(t);setTimeout(function(){t.remove()},2600)")
SOON_TXT = {'en': 'Coming soon to Google Play', 'ar': 'قريباً على جوجل بلاي', 'fr': 'Bientôt sur Google Play'}
GPL_TXT = {'en': 'Get it on Google Play', 'ar': 'حمّلها من جوجل بلاي', 'fr': 'Disponible sur Google Play'}
OWN_KIND = {'en': 'Web game', 'ar': 'لعبة متصفح', 'fr': 'Jeu web'}
OWN_PLAY = {'en': 'Play online', 'ar': 'العب الآن', 'fr': 'Jouer en ligne'}
HUB_GAMES = ['scrap-kings', 'arrowmiz', 'alnaji', 'match-11', 'rocket-car-champion', 'modern-farm', 'stronghold-saladin-online', 'box-games-jawahir', 'box-games-sudoku', 'snake-2026', '2048']
ALL_GAMES = {}   # filled in main(): the hub page reads its game cards from the games themselves


def pl_kinds(slug):
    """29 Dec 2026 (Mohamed): the hub card names only the platforms the game really is on. Scrap Kings has
    no build yet, so its card says Browser alone while its page still shows the empty download place."""
    plat = PLATFORMS.get(slug)
    if not plat:
        return ()
    out = ['web']
    for k in ('android', 'windows', 'mac'):
        if plat.get(k) or (k == 'android' and slug in STORE):
            out.append(k)
    return tuple(out)


def own_games_grid(l):
    """26 Dec 2026: the games on the hub page come from the games' own data, so the picture, the name and the text
    are the ones the site shows everywhere else; Play goes to the game's page on the site, which carries the store link"""
    out = []
    for slug in HUB_GAMES:
        g = ALL_GAMES.get(slug)
        if not g or slug in NOINDEX:
            continue
        name = gname(l, g)
        d = re.search(r'content="([^"]*)"', g['lang'][l].get('DESC', '')) if g['lang'].get(l) else None
        desc = html.unescape(d.group(1)) if d else ''
        img = A(thumb(g, l))
        if slug in STORE:
            store = (f'<a class="ow-btn ow-gp" href="https://play.google.com/store/apps/details?id={STORE[slug]}" '
                     f'target="_blank" rel="noopener">{esc(GPL_TXT[l])}</a>')
        elif slug in STORE_SOON:
            store = f'<span class="ow-soon">{esc(SOON_TXT[l])}</span>'
        else:
            store = ''
        gl = href(l, "game/" + slug + "/")   # 26 Dec 2026: the picture and the name open the game page too
        out.append(f'<article class="ow-card"><a class="ow-shot ow-wide" href="{gl}"><img src="{img}" alt="{esc(name)}" loading="lazy"></a>'
                   f'<div class="ow-body"><div class="ow-top"><img class="ow-icon" src="{A(logo(g, l)) if slug in OWN_LOGO else img}" alt="" style="object-fit:cover">'
                   f'<span class="ow-kind">{esc(OWN_KIND[l]) if not pl_kinds(slug) else esc(" · ".join(PL_TXT[k][l] for k in pl_kinds(slug)))}</span></div><p class="ow-nm" dir="auto"><a href="{gl}">{esc(name)}</a></p>'
                   f'<p class="ow-desc">{esc(desc)}</p><div class="ow-cta"><a class="ow-btn" href="{href(l, "game/" + slug + "/")}">'
                   f'{esc(OWN_PLAY[l])}</a>{store}</div>'
                   + (f'<p class="ow-read"><a href="{href(l, "from-box-games/" + slug + "/")}">{esc(READ_TXT[l])}</a></p>' if slug in OWN_ARTICLE else '')
                   + '</div></article>')
    return '<div class="ow-grid">' + ''.join(out) + '</div>' if out else ''


def footer(l):
    links = f'<a href="{href(l, "from-box-games/")}">{esc(OWN_HUB[l])}</a>' + \
        ''.join(f'<a href="{href(l, p + "/")}">{esc(T["static"][p][l])}</a>' for p in STATIC)
    cats = ''.join(f'<a href="{href(l, f"category/{c}/")}">{esc(CATDATA[c][l]["name"])}</a>' for c in CATS) + \
        f'<a href="{href(l, "computer-games/")}">{esc(t(l, "pc_games"))}</a><a href="{href(l, "games/")}">{esc(t(l, "all_games"))}</a>'
    return (f'<footer class="ft"><div class="ft-in"><div class="ft-b"><a class="brand" href="{href(l)}"><img src="/assets/mark.v3.svg" width="28" height="28" alt=""><b>Box <span>Games</span></b></a>'
            f'<p>{esc(t(l, "foot_about"))}</p></div><nav><h4>{esc(t(l, "categories"))}</h4>{cats}</nav><nav><h4>{esc(t(l, "site"))}</h4>{links}</nav></div>'
            f'<p class="copy">© 2026 Box Games · boxgames.online</p></footer>'
            f'<div class="ins" id="ins" hidden><img src="/assets/mark.v3.svg" alt="" width="36" height="36"><p data-ios="{esc(t(l, "install_ios"))}">{esc(t(l, "install_site"))}</p>'
            f'<button type="button" class="abtn abtn-p" id="insy">{esc(t(l, "install"))}</button><button type="button" class="abtn" id="insn">{esc(t(l, "later"))}</button></div>'
            f'<script src="/assets/bx.{ASSET_HASH["js"]}.js" defer></script><script src="/assets/pg-ads.v5.js" defer></script><script src="/assets/box-privacy.v1.js" defer></script></body></html>')


def normalize_ar(gj):
    """an Arabic page never keeps an English-only h1, and its title leads with the Arabic name.
    The data keeps what the desk wrote; this is the template's rule applied at build time (Main 23 Dec 05:55)."""
    ar = gj.get('ar')
    if not ar:
        return gj
    ti = untag(ar.get('TITLE') or '')
    if not ti or not _AR_RE.search(ti):
        return gj
    new = ar_title(ti)
    if new != ti:
        ar['TITLE'] = f'<title>{html.escape(new)}</title>'
        for k, tag in (('OG_TITLE', 'property="og:title"'), ('TW_TITLE', 'name="twitter:title"')):
            if ar.get(k):
                ar[k] = f'<meta {tag} content="{html.escape(new, quote=True)}">'
    if not _AR_RE.search(untag(ar.get('H1') or '')):
        ar['H1_ORIG'] = ar.get('H1') or ''   # the card names keep reading the old h1 until the card change ships
        ar['H1'] = f'<h1>{html.escape(new)}</h1>'
    return gj

def short_name(n):
    """The name on a card: the page title without its long tail
    ("Basket Champs online – play free, no download" -> "Basket Champs")."""
    n = re.split(r'\s[–-]\s', n)[0]
    n = re.split(r'\s—\s', n)[0] if re.match(r'[\u0600-\u06FF]', n) else n
    n = re.sub(r'\s+(online|en ligne|عبر الإنترنت|أونلاين)$', '', n.strip())
    m = re.match(r'(.{3,}?):\s+(.+)$', n)
    if m and (m.group(2)[:1].islower() or len(m.group(2)) > 32):
        n = m.group(1)
    return n.strip()


AR_CARD_NAMES = False   # the Arabic card name is a separate change, shipped on its own (Main 23 Dec 05:57)

def gname(l, g):
    nm = (g.get('name') or {}).get(l)
    if AR_CARD_NAMES and l == 'ar' and (not nm or not _AR_RE.search(str(nm))):
        c = ar_card(untag(g['lang'][l]['H1']))
        if c:
            return c
    return nm or short_name(untag(g['lang'][l].get('H1_ORIG') or g['lang'][l]['H1']))


def thumb(g, l=None):
    """the game's card: the picture below, in the Box Games style (22 Dec 2026, generator/v3/brand/card.py);
    the branded copy's name carries a hash of the picture it was made from, so a new picture gets a new card"""
    global _BRAND
    il = (g.get('icon_lang') or {}).get(l) if l else None
    if il:
        # a language with its own logo gets its own card, made from that logo
        alt = f'/assets/thumbs/v5/{g["slug"]}-{hashlib.md5((il + BRAND_VER).encode()).hexdigest()[:8]}.webp'
        if alt not in ASSETS and not (SRC / alt.lstrip('/')).is_file():
            try:
                import importlib.util
                if _BRAND is None:
                    spec = importlib.util.spec_from_file_location('brand_card', HERE / 'brand' / 'card.py')
                    _BRAND = importlib.util.module_from_spec(spec); spec.loader.exec_module(_BRAND)
                _BRAND.make(SRC / il.lstrip('/'), SRC / alt.lstrip('/'))
            except Exception as e:
                print('brand card failed', g['slug'], l, e)
                alt = None
        if alt:
            ASSETS.add(alt)
            return alt
    base = _thumb_base(g)
    if not base.startswith('/assets/'):
        return base
    # BRAND_VER is part of the name: a new card style (22 Dec 2026: vivid colours) gives every card a new address
    out = f'/assets/thumbs/v5/{g["slug"]}-{hashlib.md5((base + BRAND_VER).encode()).hexdigest()[:8]}.webp'
    if out in ASSETS:
        return out
    if (SRC / base.lstrip('/')).exists():
        try:
            import importlib.util
            if _BRAND is None:
                spec = importlib.util.spec_from_file_location('brand_card', HERE / 'brand' / 'card.py')
                _BRAND = importlib.util.module_from_spec(spec); spec.loader.exec_module(_BRAND)
            _BRAND.make(SRC / base.lstrip('/'), SRC / out.lstrip('/'))
            ASSETS.add(out)
            return out
        except Exception as e:
            print('brand card failed', g['slug'], e)
    return base


_BRAND = None
BRAND_VER = '|vivid1'


def _thumb_base(g):
    if g['slug'] in AHASH and f'/assets/thumbs/a/{g["slug"]}-{AHASH[g["slug"]]}.webp' in ASSETS:
        return f'/assets/thumbs/a/{g["slug"]}-{AHASH[g["slug"]]}.webp'
    t4 = f'/assets/thumbs/v4/{g["slug"]}.webp'   # 21 Dec: the last logo-on-blur cards redone to fill the whole card like the rest
    if t4 in ASSETS:
        return t4
    t = f'/assets/thumbs/v3/{g["slug"]}.webp'   # versioned folder: a changed picture gets a new address, never a stale cache
    return t if t in ASSETS else g['icon']


def logo(g, l=None):
    """the game's logo alone: square, frame removed (made by make_thumbs.py)"""
    _il = (g.get('icon_lang') or {}).get(l) if l else None
    if _il:
        return _il   # a language with its own logo keeps it in the bar, the manifest and the touch icon
    if g['slug'] in AHASH and f'/assets/thumbs/a/{g["slug"]}-{AHASH[g["slug"]]}-i.webp' in ASSETS:
        return f'/assets/thumbs/a/{g["slug"]}-{AHASH[g["slug"]]}-i.webp'
    t4 = f'/assets/thumbs/v4/{g["slug"]}-i.webp'   # 21 Dec: a logo redone (box-games-jawahir's was a blank picture placeholder)
    if t4 in ASSETS:
        return t4
    t = f'/assets/thumbs/v3/{g["slug"]}-i.webp'
    return t if t in ASSETS else g['icon']


# 30 Dec 2026 (main): a game page pulled 74 card pictures, ~1.4 MB, and they fought the game itself for the
# bandwidth. A lazy card now carries its address in data-src and a 1x1 placeholder, and the script below
# fills it in when the card comes within 200px of the viewport.
PIX = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="


def card(l, g, lazy=True):
    name = gname(l, g)
    return (f'<a class="cd" href="{href(l, "game/" + g["slug"] + "/")}" title="{esc(name)}">'
            f'<span class="cd-im">{"<i class=" + chr(34) + "kb" + chr(34) + " title=" + chr(34) + esc(t(l, "pc_only")) + chr(34) + ">⌨</i>" if g["slug"] in PC else ""}<img src="{A(thumb(g, l))}" alt="{esc(name)}" width="480" height="360"{(" loading=" + chr(34) + "lazy" + chr(34)) if lazy else ""} decoding="async"></span>'
            f'<span class="cd-t" dir="auto">{esc(name)}</span></a>')


def row(l, title, gs, more=None, icon=None, lazy=True):
    cards = ''.join(card(l, g, False) for g in gs)   # a row is swiped sideways, and a lazy image inside a sideways scroller stays blank until it is swiped: every card in a row loads at once (20 Dec)
    if more:
        cards += f'<a class="cd cd-all" href="{more}"><span class="cd-im">{ico(icon or "star")}<b>{esc(t(l, "all_games"))}</b></span><span class="cd-t">&nbsp;</span></a>'
    mlink = f'<a class="rw-more" href="{more}">{esc(t(l, "show_all"))}</a>' if more else ''
    return (f'<section class="rw"><div class="rw-h"><h2>{ico(icon) if icon else ""}{esc(title)}</h2>{mlink}'
            f'<span class="rw-nav"><button type="button" class="ibtn rw-l" aria-label="‹">‹</button><button type="button" class="ibtn rw-r" aria-label="›">›</button></span></div>'
            f'<div class="rw-s">{cards}</div></section>')


# where: (Playgama ad type, element id, size class read by pg-ads.v3.js)
ADS = {'game': ('banner_1', 'pgad1', ''), 'list': ('banner_2', 'pgad2', ''),
       # 22 Dec 2026: beside the game on the page, two 300x250 (a 300x600 under a 300x250 was cut at the bottom);
       # in full screen, two 300x600 in the column so the ads fill its whole height
       'side_l': ('banner_2', 'pgad-l', 'pg-ad-sq'), 'side_r': ('banner_3', 'pgad-r', 'pg-ad-sq'),
       'fs': ('banner_3', 'pgad-fs', 'pg-ad-tall'), 'fs2': ('banner_2', 'pgad-fs2', 'pg-ad-tall')}


# the admin page's ad settings (data/v3/ads.json): each place on or off, Playgama or a pasted ad code
ADCFG = {}
def _adcfg():
    f = V3 / 'ads.json'
    return (json.load(open(f, encoding='utf-8')).get('slots') or {}) if f.exists() else {}


def ad_code(where, cls):
    """'' when the place is switched off, the pasted code when the place is set to one, None for the usual Playgama ad"""
    c = ADCFG.get(where) or {}
    if c.get('on') is False:
        return ''
    if c.get('mode') == 'code' and (c.get('code') or '').strip():
        return f'<div class="ad ad-code {cls}">{c["code"]}</div>'
    return None


def ad(where, cls):
    got = ad_code(where, cls)
    if got is not None:
        return got
    typ, el, size = ADS[where]
    return f'<div class="ad pg-ad {size} {cls}" data-ad="{typ}"><div id="{el}"></div></div>'


def fix_html(h):
    """Drops closing tags that close nothing (some texts end with a stray </main>), so the page layout stays whole.
    The words are not touched."""
    out, stack = [], []
    for m in re.finditer(r'<(/?)([a-zA-Z][a-zA-Z0-9]*)\b[^>]*?(/?)>|[^<]+|<', h):
        tok = m.group(0)
        if m.group(2):
            tag = m.group(2).lower()
            if tag in ('br', 'img', 'hr', 'input', 'meta', 'link', 'source', 'wbr') or m.group(3):
                out.append(tok); continue
            if m.group(1):
                if tag in stack:
                    while stack and stack[-1] != tag:
                        out.append(f'</{stack.pop()}>')
                    stack.pop(); out.append(tok)
                continue  # a closing tag with nothing to close
            stack.append(tag)
        out.append(tok)
    out += [f'</{t}>' for t in reversed(stack)]
    return ''.join(out)


# ------------------------------------------------------------------ pages
def page_home(l, games, by_cat, featured):
    data = CATDATA['_home'][l]
    body = header(l, '', 'home')
    body += (f'<main class="mn"><section class="hero"><h1>{esc(data["h1"])}</h1><p>{esc(data["intro"])}</p></section>')
    # «continue playing»: empty in the page (Google sees nothing), filled by bx.js from this browser's own history
    body += (f'<section class="rw" id="recent" hidden><div class="rw-h"><h2>{ico("star")}{esc(t(l, "continue"))}</h2>'
             f'<span class="rw-nav"><button type="button" class="ibtn rw-l" aria-label="‹">‹</button><button type="button" class="ibtn rw-r" aria-label="›">›</button></span></div>'
             f'<div class="rw-s"></div></section>')
    body += row(l, t(l, 'featured'), featured[:18], None, 'star', lazy=False)
    for c in CATS:
        gs = by_cat[c]
        body += row(l, CATDATA[c][l]['name'], gs[:16], href(l, f'category/{c}/'), c)
    body += ad('list', 'ad-2')
    body += (f'<section class="cats"><h2>{esc(t(l, "categories"))}</h2><div class="cats-g">'
             + ''.join(f'<a href="{href(l, f"category/{c}/")}">{ico(c)}<b>{esc(CATDATA[c][l]["name"])}</b><small>{esc(t(l, "n_games", len(by_cat[c])))}</small></a>' for c in CATS)
             + '</div></section>')
    body += f'<section class="txt bx-fold">{data["body"]}<button type="button" class="bx-more" data-more="{esc(t(l, "read_more"))}" data-less="{esc(t(l, "read_less"))}">{esc(t(l, "read_more"))}</button></section></main>'
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "WebSite", "name": "Box Games", "url": f"{SITE}/{PRE[l]}", "inLanguage": l},
        {"@type": "Organization", "name": "Box Games", "url": SITE, "logo": f"{SITE}/assets/mark.svg"}]}
    h = head(l, title=data['title'], desc=data['desc'], canonical_path=PRE[l], alt_paths='',
             extra_head=f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>')
    return h + f'<body class="pg-home">' + body + footer(l)


# 24 Dec 2026 (Mohamed): a list of more than 100 games shows 100 per page. Every page has its own address
# (category/x/page/2/ ...) linked from the one before it, so Google reaches every game through plain links
# and no page grows heavy as games are added. On the site the next 100 come in by themselves as the visitor
# scrolls (twice), then a «show more» button; a «back to top» button and a count show where he is (bx.js).
PER_PAGE = 100
PAGED = []   # (path, html) of the pages after the first; the build loop writes them
PAGER = {
    'ar': {'more': 'عرض المزيد', 'of': 'عرض {a} من {b} لعبة', 'page': 'صفحة {n}', 'top': 'العودة للأعلى', 'first': 'الصفحة الأولى', 'loading': 'جارٍ التحميل…'},
    'en': {'more': 'Show more', 'of': 'Showing {a} of {b} games', 'page': 'Page {n}', 'top': 'Back to top', 'first': 'First page', 'loading': 'Loading…'},
    'fr': {'more': 'Afficher plus', 'of': '{a} jeux affichés sur {b}', 'page': 'Page {n}', 'top': 'Retour en haut', 'first': 'Première page', 'loading': 'Chargement…'},
}


def pager(l, base, page, total):
    """the bar under a page's grid: the count, and the link to the next page (the button)"""
    P = PAGER.get(l) or PAGER['en']
    shown = min(total, page * PER_PAGE)
    nxt = f'/{PRE[l]}{base}page/{page + 1}/' if shown < total else ''
    return (f'<nav class="pgr" data-total="{total}" data-loading="{esc(P["loading"])}" data-of="{esc(P["of"])}" aria-label="pages">'
            f'<span class="pgr-n">{esc(P["of"].format(a=shown, b=total))}</span>'
            + (f'<a class="pgr-more" href="{nxt}" rel="next">{esc(P["more"])}</a>' if nxt else '') + '</nav>'
            f'<button type="button" class="totop" hidden aria-label="{esc(P["top"])}" title="{esc(P["top"])}">↑</button>')


def paged(l, base, cards, *, name, title, desc, body_class, active=''):
    """cards beyond the first 100: pages 2, 3 ... of the list at base; returns the first page's grid and bar"""
    total = len(cards)
    if total <= PER_PAGE:
        return f'<div class="grid">{"".join(cards)}</div>'
    P = PAGER.get(l) or PAGER['en']
    pages = (total + PER_PAGE - 1) // PER_PAGE
    for n in range(2, pages + 1):
        part = cards[(n - 1) * PER_PAGE:n * PER_PAGE]
        path = f'{base}page/{n}/'
        pg = P['page'].format(n=n)
        crumbs = (f'<nav class="crumbs" aria-label="breadcrumb"><a href="{href(l)}">{esc(t(l, "home"))}</a><span>›</span>'
                  f'<a href="/{PRE[l]}{base}">{esc(name)}</a><span>›</span><span>{esc(pg)}</span></nav>')
        body = header(l, base, active) + (
            f'<main class="mn">{crumbs}<section class="hero"><h1>{esc(name)} - {esc(pg)}</h1>'
            f'<small>{esc(t(l, "n_games", total))}</small></section>'
            f'<div class="grid">{"".join(part)}</div>{pager(l, base, n, total)}{ad("list", "ad-2")}'
            f'<p class="pgr-first"><a href="/{PRE[l]}{base}">{esc(P["first"])}</a></p></main>')
        t2 = re.sub(r'( [|] [^|]+)$', lambda m: f' - {pg}' + m.group(1), title) if ' | ' in title else f'{title} - {pg}'
        # 25 Dec 2026: alt_paths='' made every page 2, 3 ... name the HOME pages as its English, Arabic and French versions
        h = head(l, title=t2, desc=f'{desc} - {pg}'[:300], canonical_path=PRE[l] + path, alt_paths=path)
        PAGED.append((path, h + f'<body class="{body_class}">' + body + footer(l)))
    return f'<div class="grid">{"".join(cards[:PER_PAGE])}</div>{pager(l, base, 1, total)}'


def page_cat(l, c, gs):
    d = CATDATA[c][l]
    path = f'category/{c}/'
    body = header(l, path, c)
    crumbs = f'<nav class="crumbs" aria-label="breadcrumb"><a href="{href(l)}">{esc(t(l, "home"))}</a><span>›</span><span>{esc(d["name"])}</span></nav>'
    body += (f'<main class="mn">{crumbs}<section class="hero hero-c">{ico(c, "ic hero-ic")}<div><h1>{esc(d["h1"])}</h1><p>{esc(d["intro"])}</p>'
             f'<small>{esc(t(l, "n_games", len(gs)))}</small></div></section>')
    subs = SUBTAGS.get(c, {}).get('tags', [])
    if subs:
        body += '<nav class="subs" aria-label="sub">' + ''.join(
            f'<a class="pill" href="{href(l, "tag/" + x["slug"] + "/")}">{esc(x["label"].get(l) or x["label"]["en"])}</a>' for x in subs) + '</nav>'
    body += paged(l, path, [card(l, g, i % PER_PAGE > 11) for i, g in enumerate(gs)], name=d['name'], title=d['title'], desc=d['desc'], body_class='pg-cat', active=c)
    body += ad('list', 'ad-2')
    body += f'<section class="txt bx-fold">{d["body"]}<button type="button" class="bx-more" data-more="{esc(t(l, "read_more"))}" data-less="{esc(t(l, "read_less"))}">{esc(t(l, "read_more"))}</button></section></main>'
    items = [{"@type": "ListItem", "position": i + 1, "url": f"{SITE}/{PRE[l]}game/{g['slug']}/", "name": untag(g['lang'][l]['H1'])} for i, g in enumerate(gs[:60])]
    ld = {"@context": "https://schema.org", "@graph": [
        {"@type": "CollectionPage", "name": d['title'], "url": f"{SITE}/{PRE[l]}{path}", "inLanguage": l, "description": d['desc']},
        {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": t(l, 'home'), "item": f"{SITE}/{PRE[l]}"},
                                                       {"@type": "ListItem", "position": 2, "name": d['name'], "item": f"{SITE}/{PRE[l]}{path}"}]},
        {"@type": "ItemList", "itemListElement": items}]}
    if d.get('faq'):
        ld["@graph"].append({"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in d['faq']]})
    h = head(l, title=d['title'], desc=d['desc'], canonical_path=PRE[l] + path, alt_paths=path,
             extra_head=f'<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>')
    return h + f'<body class="pg-cat">' + body + footer(l)


# 22 Dec 2026 (Mohamed, through main): «الجدول يتملّى ونص كيف تلعب تحته» — a game information
# table directly under the player, on every game page, in the page's own language.
# Every row comes from the page itself (its category chip, its frame, its controls block) so the
# table never states a fact the page does not already show. A row we cannot fill stays out.
INFO_L = {
    'en': {"cap": "Game information", "genre": "Genre", "screen": "Screen", "plays": "Plays",
           "price": "Price", "free": "Free, no download", "pub": "Publisher",
           "portrait": "Portrait", "landscape": "Landscape",
           "kb": "Keyboard", "touch": "Touch"},
    'ar': {"cap": "معلومات اللعبة", "genre": "الفئة", "screen": "الشاشة", "plays": "طريقة اللعب",
           "price": "السعر", "free": "مجاني، بلا تحميل", "pub": "الناشر",
           "portrait": "رأسي", "landscape": "أفقي",
           "kb": "لوحة المفاتيح", "touch": "لمس"},
    'fr': {"cap": "Informations sur le jeu", "genre": "Genre", "screen": "Écran", "plays": "Commandes",
           "price": "Prix", "free": "Gratuit, sans téléchargement", "pub": "Éditeur",
           "portrait": "Portrait", "landscape": "Paysage",
           "kb": "Clavier", "touch": "Tactile"},
}


# 29 Dec 2026: our own games that take more than one kind of control say all of them (the table said «touch» only)
OWN_PLAYS = {'scrap-kings': {'en': 'Keyboard and mouse, touch, PlayStation and Xbox controllers; two players on one screen',
                             'ar': 'لوحة المفاتيح والماوس، واللمس، وأذرع بلايستيشن وإكس بوكس، ولاعبان على شاشة واحدة',
                             'fr': 'Clavier et souris, tactile, manettes PlayStation et Xbox ; deux joueurs sur un écran'}}


def info_table(l, g, r):
    """The information table under the player. Rows come from the page, never from a guess."""
    lab = INFO_L.get(l) or INFO_L['en']
    rows = []
    chip = untag(r.get('CHIP') or '').strip()
    if chip:
        rows.append((lab['genre'], chip))
    # the frame's own size: the w=/h= the page passes to its player, else the catalogue's own fields
    fr = (r.get('FRAME') or '').strip()
    m = re.search(r'[?&]w=(\d+)&h=(\d+)', fr) or re.search(r'(\d+)\s*[x×]\s*(\d+)', fr)
    w = int(m.group(1)) if m else int(g.get('w') or 0)
    h = int(m.group(2)) if m else int(g.get('h') or 0)
    if w and h:
        rows.append((lab['screen'], lab['portrait'] if w < h else lab['landscape']))
    elif g.get('portrait') is not None:
        rows.append((lab['screen'], lab['portrait'] if g.get('portrait') else lab['landscape']))
    ctl = ' '.join((c.get('text') or '') + ' ' + (c.get('icon') or '') for c in (r.get('CONTROLS') or [])).lower()
    if g['slug'] in OWN_PLAYS:
        rows.append((lab['plays'], OWN_PLAYS[g['slug']].get(l) or OWN_PLAYS[g['slug']]['en']))
    elif ctl:
        rows.append((lab['plays'], lab['kb'] if ('key' in ctl or 'arrow' in ctl or '⌨' in ctl) else lab['touch']))
    rows.append((lab['price'], lab['free']))
    host = str(g.get('ext') or '')
    pub = ('GamePix' if 'gamepix' in host else
           'Playgama' if 'playgama' in host else
           'GameMonetize' if 'gamemonetize' in host else 'Box Games')
    rows.append((lab['pub'], pub))
    if not rows:
        return ''
    # 22 Dec 2026 (main, from the screenshot): the row labels were invisible - the theme's --dim
    # resolves light on the card's white, so the left column read as empty. A label colour is
    # written here as a fixed value, and the table takes the player's own width, not 760px.
    cell = 'padding:8px 12px;text-align:start;vertical-align:top;border-top:1px solid #e6e8ee;color:#1b2430'
    th = cell + ';font-weight:600;color:#5b6572;white-space:nowrap;width:38%'
    tr = ''.join(
        f'<tr><th scope="row" style="{th}{";border-top:0" if i == 0 else ""}">{esc(k)}</th>'
        f'<td style="{cell}{";border-top:0" if i == 0 else ""}">{esc(v)}</td></tr>'
        for i, (k, v) in enumerate(rows))
    return ('<table class="b2-info" style="width:100%;margin:10px 0 0;'
            'border-collapse:collapse;background:#fff;border:1px solid #e6e8ee;'
            'border-radius:12px;overflow:hidden;font-size:14px">'
            f'<caption style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">{esc(lab["cap"])}</caption>'
            f'<tbody>{tr}</tbody></table>')


def page_game(l, g, by_cat, games):
    r = g['lang'][l]
    title = untag(r['H1'])          # the long title Google reads: kept, at the top of the text
    name = gname(l, g)              # the game's own name: on the player and in the path
    path = f'game/{g["slug"]}/'
    c = g['cat']
    # related games: the same category first, then the rest of the site; a steady pick per page
    seed = int(hashlib.md5(g['slug'].encode()).hexdigest()[:8], 16)
    def spin(lst):
        return sorted(lst, key=lambda x: hashlib.md5((g['slug'] + x['slug']).encode()).hexdigest())
    same = spin([x for x in by_cat[c] if x['slug'] != g['slug']])
    others = spin([x for cc in CATS if cc != c for x in by_cat[cc] if x['slug'] != g['slug']])
    rel = list({x['slug']: x for x in same + others}.values())[:60]
    if PLAYER == 'direct' or not g['ext']:
        u = re.search(r'[?&]u=([^&]+)', g.get('ext_l', {}).get(l, ''))
        from urllib.parse import unquote
        src = unquote(u.group(1)) if u else g['embed']
    else:
        src = g.get('ext_l', {}).get(l) or g['ext']
    g.setdefault('_src', {})[l] = src   # kept for the installed app's own small page
    aspect = f'{g["w"]}/{g["h"]}'
    body = header(l, path, c)
    crumbs = (f'<nav class="crumbs" aria-label="breadcrumb"><a href="{href(l)}">{esc(t(l, "home"))}</a><span>›</span>'
              f'<a href="{href(l, f"category/{c}/")}">{esc(CATDATA[c][l]["name"])}</a><span>›</span><span>{esc(name)}</span></nav>')
    shot = A((g.get('cover_lang') or {}).get(l) or g.get('cover') or thumb(g, l))   # small (about 10 KB) and blurred behind the logo anyway
    stage = (f'<div class="qr" id="qr" hidden><div class="qr-in"><b>{esc(t(l, "on_phone"))}</b><div id="qrc"></div><p>{esc(t(l, "qr_note"))}</p><button type="button" class="abtn" id="qrx">✕</button></div></div>'
             f'<div class="stage" id="stage" style="--ar:{aspect}" data-portrait="{1 if g["portrait"] else 0}">'
             f'<div class="st-frame" style="--bg:url({shot})"><iframe id="gf" title="{esc(name)}" data-src="{esc(src)}" allow="fullscreen; autoplay; gamepad; clipboard-write" allowfullscreen></iframe><i class="st-grip" aria-hidden="true"></i>'
             f'<button class="st-poster" id="play" type="button" aria-label="{esc(t(l, "play"))} {esc(name)}">'
             f'<img class="st-bg" src="{shot}" alt="" aria-hidden="true" decoding="async">'
             # 21 Dec 2026: the player shows the same picture as the game's card in the lists, at the card's shape
             f'<img class="st-ic st-card" src="{A(thumb(g, l))}" alt="{esc(name)}" width="480" height="360" decoding="async" fetchpriority="high">'
             f'<span class="st-play"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>{esc(t(l, "play"))}</span>'
             f'<span class="st-sub">{esc(t(l, "play_sub"))}</span></button>'
             + (f'<div class="st-pc" id="pcn" hidden><b>⌨ {esc(t(l, "pc_only"))}</b><p>{esc(t(l, "pc_note"))}</p>'
                f'<span class="st-pc-b"><button type="button" class="abtn abtn-p" id="pcs">{esc(t(l, "send_pc"))}</button>'
                f'<button type="button" class="abtn" id="pcp">{esc(t(l, "play_anyway"))}</button></span></div>' if g['slug'] in PC else '')
             + f'<div class="st-load" id="ld" hidden><span class="ld-brand"><img src="/assets/mark.v3.svg" alt="" width="52" height="52"><b>Box <span>Games</span></b></span>'
             f'<span class="ld-bar"><i id="ldb"></i></span><span class="ld-name" dir="auto">{esc(name)}</span></div>'
             f'<div class="fs-ad">{ad("fs2", "ad-fsc2")}{ad("fs", "ad-fsc")}</div><button class="sb-show" id="sb" type="button" aria-label="{esc(t(l, "hide_bar"))}">▲</button>'
             f'<div class="st-side st-side-l">{"".join(card(l, x) for x in rel[:8])}</div>'
             f'<div class="st-side st-side-r">{"".join(card(l, x) for x in rel[8:16])}</div>'
             f'<i class="st-edge" id="sedge" aria-hidden="true"></i><button class="st-x" id="fsx" type="button" aria-label="{esc(t(l, "exit_full"))}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14 6-6 6 6 6"/></svg><b>Box Games</b></button></div>'
             f'<div class="st-bar"><div class="st-name"><img src="{A(logo(g, l) if g["slug"] in OWN_LOGO else thumb(g, l))}" alt="" width="40" height="40" style="object-fit:cover"><div><p class="st-title" dir="auto">{esc(name)}</p>'
             f'<a class="chip" href="{href(l, f"category/{c}/")}">{esc(CATDATA[c][l]["name"])}</a></div></div>'
             f'<div class="st-act"><span class="rt" id="rt" data-g="{g["slug"]}">'
             f'<button class="abtn rt-b" data-v="1" type="button" aria-label="{esc(t(l, "like"))}"><svg viewBox="0 0 24 24"><path d="M7 10v10H4V10zm3 10h7.2a2 2 0 0 0 2-1.6l1.2-6A2 2 0 0 0 18.4 10H14l.8-4a1.8 1.8 0 0 0-3.3-1.3L10 9z"/></svg><b class="rt-n"></b></button>'
             f'<button class="abtn rt-b" data-v="-1" type="button" aria-label="{esc(t(l, "dislike"))}"><svg viewBox="0 0 24 24" style="transform:rotate(180deg)"><path d="M7 10v10H4V10zm3 10h7.2a2 2 0 0 0 2-1.6l1.2-6A2 2 0 0 0 18.4 10H14l.8-4a1.8 1.8 0 0 0-3.3-1.3L10 9z"/></svg></button></span>'
             + (f'<a class="abtn abtn-gp" data-gp hidden href="https://play.google.com/store/apps/details?id={STORE[g["slug"]]}" target="_blank" rel="noopener" title="Google Play">'
                f'<svg viewBox="0 0 24 24"><path d="M5 3.5v17l9-8.5z"/><path d="M5 3.5 17 10l-3 2.5M5 20.5 17 14l-3-1.5"/></svg><span>{esc(GP_TXT[l])}</span></a>' if g['slug'] in STORE
                else f'<button type="button" class="abtn abtn-soon" style="cursor:pointer;opacity:1" title="{esc(SOON_TXT[l])}" aria-label="{esc(SOON_TXT[l])}" data-t="{esc(SOON_TXT[l])}" onclick="{SOON_JS}">'
                     f'<svg viewBox="0 0 24 24" style="stroke:#22c55e"><path d="M5 3.5v17l9-8.5z"/><path d="M5 3.5 17 10l-3 2.5M5 20.5 17 14l-3-1.5"/></svg><span>{esc(SOON_TXT[l])}</span></button>' if g['slug'] in STORE_SOON else '')
             + f'<button class="abtn abtn-dl" id="dl" type="button" title="{esc(t(l, "install"))}"><svg viewBox="0 0 24 24"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/></svg><span>{esc(t(l, "install"))}</span></button>'
             f'<button class="abtn fs-only" id="hb" type="button" title="{esc(t(l, "hide_bar"))}"><svg viewBox="0 0 24 24"><path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 6 9 6a17 17 0 0 1-3 3.6M6.6 6.6C4.2 8.2 3 12 3 12s4 6 9 6a8.6 8.6 0 0 0 4.4-1.2"/></svg><span>{esc(t(l, "hide_bar"))}</span></button>'
             f'<button class="abtn qr-b" id="qrb" type="button" title="{esc(t(l, "on_phone"))}"><svg viewBox="0 0 24 24"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM14 18h2M18 14h2"/></svg><span>{esc(t(l, "on_phone"))}</span></button>'
             f'<button class="abtn" id="shr" type="button"><svg viewBox="0 0 24 24"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg><span>{esc(t(l, "share"))}</span></button>'
             + (f'<button class="abtn wide-b" id="wide" type="button" data-on="{esc(t(l, "wide_on"))}" data-off="{esc(t(l, "wide_off"))}"><svg viewBox="0 0 24 24"><path d="M3 6h18v12H3zM8 9l-3 3 3 3M16 9l3 3-3 3"/></svg><span>{esc(t(l, "wide_on"))}</span></button>' if g['slug'] in WIDE else '')
             + f'<button class="abtn abtn-p" id="fs" type="button" data-on="{esc(t(l, "fullscreen"))}" data-off="{esc(t(l, "exit_full"))}"><svg class="fs-in" viewBox="0 0 24 24"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg><svg class="fs-out" viewBox="0 0 24 24"><path d="M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5"/></svg><span>{esc(t(l, "fullscreen"))}</span></button></div></div></div>')
    side = ''.join(card(l, x) for x in rel[:8])
    under = ''.join(card(l, x) for x in rel[12:24])
    more = ''.join(card(l, x) for x in rel[24:60])
    body += (f'<main class="mn mn-g">{crumbs}<div class="gl">'
             f'<div class="gl-c">{stage}{platforms_block(l, g)}{info_table(l, g, r)}{ad("game", "ad-1")}</div>'
             f'<aside class="gl-side" aria-label="{esc(t(l, "more_like"))}"><div class="side-g">{side}</div></aside>'
             f'<aside class="gl-ad">{ad("side_r", "ad-r")}{ad("side_l", "ad-sky")}</aside></div>'
             f'<div class="grid under-g">{under}</div>'
             f'<section class="rw rel"><div class="rw-h"><h2>{ico(c)}{esc(t(l, "more_like"))}</h2>'
             f'<a class="rw-more" href="{href(l, f"category/{c}/")}">{esc(t(l, "show_all"))}</a></div><div class="grid rel-g">{more}</div></section>')
    prose = fix_html(r.get('PROSE', ''))
    prose = dedupe_h2(prose, untag(r.get('H1_ORIG') or r['H1']), l)   # the h2 strip reads the name the desk wrote, not the reordered title
    def _fix_img(m):
        u = m.group(2)
        mm = re.match(r'/assets/(icons|shots|posters)/(?:v2/)?([a-z0-9-]+?)-(?:\d+)', u)
        return m.group(1) + (real_img(u, mm.group(2), mm.group(1)) if mm else u) + '"'
    prose = re.sub(r'((?:data-)?src=")(/assets/[^"]+)"', _fix_img, prose)
    prose = re.sub(r'src="(\.\./)+assets/', lambda m: f'src="{A("/assets/")}', prose)
    art_ad = ad_code('article', 'ad-art')   # a place inside the article, after its second paragraph; off unless set on the admin page
    if art_ad and (ADCFG.get('article') or {}).get('on'):
        parts = prose.split('</p>', 2)
        if len(parts) == 3:
            prose = parts[0] + '</p>' + parts[1] + '</p>' + art_ad + parts[2]
    # 20 Dec 2026 (Mohamed, via main): the fold is intended behaviour - it wraps the article so the
    # cut lands inside the running text, and the big controls block sits at the end of it.
    # Order: h1, lede, article, faq, controls block, facts, Read more. Everything comes from the
    # migrated data (data/v3/games/<slug>.json), never from a page written by hand.
    ctrl = fix_html(r.get('CTRL', ''))
    glede = glede_of(r, prose)
    if glede and not (r.get('GLEDE') or '').strip():
        GLEDE_DERIVED.append(g["slug"])
    glede_html = f'<p class="b2-glede">{esc(glede)}</p>' if glede else ''
    faq_html = ''
    if r.get('FAQ'):
        faq_html = ('<div class="faq">' + ''.join(
            f'<details><summary>{esc(x.get("q", ""))}</summary><p>{esc(x.get("a", ""))}</p></details>'
            for x in r['FAQ'] if (x.get('q') or '').strip()) + '</div>')
    rows = r.get('CONTROLS') or []
    ctl_rows = ''.join(ctrl_row(c.get('text', ''), icon_for(c.get('icon', ''), c.get('text', ''))) for c in rows)
    if not ctl_rows and ctrl:
        ctl_rows = ctrl
    b2ctl = f'<div class="b2-ctl"><h2>{esc(t(l, "controls"))}</h2>{ctl_rows}</div>' if ctl_rows else ''
    facts = ''.join(f'<div><b>{esc(f.get("label", ""))}</b> <span>{esc(f.get("value", ""))}</span></div>'
                    for f in (r.get('FACTS') or []) if (f.get('label') or '').strip())
    b2facts = f'<div class="b2-facts">{facts}</div>' if facts else ''
    body += (f'<article class="txt bx-fold game-txt"><h1>{esc(title)}</h1>{glede_html}{prose}{faq_html}{b2ctl}{b2facts}'
             f'<button type="button" class="bx-more" data-more="{esc(t(l, "read_more"))}" data-less="{esc(t(l, "read_less"))}">{esc(t(l, "read_more"))}</button></article></main>')

    og_fill = '' if 'og:image' in (r.get('OG_IMAGE') or '') else \
        f'<meta property="og:image" content="{SITE}{A(thumb(g, l))}"><meta name="twitter:image" content="{SITE}{A(thumb(g))}">'   # a few games had no share picture
    # 30 Dec 2026: the game itself runs on <slug>.games.playgama.net, not on playgama.com, so the existing
    # preconnect did not cover it. One hint, no behaviour change.
    game_pre = ''
    if 'playgama.com' in (g.get('embed') or ''):
        game_pre = (f'<link rel="preconnect" href="https://{g["slug"]}.games.playgama.net" crossorigin>'
                    f'<link rel="dns-prefetch" href="https://{g["slug"]}.games.playgama.net">')
    h = head(l, title='', desc='', canonical_path='', alt_paths='', raw=r,
             extra_head=game_pre + f'<link rel="preload" as="image" href="{A(thumb(g, l))}" fetchpriority="high">' + og_fill,
             noindex=(g['slug'] in NOINDEX))
    h = h.replace('<link rel="manifest" href="/site.webmanifest">', f'<link rel="manifest" href="/{PRE[l]}game/{g["slug"]}/app.webmanifest">')
    h = h.replace('<link rel="apple-touch-icon" sizes="180x180" href="/assets/apple-touch-icon-180.png">', f'<link rel="apple-touch-icon" href="{A(logo(g, l))}">')
    return h + '<body class="pg-game">' + body + footer(l)


def listing_paths(l):
    base = LEG / PRE[l]
    out = []
    for top in ('games', 'games-without-download', 'computer-games', 'games-like', 'tag'):
        d = base / top
        if (d / 'index.html').exists():
            out.append(top)
        if d.is_dir():
            out += [f'{top}/{x.name}' for x in sorted(d.iterdir()) if (x / 'index.html').exists()]
    return out


def own_paths(l):
    base = LEG / PRE[l] / 'from-box-games'
    out = ['from-box-games'] if (base / 'index.html').exists() else []
    if base.is_dir():   # only the pages about an app or a game; the game builds themselves stay as they are
        out += [f'from-box-games/{x.name}' for x in sorted(base.iterdir())
                if (x / 'index.html').exists() and 'ow-head' in (x / 'index.html').read_text(encoding='utf-8', errors='ignore')]
    return out


def pc_games():
    got = old_page('en', 'computer-games')
    if not got:
        return set()
    return set(re.findall(r'/game/([a-z0-9-]+)/', block(got[1], 'b2-g')))


STATIC_TITLES = {
    'about': {'en': 'About Box Games: Free Online Games, No Download', 'ar': 'عن بوكس جيمز: ألعاب مجانية أونلاين بدون تحميل', 'fr': 'À propos de Box Games : jeux gratuits en ligne'},
    'faq': {'en': 'FAQ: Playing Free Games on Box Games', 'ar': 'الأسئلة الشائعة عن اللعب على بوكس جيمز', 'fr': 'Questions fréquentes sur Box Games'},
    'contact': {'en': 'Contact Box Games: Questions and Suggestions', 'ar': 'تواصل معنا: أسئلة واقتراحات | بوكس جيمز', 'fr': 'Contacter Box Games : questions et suggestions'},
    'privacy': {'en': 'Privacy Policy | Box Games', 'ar': 'سياسة الخصوصية | بوكس جيمز', 'fr': 'Politique de confidentialité | Box Games'},
    'terms': {'en': 'Terms of Use | Box Games', 'ar': 'شروط الاستخدام | بوكس جيمز', 'fr': "Conditions d'utilisation | Box Games"},
    'cookie-policy': {'en': 'Cookie Policy | Box Games', 'ar': 'سياسة ملفات تعريف الارتباط | بوكس جيمز', 'fr': 'Politique de cookies | Box Games'},
}


def page_static(l, name):
    """about, faq, privacy, terms, cookie-policy, contact: their own head and text, kept word for word,
    inside the new header and footer."""
    f = LEG / PRE[l] / name / 'index.html'
    if not f.exists():
        return None
    src = f.read_text(encoding='utf-8')
    hd = src.split('</head>')[0]
    keep = ''.join(re.findall(r'<title>.*?</title>|<meta name="description"[^>]*>|<link rel="(?:canonical|alternate)"[^>]*>'
                              r'|<meta property="og:(?!type|site_name)[^"]*"[^>]*>|<meta name="twitter:[^"]*"[^>]*>'
                              r'|<script type="application/ld\+json">.*?</script>', hd, re.S))
    main = re.search(r'<main[^>]*>(.*?)</main>', src, re.S)
    if not main:
        return None
    inner = fix_html(main.group(1))
    # 21 Dec 2026: the old heads of these pages ended their titles in «— لعبة مجانية» / «— free browser game»,
    # copied from the game pages' pattern; a page about privacy or contact is not a free game. Each gets its own title.
    own = STATIC_TITLES.get(name, {}).get(l)
    if own:
        keep = re.sub(r'<title>.*?</title>', f'<title>{esc(own)}</title>', keep, count=1, flags=re.S)
        keep = re.sub(r'(<meta (?:property="og:title"|name="twitter:title") content=")[^"]*', lambda m: m.group(1) + esc(own), keep)
    h = head(l, title='', desc='', canonical_path='', alt_paths='', raw={'TITLE': keep})
    title = untag(re.search(r'<h1[^>]*>(.*?)</h1>', inner, re.S).group(1)) if '<h1' in inner else name
    crumbs = f'<nav class="crumbs" aria-label="breadcrumb"><a href="{href(l)}">{esc(t(l, "home"))}</a><span>›</span><span>{esc(title)}</span></nav>'
    return h + '<body class="pg-static">' + header(l, name + '/') + f'<main class="mn mn-s">{crumbs}<article class="txt page-txt">{inner}</article></main>' + footer(l)


def old_page(l, rel):
    """read a page of the current site: (its head, kept word for word; its <main>), or None"""
    f = LEG / PRE[l] / rel / 'index.html' if not rel.endswith('.html') else LEG / PRE[l] / rel
    if not f.exists():
        return None
    src = f.read_text(encoding='utf-8')
    hd = src.split('</head>')[0]
    keep = ''.join(re.findall(r'<title>.*?</title>|<meta name="description"[^>]*>|<meta name="robots"[^>]*>|<link rel="(?:canonical|alternate)"[^>]*>'
                              r'|<meta property="og:(?!type|site_name)[^"]*"[^>]*>|<meta name="twitter:[^"]*"[^>]*>'
                              r'|<script type="application/ld\+json">.*?</script>', hd, re.S))
    main = re.search(r'<main[^>]*>(.*?)</main>', src, re.S)
    if not main:   # some lists have no <main>: their content sits between the header and the footer
        body = src.split('</header>', 1)[-1].split('<footer', 1)[0]
        return keep, body
    return keep, main.group(1)


def block(htm, cls):
    """the inner HTML of the first <div|section class="cls ..."> with its own closing tag"""
    m = re.search(r'<(div|section)\b[^>]*class="' + re.escape(cls) + r'(?:\s[^"]*)?"[^>]*>', htm)
    if not m:
        return ''
    tag, depth, i = m.group(1), 1, m.end()
    for x in re.finditer(r'<(/?)' + tag + r'\b[^>]*>', htm[i:]):
        depth += -1 if x.group(1) else 1
        if depth == 0:
            return htm[i:i + x.start()]
    return htm[i:]


def keep_head(l, keep, robots_from_page=True):
    keep = re.sub(r'(<meta name="description" content=")([^"]*)(")', lambda m: m.group(1) + esc(clean_desc(html.unescape(m.group(2)))) + m.group(3), keep, count=1)
    own = re.search(r'<meta name="robots" content="([^"]*)"[^>]*>', keep)
    keep = re.sub(r'<meta name="robots"[^>]*>', '', keep)
    h = head(l, title='', desc='', canonical_path='', alt_paths='', raw={'TITLE': keep})
    if own and 'noindex' in own.group(1) and not PREVIEW:   # the page's own decision: a noindex page stays noindex
        # 25 Dec 2026: this replaced a robots string the head no longer writes (max-snippet was added on 22 Dec), so
        # it matched nothing and the search pages went live as index,follow. Any index robots line is replaced now.
        h = re.sub(r'<meta name="robots" content="index,follow[^"]*">', '<meta name="robots" content="noindex,follow">', h, count=1)
    return h


def crumbs_for(l, title):
    return f'<nav class="crumbs" aria-label="breadcrumb"><a href="{href(l)}">{esc(t(l, "home"))}</a><span>›</span><span>{esc(title)}</span></nav>'


def page_listing(l, rel, games):
    """the lists of the current site (all games, tags, games without download, ...): their own words,
    the games as the new cards"""
    got = old_page(l, rel)
    if not got:
        return None
    keep, main = got
    h1 = re.search(r'<h1[^>]*>(.*?)</h1>', main, re.S)
    title = untag(h1.group(1)) if h1 else rel
    if 'class="b2-g"' not in main:    # an article page: kept as it is, in the new frame
        inner = re.sub(r'<style[^>]*>.*?</style>', '', fix_html(main), flags=re.S)
        return keep_head(l, keep) + '<body class="pg-static">' + header(l, rel + '/', rel.split('/')[0]) + \
            f'<main class="mn mn-s">{crumbs_for(l, title)}<article class="txt page-txt">{inner}</article></main>' + footer(l)
    lead = block(main, 'b2-lead')
    prose = re.search(r'<p class="b2-catprose">.*?</p>', main, re.S)
    if prose:
        lead += prose.group(0)
    grid = block(main, 'b2-g')
    seen, cards = set(), []
    extra_tag = TAGADD.get(rel.rstrip('/').split('/')[-1], []) if rel.startswith('tag') else []
    order = re.findall(r'/game/([a-z0-9-]+)/', grid) + extra_tag
    if rel == 'games':
        # «all games» lists every game: the ones added from the admin page are not in the old page's list,
        # so they go first, newest first, then the old list, then anything else on the site
        added = sorted((s_ for s_ in games if s_ in ADDED), key=lambda s_: ADDED_AT.get(s_, ''), reverse=True)
        order = added + order + sorted(games)
    for slug in order:
        if slug in games and slug not in seen and slug not in NOINDEX:
            seen.add(slug); cards.append(card(l, games[slug], len(cards) % PER_PAGE > 11))
    body_txt = fix_html(block(main, 'b2-body'))
    body_txt = re.sub(r'<style[^>]*>.*?</style>', '', body_txt, flags=re.S)
    if rel == 'computer-games' and len(untag(body_txt).split()) < 300:
        # 26 Dec 2026: the page had only its short lead; it now carries a long text like the categories (pc_text.py)
        from pc_text import PC
        body_txt = PC.get(l, body_txt)
    out = (f'<main class="mn">{crumbs_for(l, title)}<section class="hero"><h1>{esc(title)}</h1>'
           f'<div class="lead">{fix_html(lead)}</div><small>{esc(t(l, "n_games", len(cards)))}</small></section>'
           + paged(l, rel + '/', cards, name=title, title=untag((re.search(r'<title>(.*?)</title>', keep, re.S) or [None, title])[1]),
                   desc=html.unescape((re.search(r'<meta name="description" content="([^"]*)"', keep) or [None, ''])[1]),
                   body_class='pg-list', active=rel if rel in ('games', 'computer-games') else '') + ad("list", "ad-2"))
    if untag(body_txt):
        out += (f'<section class="txt bx-fold">{body_txt}<button type="button" class="bx-more" data-more="{esc(t(l, "read_more"))}" '
                f'data-less="{esc(t(l, "read_less"))}">{esc(t(l, "read_more"))}</button></section>')
    return keep_head(l, keep) + '<body class="pg-list">' + header(l, rel + '/', rel if rel in ('games', 'computer-games') else '') + out + '</main>' + footer(l)


def page_own(l, rel):
    """From Box Games (our own games and apps): its own words and pictures, in the new frame"""
    got = old_page(l, rel)
    if not got:
        return None
    keep, main = got
    inner = re.sub(r'<style[^>]*>.*?</style>', '', fix_html(main), flags=re.S)
    h1 = re.search(r'<h1[^>]*>(.*?)</h1>', inner, re.S)
    title = untag(h1.group(1)) if h1 else 'Box Games'
    if True:
        # a game or app page here carried the hub's description word for word (3 pages with one text): its own first paragraph instead
        hub = old_page(l, 'from-box-games')
        hd = re.search(r'<meta name="description" content="([^"]*)"', hub[0]) if hub else None
        md = re.search(r'<meta name="description" content="([^"]*)"', keep)
        gp = old_page(l, 'games')
        gd = re.search(r'<meta name="description" content="([^"]*)"', gp[0]) if gp else None
        if md and ((hd and hd.group(1) == md.group(1)) or (gd and gd.group(1) == md.group(1))):
            txt = ''
            for p_ in re.findall(r'<(?:p|li)[^>]*>(.*?)</(?:p|li)>', inner, re.S):
                piece = re.sub(r'\s+', ' ', untag(p_)).strip()
                if len(piece) >= 25:
                    txt = (txt + ' ' + piece).strip()
                if len(txt) >= 90:
                    break
            if len(txt) >= 50:
                keep = keep.replace(md.group(0), f'<meta name="description" content="{esc(clean_desc(txt))}"', 1)
    # 25 Dec 2026: the old heads of these pages named /games/ as their other-language versions. Each page now names
    # its own twin in every language where that twin exists.
    keep = re.sub(r'<link rel="alternate" hreflang="[^"]*" href="[^"]*">', '', keep)
    have = [x for x in LANGS if (LEG / PRE[x] / rel / 'index.html').exists()]
    if len(have) > 1:
        keep += ''.join(f'<link rel="alternate" hreflang="{x}" href="{SITE}/{PRE[x]}{rel}/">' for x in have) + \
            f'<link rel="alternate" hreflang="x-default" href="{SITE}/{PRE["en" if "en" in have else have[0]]}{rel}/">'
    # 27 Dec 2026: an article about one of our games carries the same download tiles as the game's page
    inner = re.sub(r'<div class="pl-slot" data-slug="([a-z0-9-]+)"></div>',
                   lambda m: platforms_block(l, {'slug': m.group(1)}, web_href=href(l, f'game/{m.group(1)}/')).replace('<section class="pl-box"', '<section class="pl-box pl-in"'), inner)
    if rel == 'from-box-games' and ALL_GAMES:
        grid = own_games_grid(l)
        if grid:   # the first grid on the hub is its games; the apps grid after it stays as written
            inner = re.sub(r'<div class="ow-grid">.*?</article></div>', lambda m: grid, inner, count=1, flags=re.S)
    return keep_head(l, keep) + '<body class="pg-own">' + header(l, rel + '/') + \
        f'<main class="mn">{crumbs_for(l, title)}<div class="own">{inner}</div></main>' + footer(l)


def page_search(l, rel, featured):
    got = old_page(l, rel)
    keep = got[0] if got else f'<title>{esc(t(l, "search"))} | Box Games</title>'
    return keep_head(l, keep) + '<body class="pg-search">' + header(l, rel + '/') + \
        (f'<main class="mn">{crumbs_for(l, t(l, "search"))}<section class="hero"><h1>{esc(t(l, "search"))}</h1>'
         f'<input type="search" id="q2" class="q2" placeholder="{esc(t(l, "search"))}" aria-label="{esc(t(l, "search"))}" autocomplete="off" autofocus></section>'
         f'<div class="grid" id="q2res" data-none="{esc(t(l, "no_results"))}"></div>'
         f'<div id="q2pop">{row(l, t(l, "featured"), featured[:18], None, "star")}</div></main>') + footer(l)


def page_404(l, featured):
    got = old_page(l, '404.html')
    keep = got[0] if got else '<title>404 | Box Games</title>'
    keep = re.sub(r'<link rel="(?:canonical|alternate)"[^>]*>', '', keep)
    keep += '<meta name="robots" content="noindex">'
    msg = {'en': ('Page not found', 'That address does not exist on Box Games. Every game is one tap away.'),
           'ar': ('الصفحة غير موجودة', 'هذا العنوان غير موجود على بوكس جيمز، وكل الألعاب على بعد ضغطة واحدة.'),
           'fr': ('Page introuvable', "Cette adresse n'existe pas sur Box Games. Tous les jeux sont à un clic.")}[l]
    return keep_head(l, keep, False) + '<body class="pg-404">' + header(l, '') + \
        (f'<main class="mn"><section class="hero"><h1>{esc(msg[0])}</h1><p>{esc(msg[1])}</p></section>'
         f'{row(l, t(l, "featured"), featured[:18], None, "star")}</main>') + footer(l)



# ------------------------------------------------------------------ build
ASSET_HASH = {}


GENERATED_TOP = {'index.html', 'category', 'game', 'sitemap.xml', 'robots.txt'}
NEVER_COPY = {'.git', '.github', 'generator', 'data', 'node_modules', 'dist', '.wrangler', 'tools', 'docs', 'state', 'test', 'tmpcopy', 'proto', 'functions', 'registry.json', 'build_and_check.sh'}


def copy_repo():
    """Everything the new pages do not replace comes from the repo as it is."""
    def ignore(d, names):
        rel = pathlib.Path(d).resolve().relative_to(SRC.resolve())
        top = rel.parts[0] if rel.parts else ''
        drop = set()
        for n in names:
            if not rel.parts and n in NEVER_COPY | GENERATED_TOP | {f'sitemap-{l}.xml' for l in LANGS}:
                drop.add(n)
            if not rel.parts and n.endswith(('.md', '.zip', '.py', '.sh')):
                drop.add(n)
            if len(rel.parts) == 1 and top in LANGS and n in GENERATED_TOP:
                drop.add(n)
        return drop
    shutil.copytree(SRC, OUT, ignore=ignore, symlinks=False)
    for l in LANGS:  # the hand-made game pages stay
        for slug in sorted(set(SKIPPED)):
            a = SRC / PRE[l] / 'game' / slug
            if a.is_dir():
                shutil.copytree(a, OUT / PRE[l] / 'game' / slug, dirs_exist_ok=True)
    if PREVIEW:
        for f in OUT.rglob('*.html'):
            x = f.read_text(encoding='utf-8', errors='ignore')
            y = re.sub(r'<meta name="robots" content="[^"]*">', '<meta name="robots" content="noindex,nofollow">', x)
            if y == x and '<head>' in x:
                y = x.replace('<head>', '<head><meta name="robots" content="noindex,nofollow">', 1)
            if y != x:
                f.write_text(y, encoding='utf-8')
    h = OUT / '_headers'
    txt = h.read_text(encoding='utf-8') if h.exists() else ''
    # a site-wide noindex rule copied from a preview branch must never reach production
    txt = re.sub(r'(?m)^/\*\s*\n\s+X-Robots-Tag:[^\n]*noindex[^\n]*\n?', '', txt)
    txt += ('\n# new template (generator/v3)\n/assets/bx.*\n  Cache-Control: public, max-age=31536000, immutable\n'
            + ''.join(f'\n/sitemap-{l}.xml\n  Cache-Control: public, max-age=0, must-revalidate\n' for l in LANGS))
    if PREVIEW:  # the fourth surface of the preview gate: a noindex header on every response
        txt = '/*\n  X-Robots-Tag: noindex, nofollow\n\n' + txt
    h.write_text(txt, encoding='utf-8')


SHARE_VER = '|share1'   # the share picture's style (23 Dec 2026): a new style gives every picture a new address
_SHARE = None


def share_card(g, l='en'):
    """the game's 1200x630 share picture in the Box Games style (generator/v3/brand/share.py), made from the
    game's best clean picture: its cover, else its card picture, else its logo; never Playgama's framed picture"""
    global _SHARE
    import importlib.util
    if _SHARE is None:
        spec = importlib.util.spec_from_file_location('brand_share', HERE / 'brand' / 'share.py')
        _SHARE = importlib.util.module_from_spec(spec); spec.loader.exec_module(_SHARE)
        spec = importlib.util.spec_from_file_location('fix_pg_frames', HERE / 'fix_pg_frames.py')
        _SHARE.pg = importlib.util.module_from_spec(spec); spec.loader.exec_module(_SHARE.pg)
    _langcov = (g.get('cover_lang') or {}).get(l) if l else None
    if not _langcov:
        l = 'en'   # only a language with its own picture gets its own share card; the rest keep the one they had
    name = gname(l, g)
    _cov = _langcov or g.get('cover') or ''
    _ic = (g.get('icon_lang') or {}).get(l) or g.get('icon') or ''
    boxed_cover = bool(_cov) and _pgmod().boxed_file(_cov, _ic)   # a logo on plain bars: the logo itself
    for src in ((_ic) if boxed_cover else (_cov), _thumb_base(g), _ic):
        if not src.startswith('/assets/') or not (SRC / src.lstrip('/')).is_file() or _SHARE.pg.framed_file(src):
            continue
        out = f'/assets/og/v2/{g["slug"]}-{hashlib.md5((src + name + SHARE_VER).encode()).hexdigest()[:8]}.jpg'
        if out in ASSETS or (SRC / out.lstrip('/')).is_file():
            return out
        try:
            _SHARE.make(SRC / src.lstrip('/'), SRC / out.lstrip('/'), name)
            ASSETS.add(out)
            return out
        except Exception as e:
            print('share picture failed', g['slug'], src, e)
    return ''


def og_cards(games):
    """Every game page shares its Box Games share picture (og:image and twitter:image, 1200x630)."""
    fixed = 0
    for slug, g in games.items():
        for lang in LANGS:
            card = share_card(g, lang)
            if not card:
                continue
            url = SITE + card
            tags = (f'<meta property="og:image" content="{url}"><meta property="og:image:width" content="1200">'
                    f'<meta property="og:image:height" content="630"><meta name="twitter:image" content="{url}">')
            f = OUT / PRE[lang] / 'game' / slug / 'index.html'
            if not f.is_file():
                continue
            t = f.read_text(encoding='utf-8')
            t2 = re.sub(r'<meta (?:property="og:image(?::width|:height|:secure_url|:type)?"|name="twitter:image(?::src)?") content="[^"]*"\s*/?>', '', t)
            if '<meta name="twitter:card"' in t2:
                t2 = t2.replace('<meta name="twitter:card"', tags + '<meta name="twitter:card"', 1)
            else:
                t2 = t2.replace('</head>', tags + '</head>', 1)
            if t2 != t:
                f.write_text(t2, encoding='utf-8'); fixed += 1
    return fixed


def header_ads():
    """The banner above the header, on the home, category and game pages."""
    home = '<div class="pg-ad pg-ad-hd" data-ad="banner_4" aria-hidden="true"><div id="pgadhd"></div></div>'
    game = ('<div class="hd-wrap"><div class="ad pg-ad pg-ad-hd hd-ad" data-ad="banner_1" aria-hidden="true">'
            '<div id="pgad-hd"></div></div></div>')
    n = 0
    for lang in LANGS:
        pre = OUT / PRE[lang] if PRE[lang] else OUT
        # the agreed rule (20 Dec): home, categories, game pages, the lists, the tag pages and the static pages
        lists = ('games', 'computer-games', 'games-like', 'games-without-download', 'privacy', 'about', 'faq', 'terms', 'cookie-policy', 'contact')
        targets = [pre / 'index.html'] + sorted(pre.glob('category/*/index.html')) + sorted(pre.glob('game/*/index.html')) + \
            [pre / x / 'index.html' for x in lists] + sorted(pre.glob('tag/*/index.html'))
        for f in targets:
            if not f.exists():
                continue
            t = f.read_text(encoding='utf-8')
            if 'pg-ad-hd' in t or '</header>' not in t:
                continue
            where = 'header_game' if '/game/' in f.as_posix() else 'header_home'
            got = ad_code(where, 'ad-hdc')
            block = (game if '/game/' in f.as_posix() else home) if got is None else got
            if not block:
                continue
            t = t.replace('</header>', '</header>' + block, 1)
            f.write_text(t, encoding='utf-8')
            n += 1
    return n


# 25 Dec 2026: the language links and the stylesheet of every page, checked on the finished site.
# Measured on the live site: hand-made pages kept from the repo (the Arrow Maze pages) still named the stylesheet
# and script of an older build, which the build deletes, so they lost their style; and some pages named language
# versions that do not exist (/games-like/snake/) or that do not name them back (two French pages both claimed to
# be the French version of /games-without-download/). Google ignores or distrusts such hreflang clusters.
NOT_PAGES = ('data/', 'generator/', ADMIN_PATH + '/', '.git/', 'play/', 'play-ext/', 'arena/', 'proto/', 'shared/', 'tmpcopy/')
HANDS_OFF = re.compile(r'^((ar|fr)/)?(privacy/apps|privacy/twin-space|towam-privacy)/')   # the apps' privacy pages stay exactly as they are


def site_hygiene():
    import subprocess
    def url_of(rel):            # 'ar/games/index.html' -> '/ar/games/'
        return '/' + rel[:-len('index.html')]
    pages = {}                  # url -> (source file, is generated)
    for f in OUT.rglob('index.html'):
        rel = f.relative_to(OUT).as_posix()
        if not rel.startswith(NOT_PAGES):
            pages[url_of(rel)] = (f, True)
    try:
        listed = subprocess.run(['git', '-C', str(SRC), 'ls-files', '*index.html'], capture_output=True, text=True, check=True).stdout.split()
    except Exception:
        listed = [p.relative_to(SRC).as_posix() for p in SRC.rglob('index.html')]
    for rel in listed:
        if rel.startswith(NOT_PAGES) or url_of(rel) in pages or not (SRC / rel).exists():
            continue
        # 27 Dec 2026: an old page of a retired game (301 in registry.json) is not a page of the site: rewriting it
        # here (new stylesheet name) put it back in the output, noindex, and stopped the build at the gate
        _p = rel.split('/')
        if 'game' in _p[:-1] and _p.index('game') + 1 < len(_p) - 1 and _p[_p.index('game') + 1] in DROP:
            continue
        pages[url_of(rel)] = (SRC / rel, False)
    alt_re = re.compile(r'<link rel="alternate" hreflang="([^"]+)" href="([^"]+)">')
    alts = {}
    for u, (f, _) in pages.items():
        head_ = f.read_text(encoding='utf-8', errors='ignore').split('</head>')[0]
        alts[u] = [(m.group(0), m.group(1), m.group(2).replace(SITE, '') or '/') for m in alt_re.finditer(head_)]
    fixed_alt = fixed_css = 0
    css_re = re.compile(r'/assets/bx\.[0-9a-f]{8}\.css')
    js_re = re.compile(r'/assets/bx\.[0-9a-f]{8}\.js')
    for u, (f, generated) in pages.items():
        if HANDS_OFF.match(u.lstrip('/')):
            continue
        drop = []
        for tag, lang, target in alts[u]:
            if target == u:
                continue
            back = alts.get(target)
            if back is None or not any(t == u for _, _, t in back):
                drop.append(tag)
        x = f.read_text(encoding='utf-8', errors='ignore')
        y = x
        if drop:
            for tag in drop:
                y = y.replace(tag, '', 1)
            left = [t for t in alts[u] if t[0] not in drop]
            if len(left) <= 1 or all(t[2] == u for t in left):   # a page alone in its language names no versions
                for tag, _, _ in left:
                    y = y.replace(tag, '', 1)
            fixed_alt += 1
        if '/assets/bx.' in y:
            y = css_re.sub(f'/assets/bx.{ASSET_HASH["css"]}.css', y)
            y = js_re.sub(f'/assets/bx.{ASSET_HASH["js"]}.js', y)
            if y != x and not drop:
                fixed_css += 1
        if y != x:
            out = OUT / f.relative_to(OUT if generated else SRC)
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text(y, encoding='utf-8')
    print(f'hygiene: language links fixed on {fixed_alt} pages, old stylesheet/script names fixed on {fixed_css} hand-made pages')


def gate():
    """The four surfaces Google reads, checked on the finished site: meta robots, X-Robots-Tag, robots.txt, sitemaps."""
    bad = []
    pages = list(OUT.rglob('index.html'))
    noidx = [p for p in pages if 'name="robots" content="noindex' in p.read_text(encoding='utf-8', errors='ignore')[:4000]]
    hdr = (OUT / '_headers').read_text(encoding='utf-8') if (OUT / '_headers').exists() else ''
    hdr_noidx = bool(re.search(r'(?m)^/\*\s*\n\s+X-Robots-Tag:[^\n]*noindex', hdr))
    rob = (OUT / 'robots.txt').read_text(encoding='utf-8')
    maps = sum((OUT / f'sitemap-{l}.xml').read_text(encoding='utf-8').count('<loc>') for l in LANGS)
    if (OUT / 'sitemap-games.xml').exists():
        maps += (OUT / 'sitemap-games.xml').read_text(encoding='utf-8').count('<loc>')
    if PREVIEW:
        if len(noidx) < len(pages) * 0.99: bad.append(f'meta noindex on {len(noidx)}/{len(pages)} pages only')
        if WITH_REPO and not hdr_noidx: bad.append('_headers has no site-wide noindex')
        if 'Disallow: /' not in rob: bad.append('robots.txt does not block')
    else:
        def meant(pth):   # pages that are noindex on purpose: the admin page, an installed game's own page, search, held games
            rel = pth.relative_to(OUT).as_posix()
            parts = rel.split('/')
            return (ADMIN_PATH in parts or rel.endswith('/app/index.html') or 'search' in parts or '404' in rel
                    or any(parts[i] == 'game' and i + 1 < len(parts) and parts[i + 1] in NOINDEX for i in range(len(parts))))
        stray = [p for p in noidx if not meant(p)]
        if stray: bad.append(f'{len(stray)} pages carry noindex, e.g. {stray[0].relative_to(OUT)}')
        # 22 Dec 2026 (main): the other direction - a held page that is NOT noindex is a page
        # Google may index while it is deliberately kept out of the site. Count them: the build
        # fails when the number of noindex game pages is not held x languages.
        held = []
        for p in pages:
            parts = p.relative_to(OUT).as_posix().split('/')
            if len(parts) >= 3 and 'game' in parts[:-1] and parts[-2] in NOINDEX:
                held.append(p)
        miss = [p for p in held if 'name="robots" content="noindex' not in p.read_text(encoding='utf-8', errors='ignore')[:4000]]
        if miss:
            bad.append(f'{len(miss)} held pages are not noindex, e.g. {miss[0].relative_to(OUT)}')
        if len(held) != len(NOINDEX) * len(LANGS):
            bad.append(f'held pages built {len(held)}, expected {len(NOINDEX) * len(LANGS)}')
        print(f'held: {len(NOINDEX)} slugs, {len(held)} pages noindex-checked')
        if hdr_noidx: bad.append('_headers carries a site-wide noindex')
        if re.search(r'(?m)^Disallow:\s*/\s*$', rob): bad.append('robots.txt blocks the whole site')
        if maps < 1000: bad.append(f'sitemaps list only {maps} pages')
    print(('GATE ' + ('preview' if PREVIEW else 'production') + ': ') + ('OK' if not bad else 'FAILED: ' + '; '.join(bad)) + f'  ({maps} URLs in sitemaps)')
    if bad:
        sys.exit(1)


def main():
    if OUT.resolve() in (SRC.resolve(), *SRC.resolve().parents):
        sys.exit('--out must be a folder of its own, not the repo')
    if OUT.exists():
        shutil.rmtree(OUT)
    games = load_games()
    if WITH_REPO:
        copy_repo()
    (OUT / 'assets').mkdir(parents=True, exist_ok=True)
    for k, f in (('css', 'bx.css'), ('js', 'bx.js')):
        b = (HERE / f).read_bytes()
        ASSET_HASH[k] = hashlib.sha1(b).hexdigest()[:8]
        (OUT / 'assets' / f'bx.{ASSET_HASH[k]}.{k}').write_bytes(b)
    shutil.copy(HERE / 'pg-ads.v3.js', OUT / 'assets' / 'pg-ads.v3.js')   # pages still cached with the old name
    shutil.copy(HERE / 'pg-ads.v4.js', OUT / 'assets' / 'pg-ads.v4.js')   # pages still cached with the old name
    shutil.copy(HERE / 'pg-ads.v5.js', OUT / 'assets' / 'pg-ads.v5.js')
    shutil.copy(HERE / 'mark.v3.svg', OUT / 'assets' / 'mark.v3.svg')
    shutil.copy(HERE / 'sw.js', OUT / 'sw.js')
    (OUT / ADMIN_PATH).mkdir(exist_ok=True)
    shutil.copy(HERE / 'admin.html', OUT / ADMIN_PATH / 'index.html')   # the admin page: noindex, never listed anywhere
    order = sorted(games.values(), key=lambda g: untag(g['lang']['en']['H1']).lower())
    # popularity on the sites the games come from (popularity.json: rank on GameMonetize most-played,
    # Playgama trending, GamePix quality); a game with no data sits after the ranked ones
    popf = HERE / 'popularity.json'
    pop = json.load(open(popf)) if popf.exists() else {}
    size = {'gm': 2500, 'pg': 541, 'gp': 7680}
    def score(g):
        v = [pop[k][g['slug']] / size[k] for k in size if g['slug'] in pop.get(k, {})]
        return min(v) if v else 2
    # 24 Dec 2026 (Mohamed): our own games first, then the best 100 of Playgama (its own play counts),
    # then the best 100 of GameMonetize («most played»), then the best 100 of GamePix (quality score), then the
    # rest as before. data/v3/popularity.json is refreshed every week by .github/workflows/popularity.yml.
    # 27 Dec 2026 (Mohamed): Modern Farm, our newest game, goes first and also shows in Arcade, not only Strategy
    # 27 Dec 2026 (Mohamed): Rocket Car Champion, our newest game, first; it shows in Racing and Sports
    # 28 Dec 2026 (Mohamed): Match 11, our newest game (online for now), first
    # 29 Dec 2026 (Mohamed): Car War (Scrap Kings) has its browser build now, so it leads Top picks
    OWN = ['scrap-kings', 'match-11', 'rocket-car-champion', 'modern-farm', 'stronghold-saladin-online', 'arrowmiz', 'alnaji', 'box-games-jawahir', 'box-games-sudoku', 'snake-2026']
    for s_, cs in {'modern-farm': ['strategy', 'arcade'], 'rocket-car-champion': ['racing', 'sports'], 'scrap-kings': ['action', 'two-player']}.items():   # 29 Dec: Car War has two players on one device now
        if s_ in games:
            have_ = games[s_].get('cats') or [games[s_]['cat']]
            games[s_]['cats'] = have_ + [c for c in cs if c not in have_]
    tier = {s_: i for i, s_ in enumerate(OWN)}
    tf = SRC / 'data/v3/popularity.json'
    plats = json.load(open(tf, encoding='utf-8')).get('platforms', {}) if tf.exists() else {}
    for k in ('playgama', 'gamemonetize', 'gamepix'):
        for s_ in [x for x in (plats.get(k) or {}).get('ranked', []) if x in games and x not in NOINDEX][:100]:
            tier.setdefault(s_, len(tier))
    order = sorted(order, key=lambda g: (tier.get(g['slug'], 10 ** 6), score(g), untag(g['lang']['en']['H1']).lower()))
    PC.update(pc_games())
    listed = [g for g in order if g['slug'] not in NOINDEX]
    by_cat = {c: [g for g in listed if c in g.get('cats', [g['cat']])] for c in CATS}
    curated = json.load(open(HERE / 'featured.json'))['slugs'] if (HERE / 'featured.json').exists() else []
    # top picks: the site's own games first, then a steady mix from every category
    own = [games[x] for x in OWN if x in games and x not in NOINDEX]
    spread = listed   # then the most played games, best first
    featured = [games[s] for s in curated if s in games] or list({g['slug']: g for g in own + spread}.values())[:18]
    # which paths this build really writes in each language: the header's language switch reads it
    for _l in LANGS:
        HAVE[_l] = {'', 'search/'} | {f'category/{c}/' for c in CATS}
        HAVE[_l] |= {f'{_n}/' for _n in STATIC if (LEG / PRE[_l] / _n / 'index.html').exists()}
        HAVE[_l] |= {f'{_p}/' for _p in listing_paths(_l)}
        HAVE[_l] |= {f'{_p}/' for _p in own_paths(_l)}
        HAVE[_l] |= {f'game/{_s}/' for _s in games if _l in games[_s]['lang']}

    n = 0
    urls = {l: [] for l in LANGS}
    for l in LANGS:
        def put(path, text):
            nonlocal n
            p = OUT / PRE[l] / path / 'index.html' if path else OUT / PRE[l] / 'index.html'
            p.parent.mkdir(parents=True, exist_ok=True)
            p.write_text(text, encoding='utf-8')
            urls[l].append(f'{SITE}/{PRE[l]}{path}')
            n += 1
        put('', page_home(l, games, by_cat, featured))
        for c in CATS:
            put(f'category/{c}/', page_cat(l, c, by_cat[c]))
        for name in STATIC:
            pg = page_static(l, name)
            if pg:
                put(f'{name}/', pg)
        for rel in listing_paths(l):
            pg = page_listing(l, rel, games)
            if pg:
                put(f'{rel}/', pg)
        ALL_GAMES.update(games)
        for rel in own_paths(l):
            pg = page_own(l, rel)
            if pg:
                put(f'{rel}/', pg)
        for p_, h_ in PAGED:   # pages 2, 3 ... of the long lists
            put(p_, h_)
        PAGED.clear()
        put('search/', page_search(l, 'search', featured))
        (OUT / PRE[l] / '404.html').write_text(page_404(l, featured), encoding='utf-8')
        for g in order:
            put(f'game/{g["slug"]}/', page_game(l, g, by_cat, games))
            big = f'/assets/thumbs/a/{g["slug"]}-{AHASH[g["slug"]]}-512.webp' if g['slug'] in AHASH else f'/assets/thumbs/v3/{g["slug"]}-512.webp'
            if g['slug'] not in AHASH and f'/assets/thumbs/v4/{g["slug"]}-512.webp' in ASSETS:
                big = f'/assets/thumbs/v4/{g["slug"]}-512.webp'
            icons = [{"src": logo(g, l), "sizes": "256x256", "type": "image/webp"}]
            if big in ASSETS:
                icons.append({"src": big, "sizes": "512x512", "type": "image/webp"})
            icons += [{"src": "/assets/favicon-192.png", "sizes": "192x192", "type": "image/png"}, {"src": "/assets/favicon-512.png", "sizes": "512x512", "type": "image/png"}] if big not in ASSETS else []
            man = {"name": gname(l, g), "short_name": gname(l, g)[:24], "id": f"/{PRE[l]}game/{g['slug']}/",
                   "start_url": f"/{PRE[l]}game/{g['slug']}/app/", "scope": f"/{PRE[l]}game/{g['slug']}/app/", "display": "fullscreen",
                   "background_color": "#0B0E12", "theme_color": "#0B0E12", "lang": l, "dir": "rtl" if l == "ar" else "ltr", "icons": icons}
            (OUT / PRE[l] / 'game' / g['slug'] / 'app.webmanifest').write_text(json.dumps(man, ensure_ascii=False), encoding='utf-8')
            # the installed app opens its own page, so links to the game page keep opening the page in the browser
            from urllib.parse import urljoin
            asrc = urljoin(f'https://x/{PRE[l]}game/{g["slug"]}/', g['_src'][l]).replace('https://x', '') if not g['_src'][l].startswith('http') else g['_src'][l]
            (OUT / PRE[l] / 'game' / g['slug'] / 'app').mkdir(parents=True, exist_ok=True)
            (OUT / PRE[l] / 'game' / g['slug'] / 'app' / 'index.html').write_text(
                f'<!doctype html><html lang="{l}"{" dir=" + chr(34) + "rtl" + chr(34) if l == "ar" else ""}><head><meta charset="utf-8">'
                f'<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex">'
                f'<title>{esc(gname(l, g))}</title><link rel="manifest" href="../app.webmanifest"><meta name="theme-color" content="#0B0E12">'
                f'<style>html,body{{margin:0;height:100%;background:#0B0E12;overflow:hidden}}iframe{{position:fixed;inset:0;width:100%;height:100%;border:0}}</style></head>'
                f'<body><iframe src="{esc(asrc)}" allow="fullscreen; autoplay; gamepad; clipboard-write" allowfullscreen title="{esc(gname(l, g))}"></iframe>'
                f'<script>if("serviceWorker"in navigator)navigator.serviceWorker.register("/sw.js").catch(function(){{}})</script></body></html>', encoding='utf-8')
            if g['slug'] in NOINDEX:
                urls[l].pop()
        # the search list: small, loaded on first use
        idx = [[g['slug'], gname(l, g), A(logo(g, l)), g['cat'], untag(g['lang']['en']['H1']), A(thumb(g, l))] for g in listed]
        (OUT / 'assets' / f'bx-index-{l}.json').write_text(json.dumps(idx, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    # sitemaps: one per language plus the index; the static pages are listed too (they live in the repo)
    for l in LANGS:
        extra = [f'{SITE}/{PRE[l]}{p}/' for p in STATIC + EXTRA_PAGES.get(l, []) if p != 'search' and f'{SITE}/{PRE[l]}{p}/' not in urls[l]] + [f'{SITE}/{PRE[l]}game/{x}/' for x in sorted(set(SKIPPED))]
        if l == 'en':
            extra += [f'{SITE}/{p}' for p in ROOT_EXTRA if f'{SITE}/{p}' not in urls[l]]
        # lastmod: the date the repo's sitemap already gives a page; today for a new page or a game changed on the admin page
        import datetime
        today = datetime.date.today().isoformat()
        prev = {}
        if (SRC / f'sitemap-{l}.xml').exists():
            prev = dict(re.findall(r'<loc>([^<]+)</loc><lastmod>([^<]+)</lastmod>', (SRC / f'sitemap-{l}.xml').read_text(encoding='utf-8')))
        fresh = {f'{SITE}/{PRE[x]}game/{sl}/' for sl in CHANGED for x in LANGS}
        # 23 Dec 2026 (main): a game URL was listed twice - here and in sitemap-games.xml (2,022 duplicates).
        # The game belongs to sitemap-games.xml only, which carries the hreflang alternates and the picture.
        locs = ''.join(f'<url><loc>{u}</loc><lastmod>{today if u in fresh else prev.get(u, today)}</lastmod></url>' for u in urls[l] + extra if not u.endswith('/search/') and '/game/' not in u)
        (OUT / f'sitemap-{l}.xml').write_text(f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{locs}</urlset>', encoding='utf-8')
    # 21 Dec 2026: the games sitemap is a repo file copied in by --with-repo, and it was missing from the
    # index — Google read it only because it was submitted separately. A sitemap index that leaves out the
    # sitemap holding 1,953 of the site's URLs is a design defect, not a Google one.
    # 22 Dec 2026 (main): sitemap-games.xml كان **ملف مخزّن في الريبو** بيتنسخ بالـ--with-repo، فكل لعبة
    # نزلت بعد آخر مرة اتكتب ما دخلتوش أبدًا (مقيس: ١٨ لعبة index ناقصة، وواحدة كل يوم بعد كده).
    # بقى **مخرج بناء**: كل صفحة لعبة كتبها البناء وrobots بتاعتها index، بالشكل نفسه
    # (xhtml alternates + image) عشان نضيف مش نستبدل شكل.
    fixed = og_cards(games)   # before the games sitemap: it lists each page's share picture
    print('share pictures: %d game pages share their Box Games picture' % fixed)
    # 23 Dec 2026 (main): the games sitemap carried no lastmod, so Google had no change signal on the
    # 2,022 URLs that matter most. Each URL keeps the date its own language sitemap already recorded,
    # and a URL with none gets today rather than a wrong older date.
    import datetime as _dt
    _today = _dt.date.today().isoformat()
    _prevlm = {}
    for _l in LANGS:
        _f = SRC / f'sitemap-{_l}.xml'
        if _f.exists():
            _prevlm[_l] = dict(re.findall(r'<loc>([^<]+)</loc><lastmod>([^<]+)</lastmod>', _f.read_text(encoding='utf-8')))
    # 25 Dec 2026: the language sitemaps no longer hold game URLs, so every game got today's date on every build:
    # 2,109 URLs "changed" daily, a signal Google learns to ignore. A game keeps the date the games sitemap already
    # gave it; only a game changed on the admin page, or a new one, gets today.
    _prevgm = {}
    if (SRC / 'sitemap-games.xml').exists():
        _prevgm = dict(re.findall(r'<loc>([^<]+)</loc><lastmod>([^<]+)</lastmod>', (SRC / 'sitemap-games.xml').read_text(encoding='utf-8')))
    _gm_urls = []
    _gm_pages = 0
    for _slug in sorted(_p.parent.name for _p in (OUT / 'game').glob('*/index.html')):
        _en = OUT / 'game' / _slug / 'index.html'
        try:
            _h = _en.read_text(encoding='utf-8', errors='ignore')[:8000]
        except Exception:
            continue
        _m = re.search(r'<meta name="robots" content="([^"]*)"', _h)
        _held = bool(_m and 'noindex' in _m.group(1))
        _mi = re.search(r'<meta property="og:image" content="([^"]+)"', _h)
        _img = _mi.group(1) if _mi else ''
        if _held:
            continue          # اللعبة الموقوفة ما بتدخلش السايتماب (ولا صفحاتها)
        for _l in LANGS:
            _gm_pages += 1
            _alts = ''.join(f'<xhtml:link rel="alternate" hreflang="{_x}" href="{SITE}/{PRE[_x]}game/{_slug}/"/>'
                            for _x in LANGS)
            _alts += f'<xhtml:link rel="alternate" hreflang="x-default" href="{SITE}/game/{_slug}/"/>'
            _loc = f'{SITE}/{PRE[_l]}game/{_slug}/'
            _lm = _today if _slug in CHANGED else (_prevgm.get(_loc) or _prevlm.get(_l, {}).get(_loc) or _today)
            _gm_urls.append(f'<url><loc>{_loc}</loc><lastmod>{_lm}</lastmod>{_alts}'
                            + (f'<image:image><image:loc>{_img}</image:loc></image:image>' if _img else '')
                            + '</url>')
    (OUT / 'sitemap-games.xml').write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
        'xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n'
        + ''.join(_gm_urls) + '\n</urlset>\n', encoding='utf-8')
    # بوابة (main 22/12 15:30): عدد <loc> = عدد صفحات الألعاب اللي robots بتاعتها index × ١
    # (كل لعبة عندها ٣ صفحات، وكلها بتدخل؛ والصفحة الموقوفة ما بتدخلش). أي اختلاف = البناء يفشل.
    _gm_n = sum(1 for _u in _gm_urls if '<loc>' in _u)
    if _gm_n != _gm_pages:
        print(f'GATE FAILED: sitemap-games.xml فيه {_gm_n} <loc> والمفروض {_gm_pages} '
              f'(صفحات الألعاب المفتوحة) — الفرق {_gm_n - _gm_pages}', flush=True)
        raise SystemExit(2)
    print(f'SITEMAP-GAMES: {_gm_n} <loc> = {_gm_pages} صفحة مفتوحة (NOINDEX مستثنى)')
    games_map = True   # the file is now a build output, and it is listed in the sitemap index
    (OUT / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?><sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
                                     + ''.join(f'<sitemap><loc>{SITE}/sitemap-{l}.xml</loc></sitemap>' for l in LANGS)
                                     + (f'<sitemap><loc>{SITE}/sitemap-games.xml</loc></sitemap>' if games_map else '')
                                     # 25 Dec 2026: sitemap-pages.xml and sitemap-categories.xml listed only URLs the
                                     # language sitemaps already carry (142 listed twice); they are no longer in the index
                                     + '</sitemapindex>', encoding='utf-8')
    (OUT / 'robots.txt').write_text('User-agent: *\nDisallow: /\n' if PREVIEW else f'User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: {SITE}/sitemap.xml\n', encoding='utf-8')
    had = header_ads()
    if had:
        print('header ad: %d pages' % had)
    if SKIPPED:
        print('kept as they are in the repo (hand-made pages):', ', '.join(sorted(set(SKIPPED))))
    print(f'built {n} pages ({len(games)} games x {len(LANGS)} languages, {len(CATS)} categories){" [PREVIEW: noindex]" if PREVIEW else ""}')
    for c in CATS:
        print(f'  {c:11s} {len(by_cat[c])}')
    site_hygiene()
    gate()


if __name__ == '__main__':
    main()
