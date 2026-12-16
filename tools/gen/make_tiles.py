#!/usr/bin/env python3
"""The house frame on every game tile, from the publisher's own icon.

The grid showed the publishers' raw artwork, each in its own palette and shape, which reads as a
directory of other people's pictures rather than as one site. This puts one frame around all of
them: a cream band, a rounded outer mask, and a hairline on the band's inner edge. The game's own
image sits inside untouched and at full size, because the icon is the publisher's and a player who
clicks an invented picture gets something else.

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

ROOT = pathlib.Path(__file__).resolve().parents[2]
ICONS = ROOT / "assets" / "icons"
CACHE = ROOT / ".cache" / "icons"
CATALOGUE = ROOT / "tools" / "gen" / "catalogue.json"
MANIFEST = ROOT / "tools" / "gen" / "tiles.json"
PLACEHOLDERS = {"duckling-rush-io", "erase-the-extra-part", "sands-of-anubis"}
ICON_URL = "https://img.gamepix.com/games/{s}/icon/{s}.png"
CREAM, HAIR = (250, 243, 225), (120, 105, 80)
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
    M = n * SS
    bw = int(M * BAND)
    R = int(M * RADIUS)
    s = M - 2 * bw
    ri = max(R - bw, 8)
    out = Image.new("RGBA", (M, M), (0, 0, 0, 0))
    ImageDraw.Draw(out).rounded_rectangle((0, 0, M - 1, M - 1), R, fill=CREAM + (255,))
    art = img.convert("RGBA").resize((s, s), Image.LANCZOS)
    inner = Image.new("RGBA", (s, s), CREAM + (255,))
    inner.alpha_composite(art)
    mask = Image.new("L", (s, s), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, s - 1, s - 1), ri, fill=255)
    out.paste(inner, (bw, bw), mask)
    ov = Image.new("RGBA", (M, M), (0, 0, 0, 0))
    h = SS // 2
    ImageDraw.Draw(ov).rounded_rectangle((bw - h, bw - h, M - bw + h - 1, M - bw + h - 1),
                                         ri + h, outline=HAIR + (70,), width=SS)
    out.alpha_composite(ov)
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
