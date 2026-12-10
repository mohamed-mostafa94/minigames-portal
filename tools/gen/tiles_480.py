#!/usr/bin/env python3
"""Land a batch of 480-square frameless covers as the site's two tile files.

The covers arrive as art to the edges at 480 square, one webp per game, with a manifest that
names the slug and the file. Every page asks for /assets/icons/<slug>-{240,120}.vN.webp, so a
batch is two resizes per game at a new version number and nothing else: the frame is drawn by
CSS (tools/gen/fix_tile_frame.py), so the artwork stays frameless.

Nothing is upscaled: a source smaller than the target is written at its own size. The version
is the next one above whatever exists for that slug, and fix_tile_versions.py repoints the
pages at it afterwards.

    python3 tools/gen/tiles_480.py --zip Z --manifest M [--dry]
"""
import argparse, csv, hashlib, io, json, pathlib, re, zipfile
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
ICONS = ROOT / "assets" / "icons"
TILES = ROOT / "tools" / "gen" / "tiles.json"
VER = re.compile(r"^(.+)-(120|240)\.v(\d+)\.webp$")


def versions():
    out = {}
    for p in ICONS.iterdir():
        m = VER.match(p.name)
        if m:
            out[m.group(1)] = max(out.get(m.group(1), 0), int(m.group(3)))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--zip", required=True)
    ap.add_argument("--manifest", required=True)
    ap.add_argument("--dry", action="store_true")
    a = ap.parse_args()
    rows = list(csv.DictReader(open(a.manifest, encoding="utf-8")))
    ver = versions()
    tiles = json.loads(TILES.read_text(encoding="utf-8"))
    wrote, skipped = [], []
    with zipfile.ZipFile(a.zip) as z:
        names = {n.split("/")[-1]: n for n in z.namelist()}
        for r in rows:
            slug, fn = r["slug"], r["file"]
            if fn not in names:
                skipped.append((slug, "missing from zip"))
                continue
            data = z.read(names[fn])
            im = Image.open(io.BytesIO(data)).convert("RGB")
            n = ver.get(slug, 0) + 1
            for size in (240, 120):
                dst = ICONS / ("%s-%d.v%d.webp" % (slug, size, n))
                if dst.exists():
                    skipped.append((slug, "exists " + dst.name))
                    continue
                w, h = im.size
                s = min(1.0, size / max(w, h))
                out = im.resize((max(1, round(w * s)), max(1, round(h * s))), Image.LANCZOS) if s < 1 else im.copy()
                if not a.dry:
                    out.save(dst, "WEBP", quality=84, method=6)
                wrote.append(dst.name)
            tiles.setdefault(slug, {})["src"] = hashlib.sha1(data).hexdigest()
            tiles[slug]["480"] = 480
    if not a.dry:
        TILES.write_text(json.dumps(dict(sorted(tiles.items())), indent=1) + "\n", encoding="utf-8")
    print("wrote %d tile files for %d games, skipped %d" % (len(wrote), len(wrote) // 2, len(skipped)))
    for s in skipped[:10]:
        print("  skip", s)


if __name__ == "__main__":
    main()
