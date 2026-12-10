#!/usr/bin/env python3
"""Point the cards back at the publisher's own logo art.

The card image outside the game page is the game's logo, not a generated tile: our generated
tiles replaced all 372 of the publisher originals on 10 Dec, and the owner wants the logos back
on the cards while the generated tile and the in-game screenshot stay inside the game page.

tools/gen/restore-card-map.csv names, per slug, the surviving original file. Nothing is rebuilt:
each reference /assets/icons/<slug>-{120,240}.vN.webp is rewritten to the same size of that
original, so the change is a pointer and reverses with one commit. A slug with no row is left
exactly as it is and reported, never guessed.

    python3 tools/gen/restore_card_art.py [--dry]
"""
import argparse
import csv
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
ICONS = ROOT / "assets" / "icons"
MAP = ROOT / "tools" / "gen" / "restore-card-map.csv"
REF = re.compile(r"/assets/icons/([a-z0-9\-]+)-(120|240)\.v\d+\.webp")


def load():
    """slug -> {size: version} for the publisher's own art, per size.

    latest_original names the surviving original at 240. all_versions lists every version on disk
    with our generated ones starred, so the newest unstarred version is the publisher's own. The
    two sizes do not always sit on the same number, so the version is chosen per size from the
    files that actually exist; a size with no unstarred file falls back to the newest file of that
    size and says so.
    """
    out, fell_back = {}, []
    disk = {}
    for f in ICONS.iterdir():
        m = re.match(r"(.+)-(120|240)\.v(\d+)\.webp$", f.name)
        if m:
            disk.setdefault(m.group(1), {}).setdefault(m.group(2), set()).add(int(m.group(3)))
    for r in csv.DictReader(MAP.open(encoding="utf-8")):
        slug = r["slug"]
        m = re.match(r"(.+)-(120|240)\.v(\d+)\.webp$", r["latest_original"])
        if not m:
            continue
        base = m.group(1)
        own = set()
        for part in (r.get("all_versions") or "").split(","):
            part = part.strip()
            if part and not part.endswith("*"):
                v = re.match(r"v(\d+)$", part)
                if v:
                    own.add(int(v.group(1)))
        pick = {}
        for size in ("120", "240"):
            have = disk.get(base, {}).get(size, set())
            cand = sorted(have & own)
            if cand:
                pick[size] = cand[-1]
            elif have:
                pick[size] = max(have)
                fell_back.append("%s/%s" % (slug, size))
        if pick:
            out[slug] = (base, pick)
    return out, fell_back


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry", action="store_true")
    a = ap.parse_args()
    table, fell_back = load()
    pages = (list(ROOT.glob("game/*/index.html")) + list(ROOT.glob("ar/game/*/index.html"))
             + list(ROOT.glob("fr/game/*/index.html")) + [ROOT / "index.html"]
             + list(ROOT.glob("ar/index.html")) + list(ROOT.glob("fr/index.html"))
             + list(ROOT.glob("category/*/index.html")) + list(ROOT.glob("ar/category/*/index.html"))
             + list(ROOT.glob("fr/category/*/index.html")) + list(ROOT.glob("games/index.html"))
             + list(ROOT.glob("ar/games/index.html")) + list(ROOT.glob("fr/games/index.html")))
    changed = refs = 0
    unknown = set()
    for p in pages:
        if not p.exists():
            continue
        t = p.read_text(encoding="utf-8")
        def sub(m):
            nonlocal refs
            slug, size = m.group(1), m.group(2)
            if slug not in table:
                unknown.add(slug)
                return m.group(0)
            base, pick = table[slug]
            ver = pick.get(size)
            if ver is None:
                unknown.add(slug + " (no " + size + " art)")
                return m.group(0)
            target = "%s-%s.v%d.webp" % (base, size, ver)
            if not (ICONS / target).exists():
                unknown.add(slug + " (no " + target + ")")
                return m.group(0)
            refs += 1
            return "/assets/icons/" + target
        new = REF.sub(sub, t)
        if new != t:
            changed += 1
            if not a.dry:
                p.write_text(new, encoding="utf-8")
    print("card art repointed: %d references on %d pages%s" % (refs, changed, " (dry)" if a.dry else ""))
    if fell_back:
        print("fell back to the newest file of that size (no unstarred one on disk): %s" % fell_back)
    if unknown:
        print("left alone, no row in the map: %d slugs: %s" % (len(unknown), sorted(unknown)[:10]))


if __name__ == "__main__":
    main()
