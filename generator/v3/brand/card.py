"""Box Games card style A (chosen 22 Dec 2026): the game's own card picture with the site's colours -
a little more contrast and colour, a warm orange light from the right, a dark shade at the bottom,
the orange line along the bottom edge and a small BOX GAMES badge in the bottom-left corner.

    make(src_path, out_path)  - one card, 480x360 webp
Used by build.py, which makes a branded card the first time it meets a card picture it has not branded yet."""
import pathlib
from PIL import Image, ImageDraw, ImageEnhance, ImageFont

HERE = pathlib.Path(__file__).resolve().parent
W, H = 480, 360
ORANGE = (255, 122, 69)
_F = {}


def _font(n):
    if n not in _F:
        _F[n] = ImageFont.truetype(str(HERE / 'Poppins-Bold.ttf'), n)
    return _F[n]


_MARK = None
_SHADE = None


def _assets():
    global _MARK, _SHADE
    if _MARK is None:
        _MARK = Image.open(HERE / 'mark-26.png').convert('RGBA').resize((26, 26), Image.LANCZOS)
        _SHADE = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(_SHADE)
        for y in range(H // 2, H):
            d.line([(0, y), (W, y)], fill=(11, 14, 30, int(110 * ((y - H // 2) / (H // 2)) ** 1.6)))
    return _MARK, _SHADE


def make(src, out):
    mark, shade = _assets()
    im = Image.open(src).convert('RGB')
    if im.size != (W, H):   # fill the card, cropping the long side
        k = max(W / im.width, H / im.height)
        im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
        x, y = (im.width - W) // 2, (im.height - H) // 2
        im = im.crop((x, y, x + W, y + H))
    # 22 Dec 2026 (Mohamed): brighter, more vivid colours for the cards made from now on
    im = ImageEnhance.Color(im).enhance(1.5)
    im = ImageEnhance.Contrast(im).enhance(1.12)
    im = ImageEnhance.Brightness(im).enhance(1.06)
    im = ImageEnhance.Sharpness(im).enhance(1.3)
    warm = Image.blend(im, Image.new('RGB', (W, H), ORANGE), 0.10)
    grad = Image.linear_gradient('L').rotate(90).resize((W, H)).point(lambda v: int(v * 0.6))
    im = Image.composite(warm, im, grad).convert('RGBA')
    im.alpha_composite(shade)
    d = ImageDraw.Draw(im)
    d.rectangle((0, H - 7, W, H), fill=ORANGE)
    f = _font(16)
    tw = d.textlength('BOX ', font=f) + d.textlength('GAMES', font=f)
    bw, bh, x, y = int(36 + tw + 14), 36, 12, H - 36 - 18
    d.rounded_rectangle((x, y, x + bw, y + bh), 18, fill=(11, 14, 18, 220))
    im.alpha_composite(mark, (x + 7, y + 5))
    d.text((x + 38, y + bh // 2), 'BOX ', font=f, fill=(255, 255, 255), anchor='lm')
    d.text((x + 38 + d.textlength('BOX ', font=f), y + bh // 2), 'GAMES', font=f, fill=ORANGE, anchor='lm')
    pathlib.Path(out).parent.mkdir(parents=True, exist_ok=True)
    im.convert('RGB').save(out, 'WEBP', quality=84, method=4)
