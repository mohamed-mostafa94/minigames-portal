#!/usr/bin/env python3
"""1200x630 share cards with the game's name and the site's name written on them.

Same card as make_og_cards.py (the whole tile on the site's dark background, nothing cropped)
plus the two lines a share needs: the game, and where it is. Run:
    python3 tools/gen/make_og_cards_text.py <slug> [<slug> ...]
"""
import glob, json, pathlib, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parents[2]
W, H = 1200, 630
TOP, BOT = (26, 45, 58), (11, 17, 26)
ACCENT = (255, 138, 61)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
ART_BOX = (1000, 400)
ART_Y = 26

def background():
    im = Image.new('RGB', (W, H)); d = im.load()
    for y in range(H):
        t = y / (H - 1)
        c = tuple(round(TOP[i] + (BOT[i] - TOP[i]) * t) for i in range(3))
        for x in range(W): d[x, y] = c
    return im

def fit(draw, text, size, max_w):
    while size > 18:
        f = ImageFont.truetype(FONT, size)
        if draw.textlength(text, font=f) <= max_w: return f
        size -= 2
    return ImageFont.truetype(FONT, 18)

def card(tile_path, out_path, name, site='BOX GAMES'):
    tile = Image.open(tile_path).convert('RGBA')
    bw, bh = ART_BOX
    s = min(1.0, bw / tile.width, bh / tile.height)
    tw, th = max(1, int(tile.width * s)), max(1, int(tile.height * s))
    tile = tile.resize((tw, th), Image.LANCZOS)
    im = background().convert('RGBA')
    x, y = (W - tw) // 2, ART_Y + (bh - th) // 2
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sh.paste(Image.new('RGBA', (tw, th), (0, 0, 0, 150)), (x, y + 10))
    im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(18)))
    im.paste(tile, (x, y), tile)
    d = ImageDraw.Draw(im)
    f_name = fit(d, name, 46, W - 120)
    ny = ART_Y + bh + 34
    d.text((W // 2, ny), name, font=f_name, fill=(255, 255, 255), anchor='ma')
    f_site = ImageFont.truetype(FONT, 26)
    d.text((W // 2, ny + 62), site, font=f_site, fill=ACCENT, anchor='ma')
    im.convert('RGB').save(out_path, 'JPEG', quality=86, optimize=True, progressive=True)

def tile_for(slug):
    shots = sorted(glob.glob(str(ROOT / f'assets/shots/{slug}-1-v*.webp'))) or sorted(glob.glob(str(ROOT / f'assets/shots/{slug}*.webp')))
    if shots: return shots[-1]
    t = ROOT / f'assets/thumbs/v3/{slug}.webp'
    return str(t) if t.exists() else None

def name_for(slug):
    p = ROOT / f'data/v3/games/{slug}.json'
    if p.exists():
        d = json.load(open(p, encoding='utf-8'))
        for k in ('name', 'en', 'ar', 'fr'):
            v = d.get(k)
            if isinstance(v, str) and v: return v
            if isinstance(v, dict) and v.get('name'): return v['name']
    return slug.replace('-', ' ').title()

if __name__ == '__main__':
    out = ROOT / 'assets/og'
    for slug in sys.argv[1:]:
        t = tile_for(slug)
        if not t: print('no tile', slug); continue
        card(t, str(out / f'{slug}.jpg'), name_for(slug))
        print('card', slug, '<-', t.split('/')[-1])
