"""Every card points at the icon file the live site serves.

Sixty publisher originals were never carried into this tree, so 180 cards fell
back to an older or generated version of the icon: arrowmiz showed v3 where the
owner's site shows v12, the one with the fish. The map in card_icon_map.json is
read from the live site, so a card ends up exactly where the owner's card points
today - nothing is chosen here.

Listing pages only: the game page keeps the generated tile, which is where the
owner wants it.
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
MAP = json.load(open(ROOT / "tools/gen/card_icon_map.json", encoding="utf-8"))
REF = re.compile(r'/assets/icons/([a-z0-9\-]+)-(120|240|480)\.v\d+\.\w+')


def pages():
    out = [ROOT / "index.html", ROOT / "games/index.html",
           ROOT / "ar/index.html", ROOT / "ar/games/index.html",
           ROOT / "fr/index.html", ROOT / "fr/games/index.html"]
    for lang in ("", "ar/", "fr/"):
        out += sorted((ROOT / lang / "category").glob("*/index.html"))
        out += sorted((ROOT / lang / "search").glob("index.html"))
    return [p for p in out if p.exists()]


def main():
    changed = refs = 0
    unknown = set()
    for page in pages():
        s = old = page.read_text(encoding="utf-8")
        def sub(m):
            nonlocal refs
            key = "%s-%s" % (m.group(1), m.group(2))
            target = MAP.get(key)
            if not target:
                unknown.add(key)
                return m.group(0)
            if not (ROOT / "assets/icons" / target).exists():
                unknown.add(key + " (file missing)")
                return m.group(0)
            new = "/assets/icons/" + target
            if new != m.group(0):
                refs += 1
            return new
        s = REF.sub(sub, s)
        if s != old:
            page.write_text(s, encoding="utf-8")
            changed += 1
    print("card art: %d references repointed to the live file, on %d pages" % (refs, changed))
    if unknown:
        print("  no row in the map, left alone: %d %s" % (len(unknown), sorted(unknown)[:6]))


if __name__ == "__main__":
    main()
