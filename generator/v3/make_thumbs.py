"""Landscape card pictures (480x360) from each game's own logo: the logo, frame removed, on a blur of itself.
   python3 make_thumbs.py <repo> <bx-index-en.json>"""
import json, sys
from PIL import Image, ImageFilter, ImageDraw, ImageEnhance
repo, idxf = sys.argv[1], sys.argv[2]
idx = json.load(open(idxf))

def close(a, b, t=34):
    return all(abs(x - y) <= t for x, y in zip(a, b))

def trim(im):
    im = im.convert('RGBA')
    bb = im.getchannel('A').point(lambda v: 255 if v > 200 else 0).getbbox()
    if bb: im = im.crop(bb)
    rgb = Image.new('RGB', im.size, (0, 0, 0)); rgb.paste(im, mask=im.getchannel('A'))
    w, h = rgb.size; px = rgb.load()
    # a frame: the same colour along the middle of all four edges; walk inwards while it lasts
    c = px[2, h // 2]
    if all(close(px[x, y], c) for x, y in ((w - 3, h // 2), (w // 2, 2), (w // 2, h - 3))):
        def band(get, n):
            k = 0
            while k < n // 6 and all(close(get(k, j), c) for j in range(n // 4, 3 * n // 4, max(1, n // 40))):
                k += 1
            return k
        l = band(lambda k, j: px[k, j], w); r = band(lambda k, j: px[w - 1 - k, j], w)
        t = band(lambda k, j: px[j, k], h); b = band(lambda k, j: px[j, h - 1 - k], h)
        m = max(l, r, t, b) + max(2, w // 60)   # a little more, for the anti-aliased inner edge
        if m < w // 5:
            rgb = rgb.crop((m, m, w - m, h - m))
    w, h = rgb.size; s = min(w, h)
    return rgb.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s))

def rounded(size, r):
    m = Image.new('L', size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, size[0] - 1, size[1] - 1], r, fill=255); return m

W, H, S = 480, 360, 312
import os
os.makedirs(f'{repo}/assets/thumbs/v3', exist_ok=True)
for slug, name, icon, cat, *_ in idx:
    try:
        art = trim(Image.open(f'{repo}/{icon.lstrip("/")}'))
    except Exception as e:
        print('skip', slug, e); continue
    bg = art.resize((W, W)).crop((0, (W - H) // 2, W, (W - H) // 2 + H)).filter(ImageFilter.GaussianBlur(28))
    bg = ImageEnhance.Brightness(bg).enhance(0.55).convert('RGBA')
    sh = Image.new('RGBA', (S + 40, S + 40), (0, 0, 0, 0))
    ImageDraw.Draw(sh).rounded_rectangle([20, 26, S + 20, S + 26], 54, fill=(0, 0, 0, 140))
    bg.alpha_composite(sh.filter(ImageFilter.GaussianBlur(10)), ((W - S) // 2 - 20, (H - S) // 2 - 20))
    fg = art.resize((S, S), Image.LANCZOS)
    bg.paste(fg, ((W - S) // 2, (H - S) // 2), rounded((S, S), 54))
    bg.convert('RGB').save(f'{repo}/assets/thumbs/v3/{slug}.webp', 'WEBP', quality=72, method=5)
    # the logo alone, frame removed, square: for the player and the small places
    ic = art.resize((256, 256), Image.LANCZOS).convert('RGBA'); ic.putalpha(rounded((256, 256), 46))
    ic.save(f'{repo}/assets/thumbs/v3/{slug}-i.webp', 'WEBP', quality=80, method=5)
    # 512 for the installed app's icon
    big = art.resize((512, 512), Image.LANCZOS).convert('RGBA'); big.putalpha(rounded((512, 512), 92))
    big.save(f'{repo}/assets/thumbs/v3/{slug}-512.webp', 'WEBP', quality=72, method=5)
