#!/usr/bin/env python3
"""Turn a Playgama catalogue record's own images into this site's poster and icons.

Playgama ships a landscape key art (big_preview, 1920x1080) and a square icon (800x800) per game.
The site needs three files per game, and they are made here on purpose, once, from that art:

  assets/shots/<slug>-1-v1.webp    the in-page figure and the og:image the block points at
  assets/posters/<slug>-l.webp     the 4:3 poster, art fitted whole over its own blurred cover
  assets/posters/<slug>-p.webp     the same at 3:4
  assets/icons/v2/<slug>-240.webp  the square icon, 240 and 120

No build runs this: a page's picture never changes because someone ran the build. It is run for
a named slug, and it refuses to overwrite art that is already there unless --force says so.

  python3 tools/gen/playgama_assets.py crown-guard 1-zombie-survival
  python3 tools/gen/playgama_assets.py --from-record record.json crown-guard
"""
import json
import pathlib
import sys
import urllib.request

from PIL import Image, ImageEnhance, ImageFilter

CROP_ICON = "--icon-crop" in sys.argv
ROOT = pathlib.Path(__file__).resolve().parents[2]
SHOTS = ROOT / "assets" / "shots"
POSTERS = ROOT / "assets" / "posters"
ICONS = ROOT / "assets" / "icons" / "v2"
TMP = pathlib.Path("/tmp/playgama-art")
LW, LH = 1600, 1200
PW, PH = 1200, 1600
SHOT_W = 1280


def fetch(url, out):
    out.parent.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=60) as r, open(out, "wb") as f:
        f.write(r.read())
    return out


def poster(art, out, w, h):
    """Art fitted whole, the rest of the frame the same art blurred and darkened."""
    shot = art.convert("RGB")
    s = min(w / shot.width, h / shot.height)
    fg = shot.resize((max(1, round(shot.width * s)), max(1, round(shot.height * s))), Image.LANCZOS)
    cs = max(w / shot.width, h / shot.height)
    bg = shot.resize((max(1, round(shot.width * cs)), max(1, round(shot.height * cs))), Image.LANCZOS)
    bg = bg.crop(((bg.width - w) // 2, (bg.height - h) // 2, (bg.width - w) // 2 + w, (bg.height - h) // 2 + h))
    bg = ImageEnhance.Brightness(bg.filter(ImageFilter.GaussianBlur(36))).enhance(0.55)
    bg.paste(fg, ((w - fg.width) // 2, (h - fg.height) // 2))
    bg.save(out, "WEBP", quality=90, method=6)
    return out


def make(slug, record, force=False):
    outs = [SHOTS / ("%s-1-v1.webp" % slug), POSTERS / ("%s-l.webp" % slug),
            POSTERS / ("%s-p.webp" % slug), ICONS / ("%s-240.webp" % slug),
            ICONS / ("%s-120.webp" % slug)]
    if not force and any(p.exists() for p in outs):
        print("%s: art already there, left alone" % slug)
        return outs
    imgs = record.get("images") or []
    if len(imgs) < 2:
        # Some Playgama pages ship no square icon at all - only the key art. The icon is then the
        # art's own centre square, cut from the game's picture rather than taken from anywhere else.
        if len(imgs) == 1 and CROP_ICON:
            art_p = fetch(imgs[0], TMP / ("%s-art.png" % slug))
            art = Image.open(art_p).convert("RGB")
            side = min(art.width, art.height)
            left = (art.width - side) // 2
            top = (art.height - side) // 2
            icon = art.crop((left, top, left + side, top + side))
            shot = art.resize((SHOT_W, round(art.height * SHOT_W / art.width)), Image.LANCZOS)
            shot.save(outs[0], "WEBP", quality=90, method=6)
            poster(art, outs[1], LW, LH)
            poster(art, outs[2], PW, PH)
            icon.resize((240, 240), Image.LANCZOS).save(outs[3], "WEBP", quality=92, method=6)
            icon.resize((120, 120), Image.LANCZOS).save(outs[4], "WEBP", quality=92, method=6)
            print("%s: no icon on the page, centre square of the key art used (shot %dx%d)"
                  % (slug, shot.width, shot.height))
            return outs
        raise SystemExit("%s: the record carries %d image(s), need the key art and the icon" % (slug, len(imgs)))
    art_p = fetch(imgs[0], TMP / ("%s-art.png" % slug))
    icon_p = fetch(imgs[1], TMP / ("%s-icon.png" % slug))
    art = Image.open(art_p).convert("RGB")
    shot = art.resize((SHOT_W, round(art.height * SHOT_W / art.width)), Image.LANCZOS)
    shot.save(outs[0], "WEBP", quality=90, method=6)
    poster(art, outs[1], LW, LH)
    poster(art, outs[2], PW, PH)
    icon = Image.open(icon_p).convert("RGB")
    icon.resize((240, 240), Image.LANCZOS).save(outs[3], "WEBP", quality=92, method=6)
    icon.resize((120, 120), Image.LANCZOS).save(outs[4], "WEBP", quality=92, method=6)
    print("%s: shot %dx%d, posters %dx%d and %dx%d, icons 240 and 120"
          % (slug, shot.width, shot.height, LW, LH, PW, PH))
    return outs


def main():
    args = sys.argv[1:]
    force = "--force" in args
    args = [a for a in args if a != "--force"]
    rec_path = None
    if "--from-record" in args:
        i = args.index("--from-record")
        rec_path = pathlib.Path(args[i + 1])
        del args[i:i + 2]
    if not rec_path or not args:
        print(__doc__)
        return 2
    records = {g["slug"]: g for g in json.loads(rec_path.read_text(encoding="utf-8"))}
    for slug in args:
        if slug not in records:
            print("%s: not in the record" % slug)
            continue
        make(slug, records[slug], force)
    return 0


if __name__ == "__main__":
    sys.exit(main())
