#!/usr/bin/env python3
"""Find posters whose game art is cropped, and rebuild them from the whole art.

A poster is cropped when the game's own image does not sit whole inside it: the source is scaled
into the poster, and whatever falls outside the poster's box is lost - usually the top, which is
where the game's title lives. The number reported is the pixels cut, measured by fitting the
source into the poster (row-mean match), never a count of edge columns.

  fix_poster_crop.py            report every -l.webp with cut_top > 0
  fix_poster_crop.py --fix      rebuild each of those from its whole source art

The rebuild keeps the frame full: the art is scaled to fit the poster box, and the rest of the
frame is the same art, scaled to cover, blurred and darkened. No empty border, no crop.
"""
import pathlib, sys
from PIL import Image, ImageFilter, ImageEnhance

ROOT = pathlib.Path(__file__).resolve().parents[2]
POSTERS, SHOTS = ROOT / "assets/posters", ROOT / "assets/shots"
W, H = 1600, 1200
THR = 2  # px of cut that counts as a defect


def source(slug):
    tiles = sorted(SHOTS.glob("%s-1-v*.webp" % slug)) or sorted(SHOTS.glob("%s*.webp" % slug))
    return tiles[-1] if tiles else None


def row_means(im):
    g = im.convert("L").resize((64, im.height), Image.BILINEAR)
    px = g.load()
    return [sum(px[x, y] for x in range(64)) / 64.0 for y in range(im.height)]


def fit(poster_path, shot_path):
    """Return (cut_top, cut_bottom) in source pixels, or None when the poster is a side crop."""
    shot = Image.open(shot_path).convert("RGB")
    post = Image.open(poster_path).convert("RGB")
    S = shot.resize((W, max(1, round(shot.height * W / shot.width))), Image.LANCZOS)
    if S.height < H:                      # source is wider than the poster: poster scaled to fit height
        return None
    ps, ss = row_means(post), row_means(S)
    best = (1e18, 0)
    for oy in range(0, S.height - H + 1, 2):
        e = 0.0
        for i in range(0, H, 40):
            e += abs(ps[i] - ss[oy + i])
        if e < best[0]:
            best = (e, oy)
    oy = best[1]
    for cand in range(max(0, oy - 3), min(S.height - H, oy + 3) + 1):
        e = sum(abs(ps[i] - ss[cand + i]) for i in range(0, H, 10))
        if e < best[0]:
            best = (e, cand)
    oy = best[1]
    scale = shot.width / W
    return round(oy * scale), round((S.height - oy - H) * scale)


def rebuild(shot_path, out_path):
    shot = Image.open(shot_path).convert("RGB")
    s = min(W / shot.width, H / shot.height)
    fg = shot.resize((max(1, round(shot.width * s)), max(1, round(shot.height * s))), Image.LANCZOS)
    cs = max(W / shot.width, H / shot.height)
    bg = shot.resize((max(1, round(shot.width * cs)), max(1, round(shot.height * cs))), Image.LANCZOS)
    bg = bg.crop(((bg.width - W) // 2, (bg.height - H) // 2, (bg.width - W) // 2 + W, (bg.height - H) // 2 + H))
    bg = ImageEnhance.Brightness(bg.filter(ImageFilter.GaussianBlur(36))).enhance(0.55)
    bg.paste(fg, ((W - fg.width) // 2, (H - fg.height) // 2))
    bg.save(out_path, "WEBP", quality=90, method=6)
    return fg.size


def main():
    fix = "--fix" in sys.argv
    flagged = []
    for p in sorted(POSTERS.glob("*-l.webp")):
        slug = p.name[:-len("-l.webp")]
        src = source(slug)
        if not src:
            print("no source for", slug); continue
        r = fit(p, src)
        if r and r[0] > THR:
            flagged.append((slug, r, src))
    print("posters measured: %d | cropped (cut_top>%d): %d" % (len(list(POSTERS.glob('*-l.webp'))), THR, len(flagged)))
    for slug, (top, bot), src in flagged:
        print("  %-34s cut_top=%-4d cut_bottom=%-4d  <- %s" % (slug, top, bot, src.name))
    if fix:
        for slug, (top, bot), src in flagged:
            size = rebuild(src, POSTERS / ("%s-l.webp" % slug))
            print("  rebuilt %-32s art %dx%d" % (slug, size[0], size[1]))


if __name__ == "__main__":
    main()
