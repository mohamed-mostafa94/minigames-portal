#!/usr/bin/env python3
"""1200x630 share cards: the game's own logo, large, on a blurred copy of itself.

The source is the game's logo (the picture the site already shows on its card and in its
logo), never a screenshot: a screenshot carries the publisher's badge, and a card that
shares another platform's name is not ours to share. The logo sits whole in the frame and
the name and the site's name sit in a strip at the bottom, where a 500px preview reads them.

    python3 tools/gen/make_og_cards_text.py <slug> [<slug> ...]
"""
import json, pathlib, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

ROOT = pathlib.Path(__file__).resolve().parents[2]
W, H = 1200, 630
STRIP = 118
ART_BOX = (W - 140, H - STRIP - 24)
ART_Y = 12
ACCENT = (255, 138, 61)
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'

def source(slug):
    for name in (f'{slug}-512.webp', f'{slug}-i.webp', f'{slug}.webp'):
        p = ROOT / 'assets/thumbs/v3' / name
        if p.exists():
            return p
    return None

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

def card(src_path, out_path, name, site='BOX GAMES'):
    logo = Image.open(src_path).convert('RGBA')
    flat = Image.new('RGB', logo.size, (18, 26, 36)); flat.paste(logo, mask=logo.getchannel('A'))
    bg = cover(flat, W, H).filter(ImageFilter.GaussianBlur(36))
    bg = ImageEnhance.Brightness(bg).enhance(0.40)
    bg = ImageEnhance.Color(bg).enhance(0.9)
    im = bg.convert('RGBA')
    bw, bh = ART_BOX
    s = min(bw / logo.width, bh / logo.height)
    tw, th = max(1, int(logo.width * s)), max(1, int(logo.height * s))
    tile = logo.resize((tw, th), Image.LANCZOS)
    x, y = (W - tw) // 2, ART_Y + (bh - th) // 2
    sh = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    sh.paste(Image.new('RGBA', (tw, th), (0, 0, 0, 170)), (x, y + 10))
    im = Image.alpha_composite(im, sh.filter(ImageFilter.GaussianBlur(22)))
    im.paste(tile, (x, y), tile)
    d = ImageDraw.Draw(im)
    ny = ART_Y + bh + 10
    f_name = fit(d, name, 48, W - 100)
    d.text((W // 2 + 2, ny + 2), name, font=f_name, fill=(0, 0, 0, 180), anchor='ma')
    d.text((W // 2, ny), name, font=f_name, fill=(255, 255, 255), anchor='ma')
    f_site = ImageFont.truetype(FONT, 27)
    d.text((W // 2, ny + f_name.size + 12), site, font=f_site, fill=ACCENT, anchor='ma')
    im.convert('RGB').save(out_path, 'JPEG', quality=88, optimize=True, progressive=True)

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
        src = source(slug)
        if not src: print('no logo', slug); continue
        card(str(src), str(out / f'{slug}.jpg'), name_for(slug))
        print('card', slug, '<-', src.name)
