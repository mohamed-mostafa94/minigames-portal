#!/usr/bin/env python3
"""The featured row shows the same framed tile as the grid, at the size the row needs.

The grid uses the 120px framed tiles; the 240px files are unframed, which is why two featured
cards bled to the tile edge. This frames the four featured games at 480 with the same framed()
path every other tile goes through, so band, radius and hairline are identical.
"""
import sys
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "tools" / "gen"))
import make_tiles  # noqa: E402

import fix_featured_row  # noqa: E402
SLUGS = [slug for slug, _href, _icon in fix_featured_row.plan()]
OWN_SRC = {"alnaji": ROOT / "assets" / "own" / "alnaji-tile-src.png",
           "arrowmiz": ROOT / "assets" / "own" / "arrowmiz-tile-src.png"}
SIZES = (240, 480)
made = 0
for slug in SLUGS:
    try:
        data = OWN_SRC[slug].read_bytes() if slug in OWN_SRC else make_tiles.raw(slug)
    except Exception as e:  # a publisher icon we do not have cached
        print("fix_featured_tiles: %s skipped (%s)" % (slug, e))
        continue
    import io
    from PIL import Image
    img = Image.open(io.BytesIO(data))
    for SIZE in SIZES:
        out = make_tiles.framed(img, SIZE)
        # a framed tile is a new image at that size: v2, so no unframed v1 is ever served again
        path = ROOT / "assets" / "icons" / ("%s-%d.v2.webp" % (slug, SIZE))
        buf = io.BytesIO()
        out.save(buf, "WEBP", quality=92, method=6)
        new = buf.getvalue()
        if not path.exists() or path.read_bytes() != new:
            path.write_bytes(new)
            made += 1
print("fix_featured_tiles: %d framed tiles written at %s px" % (made, SIZES))
