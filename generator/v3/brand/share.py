"""Box Games share picture (23 Dec 2026): the 1200x630 picture Facebook, WhatsApp, X and Telegram show
when someone shares a game page. The game's own clean picture with the Box Games logo in big letters,
the game's name, and the orange line along the bottom.

    make(src_path, out_path, name)  - one picture, 1200x630 jpg
A big landscape picture fills the whole card; a small or square one (a logo) sits sharp on the right,
on a blurred copy of itself. Used by build.py (og_cards)."""
import pathlib
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

HERE = pathlib.Path(__file__).resolve().parent
W, H = 1200, 630
ORANGE = (255, 122, 69)
INK = (11, 14, 30)
_F = {}
_C = {}


def _font(n):
    if n not in _F:
        _F[n] = ImageFont.truetype(str(HERE / 'Poppins-Bold.ttf'), n)
    return _F[n]


def _fill(im, w, h):
    k = max(w / im.width, h / im.height)
    im = im.resize((max(w, round(im.width * k)), max(h, round(im.height * k))), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def _vivid(im):
    im = ImageEnhance.Color(im).enhance(1.35)
    im = ImageEnhance.Contrast(im).enhance(1.08)
    return ImageEnhance.Sharpness(im).enhance(1.2)


def _shades():
    if 'sh' not in _C:
        sh = Image.new('RGBA', (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(sh)
        for y in range(H):   # top strip for the logo, stronger shade at the bottom for the name
            a = max(150 * (1 - y / 190) ** 1.5 if y < 190 else 0, 225 * ((y - H * .42) / (H * .58)) ** 1.4 if y > H * .42 else 0)
            d.line([(0, y), (W, y)], fill=INK + (int(a),))
        _C['sh'] = sh
        _C['mark'] = Image.open(HERE / 'mark-256.png').convert('RGBA').resize((96, 96), Image.LANCZOS)
    return _C['sh'], _C['mark']


def _wrap(d, name, f, maxw):
    lines, cur = [], ''
    for w in name.split():
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=f) <= maxw or not cur:
            cur = t
        else:
            lines.append(cur); cur = w
    return lines + [cur]


def _name_font(d, name, maxw):
    for n in (78, 70, 62, 56, 50):
        if d.textlength(name, font=_font(n)) <= maxw:
            return _font(n), [name]
    for n in (54, 48, 42):   # two lines, then three, before anything is cut
        for most in (2, 3):
            ls = _wrap(d, name, _font(n), maxw)
            if len(ls) <= most and all(d.textlength(x, font=_font(n)) <= maxw for x in ls):
                return _font(n), ls
    f = _font(40); ls = _wrap(d, name, f, maxw)
    if len(ls) > 3:
        ls = ls[:2] + [' '.join(ls[2:])]
        while d.textlength(ls[2] + '…', font=f) > maxw and len(ls[2]) > 3:
            ls[2] = ls[2][:-1]
        ls[2] = ls[2].rstrip() + '…'
    return f, ls


def make(src, out, name):
    sh, mark = _shades()
    im = Image.open(src).convert('RGB'); maxw = W - 2 * 48
    if im.width >= 800 and im.width / im.height >= 1.25:
        card = _vivid(_fill(im, W, H)).convert('RGBA')
    else:   # a logo or a small picture: sharp on the right, on a blurred, darker copy of itself
        bg = _fill(im, W // 4, H // 4).filter(ImageFilter.GaussianBlur(6)).resize((W, H), Image.LANCZOS)
        card = ImageEnhance.Brightness(_vivid(bg)).enhance(.55).convert('RGBA')
        side = 430 if im.width / im.height < 1.25 else 0
        fg = _fill(im, side, side) if side else _fill(im, 576, 432)
        fg = _vivid(fg).convert('RGBA'); fw, fh = fg.size
        m = Image.new('L', fg.size, 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, fw - 1, fh - 1), 36, fill=255)
        x, y = W - fw - 70, (H - fh) // 2 - 10
        shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0)); ImageDraw.Draw(shadow).rounded_rectangle((x + 6, y + 14, x + fw + 6, y + fh + 14), 36, fill=(0, 0, 0, 150))
        card.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(16)))
        card.paste(fg, (x, y), m)
        maxw = x - 48 - 28   # the name stays left of the picture
    card.alpha_composite(sh)
    d = ImageDraw.Draw(card)
    # the Box Games logo, big: the mark and BOX GAMES on a dark pill, top left
    f = _font(54); tb = d.textlength('BOX ', font=f); tw = tb + d.textlength('GAMES', font=f)
    px, py, ph = 36, 30, 120
    d.rounded_rectangle((px, py, px + 12 + 96 + 22 + tw + 34, py + ph), ph // 2, fill=INK + (215,))
    card.alpha_composite(mark, (px + 14, py + 12))
    d.text((px + 130, py + ph // 2 + 2), 'BOX ', font=f, fill=(255, 255, 255), anchor='lm')
    d.text((px + 130 + tb, py + ph // 2 + 2), 'GAMES', font=f, fill=ORANGE, anchor='lm')
    # the game's name and the site, bottom left
    nf, lines = _name_font(d, name, maxw)
    lh = int(nf.size * 1.12); y = H - 22 - 54 - lh * len(lines)
    for i, t in enumerate(lines):
        d.text((48 + 3, y + i * lh + 4), t, font=nf, fill=(0, 0, 0, 170), anchor='la')
        d.text((48, y + i * lh), t, font=nf, fill=(255, 255, 255), anchor='la')
    d.text((50, H - 22 - 14), 'boxgames.online', font=_font(30), fill=ORANGE, anchor='ls')
    d.rectangle((0, H - 14, W, H), fill=ORANGE)
    pathlib.Path(out).parent.mkdir(parents=True, exist_ok=True)
    card.convert('RGB').save(out, 'JPEG', quality=84, optimize=False, progressive=True)
