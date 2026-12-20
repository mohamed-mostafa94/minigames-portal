#!/usr/bin/env python3
"""1200x630 share cards: the game's art large, on a blurred copy of itself, with its name.

The background is the game's own art, blown up and blurred, so the card never looks empty;
the art itself sits whole in the frame (nothing cropped), and the name and the site's name
sit in a strip at the bottom where a 500px preview still reads them.

    python3 tools/gen/make_og_cards_text.py <slug> [<slug> ...]
"""
import glob, json, pathlib, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

ROOT = pathlib.Path(__file__).resolve().parents[2]
W, H = 1200, 630
STRIP = 118
ART_BOX = (W - 120, H - STRIP - 26)
ART_Y = 14
ACCENT = (255, 138, 61)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'

def cover(im, w, h):
    s = max(w / im.width, h / im.height)
    im = im.resize((max(1, int(im.width * s)), max(1, int(im.height * s))), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))

def fit(draw, text, size, max_w):
    while size > 20:
        f = ImageFont.truetype(FONT, size)
        if draw.textlength(text, font=f) <= max_w: return f
        size -= 2
    return ImageFont.truetype(FONT, 20)

def card(tile_path, out_path, name, site='BOX GAMES'):
    art = Image.open(tile_path).convert('RGB')
    bg = cover(art, W, H).filter(ImageFilter.GaussianBlur(34))
    bg = ImageEnhance.Brightness(bg).enhance(0.42)
    bg = ImageEnhance.Color(bg).enhance(0.85)
    im = bg.convert('RGBA')
    bw, bh = ART_BOX
    s = min(bw / art.width, bh / art.height, 1.0)
    tw, th = max(1, int(art.width * s)), max(1, int(art.height * s))
    tile = art.resize((tw, th), Image.LANCZOS).convert('RGBA')
    x, y = (W - tw) // 2, ART_Y + (bh - th) // 2
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sh.paste(Image.new('RGBA', (tw, th), (0, 0, 0, 160)), (x, y + 8))
    im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(20)))
    im.paste(tile, (x, y), tile)
    d = ImageDraw.Draw(im)
    ny = ART_Y + bh + 8
    f_name = fit(d, name, 48, W - 100)
    d.text((W // 2 + 2, ny + 2), name, font=f_name, fill=(0, 0, 0, 170), anchor='ma')
    d.text((W // 2, ny), name, font=f_name, fill=(255, 255, 255), anchor='ma')
    f_site = ImageFont.truetype(FONT, 27)
    d.text((W // 2, ny + f_name.size + 12), site, font=f_site, fill=ACCENT, anchor='ma')
    im.convert('RGB').save(out_path, 'JPEG', quality=88, optimize=True, progressive=True)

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
