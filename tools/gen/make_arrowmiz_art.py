#!/usr/bin/env python3
"""make_arrowmiz_art.py - our own art for Arrow Maze 2026, drawn in code.

19 Dec 2026: the Arrow Maze icon and share card were a 3D clownfish - a studio character we do not
own - standing beside a neon arrow maze. The maze is the game; the fish was borrowed. This draws the
maze itself, in the site's own two neon colours on deep water blue, and nothing else. No character,
no borrowed face, nothing to license.

Output (all from one drawing, so they can never drift apart):
  assets/icons/arrowmiz-480.v16.webp
  assets/icons/arrowmiz-240.v16.webp
  assets/icons/arrowmiz-120.v16.webp
  assets/og/arrowmiz-open-path-share-<sha1[:12]>.jpg   (1200x630)

The share card's name carries a hash of its own bytes, which is how the other share cards are named,
so a changed card is a new URL instead of a cached old one.
"""
import hashlib
import math
import pathlib
import subprocess

from PIL import Image, ImageDraw, ImageFilter, ImageFont

TEAL = (53, 224, 208)
VIOLET = (139, 92, 246)
DEEP_TOP = (10, 42, 92)
DEEP_BOT = (4, 16, 40)
OUT = pathlib.Path("assets")
S = 960                      # draw big, shrink down: clean edges at every icon size


def bg(w, h):
    img = Image.new("RGB", (w, h), DEEP_BOT)
    d = ImageDraw.Draw(img)
    for y in range(h):
        t = y / max(1, h - 1)
        d.line([(0, y), (w, y)], fill=tuple(int(DEEP_TOP[i] + (DEEP_BOT[i] - DEEP_TOP[i]) * t) for i in range(3)))
    # a soft pool of light from the top, so the flat blue reads as water not as a paint chip
    glow = Image.new("L", (w, h), 0)
    ImageDraw.Draw(glow).ellipse([w * 0.1, -h * 0.45, w * 0.9, h * 0.55], fill=70)
    glow = glow.filter(ImageFilter.GaussianBlur(w // 12))
    img = Image.composite(Image.new("RGB", (w, h), (30, 96, 150)), img, glow.point(lambda v: v))
    return img


def arrow(d, pts, width, colour):
    d.line(pts, fill=colour, width=width, joint="curve")
    for p in (pts[0], pts[-1]):
        d.ellipse([p[0] - width / 2, p[1] - width / 2, p[0] + width / 2, p[1] + width / 2], fill=colour)


def head(d, tip, angle, size, colour):
    a = math.radians(angle)
    left = (tip[0] - size * math.cos(a - 0.62), tip[1] - size * math.sin(a - 0.62))
    right = (tip[0] - size * math.cos(a + 0.62), tip[1] - size * math.sin(a + 0.62))
    d.polygon([tip, left, right], fill=colour)


def maze(size, inset=0.16):
    """Four arrows that leave the middle and turn outward: a maze read at a glance."""
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    w = int(size * 0.085)
    c = size / 2
    arm = size * (0.5 - inset)
    pairs = [((0, -1), (1, 0), TEAL), ((0, 1), (-1, 0), VIOLET),
             ((-1, 0), (0, -1), VIOLET), ((1, 0), (0, 1), TEAL)]
    for (dx, dy), (tx, ty), col in pairs:
        mid = (c + dx * arm * 0.55, c + dy * arm * 0.55)
        end = (mid[0] + tx * arm * 0.45, mid[1] + ty * arm * 0.45)
        arrow(d, [(c + dx * w * 0.9, c + dy * w * 0.9), mid, end], w, col)
        head(d, (end[0] + tx * w * 0.9, end[1] + ty * w * 0.9),
             math.degrees(math.atan2(ty, tx)), w * 1.25, col)
    return img


def glow_layer(layer, radius, strength=1.5):
    g = layer.filter(ImageFilter.GaussianBlur(radius))
    a = g.split()[3].point(lambda v: min(255, int(v * strength)))
    g.putalpha(a)
    return g


def icon(size):
    base = bg(size, size).convert("RGBA")
    m = maze(size)
    base.alpha_composite(glow_layer(m, size // 26, 1.9))
    base.alpha_composite(m)
    # a thin rim keeps the square readable on a white list page
    d = ImageDraw.Draw(base)
    r = int(size * 0.13)
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=r, outline=(120, 240, 230, 150), width=max(2, size // 120))
    return base.convert("RGB")


def font(px, bold=True):
    for p in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold
              else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
              "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"):
        if pathlib.Path(p).is_file():
            return ImageFont.truetype(p, px)
    return ImageFont.load_default()


def share_card():
    W, H = 1200, 630
    img = bg(W, H)
    m = maze(370)
    img.paste(glow_layer(m, 20, 1.7), (770, 132), glow_layer(m, 20, 1.7))
    img.paste(m, (770, 132), m)
    d = ImageDraw.Draw(img)
    d.text((78, 186), "ARROW MAZE", font=font(78), fill=(235, 255, 253))
    d.text((80, 278), "2026", font=font(78), fill=TEAL)
    d.text((82, 392), "A browser arrow puzzle - free, no download", font=font(28, False), fill=(176, 205, 226))
    d.text((82, 470), "boxgames.online", font=font(32), fill=VIOLET)
    return img


def save_webp(img, path, quality=88):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, "WEBP", quality=quality, method=6)


def main():
    (OUT / "icons").mkdir(parents=True, exist_ok=True)
    big = icon(S)
    for px in (480, 240, 120):
        save_webp(big.resize((px, px), Image.LANCZOS), OUT / "icons" / ("arrowmiz-%d.v16.webp" % px))
    card = share_card()
    tmp = pathlib.Path("/tmp/arrowmiz-share.jpg")
    card.save(tmp, "JPEG", quality=88, optimize=True, progressive=True)
    digest = hashlib.sha1(tmp.read_bytes()).hexdigest()[:12]
    dest = OUT / "og" / ("arrowmiz-open-path-share-%s.jpg" % digest)
    dest.write_bytes(tmp.read_bytes())
    print("icon 480/240/120 v16 written")
    print("share card:", dest, dest.stat().st_size, "bytes")
    print("digest", digest)


if __name__ == "__main__":
    main()
