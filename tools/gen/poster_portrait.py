#!/usr/bin/env python3
"""بوستر بورتريه للمسرح: كانفس بنسبة --gar، الأرت كامل في النص، blur فوق وتحت.

البوستر -l يفضل زي ما هو (16:9/4:3) لكروت القوائم وog:image. ده ملف تاني: <slug>-p.webp
ويستخدمه المسرح فقط على صفحة اللعب.

  poster_portrait.py <slug>...        # يبني -p ويعدّل src المسرح في الصفحة
  poster_portrait.py --report         # يطبع أي صفحة إطارها بورتريه وبوسترها لاندسكيب
"""
import pathlib, re, sys
from PIL import Image, ImageFilter, ImageEnhance

ROOT = pathlib.Path(__file__).resolve().parents[2]
POSTERS, SHOTS, GAME = ROOT / "assets/posters", ROOT / "assets/shots", ROOT / "game"
CW = 1200  # عرض الكانفس البورتريه


def gar_of(html):
    m = re.search(r'--gar:\s*([0-9.]+)\s*/\s*([0-9.]+)', html)
    return (float(m.group(1)) / float(m.group(2))) if m else None


def source(slug):
    tiles = sorted(SHOTS.glob("%s-1-v*.webp" % slug)) or sorted(SHOTS.glob("%s*.webp" % slug))
    if tiles:
        return tiles[-1]
    # ثلاثة ألعاب مالهاش سكرين شوت في assets/shots؛ البوستر -l نفسه هو الأرت، فنبني منه.
    lp = POSTERS / ("%s-l.webp" % slug)
    return lp if lp.exists() else None


def build(slug, gar):
    src = source(slug)
    if not src:
        return None, "no source"
    shot = Image.open(src).convert("RGB")
    ch = max(1, round(CW / gar))
    # حد أدنى للهامش: الأرت ما يلمسش حرف الكانفس، وإلا عنوان اللعبة يجي على أول صف
    # (poster_gate: "a title sits on row 0"). 6% فوق و6% تحت و3% يمين وشمال.
    s = min(CW * 0.94 / shot.width, ch * 0.88 / shot.height)
    fg = shot.resize((max(1, round(shot.width * s)), max(1, round(shot.height * s))), Image.LANCZOS)
    cs = max(CW / shot.width, ch / shot.height)
    bg = shot.resize((max(1, round(shot.width * cs)), max(1, round(shot.height * cs))), Image.LANCZOS)
    bg = bg.crop(((bg.width - CW) // 2, (bg.height - ch) // 2, (bg.width - CW) // 2 + CW, (bg.height - ch) // 2 + ch))
    bg = ImageEnhance.Brightness(bg.filter(ImageFilter.GaussianBlur(36))).enhance(0.55)
    bg.paste(fg, ((CW - fg.width) // 2, (ch - fg.height) // 2))
    out = POSTERS / ("%s-p.webp" % slug)
    bg.save(out, "WEBP", quality=90, method=6)
    return (out, (CW, ch), fg.size), "ok"


def patch_page(slug, dims):
    f = GAME / slug / "index.html"
    if not f.exists():
        return "no page"
    h = f.read_text(encoding="utf-8")
    new = '/assets/posters/%s-p.webp' % slug
    def rep(m):
        tag = m.group(0)
        tag = re.sub(r'src="[^"]+"', 'src="%s"' % new, tag, count=1)
        tag = re.sub(r'width="\d+"', 'width="%d"' % dims[0], tag, count=1)
        tag = re.sub(r'height="\d+"', 'height="%d"' % dims[1], tag, count=1)
        return tag
    h2, n = re.subn(r'<img\b(?=[^>]*\bclass="[^"]*\bposter-bg\b)[^>]*>', rep, h)
    if n == 0:
        return "no poster-bg tag"
    f.write_text(h2, encoding="utf-8")
    return "patched %d tag(s)" % n


def wire_existing():
    """توصيل أي صفحة إطارها بورتريه وفيها -p بنسبة مطابقة (بدون توليد)."""
    n = 0
    for d in sorted(GAME.glob("*/index.html")):
        slug = d.parent.name
        h = d.read_text(encoding="utf-8")
        gar = gar_of(h)
        if not gar or gar >= 1:
            continue
        pp = POSTERS / ("%s-p.webp" % slug)
        if not pp.exists():
            continue
        w, hh = Image.open(pp).size
        if abs(w / hh - gar) >= 0.01:
            continue
        if "/assets/posters/%s-p.webp" % slug in h:
            continue
        print("%-34s %s" % (slug, patch_page(slug, (w, hh))))
        n += 1
    print("wired", n)


def main():
    args = sys.argv[1:]
    if args and args[0] == "--wire-existing":
        wire_existing(); return
    if not args or args[0] == "--report":
        for d in sorted(GAME.glob("*/index.html")):
            slug = d.parent.name
            h = d.read_text(encoding="utf-8")
            gar = gar_of(h)
            m = re.search(r'<img class="poster-bg" src="([^"]+)"', h)
            if not gar or not m:
                continue
            p = ROOT / m.group(1).lstrip("/")
            if not p.exists():
                continue
            w, hh = Image.open(p).size
            if gar < 1 and w / hh > 1:
                print("%-34s gar=%.4f poster=%.4f" % (slug, gar, w / hh))
        return
    for slug in args:
        f = GAME / slug / "index.html"
        if not f.exists():
            print(slug, "no page"); continue
        h = f.read_text(encoding="utf-8")
        gar = gar_of(h)
        if not gar:
            print(slug, "no --gar"); continue
        res, msg = build(slug, gar)
        if not res:
            print(slug, msg); continue
        out, canvas, art = res
        print("%-30s gar=%.4f canvas=%dx%d art=%dx%d -> %s | %s" % (slug, gar, canvas[0], canvas[1], art[0], art[1], out.name, patch_page(slug, canvas)))


if __name__ == "__main__":
    main()
