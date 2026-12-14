#!/usr/bin/env python3
"""Khafqa cover generator v3.5.9 — diversified layouts.

v3.5.9 (12 Dec 2026, Main 01:06, corrected 01:16): the cover-text rules follow the language.
In en/fr a colon and a semicolon are ordinary punctuation and stay allowed, and a percent sign
stays the sign it is - «2.75%» is correct in a Latin edition and writing it as a word is a
downgrade. In ar a percent sign is still written « بالمئة » and ':' and ';' are still refused.
The refusal message names the character, the rule and the rewrite instead of talking about a
percentage that may not be in the title.

v3.5.8 (12 Dec 2026, Main 00:25): a Latin segment inside an Arabic title draws in DejaVu Bold
capped at 54px on the Arabic baseline, and consecutive Latin-only words are one unit for
wrapping, so «T4» / «iPhone 17» can no longer split across two lines in a second face.
Whitespace keeps its original face and size, so a pure-Arabic title is unchanged.

v3.5.7 (11 Dec 2026, Main 18:21): a percent sign in cover text is rewritten to
« بالمئة» before the guards run, and a number with its symbol draws as one
left-to-right block on the Arabic baseline (a bare % used to flip to «%3.01»).
Nothing else changed from v3.5.6.

v3.5.6 (10 Dec 2026, Main 11:12): the layout sidecar is <cover>.description, NOT <cover>.caption. The theme prints the media caption under the cover, so a layout note there reached readers (5 live pages). v3.5.5 (10 Dec 2026): photo_credit_guard refuses a photographic cover with no named author (a plate instead). v3.5.4 (9 Dec 2026): a cover with no credit and no credit_text draws no credit line at all
instead of falling back to «صورة الغلاف: Wikimedia Commons». Nothing else changed.

v3.5.3 (9 Dec 2026): a spec with credit_text but no "credit" key rendered KeyError - the five
layouts now read the credit fields through _cr(). Nothing else changed from v3.5.2.

v3.5.2 (9 Dec 2026): the credit comma only appears when there is a licence, and the new
optional spec key credit_text is written exactly as given (a graphic cover has no photo
credit to compose). Nothing else changed from v3.5.1.

v3.5.1 (9 Dec 2026): every cover prints an ALT: line and writes <cover>.alt beside it, and
CREDIT_Y moved 6px up (an Arabic artist name in the credit was refused by the 70px safe
margin). Nothing else changed from v3.4.1.

v3.4.1 (9 Dec 2026, Gulf desk): runs() raised TypeError on any cover text
containing "(" or ")" - is_arabic(prev) was called with prev == "" at the
start of a token. Guarded with `prev and`. Tested with "(43)" inside the
title and a subtitle that starts with "(43)".

v3.4 (9 Dec 2026): text direction now follows spec["lang"]. fr/en render LTR
with no bidi reordering and a Latin font that carries the glyphs (badge
included), so a Latin badge no longer comes out as tofu squares; ar keeps the
RTL path untouched. The credit label follows the article language:
fr "Crédit photo : ", en "Photo credit: ", ar "صورة الغلاف: ". set_lang() runs
inside _render(), so measurement (--verify) and drawing always share one
direction and one font set.

v3.2 (8 Dec 2026): badge pill fill is opaque (12,15,20,230) - the old alpha 60
let a bright photo run through the glyphs and the badge could not be read;
band_bottom starts its panel at 0.44H and sizes the title block from the credit
position, so the credit can sit at the 70px line without the title landing on
it; inset_card blurs its backdrop harder (26, brightness 0.38) so bright shapes
behind the badge stop reading as objects.

v3.1 (8 Dec 2026): the safe margin is now measured, not assumed. build()
renders the cover twice - once with the text suppressed - diffs the two
images, and refuses the cover when the real ink of the title, subtitle,
badge or credit falls inside the 70px safe margin. `--verify spec.json`
prints the four margins without writing a file. An unimplemented layout
name is refused before any drawing starts. Any override of badge(),
credit() or draw_para() must return early when text_suppressed() is true,
otherwise the ink diff cannot see it.

Every cover picks a LAYOUT + PALETTE + PHOTO SUBJECT that differs from the
previous covers (see ledger.json). Badge stays centered at the top (rule C.1);
title sits on the language start side; credit bottom, Arabic in Noto Naskh and
the Latin licence in DejaVu as separate measured runs (rule C.3).

usage:
  python3 khafqa-cover.py spec.json out.webp
  python3 khafqa-cover.py --verify spec.json
spec.json = {"title": "...", "subtitle": "...", "badge": "تقنية",
             "photo": "/path.jpg", "layout": "photo_bottom",
             "palette": "navy_amber", "credit": {"artist": "...", "license": "CC BY-SA 4.0"},
             "lang": "ar", "focus": [0.5,0.5], "zoom": 1.0}
"""
import json
import os
import sys
from PIL import Image, ImageChops, ImageDraw, ImageFont, ImageFilter, ImageEnhance

W, H = 1200, 630
MARGIN = 84          # anchor for the text block
SAFE = 70            # hard ink margin, enforced by verify()

KUFI = "/usr/share/fonts/truetype/noto/NotoKufiArabic-Black.ttf"
KUFI_R = "/usr/share/fonts/truetype/noto/NotoKufiArabic-Regular.ttf"
KUFI_M = "/usr/share/fonts/truetype/noto/NotoKufiArabic-Medium.ttf"
NASKH = "/usr/share/fonts/truetype/noto/NotoNaskhArabic-Bold.ttf"
DEJAVU = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
DEJAVU_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"

_LANG = "ar"          # spec["lang"]; drives direction and font choice


def set_lang(lang):
    global _LANG
    _LANG = (lang or "ar").strip().lower()[:2]


def ltr():
    """Latin-script editions render left to right, with no bidi reordering."""
    return _LANG in ("fr", "en")


def text_fonts():
    """(title_font, subtitle_font) for the current language."""
    if ltr():
        return DEJAVU_B, DEJAVU
    return KUFI, KUFI_R

PALETTES = {
    "navy_amber":   {"base": (11, 31, 51),   "accent": (242, 180, 65),  "title": (255, 255, 255), "panel": (9, 24, 40)},
    "burgundy_cream": {"base": (58, 16, 32), "accent": (232, 178, 92),  "title": (243, 227, 195), "panel": (46, 12, 25)},
    "indigo_cyan":  {"base": (20, 24, 70),   "accent": (111, 227, 255), "title": (255, 255, 255), "panel": (14, 17, 52)},
    "charcoal_rose": {"base": (23, 24, 28),  "accent": (232, 106, 138), "title": (245, 245, 247), "panel": (18, 19, 22)},
    "forest_sand":  {"base": (14, 42, 34),   "accent": (233, 216, 166), "title": (250, 248, 240), "panel": (10, 32, 26)},
    "slate_gold":   {"base": (28, 32, 38),   "accent": (214, 178, 96),  "title": (255, 255, 255), "panel": (22, 25, 30)},
}

_cmaps, _fonts = {}, {}
_TEXT_SUPPRESSED = False   # internal: ink-diff render, text drawing is skipped


def text_suppressed():
    """True while the ink-diff render runs. Overrides of badge/credit/draw_para
    must return early when this is true."""
    return _TEXT_SUPPRESSED


def cmap(path):
    if path not in _cmaps:
        from fontTools.ttLib import TTFont
        _cmaps[path] = set(TTFont(path).getBestCmap().keys())
    return _cmaps[path]


def font(path, size):
    key = (path, size)
    if key not in _fonts:
        _fonts[key] = ImageFont.truetype(path, size)
    return _fonts[key]


def is_arabic(ch):
    o = ord(ch)
    return (0x0600 <= o <= 0x06FF or 0x0750 <= o <= 0x077F or
            0xFB50 <= o <= 0xFDFF or 0xFE70 <= o <= 0xFEFF)


def has_arabic(s):
    return any(is_arabic(c) for c in s)


# v3.5.8 (Main, 12 Dec 00:25): a Latin segment inside an Arabic title draws in DejaVu Bold at a
# fixed size, on the Arabic baseline. The flag is set around the title calls only, so subtitles,
# credits and badges keep their own face.
_LATIN_BOLD = False
LATIN_MAX = 54


def latin_size(size):
    """The size a Latin run is drawn at: 54 at the normal title size, never larger than the Arabic."""
    return min(size, LATIN_MAX)


def _size_for(fpath, size, chunk=''):
    """Whitespace keeps the size it had: bolding a space moves every Arabic-only cover."""
    if not chunk.strip():
        return size
    return latin_size(size) if fpath in (DEJAVU, DEJAVU_B) else size


def runs(text, base, latin, afb):
    """Split text into (chunk, font_path) runs by glyph coverage."""
    orig_latin = latin
    if _LATIN_BOLD and latin == DEJAVU:
        latin = DEJAVU_B
    out = []
    prev = ""
    for ch in text:
        o = ord(ch)
        if ch.isspace():
            f = orig_latin
            if out and out[-1][1] == f:
                out[-1][0] += ch
            else:
                out.append([ch, f])
            prev = ch
            continue
        latin_punct = ch in ":.,;!?()" and not (prev and is_arabic(prev))
        if latin_punct and o in cmap(latin):
            f = latin
        elif (not is_arabic(ch)) and o in cmap(latin):
            f = latin          # v3.5.7: digits and symbols take the Latin face
        elif o in cmap(base):
            f = base
        elif is_arabic(ch) and o in cmap(afb):
            f = afb
        elif o in cmap(latin):
            f = latin
        elif is_arabic(ch):
            f = afb
        else:
            f = latin
        if out and out[-1][1] == f:
            out[-1][0] += ch
        else:
            out.append([ch, f])
        prev = ch
    return [(c, f) for c, f in out]


def run_len(chunk, fpath, size):
    size = _size_for(fpath, size, chunk)
    f = font(fpath, size)
    if has_arabic(chunk):
        return f.getlength(chunk, direction="rtl", language="ar")
    return f.getlength(chunk)


def token_width(tok, base, latin, afb, size):
    return sum(run_len(c, f, size) for c, f in runs(tok, base, latin, afb))


def draw_token_ltr(d, tok, x, y, base, latin, afb, size, fill):
    """Draw one token from its left edge at x, left to right. Returns width."""
    for chunk, fpath in runs(tok, base, latin, afb):
        f = font(fpath, _size_for(fpath, size, chunk))
        d.text((x, y), chunk, font=f, fill=fill, anchor="la")
        x += f.getlength(chunk)
    return token_width(tok, base, latin, afb, size)


def draw_token(d, tok, x_right, y, base, latin, afb, size, fill, line_height):
    """Draw one token so that its right edge lands on x_right. Returns width."""
    parts = runs(tok, base, latin, afb)
    total = sum(run_len(c, f, size) for c, f in parts)
    rtl = has_arabic(tok)
    if rtl:
        x = x_right
        for chunk, fpath in parts:
            f = font(fpath, _size_for(fpath, size, chunk))
            w = run_len(chunk, fpath, size)
            if has_arabic(chunk):
                d.text((x, y), chunk, font=f, fill=fill, anchor="ra",
                       direction="rtl", language="ar")
            else:
                # v3.5.7: the Latin block shares the Arabic baseline
                base_asc = font(base, size).getmetrics()[0]
                d.text((x, y + base_asc), chunk, font=f, fill=fill, anchor="rs")
            x -= w
    else:
        x = x_right - total
        for chunk, fpath in parts:
            f = font(fpath, _size_for(fpath, size, chunk))
            d.text((x, y), chunk, font=f, fill=fill, anchor="la")
            x += run_len(chunk, fpath, size)
    return total


def _is_latin_word(w):
    """A word with no Arabic letter and at least one letter or digit."""
    return bool(w) and not has_arabic(w) and any(c.isalnum() for c in w)


def group_latin(words):
    """v3.5.8: consecutive Latin-only words become ONE unit, so «iPhone 17» cannot be split
    across two lines. A lone Latin word is unchanged, and pure Arabic returns the same list."""
    out, buf = [], []
    for w in words:
        if _is_latin_word(w):
            buf.append(w)
            continue
        if buf:
            out.append(' '.join(buf))
            buf = []
        out.append(w)
    if buf:
        out.append(' '.join(buf))
    return out


def wrap(text, max_w, base, latin, afb, size):
    words = group_latin(text.split())
    lines, cur = [], []
    for wd in words:
        trial = " ".join(cur + [wd])
        if cur and token_width(trial, base, latin, afb, size) > max_w:
            lines.append(cur)
            cur = [wd]
        else:
            cur.append(wd)
    if cur:
        lines.append(cur)
    return lines


def draw_para(d, text, right, top, max_w, base, latin, afb, size, fill,
              line_gap=1.28, align="right"):
    """RTL paragraph. Returns (height, lines)."""
    lines = wrap(text, max_w, base, latin, afb, size)
    lh = int(size * line_gap)
    if _TEXT_SUPPRESSED:
        return lh * len(lines), lines
    if ltr():
        left = right - max_w
        space = token_width("a a", base, latin, afb, size) - token_width("aa", base, latin, afb, size)
        y = top
        for line in lines:
            widths = [token_width(t, base, latin, afb, size) for t in line]
            lw = sum(widths) + space * (len(line) - 1)
            x = left
            if align == "center":
                x = left + (max_w - lw) / 2
            for tok in line:
                w = draw_token_ltr(d, tok, x, y, base, latin, afb, size, fill)
                x += w + space
            y += lh
        return y - top, lines
    space = token_width("ا ا", base, latin, afb, size) - token_width("اا", base, latin, afb, size)
    y = top
    for line in lines:
        # RTL visual order: first logical word sits at the RIGHT edge, so the
        # line is painted left-to-right over the reversed token list.
        widths = [token_width(t, base, latin, afb, size) for t in line]
        lw = sum(widths) + space * (len(line) - 1)
        x = right - lw
        for tok, w in reversed(list(zip(line, widths))):
            draw_token(d, tok, x + w, y, base, latin, afb, size, fill, lh)
            x += (w + space)
        y += lh
    return y - top, lines


def para_height(text, max_w, base, latin, afb, size, line_gap=1.28):
    lines = wrap(text, max_w, base, latin, afb, size)
    return int(size * line_gap) * len(lines), lines


def fit_size(text, max_w, max_lines, base, latin, afb, start, floor=34):
    size = start
    while size > floor:
        if len(wrap(text, max_w, base, latin, afb, size)) <= max_lines:
            return size
        size -= 2
    return floor


def badge(d, text, cx, y, accent, size=27):
    ar = has_arabic(text)
    fpath = KUFI_M if ar else DEJAVU_B
    f = font(fpath, size)
    tw = f.getlength(text, direction="rtl", language="ar") if ar else f.getlength(text)
    padx, pady = 34, 15
    bw, bh = tw + padx * 2, size + pady * 2
    if _TEXT_SUPPRESSED:
        return bh
    x0, y0 = cx - bw / 2, y
    # opaque pill: a translucent fill let a bright photo run through the glyphs
    d.rounded_rectangle([x0, y0, x0 + bw, y0 + bh], radius=bh / 2,
                        outline=accent, width=3, fill=(12, 15, 20, 230))
    if ar:
        d.text((cx, y0 + bh / 2), text, font=f, fill=accent, anchor="mm",
               direction="rtl", language="ar")
    else:
        d.text((cx, y0 + bh / 2), text, font=f, fill=accent, anchor="mm")
    return bh


def credit(d, artist, licence, right, y, width=250, text=None):
    """Credit drawn right-to-left as measured runs: Arabic label in Naskh,
    Latin author/licence in DejaVu, so no glyph falls back to tofu.

    v3.5.2 (Main 12:55): the comma is drawn only when there is a licence, so a
    credit without one no longer ends on a dangling «،». spec["credit_text"]
    (passed here as `text`) is written exactly as given - no label, no comma, no
    licence - which is what a graphic cover with no external photo needs.
    """
    if _TEXT_SUPPRESSED:
        return
    text = " ".join(str(text).split()) if text else ""
    # v3.5.4 (Main 12:57): no credit and no credit_text means no credit line at all.
    # The old fallback printed «صورة الغلاف: Wikimedia Commons» on our own graphic
    # covers, which is a wrong credit. The space stays empty; nothing else moves.
    if not text and not (artist or "").strip() and not (licence or "").strip():
        return
    if not text:
        artist = (artist or "Wikimedia Commons").strip()
        if len(artist) > 48 or "http" in artist:
            artist = "Wikimedia Commons"
    if ltr():
        if text:
            parts_l = [(text, DEJAVU)]
        else:
            label = "Crédit photo : " if _LANG == "fr" else "Photo credit: "
            parts_l = [(label, DEJAVU), (artist, DEJAVU)]
            if licence:
                parts_l.append((", ", DEJAVU))
                parts_l.append((licence, DEJAVU))
        size = 24
        fill = (238, 236, 232)

        def total_ltr(sz):
            return sum(font(fp, sz).getlength(t) for t, fp in parts_l)

        while size > 16 and total_ltr(size) > width:
            size -= 1
        x = right - total_ltr(size)
        for txt, fp in parts_l:
            f = font(fp, size)
            d.text((x, y), txt, font=f, fill=fill, anchor="la")
            x += f.getlength(txt)
        return
    if text:
        parts = [(text, NASKH if has_arabic(text) else DEJAVU)]
    else:
        a_font = NASKH if has_arabic(artist) else DEJAVU
        parts = [("صورة الغلاف: ", NASKH), (artist, a_font)]
        if licence:
            parts.append(("، ", NASKH))
            parts.append((licence, DEJAVU))
    size = 24
    fill = (238, 236, 232)

    def total(sz):
        w = 0
        for txt, fp in parts:
            f = font(fp, sz)
            w += f.getlength(txt, direction="rtl", language="ar") if has_arabic(txt) else f.getlength(txt)
        return w

    while size > 16 and total(size) > width:
        size -= 1
    x = right
    for i, (txt, fp) in enumerate(parts):
        f = font(fp, size)
        w = f.getlength(txt, direction="rtl", language="ar") if has_arabic(txt) else f.getlength(txt)
        if has_arabic(txt):
            d.text((x, y), txt, font=f, fill=fill, anchor="ra", direction="rtl", language="ar")
        else:
            d.text((x, y), txt, font=f, fill=fill, anchor="ra")
        x -= w + (5 if i < len(parts) - 1 else 0)


def cover_crop(im, w, h, focus=(0.5, 0.5), zoom=1.0):
    im = im.convert("RGB")
    scale = max(w / im.width, h / im.height) * zoom
    nw, nh = int(im.width * scale + 0.5), int(im.height * scale + 0.5)
    im = im.resize((nw, nh), Image.LANCZOS)
    cx, cy = focus[0] * nw, focus[1] * nh
    x0 = min(max(0, cx - w / 2), nw - w)
    y0 = min(max(0, cy - h / 2), nh - h)
    return im.crop((int(x0), int(y0), int(x0) + w, int(y0) + h))


def vgrad(size, color, top_a=0.0, bot_a=0.9, start=0.30, end=1.0):
    w, h = size
    g = Image.new("L", (1, h), 0)
    px = g.load()
    for y in range(h):
        t = y / (h - 1)
        if t <= start:
            a = top_a
        elif t >= end:
            a = bot_a
        else:
            a = top_a + (bot_a - top_a) * (t - start) / (end - start)
        px[0, y] = int(255 * a)
    g = g.resize((w, h))
    layer = Image.new("RGB", (w, h), color)
    return layer, g


def hgrad(size, color, left_a, right_a):
    w, h = size
    g = Image.new("L", (w, 1), 0)
    px = g.load()
    for x in range(w):
        px[x, 0] = int(255 * (left_a + (right_a - left_a) * x / (w - 1)))
    g = g.resize((w, h))
    return Image.new("RGB", (w, h), color), g


def duotone(im, dark, light):
    g = im.convert("L")
    g = ImageEnhance.Contrast(g).enhance(1.15)
    return Image.merge("RGB", (
        g.point(lambda v: int(dark[0] + (light[0] - dark[0]) * v / 255)),
        g.point(lambda v: int(dark[1] + (light[1] - dark[1]) * v / 255)),
        g.point(lambda v: int(dark[2] + (light[2] - dark[2]) * v / 255)),
    ))


# ---------------------------------------------------------------- layouts
CREDIT_Y = H - SAFE - 40   # v3.5.1 (Main 12:53): an Arabic artist name in Naskh has a deeper
                            # descender and reached 562px, 2px inside the 70px safe margin, so every
                            # Arabic-credit cover was refused. 6px of headroom fixes it.


def fit_block(title, sub, max_w, max_h, t_start=62, t_floor=32, s_size=30):
    global _LATIN_BOLD
    tf, sf = text_fonts()
    try:
        _LATIN_BOLD = True
        for ts in range(t_start, t_floor - 1, -2):
            th = para_height(title, max_w, tf, DEJAVU, NASKH, ts, 1.34)[0]
            _LATIN_BOLD = False
            sh = para_height(sub, max_w, sf, DEJAVU, NASKH, s_size, 1.34)[0] if sub else 0
            _LATIN_BOLD = True
            gap = 20 if sub else 0
            if th + gap + sh <= max_h:
                return ts, th, sh, gap
        th = para_height(title, max_w, tf, DEJAVU, NASKH, t_floor, 1.34)[0]
    finally:
        _LATIN_BOLD = False
    sh = para_height(sub, max_w, sf, DEJAVU, NASKH, s_size, 1.34)[0] if sub else 0
    return t_floor, th, sh, (20 if sub else 0)


def draw_block(d, spec, pal, right, top, max_w, ts, th, sh, gap, align="right"):
    global _LATIN_BOLD
    tf, sf = text_fonts()
    try:
        _LATIN_BOLD = True
        draw_para(d, spec["title"], right, top, max_w, tf, DEJAVU, NASKH, ts,
                  pal["title"], 1.34, align=align)
    finally:
        _LATIN_BOLD = False
    if spec.get("subtitle"):
        draw_para(d, spec["subtitle"], right, top + th + gap, max_w, sf, DEJAVU,
                  NASKH, 30, pal["accent"], 1.34, align=align)


def _cr(spec, key):
    """A credit field, or None. v3.5.3 (Main 12:57): a spec that carries only credit_text
    has no "credit" key, and spec["credit"]["artist"] raised KeyError before the call."""
    return (spec.get("credit") or {}).get(key)


def lay_photo_bottom(img, spec, pal):
    base = Image.new("RGB", (W, H), pal["base"])
    ph = cover_crop(img, W, H, spec.get("focus", (0.5, 0.5)), spec.get("zoom", 1.0))
    base.paste(ph, (0, 0))
    if spec.get("veil"):
        base.paste(Image.new("RGB", (W, H), pal["base"]),
                   (0, 0), Image.new("L", (W, H), int(255 * spec["veil"])))
    col, mask = vgrad((W, H), pal["base"], 0.0, 0.96, spec.get("grad_start", 0.30), 1.0)
    base.paste(col, (0, 0), mask)
    d = ImageDraw.Draw(base, "RGBA")
    badge(d, spec["badge"], W / 2, SAFE, pal["accent"])
    mw = W - MARGIN * 2
    bottom = CREDIT_Y - 34
    ts, th, sh, gap = fit_block(spec["title"], spec.get("subtitle"), mw, 300, 62, 40)
    block_h = th + gap + sh
    top = bottom - block_h
    draw_block(d, spec, pal, W - MARGIN, top, mw, ts, th, sh, gap)
    credit(d, _cr(spec, "artist"), _cr(spec, "license"), W - SAFE, CREDIT_Y, 700, spec.get("credit_text"))
    return base


def lay_band_bottom(img, spec, pal):
    band_top = int(H * 0.44)
    base = Image.new("RGB", (W, H), pal["panel"])
    ph = cover_crop(img, W, band_top, spec.get("focus", (0.5, 0.5)), spec.get("zoom", 1.0))
    base.paste(ph, (0, 0))
    d = ImageDraw.Draw(base, "RGBA")
    col, mask = vgrad((W, band_top), pal["base"], 0.0, 0.5, 0.5, 1.0)
    base.paste(col, (0, 0), mask)
    badge(d, spec["badge"], W / 2, SAFE, pal["accent"])
    d.rectangle([0, band_top, W, H], fill=pal["panel"] + (255,))
    d.rectangle([0, band_top, W, band_top + 4], fill=pal["accent"] + (255,))
    mw = W - MARGIN * 2
    ts, th, sh, gap = fit_block(spec["title"], spec.get("subtitle"), mw,
                                CREDIT_Y - 34 - (band_top + 28), 56, 32)
    top = band_top + 28
    draw_block(d, spec, pal, W - MARGIN, top, mw, ts, th, sh, gap)
    credit(d, _cr(spec, "artist"), _cr(spec, "license"), W - SAFE, CREDIT_Y, 700, spec.get("credit_text"))
    return base


def lay_duotone_center(img, spec, pal):
    ph = cover_crop(img, W, H, spec.get("focus", (0.5, 0.5)), spec.get("zoom", 1.05))
    base = duotone(ph, pal["base"], pal["accent"])
    ImageDraw.Draw(base, "RGBA").rectangle([0, 0, W, H], fill=pal["base"] + (90,))
    d = ImageDraw.Draw(base, "RGBA")
    badge(d, spec["badge"], W / 2, SAFE, pal["accent"])
    mw = W - MARGIN * 2 - 40
    ts, th, sh, gap = fit_block(spec["title"], spec.get("subtitle"), mw, 320, 58, 34)
    block_h = th + gap + sh
    gap += 12
    block_h = th + gap + sh
    top = (H - block_h) // 2 + 24
    d.rectangle([W / 2 - 70, top - 30, W / 2 + 70, top - 26], fill=pal["accent"] + (255,))
    draw_block(d, spec, pal, W - MARGIN - 20, top, mw, ts, th, sh, gap, align="center")
    credit(d, _cr(spec, "artist"), _cr(spec, "license"), W - SAFE, CREDIT_Y, 700, spec.get("credit_text"))
    return base


def lay_inset_card(img, spec, pal):
    bg = cover_crop(img, W, H, spec.get("focus", (0.5, 0.5)), spec.get("zoom", 1.25))
    bg = bg.filter(ImageFilter.GaussianBlur(26))
    bg = ImageEnhance.Brightness(bg).enhance(0.38)
    base = Image.blend(bg, Image.new("RGB", (W, H), pal["base"]), 0.55)
    card_w = 470
    card_h = int(card_w * 9 / 16)
    card = cover_crop(img, card_w, card_h, spec.get("focus", (0.5, 0.5)), spec.get("zoom", 1.0))
    cx, cy = 66, (H - card_h) // 2 + 10
    base.paste(card, (cx, cy))
    d = ImageDraw.Draw(base, "RGBA")
    d.rectangle([cx - 6, cy - 6, cx + card_w + 6, cy + card_h + 6],
                outline=pal["accent"] + (255,), width=3)
    badge(d, spec["badge"], W / 2, SAFE, pal["accent"])
    tx = W - SAFE
    mw = tx - (cx + card_w) - 46
    ts, th, sh, gap = fit_block(spec["title"], spec.get("subtitle"), mw, 420, 46, 28, 26)
    block_h = th + gap + sh
    top = (H - block_h) // 2 + 6
    draw_block(d, spec, pal, tx, top, mw, ts, th, sh, gap)
    credit(d, _cr(spec, "artist"), _cr(spec, "license"), W - SAFE, CREDIT_Y, 700, spec.get("credit_text"))
    return base


def lay_side_fade(img, spec, pal):
    base = cover_crop(img, W, H, spec.get("focus", (0.5, 0.5)), spec.get("zoom", 1.1))
    if spec.get("veil"):
        base.paste(Image.new("RGB", (W, H), pal["base"]),
                   (0, 0), Image.new("L", (W, H), int(255 * spec["veil"])))
    col, mask = hgrad((W, H), pal["base"], 0.0, 0.94)
    base.paste(col, (0, 0), mask)
    d = ImageDraw.Draw(base, "RGBA")
    badge(d, spec["badge"], W / 2, SAFE, pal["accent"])
    tx = W - MARGIN
    mw = int(W * 0.50)
    ts, th, sh, gap = fit_block(spec["title"], spec.get("subtitle"), mw, 400, 52, 32)
    block_h = th + gap + sh
    top = (H - block_h) // 2 + 12
    draw_block(d, spec, pal, tx, top, mw, ts, th, sh, gap)
    credit(d, _cr(spec, "artist"), _cr(spec, "license"), W - SAFE, CREDIT_Y, 700, spec.get("credit_text"))
    return base


LAYOUTS = {
    "photo_bottom": lay_photo_bottom,
    "band_bottom": lay_band_bottom,
    "duotone_center": lay_duotone_center,
    "inset_card": lay_inset_card,
    "side_fade": lay_side_fade,
}



# v3.5.9: ':' and ';' are refused in Arabic cover text only. Left to right they are ordinary
# punctuation and draw correctly (measured 12 Dec: «MOT test: £54.85» is clean), so a Latin
# edition keeps them. A percent sign is written out in Arabic only: in en/fr «2.75%» is already
# correct and a word would be a downgrade (Main, 12 Dec 01:16). The Arabic semicolon is refused
# everywhere - it is not a Latin character.
FORBIDDEN_COVER = (":", ";", "\u061b")
FORBIDDEN_COVER_LTR = ("\u061b",)

PERCENT_WORD_AR = " \u0628\u0627\u0644\u0645\u0626\u0629"


def percent_word():
    """v3.5.9: the word an Arabic percent sign is written as. en/fr keep the sign."""
    return PERCENT_WORD_AR


def normalize_cover_text(spec):
    """v3.5.7 (Main 11 Dec 18:21): a percent sign in Arabic cover text becomes the word.
    Rendered as a bare '%' it flipped in front of the number («%3.01» for «3.01%»)
    because the sign and the digits sat in an RTL run. The rewritten text is what
    gets drawn, so no desk has to hand-fix the wording.
    v3.5.9 (Main 12 Dec 01:06, corrected 01:16): the rewrite is Arabic only. In en/fr the
    sign stays the sign - and an English cover was previously drawing the Arabic word and
    passing verify as if it were fine."""
    import re as _re
    word = percent_word()
    latin = ltr()
    for key in ("title", "subtitle", "badge"):
        val = spec.get(key)
        if not val:
            continue
        if not latin:
            val = val.replace("\u066a", word).replace("%", word)
        val = _re.sub(r"[ \t]+", " ", val).strip()
        # a lone symbol after a number joins it, so it draws as one LTR block
        val = _re.sub(r"(?<=[0-9\u0660-\u0669])\s+([\u00b0\u00d7+\-\u2013])", r"\1", val)
        spec[key] = val
    return spec


def refusal_message(key, ch):
    """v3.5.9 (Main 12 Dec 01:06): name the character, the rule and the rewrite.
    The old message told every desk to "write the percentage in words", including a desk
    whose title had no percentage in it at all."""
    if ch == "\u061b":
        return ("REFUSED: cover %s contains the Arabic semicolon - use a comma or a full stop. "
                "A Latin edition takes ';' but not this one." % key)
    return ("REFUSED: cover %s contains '%s'. Arabic cover text does not take ':' or ';' "
            "(standards 8 Dec 2026, label card \u00a74). The glyph draws correctly - the rule is "
            "style: a title ending in a colon reads as an unfinished sentence. Write the sentence "
            "without it, \u00ab\u062a\u0623\u0634\u064a\u0631\u0629 \u0627\u0644\u0643\u0648\u064a\u062a: "
            "3 \u062f\u0646\u0627\u0646\u064a\u0631\u00bb becomes "
            "\u00ab\u062a\u0623\u0634\u064a\u0631\u0629 \u0627\u0644\u0643\u0648\u064a\u062a 3 \u062f\u0646\u0627\u0646\u064a\u0631\u00bb."
            % (key, ch))


def cover_text_guard(spec):
    """Cover text: no ':' or ';' in Arabic cover text (standards 8 Dec 2026, label card \u00a74),
    and a percent sign is written out in Arabic before the check instead of refusing the cover.
    v3.5.9: the language decides. en/fr keep ':' ';' and their '%'. The guard sets the language
    itself - set_lang() otherwise only runs inside _render(), which is after this call, so ltr()
    would answer for the wrong language."""
    set_lang(spec.get("lang", "ar"))
    normalize_cover_text(spec)
    forbidden = FORBIDDEN_COVER_LTR if ltr() else FORBIDDEN_COVER
    for key in ("title", "subtitle", "badge"):
        val = spec.get(key) or ""
        for ch in forbidden:
            if ch in val:
                raise SystemExit(refusal_message(key, ch))


def check_layout(spec):
    """Refuse an unimplemented layout before a single pixel is drawn."""
    name = spec.get("layout")
    if name not in LAYOUTS:
        raise SystemExit(
            "REFUSED: layout %r is not implemented in this tool. Implemented: %s"
            % (name, ", ".join(sorted(LAYOUTS))))



PLATE_WORDS = ("not printed", "\u0645\u0634 \u0645\u0637\u0628\u0648\u0639", "unknown", "\u063a\u064a\u0631 \u0645\u0639\u0631\u0648\u0641")

def photo_credit_guard(spec):
    """Refuse a photographic cover whose author is not named (Main, 10 Dec 2026 08:36).

    A CC BY / CC BY-SA image may not be published without its author. A cover with no
    named author must be a code-generated plate (credit_text) instead. A cover that says
    "author not printed" is refused: the cover must not exist in that shape at all.
    """
    artist = (_cr(spec, "artist") or "").strip()
    licence = (_cr(spec, "license") or "").strip()
    text = (spec.get("credit_text") or "").strip()
    if artist:
        low = artist.lower()
        for w in PLATE_WORDS:
            if w.lower() in low:
                raise SystemExit(
                    "REFUSED: cover credit artist says %r. A photographic cover must name its "
                    "author; if the author is unknown, build a code-generated plate "
                    "(credit_text) instead." % artist)
        if not licence:
            raise SystemExit(
                "REFUSED: cover names an author (%r) but no licence. Set credit.license "
                "(e.g. CC BY 4.0) so the media caption can carry both." % artist)
        return
    if text:
        return                      # code-generated plate: no photograph, no author needed
    raise SystemExit(
        "REFUSED: cover has no credit.artist and no credit_text. A photographic cover must "
        "name its author and licence; a plate must carry credit_text.")


def description_line(spec):
    """The media-DESCRIPTION line written next to the cover at generation time.

    NEVER the media caption: the theme prints the caption under the cover, so a
    layout note there reaches the reader (found live on 5 pages, Main 10 Dec 11:12).
    """
    artist = (_cr(spec, "artist") or "").strip()
    licence = (_cr(spec, "license") or "").strip()
    layout = spec.get("layout") or ""
    if artist:
        return "layout: %s | photo_src: %s | photo_license: %s | source: Wikimedia Commons" % (layout, artist, licence)
    return "layout: %s | plate: code-generated (no photograph)" % layout


def _render(spec):
    set_lang(spec.get("lang", "ar"))
    pal = PALETTES[spec["palette"]]
    img = Image.open(spec["photo"])
    return LAYOUTS[spec["layout"]](img, spec, pal)


def ink_box(spec, cover=None):
    """Bounding box of the drawn text, badge and credit - the real ink.

    The cover is rendered twice: once normally, once with every text call
    suppressed. Whatever differs is text, so photo, gradients, panel fills and
    decorative rules never enter the measurement.
    """
    global _TEXT_SUPPRESSED
    with_text = (cover if cover is not None else _render(spec)).convert("RGB")
    _TEXT_SUPPRESSED = True
    try:
        bare = _render(spec).convert("RGB")
    finally:
        _TEXT_SUPPRESSED = False
    diff = ImageChops.difference(with_text, bare).convert("L")
    return diff.point(lambda v: 255 if v > 12 else 0).getbbox()


def margins(spec, cover=None):
    """Distances from the ink box to each edge of the cover, in pixels."""
    box = ink_box(spec, cover)
    if not box:
        raise SystemExit("REFUSED: no text ink found - the cover drew nothing")
    x0, y0, x1, y1 = box
    return {"left": x0, "top": y0, "right": W - x1, "bottom": H - y1, "box": box}


def verify(spec, safe=SAFE, cover=None):
    """(margins, failing edges) for a spec, without writing a file."""
    m = margins(spec, cover)
    bad = [k for k in ("left", "right", "top", "bottom") if m[k] < safe]
    return m, bad


ILLU = {"ar": "صورة تعبيرية", "en": "illustrative photo", "fr": "photo d'illustration"}
FILL = {"ar": ["غلاف خبري", "غلاف خبري من قسم الأخبار", "غلاف خبري من قسم الأخبار في خفقة"],
        "en": ["news cover", "news cover from the Khafqa desk", "news cover from the Khafqa newsroom"],
        "fr": ["couverture d'actualité", "couverture d'actualité de la rédaction Khafqa",
               "couverture d'actualité de la rédaction de Khafqa"]}


def alt_text(spec, lo=60, hi=125):
    """The image alt for this cover, printed as an ALT: line and saved next to the file.

    Built from the badge and a description of the IMAGE, never from the credit line and
    never a copy of the h1: spec["alt_desc"] when the desk writes one, otherwise the title
    marked as an illustrative photo. 60-125 characters, cut on a word boundary.
    """
    lang = (spec.get("lang") or "ar").lower()
    if lang not in ILLU:
        lang = "ar"
    s = " ".join(str(spec.get("badge") or "").split())
    t = " ".join(str(spec.get("title") or "").split())
    d = " ".join(str(spec.get("alt_desc") or "").split())
    if d:
        body = d
    elif t:
        body = "%s: %s" % (ILLU[lang], t)
    else:
        body = ILLU[lang]
    base = ("%s — %s" % (s, body)).strip(" —")
    # v3.5.2 (Main 12:56): the generator guarantees the floor itself. kh_upload_cover
    # refuses an alt under 60, and a short title plus a short badge came out at 51.
    if len(base) < lo:
        sub = " ".join(str(spec.get("subtitle") or "").split())
        if sub and not d and len(base) + 3 + len(sub) <= hi:
            base = base + " — " + sub
    if len(base) < lo:
        # one filler that lands inside the window, shortest first, so the line never
        # stacks three tags on a two-word title
        for f in FILL[lang]:
            cand = base + " — " + f
            if lo <= len(cand) <= hi:
                base = cand
                break
    if len(base) < lo:
        for f in reversed(FILL[lang]):
            cand = base + " — " + f
            if len(cand) <= hi:
                base = cand
                if len(base) >= lo:
                    break
    if len(base) > hi:
        cut = base[:hi]
        sp = cut.rfind(" ")
        base = (cut[:sp] if sp > hi * 0.6 else cut).rstrip(" ،,.-—")
    return base



def build(spec):
    check_layout(spec)
    cover = _render(spec)
    m, bad = verify(spec, cover=cover)
    if bad:
        raise SystemExit(
            "REFUSED: text ink inside the %dpx safe margin - %s "
            "(left=%d right=%d top=%d bottom=%d, ink box=%s). Shorten the title "
            "or subtitle and run --verify again."
            % (SAFE, ", ".join(bad), m["left"], m["right"], m["top"], m["bottom"], m["box"]))
    return cover


if __name__ == "__main__":
    args = sys.argv[1:]
    if args and args[0] == "--verify":
        if len(args) != 2:
            raise SystemExit("usage: python3 khafqa-cover.py --verify spec.json")
        spec = json.load(open(args[1]))
        cover_text_guard(spec)
        check_layout(spec)
        photo_credit_guard(spec)
        m, bad = verify(spec)
        print("left=%d right=%d top=%d bottom=%d  (safe margin %d)  %s"
              % (m["left"], m["right"], m["top"], m["bottom"], SAFE,
                 "OK" if not bad else "FAIL: " + ", ".join(bad)))
        print("ink box:", m["box"])
        sys.exit(1 if bad else 0)
    if len(args) != 2:
        raise SystemExit("usage: python3 khafqa-cover.py spec.json out.webp | --verify spec.json")
    spec = json.load(open(args[0]))
    cover_text_guard(spec)
    photo_credit_guard(spec)
    out = build(spec)
    out.save(args[1], "WEBP", quality=88, method=6)
    print("wrote", args[1], out.size)
    # v3.5.1 (Main, 9 Dec 12:51): the cover carries its own alt. Printed for the desk and
    # written to <cover>.alt so kh_upload_cover picks it up even when kh_publish has no --alt.
    alt = alt_text(spec)
    print("ALT:", alt)
    try:
        with open(args[1] + ".alt", "w", encoding="utf-8") as f:
            f.write("ALT: " + alt + "\n")
        with open(args[1] + ".description", "w", encoding="utf-8") as f:
            f.write(description_line(spec) + "\n")
        # a stale .caption sidecar from v3.5.5 or older must never be sent as a caption
        if os.path.exists(args[1] + ".caption"):
            print("WARNING: stale %s.caption on disk - do NOT send it as the media caption; "
                  "the caption stays empty" % args[1], file=sys.stderr)
    except OSError as e:
        print("ALT SIDECAR NOT WRITTEN:", e, file=sys.stderr)
