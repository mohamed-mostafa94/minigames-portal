#!/usr/bin/env python3
"""Share cards for the pages that are not games: sections, the boxing tag, static pages.

A section card carries that section's own in-play frames in the frame the game cards
already use, so a link to Racing does not unfurl as the home card. A static page card
carries its own title, in the page's own language, in the same frame.

    python3 tools/gen/make_og_pages.py            # every card
    python3 tools/gen/make_og_pages.py --check    # report only
"""
import argparse
import json
import pathlib
import re

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "assets" / "og" / "pages"
W, H = 1200, 630
BG1, BG2 = (42, 27, 94), (13, 11, 30)
ORANGE = (255, 122, 69)
LAT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
ARA = "/usr/share/fonts/truetype/noto/NotoSansArabic-Bold.ttf"
LANGS = ("en", "ar", "fr")

SECTIONS = ("action", "arcade", "puzzle", "racing", "shooting", "sports", "strategy", "two-player")
TAGS = ("box-games",)
STATIC = ("games", "about", "contact", "privacy", "terms", "cookie-policy", "faq",
          "computer-games", "games-like")


def page_path(kind, slug, lang):
    parts = ([] if lang == "en" else [lang]) + ([kind] if kind else []) + [slug, "index.html"]
    return ROOT.joinpath(*parts)


def label_of(path):
    """The page's own heading, so the card says what the page says."""
    s = path.read_text(encoding="utf-8")
    for pat in (r'<h1[^>]*>(.*?)</h1>', r'<title>(.*?)</title>'):
        m = re.search(pat, s, re.S)
        if m:
            t = re.sub(r"<[^>]+>", " ", m.group(1))
            t = " ".join(t.split())
            t = t.split(" — ")[0].split(" – ")[0].split(" | ")[0]
            if t:
                return t
    return path.parent.name.replace("-", " ").title()


def background():
    im = Image.new("RGB", (W, H), BG2)
    d = ImageDraw.Draw(im)
    for y in range(H):
        t = y / (H - 1)
        d.line([(0, y), (W, y)], fill=tuple(int(BG1[i] * (1 - t) + BG2[i] * t) for i in range(3)))
    # soft vignette so the frames sit in the same light as the game cards
    vy, vx = np.mgrid[0:H, 0:W]
    r = np.sqrt(((vx - W / 2) / (W / 2)) ** 2 + ((vy - H / 2) / (H / 2)) ** 2)
    mask = np.clip(1.0 - 0.42 * np.clip(r - 0.45, 0, None) ** 1.4, 0.35, 1.0)
    a = np.asarray(im).astype(np.float32) * mask[..., None]
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8))


def wordmark(im):
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(LAT, 30)
    d.text((56, 44), "BOX GAMES", font=f, fill=(255, 255, 255))
    d.rectangle([56, 84, 56 + 46, 84 + 4], fill=ORANGE)
    return im


def wrap(d, text, font, maxw, maxlines=2):
    words, lines, cur = text.split(), [], ""
    for w in words:
        trial = (cur + " " + w).strip()
        if d.textlength(trial, font=font) <= maxw or not cur:
            cur = trial
        else:
            lines.append(cur)
            cur = w
            if len(lines) == maxlines:
                break
    if cur and len(lines) < maxlines:
        lines.append(cur)
    return lines


def title(im, text, lang, size=56, y=104, maxw=1088, maxlines=2):
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(ARA if lang == "ar" else LAT, size)
    lines = wrap(d, text, f, maxw, maxlines)
    if lang == "ar":
        d.multiline_text((W - 56, y), "\n".join(lines), font=f, fill=(255, 255, 255),
                         anchor="ra", align="right", direction="rtl", language="ar", spacing=8)
    else:
        d.multiline_text((56, y), "\n".join(lines), font=f, fill=(255, 255, 255), spacing=8)
    return im


def rounded(art, radius=18):
    mask = Image.new("L", art.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, art.width - 1, art.height - 1], radius=radius, fill=255)
    out = Image.new("RGBA", art.size, (0, 0, 0, 0))
    out.paste(art, (0, 0), mask)
    return out


def frame(path, box_w, box_h):
    art = Image.open(path).convert("RGB")
    k = min(box_w / art.width, box_h / art.height)
    art = art.resize((max(1, int(art.width * k)), max(1, int(art.height * k))), Image.LANCZOS)
    card = rounded(art)
    edge = Image.new("RGBA", card.size, (0, 0, 0, 0))
    ImageDraw.Draw(edge).rounded_rectangle([0, 0, card.width - 1, card.height - 1], radius=18,
                                           outline=(255, 255, 255, 60), width=2)
    return Image.alpha_composite(card, edge)


def shots_from_page(path, n=3):
    s = path.read_text(encoding="utf-8")
    out = []
    for slug in re.findall(r'href="(?:/(?:ar|fr))?/game/([a-z0-9-]+)/"', s):
        p = ROOT / "assets/shots" / ("%s-1-v1.webp" % slug)
        if p.exists() and p not in out:
            out.append(p)
        if len(out) == n:
            break
    return out


def shots_for(slug, n=3):
    cat = json.loads((ROOT / "tools/gen/catalogue.json").read_text(encoding="utf-8"))["games"]
    slugs = [g["slug"] for g in cat if g["cat"] == slug]
    picked = []
    if slugs:
        step = max(1, len(slugs) // n)
        for i in range(0, len(slugs), step):
            p = ROOT / "assets/shots" / ("%s-1-v1.webp" % slugs[i])
            if p.exists():
                picked.append(p)
            if len(picked) == n:
                break
    return picked


def compose_section(slug, lang, text, pics=None):
    im = wordmark(background())
    title(im, text, lang)
    if pics is None:
        pics = shots_for(slug)
    if pics:
        box_w, box_h, gap = 340, 300, 26
        frames = [frame(p, box_w, box_h) for p in pics]
        total = sum(f.width for f in frames) + gap * (len(frames) - 1)
        x = (W - total) // 2
        for i, f in enumerate(frames):
            im.paste(f, (x, H - 52 - f.height - (0, 16, 0)[i % 3]), f)
            x += f.width + gap
    return im


def compose_static(name, lang, text):
    im = wordmark(background())
    size = 76 if len(text) < 30 else 62
    d = ImageDraw.Draw(im)
    f = ImageFont.truetype(ARA if lang == "ar" else LAT, size)
    lines = wrap(d, text, f, 1088, 3)
    y = (H - len(lines) * (size + 12)) // 2
    if lang == "ar":
        d.multiline_text((W - 56, y), "\n".join(lines), font=f, fill=(255, 255, 255),
                         anchor="ra", align="right", direction="rtl", language="ar", spacing=12)
    else:
        d.multiline_text((56, y), "\n".join(lines), font=f, fill=(255, 255, 255), spacing=12)
    y2 = y + len(lines) * (size + 12) + 10
    if lang == "ar":
        d.rectangle([W - 56 - 120, y2, W - 56, y2 + 6], fill=ORANGE)
    else:
        d.rectangle([56, y2, 56 + 120, y2 + 6], fill=ORANGE)
    return im


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    a = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    made, missing = [], []
    jobs = ([("category", s) for s in SECTIONS] + [("tag", s) for s in TAGS]
            + [("", s) for s in STATIC])
    for kind, slug in jobs:
        for lang in LANGS:
            path = page_path(kind, slug, lang) if kind else page_path("", slug, lang)
            if not path.exists():
                missing.append(str(path.relative_to(ROOT)))
                continue
            text = label_of(path)
            if kind == "category":
                im = compose_section(slug, lang, text)
            elif kind == "tag":
                im = compose_section(slug, lang, text, pics=shots_from_page(path))
            else:
                im = compose_static(slug, lang, text)
            name = "%s-%s-%s.jpg" % (kind or "page", slug, lang)
            if not a.check:
                im.save(OUT / name, "JPEG", quality=88, optimize=True)
            made.append((str(path.relative_to(ROOT)), "assets/og/pages/" + name, text))
    print("make_og_pages: %d cards, %d pages missing" % (len(made), len(missing)))
    for m in missing:
        print("  MISSING PAGE", m)
    for row in made:
        print("  %-42s -> %-40s %r" % row)


if __name__ == "__main__":
    main()
