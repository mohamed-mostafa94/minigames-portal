"""Card pictures for logos picked on the admin page (run by the repo's build before build.py).

A game added on the admin page, or an old game whose logo was changed there, gets three pictures
named after a short hash of the logo's path, so a changed logo always gets new file names:
    assets/thumbs/a/<slug>-<hash>.webp       480x360 card, in the style of the home page cards
    assets/thumbs/a/<slug>-<hash>-i.webp     256x256 logo (player, search, installed app)
    assets/thumbs/a/<slug>-<hash>-512.webp   512x512 logo (installed app)
The card: the game's own cover when the admin page gave one (full picture, cropped to 4:3); otherwise
the logo whole on the left, on a blurred copy of itself, with the game's name on the right.

    python3 generator/v3/thumbs_added.py
"""
import hashlib, importlib.util, json, pathlib
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance

HERE = pathlib.Path(__file__).resolve().parent
_spec = importlib.util.spec_from_file_location('fix_pg_frames', HERE / 'fix_pg_frames.py')
_pg = importlib.util.module_from_spec(_spec); _spec.loader.exec_module(_pg)
REPO = HERE.parent.parent
OUT = REPO / 'assets/thumbs/a'
W, H = 480, 360
FONTS = ['/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', '/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf']


def font(size):
    for f in FONTS:
        try:
            return ImageFont.truetype(f, size)
        except OSError:
            pass
    return ImageFont.load_default()


def load(p):
    f = REPO / p.lstrip('/')
    return Image.open(f).convert('RGBA') if f.exists() else None


def cover_fill(im, w, h):
    s = max(w / im.width, h / im.height)
    im = im.resize((max(w, round(im.width * s)), max(h, round(im.height * s))), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def trim(im):
    """drops a plain frame or empty edge around a logo"""
    bg = Image.new('RGBA', im.size, im.getpixel((0, 0)))
    from PIL import ImageChops
    box = ImageChops.difference(im, bg).convert('L').point(lambda v: 255 if v > 24 else 0).getbbox()
    if box and (box[2] - box[0]) > im.width * 0.6 and (box[3] - box[1]) > im.height * 0.6:
        im = im.crop(box)
    side = min(im.size)
    x, y = (im.width - side) // 2, (im.height - side) // 2
    return im.crop((x, y, x + side, y + side))


def wrap(draw, text, f, width):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if draw.textlength(t, font=f) <= width or not cur:
            cur = t
        else:
            lines.append(cur); cur = w
    if cur:
        lines.append(cur)
    return lines


def card_from_logo(logo, name):
    base = cover_fill(logo, W, H).filter(ImageFilter.GaussianBlur(22))
    base = ImageEnhance.Brightness(base.convert('RGB')).enhance(0.62).convert('RGBA')
    art = logo.resize((H, H), Image.LANCZOS)
    fade = Image.new('L', (H, H), 255)
    d = ImageDraw.Draw(fade)
    for i in range(60):   # the logo's right edge melts into the blurred side
        d.line([(H - 60 + i, 0), (H - 60 + i, H)], fill=int(255 * (1 - i / 60)))
    base.paste(art, (0, 0), fade)
    d = ImageDraw.Draw(base)
    x0, wid = 288, W - 288 - 10   # the name sits over the faded edge of the logo and the blurred side
    text = name.upper()
    for size in (34, 30, 26, 22, 19, 16):
        f = font(size)
        lines = wrap(d, text, f, wid)
        if len(lines) <= 4 and all(d.textlength(x, font=f) <= wid for x in lines):
            break
    lh = int(size * 1.15)
    y = (H - lh * len(lines)) // 2
    for line in lines:
        tw = d.textlength(line, font=f)
        d.text((x0 + (wid - tw) / 2, y), line, font=f, fill=(255, 255, 255), stroke_width=3, stroke_fill=(10, 14, 24))
        y += lh
    return base.convert('RGB')


def records():
    for f in sorted((REPO / 'data/v3/games').glob('*.json')):
        g = json.load(open(f, encoding='utf-8'))
        if g.get('added') and g.get('icon'):
            yield g['slug'], (g.get('name') or {}).get('en') or g['slug'], g['icon'], g.get('cover') or ''
    for f in sorted((REPO / 'data/v3/edits').glob('*.json')) if (REPO / 'data/v3/edits').is_dir() else []:
        g = json.load(open(f, encoding='utf-8'))
        if g.get('icon_set') and g.get('icon'):
            yield f.stem, (g.get('name') or {}).get('en') or f.stem.replace('-', ' ').title(), g['icon'], g.get('cover') or ''


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    made = 0
    for slug, name, icon, cover in records():
        # a cover that is only the logo on plain bars makes a picture inside a frame: the logo itself is used instead
        if cover and _pg.boxed_file(cover, icon):
            cover = ''
            h = hashlib.md5((icon + '|nobox').encode()).hexdigest()[:8]
        else:
            # 26 Dec 2026: a cover put in by fix_pg_frames.py (cover-pg...) is part of the name, or the card made from
            # Playgama's framed cover stayed under the same name and was never made again (cartoon-mahjong)
            h = hashlib.md5((icon + ('|' + cover if '/cover-pg' in cover else '')).encode()).hexdigest()[:8]
        stem = OUT / f'{slug}-{h}'
        if (OUT / f'{slug}-{h}.webp').exists():
            continue
        logo = load(icon)
        if logo is None:
            print('no logo file for', slug, icon); continue
        logo = trim(logo)
        cv = load(cover) if cover else None
        # the home page's card style: the picture fills the whole card (the cover when there is one, else the logo cropped to 4:3)
        card = cover_fill(cv if cv is not None and cv.width > cv.height else logo, W, H).convert('RGB')
        card.save(f'{stem}.webp', 'WEBP', quality=80, method=5)
        logo.resize((256, 256), Image.LANCZOS).save(f'{stem}-i.webp', 'WEBP', quality=85, method=5)
        logo.resize((512, 512), Image.LANCZOS).save(f'{stem}-512.webp', 'WEBP', quality=85, method=5)
        made += 1
    print('admin-page card pictures made:', made)


if __name__ == '__main__':
    main()
