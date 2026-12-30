"""Automatic publishing from the admin page's queue (data/v3/queue.json), run every 15 minutes by
.github/workflows/auto-publish.yml. One game per run at most, and only when the queue's interval has passed.

For the next waiting link it:
  1. reads the game's Playgama page (name, publisher text, controls, category, size, logo, cover);
  2. opens the game in a headless browser, presses its start buttons and takes screenshots; when the game
     is slow, black or blank the screenshots are skipped and the game goes on without them;
  3. asks Gemini to write the page in en/ar/fr from the screenshots and the publisher text, and to say for
     every picture whether it shows a woman or girl, or an ad (those pictures are dropped);
  4. checks the result: every field in every language, at least MIN_WORDS words of article per language,
     title and description lengths, no music, no refused theme, a logo with no woman in it;
  5. writes the game (or a draft waiting for approval) and the pictures, and marks the queue line.
Nothing is written when a check fails: the queue line says why.

    GEMINI_API_KEY=... python3 generator/v3/auto_publish.py [--force]
"""
import base64, datetime, io, json, os, pathlib, re, sys, time, urllib.request, urllib.error, html as H
from PIL import Image, ImageStat

HERE = pathlib.Path(__file__).resolve().parent
REPO = HERE.parent.parent
Q = REPO / 'data/v3/queue.json'
PG_CLID = 'p_0c7475ba-8686-4b0c-b124-759cb9eedd57'
CATS = ['action', 'arcade', 'puzzle', 'racing', 'shooting', 'sports', 'strategy', 'two-player']
THEMES = ('christmas', 'santa', 'easter', 'halloween', 'diwali', 'hanukkah', 'ramadan', 'eid', 'music', 'dance', 'song',
          'rhythm', 'melody', 'incredibox', 'sprunki', 'dress-up', 'dress up', 'girl', 'princess', 'makeup', 'pregnant', 'kiss', 'dating')
STOCK = re.compile(r'\b(dive into|delve|immerse|embark|thrilling|exhilarating|captivating|unleash|seamless|in conclusion|look no further|game-changer|a testament to|buckle up|plongez|embarquez|palpitant|captivant|en conclusion|ne cherchez plus)\b|انغمس|رحلة مثيرة|تجربة لا تُنسى|عالم من المتعة|في الختام|مغامرة شيقة', re.I)
MUSIC = re.compile(r'\b(music|musical|song|songs|soundtrack|melody|musique|chanson)\b|موسيق|أغني|اغني', re.I)
UA = {'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36', 'accept-language': 'en'}
NOW = datetime.datetime.now(datetime.timezone.utc)


def log(*a):
    print(*a, flush=True)


def get(url, binary=False, timeout=40):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        b = r.read()
    return b if binary else b.decode('utf-8', 'replace')


def untag(h):
    h = re.sub(r'<(script|style)[\s\S]*?</\1>', ' ', h, flags=re.I)
    h = re.sub(r'<br\s*/?>', '\n', h, flags=re.I)
    h = re.sub(r'</(p|li|h[1-6]|div)>', '\n', h, flags=re.I)
    h = re.sub(r'<li[^>]*>', '- ', h, flags=re.I)
    h = H.unescape(re.sub(r'<[^>]+>', ' ', h))
    return re.sub(r'\n\s*\n+', '\n', re.sub(r'[ \t]+', ' ', h)).strip()


def guess_cat(t):
    t = t.lower()
    for c, rx in (('two-player', r'2 player|two player'), ('racing', r'racing|driving|\bcar\b|moto|bike|drift'),
                  ('shooting', r'shooting|shooter|sniper|\bgun'), ('sports', r'sports|football|soccer|basketball|golf|tennis|billiard|bowling'),
                  ('strategy', r'strategy|tower defense|tycoon|idle'), ('puzzle', r'puzzle|merge|match|sort|mahjong|logic|word'),
                  ('action', r'action|fighting|parkour|obby')):
        if re.search(rx, t):
            return c
    return 'arcade'


def read_playgama(link):
    m = re.search(r'playgama\.com/(?:[a-z]{2}/)?(?:export/)?game/([a-z0-9-]+)', link or '', re.I)
    if not m:
        raise ValueError('only Playgama game links are read (playgama.com/game/...)')
    slug = m.group(1).lower()
    page = get(f'https://playgama.com/game/{slug}')
    name = untag((re.search(r'<h1[^>]*>([\s\S]*?)</h1>', page, re.I) or [None, slug.replace('-', ' ')])[1]) or slug
    text = untag(page)
    # the description: from its "About ..." heading to the "Games You Might Like" heading
    a = re.search(r'<h2[^>]*>\s*About ', page, re.I)
    about = ''
    if a:
        rest = page[a.start():]
        b = re.search(r'<h2[^>]*>\s*(Games You Might Like|Similar|Related|More games)', rest, re.I)
        about = untag(rest[:b.start()] if b else rest[:20000])[:6000]
    if not about:
        about = H.unescape((re.search(r'<meta name="description" content="([^"]*)"', page) or [None, ''])[1])
    meta = lambda k: ((re.search(k + r':\s*([^\n]+)', text) or [None, ''])[1]).strip()
    orient, cats = meta('Game Orientation'), meta('Categories')
    portrait = 'portrait' in orient.lower() and 'landscape' not in orient.lower()
    img = lambda kind: (re.search(rf'https://static\.playgama\.com/p-img/pg/{slug}/{kind}/[a-f0-9]+', page) or [None])[0]
    icon = img('icon')
    # the cover: the page's own "cover art" picture, never the "_og" share picture (Playgama's frame and name are on it)
    pv_re = r'https://static\.playgama\.com/p-img/pg/preview/([a-f0-9]+)(?![a-f0-9])'
    art = next((t for t in re.findall(r'<img\b[^>]*>', page, re.I) if 'cover art' in t.lower() and re.search(pv_re, t)), '')
    pv = re.search(pv_re, art) or re.search(pv_re, page)
    cover = img('big_preview') or img('big-preview') or (pv and 'https://static.playgama.com/p-img/pg/preview/' + pv.group(1))
    icon = icon or cover   # no logo on the page: a square from the clean cover (webp(square=512) crops, never stretches)
    return {'slug': slug, 'name': name.strip(), 'cat': guess_cat(cats + ' ' + name), 'cats': cats, 'orientation': orient,
            'embed': f'https://playgama.com/export/game/{slug}?clid={PG_CLID}', 'w': 720 if portrait else 1280, 'h': 1280 if portrait else 720,
            'about': about, 'icon_url': icon, 'cover_url': cover}


# ---------------------------------------------------------------- screenshots
def usable(png):
    """a picture worth showing: not black, not one flat colour"""
    im = Image.open(io.BytesIO(png)).convert('L').resize((160, 90))
    st = ImageStat.Stat(im)
    return st.mean[0] > 18 and st.stddev[0] > 18


def screenshots(g, budget=100):
    """opens the game, presses its start buttons, and keeps up to three good screenshots; [] when it is slow"""
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        log('playwright is not installed: no screenshots'); return []
    shots, t0 = [], time.time()
    portrait = g['h'] > g['w']
    vw, vh = (450, 800) if portrait else (1280, 720)
    try:
        with sync_playwright() as p:
            br = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'])
            pg = br.new_page(viewport={'width': vw, 'height': vh})
            pg.goto(g['embed'], timeout=45000, wait_until='domcontentloaded')
            def press(*labels):
                for lab in labels:
                    for fr in [pg] + list(pg.frames):
                        try:
                            el = fr.get_by_text(lab, exact=False).first
                            if el.count() and el.is_visible():
                                el.click(timeout=1500); return True
                        except Exception:
                            pass
                return False
            time.sleep(5)
            press("Let's Play", 'Play Now', 'Play')
            while time.time() - t0 < budget and len(shots) < 3:
                time.sleep(7)
                press('Close Ad', 'Skip', 'Continue', 'Tap to start', 'Start', 'Play', 'OK', 'Race Now', 'Next')
                try:
                    pg.mouse.click(vw // 2, vh // 2)
                    pg.keyboard.press('Space')
                except Exception:
                    pass
                time.sleep(3)
                png = pg.screenshot(type='png')
                if usable(png) and not any(abs(len(png) - len(s)) < 800 for s in shots):
                    shots.append(png); log('screenshot', len(shots))
            br.close()
    except Exception as e:
        log('screenshots skipped:', str(e)[:200])
    if time.time() - t0 >= budget and not shots:
        log('the game was too slow: no screenshots')
    return shots


# ---------------------------------------------------------------- what people type in Google
GENRE = {'action': ('action game', 'لعبة أكشن', "jeu d'action"), 'arcade': ('arcade game', 'لعبة أركيد', "jeu d'arcade"), 'puzzle': ('puzzle game', 'لعبة ألغاز', 'jeu de puzzle'),
         'racing': ('racing game', 'لعبة سباق', 'jeu de course'), 'shooting': ('shooting game', 'لعبة تصويب', 'jeu de tir'), 'sports': ('sports game', 'لعبة رياضية', 'jeu de sport'),
         'strategy': ('strategy game', 'لعبة استراتيجية', 'jeu de stratégie'), 'two-player': ('2 player game', 'لعبة لاعبين', 'jeu 2 joueurs')}


def suggest(q, hl):
    try:
        from urllib.parse import quote
        t = get(f'https://suggestqueries.google.com/complete/search?client=firefox&hl={hl}&q={quote(q)}', timeout=15)
        return (json.loads(t)[1] or [])[:8]
    except Exception:
        return []


def keywords(name, cat):
    g = GENRE.get(cat, GENRE['arcade'])
    plan = {'en': [name, name + ' game', g[0] + ' online'], 'ar': [name, 'لعبة ' + name, g[1] + ' اون لاين'], 'fr': [name + ' jeu', g[2] + ' en ligne']}
    out = {}
    for l, qs in plan.items():
        seen = []
        for q in qs:
            for x in suggest(q, l):
                x = str(x).lower()
                if x not in seen:
                    seen.append(x)
        out[l] = seen[:15]
    return out


def kw_text(k):
    if not any(k.values()):
        return ''
    return ('\nReal Google searches (autocomplete) to cover, per language. Pick the main keyword from these (the closest to the game\'s name + "online/free/game"), '
            'and work 4-8 of the others in naturally: in the h2s, the body, and as FAQ questions when they are questions. Never paste a phrase that reads badly; '
            'reword it into a natural sentence. Ignore any that are about another game or not relevant.\n'
            + '\n'.join(f'{l}: ' + (' | '.join(k.get(l) or []) or '-') for l in ('en', 'ar', 'fr')) + '\n')


# ---------------------------------------------------------------- Gemini
def gemini(parts, key):
    last = 'no model answered'
    # Gemini is often "high demand" for a few minutes: go round all the models up to three times, waiting longer each time
    models = [m for m in [os.environ.get('AI_MODEL'), 'gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-3.5-pro'] if m]
    gone = set()
    for round_ in range(3):
      if round_:
          log('gemini busy, waiting', 60 * round_, 's'); time.sleep(60 * round_)
      for model in models:
          if model in gone:
              continue
          for attempt in range(2):
              body = json.dumps({'contents': [{'parts': parts}], 'generationConfig': {'responseMimeType': 'application/json', 'temperature': 0.6}}).encode()
              req = urllib.request.Request(f'https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}',
                                           data=body, headers={'content-type': 'application/json'})
              try:
                  with urllib.request.urlopen(req, timeout=180) as r:
                      j = json.load(r)
                  text = ''.join(p.get('text', '') for p in j['candidates'][0]['content']['parts'])
                  m = re.search(r'\{[\s\S]*\}', text)
                  return json.loads(m.group(0) if m else text)
              except urllib.error.HTTPError as e:
                  last = f'{model}: {e.code} {e.read()[:300]!r}'
                  if e.code in (404,) or 'no longer available' in last:
                      gone.add(model); break
                  time.sleep(20)
              except Exception as e:
                  last = f'{model}: {e}'
                  time.sleep(10)
    raise RuntimeError(last)


def img_part(png_or_jpg):
    im = Image.open(io.BytesIO(png_or_jpg)).convert('RGB')
    im.thumbnail((1024, 1024))
    b = io.BytesIO(); im.save(b, 'JPEG', quality=82)
    return {'inline_data': {'mime_type': 'image/jpeg', 'data': base64.b64encode(b.getvalue()).decode()}}


def prompt(g, n_shots, min_words, notes, kw=''):
    return f"""You write a game page for Box Games (boxgames.online), a free browser games site in English, Arabic and French.
Game: {g['name']}
Category: {g['cat']} (Playgama lists: {g['cats'] or '-'})
What the publisher says (facts you may use, and only these): {g['about'][:5000] or '(nothing)'}
Notes from the site owner: {notes or '(none)'}
{kw}

The pictures attached are, in order: picture 1 the game's logo, picture 2 its cover, then {n_shots} screenshot(s) our own test browser took while opening and playing the game (numbered 3 and up).
Look at the screenshots carefully: they are our own session with the game. Describe what they really show (screens, buttons, counters, what the player sees) as the session we played. If a screenshot shows only an ad or a loading screen, do not describe it. With no screenshots, write from the publisher text and do not claim a play session beyond it.

HOW TO WRITE (this matters as much as the facts):
Voice and experience
- Write as the Box Games editor who actually opened and played the game, in the first person plural ("we", "نحن/جرّبنا", "nous"). Report what happened in the session in the past tense: what the first screen showed, what we pressed, what went well, where we failed, what surprised us. Use the screenshots and the owner's notes as the record of that session; never claim a moment that the pictures, the notes or the publisher text do not support.
- Be concrete: real names of buttons, counters, modes and levels as they appear; numbers we actually saw (a score, a level number, a timer). One honest drawback or annoyance if we saw one (an ad before the game, a fiddly control, a slow start).
- Sound like a person talking to a friend who asked "is it any good?": short and long sentences mixed, a plain opinion where we have one, no hype.
- Never use stock AI phrases. Banned in English: dive into, delve, immerse, embark, journey, thrilling, exhilarating, captivating, unleash, elevate, seamless, in conclusion, overall, whether you're a ... or a ..., look no further, game-changer, a testament to, buckle up, get ready to. Banned in Arabic: انغمس، رحلة مثيرة، تجربة لا تُنسى، عالم من المتعة، في الختام، بشكل عام، سواء كنت ... أو ...، استعد لـ، لا مثيل لها، مغامرة شيقة. Banned in French: plongez, embarquez, palpitant, captivant, en conclusion, dans l'ensemble, que vous soyez ... ou ..., ne cherchez plus.
- No sentence that would fit any other game. If a paragraph could be pasted onto another game's page, rewrite it with details from this one.

What Google rewards (people-first, helpful content)
- Answer the searcher first: the opening paragraph (2-3 sentences) says what the game is, what you do in it and whether it is worth trying, and contains the main keyword naturally.
- Main keyword: "<game name> online" / "<game name> free" in the language; secondary keywords: the genre ("car racing game", "لعبة سباق سيارات", "jeu de course"), "play in the browser", "no download", "on phone". Put the main keyword in the title, the h1, the first paragraph and one <h2>; secondary keywords where they fit. Never stuff: a keyword at most once per paragraph.
- Clear structure a reader can scan: <h2> sections in this order where they apply: what the game is; our first session (what we saw); how to play (steps as <ol><li>); controls on computer and on phone (<ul>); tips from our run (<ul>); who will enjoy it, and who may not; <h3> inside a section only when it helps.
- Short paragraphs (2-4 sentences). Each section adds something new; no repeating.
- The title: the name first, then the benefit the searcher wants (free, online, no download) in natural words, 50-62 characters, not all caps, no "|" chains.
- The description: a sentence a person would click: what you do + one concrete detail from our session + free in the browser. 140-158 characters.
- FAQ: questions people really type in search (is it free, does it work on phone, how to play / controls, how to get a higher score, can you save progress, is it safe for kids if it fits); answers 1-3 sentences, direct, from the facts.
- Arabic: Modern Standard Arabic as written on good Arabic sites (clear, not stiff, not dialect, not literal translation from English); the game's Latin name in brackets the first time. French: natural French for France, not a calque of the English.
- Never mention music, songs or soundtracks. No claims nobody can check ("the best game ever", "millions of players").

Write for each of en, ar, fr:
- name: the game's name in that language (keep the original in en and fr; in ar, an Arabic rendering)
- title, desc, h1 (e.g. "<name> - play free online, no download")
- body: the article as simple HTML, at least {min_words + 100} words: <p>, <h2>, <h3>, <ul>/<ol><li>, <strong> sparingly; no <h1>, no links, no classes, no images. Where a screenshot fits, put the marker [[SHOT3]], [[SHOT4]] or [[SHOT5]] alone on its own line between paragraphs (only for screenshots you keep), next to the text that describes that moment.
- faq: 4-6 questions, each {{"q":"","a":""}}
- controls: one short line

Also judge every picture: for each picture number say whether it shows a woman or a girl (any female person or character), and whether it is only an ad or a loading/blank screen.
Answer with JSON only:
{{"name":{{"en":"","ar":"","fr":""}},"title":{{}},"desc":{{}},"h1":{{}},"body":{{}},"faq":{{"en":[{{"q":"","a":""}}],"ar":[],"fr":[]}},"controls":{{}},
 "pictures":[{{"n":1,"woman":false,"ad_or_blank":false,"alt":{{"en":"","ar":"","fr":""}}}}]}}"""


def words(h):
    return len(re.findall(r'\w+', re.sub(r'<[^>]+>', ' ', h or '')))


def check(r, min_words):
    bad = []
    for l in ('en', 'ar', 'fr'):
        for k in ('name', 'title', 'desc', 'h1', 'body', 'controls'):
            if not ((r.get(k) or {}).get(l) or '').strip():
                bad.append(f'{k} {l} empty')
        if words((r.get('body') or {}).get(l)) < min_words:
            bad.append(f'article {l} has {words((r.get("body") or {}).get(l))} words (< {min_words})')
        t, d = (r.get('title') or {}).get(l) or '', (r.get('desc') or {}).get(l) or ''
        if not 30 <= len(t) <= 75: bad.append(f'title {l} is {len(t)} characters')
        if not 100 <= len(d) <= 175: bad.append(f'description {l} is {len(d)} characters')
        if len((r.get('faq') or {}).get(l) or []) < 3: bad.append(f'faq {l} has fewer than 3 questions')
        blob = ' '.join(str((r.get(k) or {}).get(l) or '') for k in ('title', 'desc', 'h1', 'body', 'controls')) + json.dumps((r.get('faq') or {}).get(l) or [], ensure_ascii=False)
        if MUSIC.search(blob): bad.append(f'{l} mentions music')
        st = sorted(set(m.group(0).lower() for m in STOCK.finditer(blob)))
        if st: bad.append(f'{l} uses stock phrases: ' + ', '.join(st[:5]))
    return bad


def webp(raw, path, max_w=None, square=None):
    im = Image.open(io.BytesIO(raw)).convert('RGB')
    if square:
        s = min(im.size); im = im.crop(((im.width - s) // 2, (im.height - s) // 2, (im.width + s) // 2, (im.height + s) // 2)).resize((square, square), Image.LANCZOS)
    elif max_w and im.width > max_w:
        im = im.resize((max_w, round(im.height * max_w / im.width)), Image.LANCZOS)
    (REPO / path).parent.mkdir(parents=True, exist_ok=True)
    im.save(REPO / path, 'WEBP', quality=84, method=5)
    return '/' + path


# ---------------------------------------------------------------- the games already on the site
def _norm(x):
    x = re.sub(r'(?:-[0-9a-f]{4}-\d+|-playgama)$', '', (x or '').lower())
    return re.sub(r'[^a-z0-9]+', '', x)


_HAVE = None


def on_site():
    """{normalised name or Playgama slug: our slug} for every game on the site, so a Playgama game that is
    already here under another address or another spelling is not published twice"""
    global _HAVE
    if _HAVE is not None:
        return _HAVE
    _HAVE = {}
    for f in list((REPO / 'data/v3/games').glob('*.json')) + list((REPO / 'data/v3/drafts').glob('*.json')) + list((REPO / 'data/v3/scheduled').glob('*.json')):
        try:
            d = json.load(open(f, encoding='utf-8'))
        except Exception:
            continue
        txt = json.dumps(d, ensure_ascii=False)
        for m in re.finditer(r'playgama\.com/export/game/([a-z0-9-]+)', txt):
            _HAVE[_norm(m.group(1))] = f.stem
        names = []
        if isinstance(d.get('name'), dict):
            names.append(d['name'].get('en'))
        en = d.get('en') if isinstance(d.get('en'), dict) else {}
        for k in ('JSONLD', 'H1', 'OG_IMAGE_ALT'):
            m = re.search(r'"name"\s*:\s*"([^"]+)"', en.get(k, '')) if k == 'JSONLD' else re.search(r'>([^<]+)<', en.get(k, ''))
            if m:
                names.append(re.split(r'\s+[–—-]\s+|:\s|\sonline\b', m.group(1))[0])
        for n in names:
            if n and len(_norm(n)) >= 5:
                _HAVE[_norm(n)] = f.stem
        _HAVE[_norm(f.stem)] = f.stem
    return _HAVE


# ---------------------------------------------------------------- one game
def make(item, settings, key):
    g = read_playgama(item['url'])
    slug = g['slug']
    if not item.get('redo') and ((REPO / f'data/v3/games/{slug}.json').exists() or (REPO / f'data/v3/drafts/{slug}.json').exists()):
        raise ValueError('this game is already on the site')
    if not item.get('redo'):
        have = on_site()
        same = have.get(_norm(slug)) or have.get(_norm(g['name']))
        if same:
            raise ValueError('already on the site as /game/' + same + '/')
    low = (slug + ' ' + g['name']).lower()
    hit = [w for w in THEMES if w in low]
    if hit:
        raise ValueError('refused theme: ' + ', '.join(hit))
    if not g['icon_url']:
        raise ValueError('no logo on the Playgama page')
    icon = get(g['icon_url'] + '?width=512', binary=True)
    cover = get(g['cover_url'] + '?width=1280', binary=True) if g['cover_url'] else None
    shots = screenshots(g)
    if len(shots) < 3:
        raise ValueError('fewer than 3 in-game screenshots: not publishing')
    min_words = int(settings.get('min_words') or 550)
    pics = [icon] + ([cover] if cover else [icon]) + shots
    kw = kw_text(keywords(g['name'], g['cat']))
    log('google suggestions:', kw[:300])
    parts = [{'text': prompt(g, len(shots), min_words, item.get('notes', ''), kw)}] + [img_part(x) for x in pics]
    r = None
    for attempt in range(2):
        r = gemini(parts, key)
        bad = check(r, min_words)
        if not bad:
            break
        log('try again:', bad)
        parts[0] = {'text': parts[0]['text'] + '\n\nYour last answer failed these checks, fix them: ' + '; '.join(bad)}
    if bad:
        raise ValueError('; '.join(bad[:4]))
    judge = {p.get('n'): p for p in r.get('pictures') or [] if isinstance(p, dict)}
    if (judge.get(1) or {}).get('woman'):
        raise ValueError('the logo shows a woman or girl')
    stamp = NOW.strftime('%y%m%d%H%M')
    files = {'icon': webp(icon, f'assets/icons/added/{slug}-a{stamp}.webp', square=512)}
    use_cover = cover and not (judge.get(2) or {}).get('woman')
    if use_cover:
        files['cover'] = webp(cover, f'assets/content/{slug}/cover-a{stamp}.webp', max_w=1280)
    figs = {}
    for i, raw in enumerate(shots, start=3):
        j = judge.get(i) or {}
        if j.get('woman') or j.get('ad_or_blank'):
            log('picture', i, 'dropped'); continue
        figs[i] = (webp(raw, f'assets/content/{slug}/play-a{stamp}-{i - 2}.webp', max_w=900), j.get('alt') or {})
    body = {}
    for l in ('en', 'ar', 'fr'):
        b = r['body'][l]
        def put(m):
            n = int(m.group(1))
            if n not in figs:
                return ''
            path, alt = figs[n]
            a = H.escape((alt.get(l) or alt.get('en') or g['name']).strip(), quote=True)
            return f'<figure><img src="{path}" alt="{a}"><figcaption>{a}</figcaption></figure>'
        b = re.sub(r'(?:<p>\s*)?\[\[SHOT(\d)\]\](?:\s*</p>)?', put, b)
        body[l] = b
    rec = {'slug': slug, 'added': True, 'auto': True, 'at': NOW.isoformat(), 'cat': g['cat'] if g['cat'] in CATS else 'arcade', 'tags': [],
           'embed': g['embed'], 'w': g['w'], 'h': g['h'], 'icon': files['icon'], 'cover': files.get('cover', ''),
           'name': r['name'], 'title': r['title'], 'desc': r['desc'], 'h1': r['h1'], 'body': body, 'faq': r['faq'], 'controls': r['controls'],
           'source': item['url'], 'shots': len(figs)}
    return rec


def main():
    force = '--force' in sys.argv
    key = os.environ.get('GEMINI_API_KEY')
    if not Q.exists():
        log('no queue'); return
    q = json.load(open(Q, encoding='utf-8'))
    st = q.setdefault('settings', {})
    items = q.setdefault('items', [])
    # a link sent with «انشرها كاملة دلوقتي» goes first, whatever the interval or pause
    item = next((x for x in items if x.get('now') and x.get('status') in (None, '', 'waiting')), None)
    if item:
        force = True
    if st.get('paused') and not force:
        log('paused'); return
    every = int(st.get('every_minutes') or 240)
    last = q.get('last_done')
    if last and not force and (NOW - datetime.datetime.fromisoformat(last)).total_seconds() < every * 60 - 90:
        log('not yet: next game after', every, 'minutes from', last); return
    item = item or next((x for x in items if x.get('status') in (None, '', 'waiting')), None)
    if not item:
        log('nothing waiting'); return
    if not key:
        item['status'], item['reason'] = 'failed', 'GEMINI_API_KEY is not set in GitHub (Settings > Secrets > Actions)'
    else:
        try:
            rec = make(item, st, key)
            slug = rec['slug']
            if rec['slug'] and item.get('redo'):
                (REPO / f'data/v3/drafts/{slug}.json').unlink(missing_ok=True)
            if st.get('mode') == 'approve' and not item.get('now'):
                (REPO / 'data/v3/drafts').mkdir(parents=True, exist_ok=True)
                json.dump(rec, open(REPO / f'data/v3/drafts/{slug}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
                item['status'] = 'ready'
            else:
                json.dump(rec, open(REPO / f'data/v3/games/{slug}.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
                item['status'] = 'published'
            item['slug'], item['shots'], item['reason'] = slug, rec['shots'], ''
            log('done:', item['status'], slug, 'screenshots kept:', rec['shots'])
        except Exception as e:
            busy = re.search(r'\b(429|500|503)\b|high demand|UNAVAILABLE', str(e))
            if busy and item.get('tries', 0) < 3:
                item['tries'] = item.get('tries', 0) + 1
                item['status'], item['reason'] = 'waiting', 'جيميناي كان مشغول، هيتجرّب تاني في الفحص الجاي'
                log('gemini busy, back in line:', e)
                json.dump(q, open(Q, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
                return
            item['status'], item['reason'] = 'failed', str(e)[:300]
            log('failed:', e)
    item['done_at'] = NOW.isoformat()
    item.pop('now', None); item.pop('redo', None)
    if item.get('status') in ('published', 'ready'):
        q['last_done'] = NOW.isoformat()   # a failed link does not hold up the next one
    json.dump(q, open(Q, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
