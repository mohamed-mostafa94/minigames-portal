#!/usr/bin/env python3
"""Make a 4:3 card image from a square icon, and say which icons cannot be made that way.

Main, 19 Dec 2026: the 4:3 card is not a new icon run. Take the square file, take its leftmost
1px column and its rightmost 1px column, scale each horizontally to the padding the 4:3 frame
needs, and append one to each side. That is seamless on a flat background and on a gradient,
because the appended strip is the icon's own edge colour.

An icon whose subject runs into the frame edge cannot be extended that way: the strip would smear
the subject. Those are reported, not guessed at - the template draws them as a blurred, darkened
copy of the icon behind the square icon.

    python3 tools/gen/make_43_icons.py --limit 6 --dry
    python3 tools/gen/make_43_icons.py                 # writes assets/icons/<slug>-43.png
    python3 tools/gen/make_43_icons.py --json          # writes tools/gen/icon43.json for the build

Exit: 0 wrote or checked, 2 nothing to do (no source icons found).
"""
import argparse, json, pathlib, sys
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parents[2]
ICONS = ROOT / "assets" / "icons"
OUT_JSON = ROOT / "tools" / "gen" / "icon43.json"
TARGET = 4 / 3


def edge_verdict(slug, verdicts):
    """The edge decision belongs to the desk, not to this file.

    Main, 19 Dec 2026: my test asked "is the edge column a constant colour" and the desk's asks
    "does the outer band match the band inside it". The second is the one that matters, because a
    smooth gradient edge is not constant and still stretches perfectly - my test called three good
    icons bad. So this function reads the desk's edgecheck verdict and never invents one: a slug
    with no verdict is reported as unknown and skipped rather than guessed at.
    """
    v = verdicts.get(slug)
    return v if v in ("none", "minor", "subject-at-edge") else "unknown"


def extend(im, out_h):
    """Square icon -> 4:3 by repeating its edge columns outward."""
    im = im.convert("RGBA")
    w, h = im.size
    pad = int(round((h * TARGET - w) / 2))
    if pad <= 0:
        return im.resize((int(round(h * TARGET)), h), Image.LANCZOS)
    left = im.crop((0, 0, 1, h)).resize((pad, h), Image.NEAREST)
    right = im.crop((w - 1, 0, w, h)).resize((pad, h), Image.NEAREST)
    canvas = Image.new("RGBA", (pad + w + pad, h), (0, 0, 0, 0))
    canvas.paste(left, (0, 0))
    canvas.paste(im, (pad, 0))
    canvas.paste(right, (pad + w, 0))
    return canvas


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--dry", action="store_true")
    ap.add_argument("--json", action="store_true", help="write tools/gen/icon43.json")
    ap.add_argument("--verdicts", default="",
                    help="edgecheck verdicts, one line per slug: '<slug> <none|minor|subject-at-edge>'")
    a = ap.parse_args()
    # the desk's format, not ours: one line per slug, slug then the verdict word, nothing else
    verdicts = {}
    if a.verdicts:
        for line in pathlib.Path(a.verdicts).read_text(encoding="utf-8").splitlines():
            parts = line.split()
            if len(parts) == 2 and parts[1] in ("none", "minor", "subject-at-edge"):
                verdicts[parts[0]] = parts[1]
    sources = sorted(p for p in ICONS.glob("*-240.v15.webp"))
    if not sources:
        print("no *-240.v15.webp sources", file=sys.stderr)
        return 2
    if a.limit:
        sources = sources[:a.limit]
    made, touched, rows = 0, [], {}
    for src in sources:
        slug = src.name[: -len("-240.v15.webp")]
        dst = ICONS / ("%s-43.png" % slug)
        im = Image.open(src)
        verdict = edge_verdict(slug, verdicts)
        rows[slug] = {"file": "/assets/icons/%s-43.png" % slug, "edge": verdict != "none"}
        if verdict != "none":
            touched.append((slug, verdict))
            continue
        if a.dry:
            made += 1
            continue
        extend(im, im.size[1]).save(dst, "PNG", optimize=True)
        made += 1
    if a.json:
        OUT_JSON.write_text(json.dumps(rows, indent=0, sort_keys=True), encoding="utf-8")
        print("wrote", OUT_JSON, len(rows), "slugs")
    print("sources %d | made %d | not made %d %s" % (
        len(sources), made, len(touched), touched[:6]))
    return 0


if __name__ == "__main__":
    sys.exit(main())
