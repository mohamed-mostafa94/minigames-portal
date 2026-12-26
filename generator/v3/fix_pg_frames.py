"""Removes Playgama's share picture from our games (run by site-build before thumbs_added.py and build.py).

Playgama's share picture ("_og": a purple frame with "playgama / play free now" on it) sometimes ends up
as a game's logo or cover (picked on the admin page, or an old import). This finds every such picture
in data/v3/games/*.json (icon, cover, extra.icon sizes), takes the clean cover art of the same game from
its Playgama page (or, if that can't be read, the game's own clean card picture), and saves new pictures
under NEW file names (a changed picture always gets a new address), then points the game at them.
The old framed files are removed. Nothing else in the game's file changes.

    python3 generator/v3/fix_pg_frames.py          # fix
    python3 generator/v3/fix_pg_frames.py --check  # only list what is framed
"""
import hashlib, io, json, pathlib, re, subprocess, sys, urllib.request
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent
REPO = HERE.parent.parent
UA = {'User-Agent': 'Mozilla/5.0 (boxgames-build)', 'Accept-Language': 'en'}
PV = r'https://static\.playgama\.com/p-img/pg/preview/([a-f0-9]+)(?![a-f0-9])'


def _purple(im, box):
    px = _px(im.crop(box).resize((60, 4)))
    # Playgama's own frame colour, about (63, 25, 113); plain purple and blue backgrounds of real game pictures differ
    return sum(1 for r, g, b in px if abs(r - 63) < 16 and abs(g - 25) < 14 and abs(b - 113) < 18) / len(px)


def _dark_purple(c):
    r, g, b = c
    return b > r > g and b - g >= 30 and r - g >= 12 and b < 170


def _share(im, box, test):
    px = _px(im.crop(box).resize((80, 6)))
    return sum(1 for c in px if test(c)) / len(px)


def _badge(im):
    """Playgama's name badge in the bottom right corner: a white 'playgama' box over purple 'play free now'"""
    w, h = im.size
    px = _px(im.crop((int(w * .66), int(h * .62), int(w * .995), int(h * .88))).resize((60, 30)))
    light = sum(1 for c in px if min(c) > 195) / len(px)
    purple = sum(1 for c in px if _dark_purple(c) or (c[2] > c[0] > c[1] and c[2] - c[1] > 40)) / len(px)
    return light >= .18 and purple >= .25


def framed(im):
    """Playgama's purple frame along both the top and the bottom edge"""
    im = im.convert('RGB'); w, h = im.size; s = max(3, h // 30)
    if _purple(im, (0, 0, w, s)) > .8 and _purple(im, (0, h - s, w, h)) > .8:
        return True
    # 26 Dec 2026: a newer version of the same picture darkens the frame towards the corners (about 28, 6, 57),
    # so fewer than 80% of the edge matched the frame colour and cartoon-mahjong went live with "playgama" on its
    # cover, card and share picture. Dark purple along both edges plus Playgama's name badge in the corner.
    return _share(im, (0, 0, w, s), _dark_purple) >= .85 and _share(im, (0, h - s, w, h), _dark_purple) >= .85 and _badge(im)


def framed_file(p):
    f = REPO / p.lstrip('/')
    try:
        return f.is_file() and framed(Image.open(f))
    except Exception:
        return False


def _stats(px):
    n = len(px); m = [sum(c[i] for c in px) / n for i in range(3)]
    sd = sum((sum((c[i] - m[i]) ** 2 for c in px) / n) ** .5 for i in range(3)) / 3
    return m, sd


def _px(im):
    return list(im.get_flattened_data() if hasattr(im, 'get_flattened_data') else im.getdata())


def boxed(im, logo=None):
    """a picture that is only the logo (or a small picture) on plain bars, which Playgama gives some games
    in place of a wide picture: plain, same-colour bars at the left and right, and either the logo itself in
    the middle or plain colour all round"""
    im = im.convert('RGB').resize((96, 72)); w, h = im.size; b = 8
    (ml, sl), (mr, sr) = _stats(_px(im.crop((0, 0, b, h)))), _stats(_px(im.crop((w - b, 0, w, h))))
    if not (sl < 12 and sr < 12 and sum(abs(ml[i] - mr[i]) for i in range(3)) / 3 < 20):
        return False
    (mt, st), (mb, sb) = _stats(_px(im.crop((0, 0, w, 6)))), _stats(_px(im.crop((0, h - 6, w, h))))
    if st < 6 and sb < 6:
        return True   # plain colour all round
    if logo is None:
        return False
    # the middle of the picture is the logo itself
    lg = logo.convert('RGB'); L0 = min(lg.size)
    best = 999
    for fr in (1.0, .9, .85, .8):          # the logo may sit a little inside the bars
        s_ = int(h * fr); inner = _px(im.crop(((w - s_) // 2, (h - s_) // 2, (w + s_) // 2, (h + s_) // 2)).resize((24, 24)))
        for lf in (1.0, .95, .9):
            L = int(L0 * lf); l2 = _px(lg.crop(((lg.width - L) // 2, (lg.height - L) // 2, (lg.width + L) // 2, (lg.height + L) // 2)).resize((24, 24)))
            best = min(best, sum(abs(x - y) for p_, q_ in zip(inner, l2) for x, y in zip(p_, q_)) / (24 * 24 * 3))
    return best < 25


def boxed_file(p, logo=None):
    f = REPO / p.lstrip('/')
    try:
        lg = Image.open(REPO / logo.lstrip('/')) if logo and (REPO / logo.lstrip('/')).is_file() else None
        return f.is_file() and boxed(Image.open(f), lg)
    except Exception:
        return False


def get(url):
    with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
        return r.read()


def clean_from_playgama(slug):
    page = get('https://playgama.com/game/' + slug).decode('utf-8', 'replace')
    m = (re.search(rf'https://static\.playgama\.com/p-img/pg/{slug}/big_?-?preview/[a-f0-9]+', page))
    if m:
        url = m.group(0)
    else:
        art = next((t for t in re.findall(r'<img\b[^>]*>', page, re.I) if 'cover art' in t.lower() and re.search(PV, t)), '')
        pv = re.search(PV, art) or re.search(PV, page)
        if not pv:
            return None, None
        url = 'https://static.playgama.com/p-img/pg/preview/' + pv.group(1)   # the clean picture, never "_og"
    im = Image.open(io.BytesIO(get(url + '?width=1280'))).convert('RGB')
    return (None, None) if framed(im) else (im, url)


def clean_local(slug):
    for p in (f'assets/thumbs/v4/{slug}.webp', f'assets/thumbs/v3/{slug}.webp'):
        f = REPO / p
        if f.is_file():
            im = Image.open(f).convert('RGB')
            if not framed(im):
                return im, p
    return None, None


def square(im, size):
    s = min(im.size)
    return im.crop(((im.width - s) // 2, (im.height - s) // 2, (im.width + s) // 2, (im.height + s) // 2)).resize((size, size), Image.LANCZOS)


def save(im, rel):
    f = REPO / rel; f.parent.mkdir(parents=True, exist_ok=True)
    im.save(f, 'WEBP', quality=86, method=5)
    return '/' + rel


def git(*a):
    if (REPO / '.git').exists():
        subprocess.run(['git', '-C', str(REPO), *a], capture_output=True)


def main(check=False):
    fixed = 0
    for jf in sorted((REPO / 'data/v3/games').glob('*.json')):
        txt = jf.read_text(encoding='utf-8'); d = json.loads(txt); slug = d.get('slug') or jf.stem
        spots = []   # (getter, setter, path, kind, size)
        if isinstance(d.get('icon'), str) and framed_file(d['icon']):
            spots.append(('icon', None, d['icon'], 'icon', 512))
        if isinstance(d.get('cover'), str) and framed_file(d['cover']):
            spots.append(('cover', None, d['cover'], 'cover', 0))
        ic = (d.get('extra') or {}).get('icon')
        if isinstance(ic, dict):
            for k, v in ic.items():
                if isinstance(v, str) and framed_file(v):
                    spots.append(('extra', k, v, 'icon', int(k) if str(k).isdigit() else 240))
        if not spots:
            continue
        print('framed:', slug, [s[2] for s in spots])
        if check:
            continue
        pg = re.search(r'playgama\.com/(?:[a-z]{2}/)?(?:export/)?game/([a-z0-9-]+)', d.get('embed') or '')
        im, src = None, None
        for s in dict.fromkeys([pg.group(1) if pg else None, slug]):
            if not s:
                continue
            try:
                im, src = clean_from_playgama(s)
            except Exception as e:
                print('  playgama page not read:', s, str(e)[:120])
            if im:
                break
        if im is None:
            im, src = clean_local(slug)
        if im is None and all(s_[3] == 'cover' for s_ in spots) and isinstance(d.get('icon'), str) and not framed_file(d['icon']):
            # 26 Dec 2026: no clean wide picture anywhere, but the logo is clean: it stands in for the cover (the card
            # then shows the logo, as for a game with no cover) rather than leaving Playgama's name on the site
            try:
                im, src = Image.open(REPO / d['icon'].lstrip('/')).convert('RGB'), d['icon']
                print('  no clean cover found: the clean logo stands in for it')
            except Exception:
                im = None
        if im is None:
            print('  no clean picture found for', slug, '- left as is'); continue
        h = hashlib.md5(src.encode()).hexdigest()[:8]
        old = []
        for where, key, path, kind, size in spots:
            if kind == 'cover':
                c = im if im.width <= 1280 else im.resize((1280, round(im.height * 1280 / im.width)), Image.LANCZOS)
                new = save(c, f'assets/content/{slug}/cover-pg{h}.webp')
            else:
                new = save(square(im, size), f'assets/icons/added/{slug}-pg{h}' + ('' if where == 'icon' else f'-{size}') + '.webp')
            if where == 'extra':
                d['extra']['icon'][key] = new
            else:
                d[where] = new
            git('add', new.lstrip('/')); old.append(path)
            print('  ', path, '->', new)
        ind = re.match(r'\{\n( +)', txt); ind = len(ind.group(1)) if ind else 1
        jf.write_text(json.dumps(d, ensure_ascii=False, indent=ind) + ('\n' if txt.endswith('\n') else ''), encoding='utf-8')
        still = json.dumps(d)
        for p in set(old):
            if p not in still and not any(p in f.read_text(encoding='utf-8') for f in (REPO / 'data/v3').rglob('*.json')):
                git('rm', '-q', '--cached', '--ignore-unmatch', p.lstrip('/')); (REPO / p.lstrip('/')).unlink(missing_ok=True)
        fixed += 1
    print('games with Playgama\'s frame fixed:', fixed)


if __name__ == '__main__':
    main(check='--check' in sys.argv)
