#!/usr/bin/env python3
"""The game tile: the publisher's own icon, full-bleed, at the card size.

The grid showed the publishers' raw artwork, each in its own palette and shape, which reads as a
directory of other people's pictures rather than as one site. The frame that used to unify them is
gone: it was drawn here in the file and again in CSS, and the two never lined up, so some tiles
looked framed and some did not. The card's edge is the site's job; this writes the art alone, to
the edge, square, on the plate colour.

Never upscaled: the raw icon is fetched at its own size, and a 240 tile is only written when the
source has 240 pixels or more. A source with fewer is written at its own size, so a soft tile is
soft by origin rather than by our rendering.

Three games have a publisher placeholder instead of an icon; they keep whatever tile they have.

Idempotent by content: a tile is written only when the framed bytes differ from the newest version
on disk, and the new version is one above it. A rebuild that changes nothing writes nothing.

    python3 tools/gen/make_tiles.py [--limit N] [--only SLUG ...]
"""
import hashlib
import io
import os
import re
import json
import pathlib
import sys
import urllib.request
from concurrent.futures import ThreadPoolExecutor

from PIL import Image, ImageDraw

from tile_gate import border_fraction

ROOT = pathlib.Path(__file__).resolve().parents[2]
ICONS = ROOT / "assets" / "icons"
CACHE = ROOT / ".cache" / "icons"
CATALOGUE = ROOT / "tools" / "gen" / "catalogue.json"
MANIFEST = ROOT / "tools" / "gen" / "tiles.json"
PLACEHOLDERS = {"duckling-rush-io", "erase-the-extra-part", "sands-of-anubis"}
ICON_URL = "https://img.gamepix.com/games/{s}/icon/{s}.png"
CREAM, HAIR = (250, 243, 225), (120, 105, 80)
# The publisher's CDN answers with this image for a game it does not host, and our own-art chain
# ended up writing it too (43 files in assets/icons, 18 Dec 2026). A tile built from it is a card
# with a grey picture icon on it, so the fetch counts as a failure and nothing is written.
PLACEHOLDER_SHA1 = "c4d1420a69ddae5f757a8a94819ee72b74933824"
PLACEHOLDER_MD5 = "284714fd67e21a24f6124c17eec91090"
PLATE = (230, 233, 239)   # the card plate, #E6E9EF
BAND, RADIUS, SS = 0.045, 0.20, 4
SIZES = (120, 240)


# Our own games have no publisher icon to fetch: their art is in the repo.
OWN = {"alnaji": ROOT / "assets" / "own" / "alnaji-tile-src.png"}
# A Playgama game has no GamePix icon: ICON_URL returns the same placeholder for every one of
# them, which put one wrong picture on every Playgama card (measured 15 Dec 2026: eight slugs,
# one src). Their own icon is already in the repo as icons/v2/<slug>-240.webp.
PLAYGAMA_CATALOGUE = ROOT / "tools" / "gen" / "playgama_catalogue.json"


def _playgama_slugs():
    try:
        data = json.loads(PLAYGAMA_CATALOGUE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return set()
    return {g["slug"] for g in data if isinstance(g, dict) and g.get("slug")}


PLAYGAMA = _playgama_slugs()


def raw(slug):
    """The publisher's icon bytes, cached so a rebuild does not need the network."""
    if slug in OWN:
        return OWN[slug].read_bytes()
    if slug in PLAYGAMA:
        local = ICONS / "v2" / ("%s-240.webp" % slug)
        if local.exists():
            return local.read_bytes()
    f = CACHE / ("%s.png" % slug)
    if f.exists():
        return f.read_bytes()
    data = urllib.request.urlopen(ICON_URL.format(s=slug), timeout=30).read()
    CACHE.mkdir(parents=True, exist_ok=True)
    f.write_bytes(data)
    return data


def _safe_raw(slug):
    try:
        return raw(slug)
    except Exception:
        return None


def framed(img, n):
    """Full-bleed tile: the artwork reaches all four edges, square, with no frame and no
    rounded corner.

    The card's edge belongs to the site (the tile is clipped to the card radius in CSS),
    so a tile that paints its own cream band and its own rounding shows a second edge on
    top of the site's, and the two never line up: that is what read as some tiles framed
    and some not. Nothing is drawn here except the art.

    Transparency is flattened onto the card plate colour rather than left transparent or
    filled white, so a publisher's transparent margin reads as the plate it sits on and
    never as a white or see-through edge.
    """
    M = n * SS
    art = img.convert("RGBA")
    w, h = art.size
    side = min(w, h)
    art = art.crop(((w - side) // 2, (h - side) // 2,
                    (w + side) // 2, (h + side) // 2)).resize((M, M), Image.LANCZOS)
    out = Image.new("RGBA", (M, M), PLATE + (255,))
    out.alpha_composite(art)
    # A publisher's icon can carry a cream border of its own. Trim inward until the tile passes the
    # gate (tools/gen/tile_gate.py): 3% of the short side per pass, at most eight passes, so a tile
    # that keeps failing is still written but tile_gate.py rejects it and it does not go out.
    for _ in range(8):
        if border_fraction(out) <= 0.006:
            break
        d = max(2, int(round(min(out.size) * 0.03)))
        out = out.crop((d, d, out.size[0] - d, out.size[1] - d))
    return out.resize((n, n), Image.LANCZOS)


def newest(slug, size):
    best = None
    for p in ICONS.glob("%s-%d.v*.webp" % (slug, size)):
        try:
            v = int(p.name.rsplit(".v", 1)[1].split(".")[0])
        except (IndexError, ValueError):
            continue
        if best is None or v > best[0]:
            best = (v, p)
    return best


def write_webp(img, path):
    buf = io.BytesIO()
    img.save(buf, "WEBP", quality=92, method=6)
    path.write_bytes(buf.getvalue())
    return buf.getvalue()


def one(slug, rec=None, changed=None):
    """Frame one game's tiles. Returns (written, below source size, already current, failed)."""
    written = skipped = same = 0
    try:
        data = raw(slug)
        img = Image.open(io.BytesIO(data))
        img.load()
    except Exception:
        return 0, 0, 0, 1
    src = hashlib.sha1(data).hexdigest()
    if src == PLACEHOLDER_SHA1 or hashlib.md5(data).hexdigest() == PLACEHOLDER_MD5:
        return 0, 0, 0, 1          # the publisher's placeholder, not an icon
    if rec and rec.get("src") == src and all((ICONS / ("%s-%d.v%s.webp" % (slug, n, rec[str(n)]))).exists()
                                             for n in SIZES if str(n) in rec):
        return 0, 0, len(SIZES), 0          # source unchanged and its tiles are on disk
    w, h = img.size
    for size in SIZES:
        if w < size or h < size:
            skipped += 1
            continue
        buf = io.BytesIO()
        framed(img, size).save(buf, "WEBP", quality=92, method=6)
        body = buf.getvalue()
        cur = newest(slug, size)
        if cur and cur[1].read_bytes() == body:
            same += 1
            continue
        v = (cur[0] + 1) if cur else 1
        (ICONS / ("%s-%d.v%d.webp" % (slug, size, v))).write_bytes(body)
        written += 1
        if changed is not None:
            changed[(slug, size)] = v
        if rec is not None:
            rec[str(size)] = v
    if rec is not None:
        rec["src"] = src
    return written, skipped, same, 0


def sync_refs(changed):
    """Point the pages at the versions this run wrote.

    Writing a tile without this leaves a file nothing links to and the page keeps serving the
    older version: the step does the work and never delivers it. Only the slugs written in this
    run are touched, so a build that changes nothing rewrites nothing.
    """
    if not changed:
        return 0
    prefixes = {"/assets/icons/%s-%d.v" % (slug, size): v for (slug, size), v in changed.items()}
    pages = 0
    for p in ROOT.rglob("*.html"):
        rel = p.relative_to(ROOT)
        if rel.parts and rel.parts[0] in ("tools", "proto", "node_modules", "dist"):
            continue
        t = p.read_text(encoding="utf-8", errors="replace")
        n = t
        for prefix, v in prefixes.items():
            n = re.sub(re.escape(prefix) + r"\d+\.webp", "%s%d.webp" % (prefix, v), n)
        if n != t:
            p.write_text(n, encoding="utf-8")
            pages += 1
    return pages


def main():
    argv = sys.argv[1:]
    only = None
    if "--only" in argv:
        i = argv.index("--only")
        only = argv[i + 1:]
    limit = None
    if "--limit" in argv:
        limit = int(argv[argv.index("--limit") + 1])
    slugs = [g["slug"] for g in json.loads(CATALOGUE.read_text(encoding="utf-8"))["games"]]
    if only:
        slugs = [s for s in slugs if s in set(only)]
    slugs = [s for s in slugs if s not in PLACEHOLDERS]
    if limit:
        slugs = slugs[:limit]
    # Fetch what is not cached yet in parallel: the network is the slow half of this step, and
    # 218 icons one after another took longer than a build should. Framing stays sequential.
    missing = [s for s in slugs if not (CACHE / ("%s.png" % s)).exists()]
    if missing:
        with ThreadPoolExecutor(max_workers=12) as ex:
            list(ex.map(lambda sl: _safe_raw(sl), missing))
    written = skipped = same = failed = 0
    changed = {}
    # Sequential on purpose: a process pool hung here, and the whole pass takes about two
    # minutes, which is cheap next to a build that cannot finish.
    # kh-manifest-recover 2026-12-16: the manifest is a generated cache, not a source. A corrupt
    # one (a lost slug key leaves an orphan block, so json refuses the whole file) stopped the
    # build at this step. Read it when it parses; otherwise start empty and let this pass write
    # every entry again from the catalogue.
    try:
        manifest = json.loads(MANIFEST.read_text(encoding="utf-8")) if MANIFEST.exists() else {}
        if not isinstance(manifest, dict):
            raise ValueError("manifest is not a JSON object")
    except Exception as exc:
        print("make_tiles: manifest unreadable (%s); rebuilding it from the catalogue" % exc)
        manifest = {}
    for i, slug in enumerate(slugs):
        if i and i % 10 == 0:      # bank progress: a long pass must survive being cut short
            MANIFEST.write_text(json.dumps(manifest, indent=1, sort_keys=True) + "\n", encoding="utf-8")
        rec = manifest.setdefault(slug, {})
        w, sk, sa, fa = one(slug, rec, changed)
        written += w
        skipped += sk
        same += sa
        failed += fa
    MANIFEST.write_text(json.dumps(manifest, indent=1, sort_keys=True) + "\n", encoding="utf-8")
    refs = sync_refs(changed)
    print("make_tiles: %d written, %d already current, %d below source size, %d without an icon"
          " | refs updated on %d pages" % (written, same, skipped, failed, refs))


if __name__ == "__main__":
    main()
