#!/usr/bin/env python3
"""Point the six GameMonetize games at the preloader player that fires ads.

The .co player is their direct-link build: it only requests an ad if the game asks for one, which
none of these six do, so the pages earned nothing. The .games preloader player is their other
official variant and requests one. The 18 pages are committed files whose one-off generators are
not part of the build, so the swap lives here, as one edit, wired into the build.
"""
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
OLD, NEW = "html5.gamemonetize.co", "html5.gamemonetize.games"
SLUGS = ["colony-flow", "spin-unlock", "erase-the-extra-part", "sands-of-anubis", "scampurr", "duckling-rush-io"]


def main() -> int:
    n = 0
    for lang in ("", "ar/", "fr/"):
        for slug in SLUGS:
            p = ROOT / ("%sgame/%s/index.html" % (lang, slug))
            if not p.exists():
                print("fix_gm_host: missing %s" % p.relative_to(ROOT))
                return 1
            s = p.read_text(encoding="utf-8")
            if OLD not in s:
                continue
            p.write_text(s.replace(OLD, NEW), encoding="utf-8")
            n += 1
    print("fix_gm_host: %d pages now on %s" % (n, NEW))
    return 0


if __name__ == "__main__":
    sys.exit(main())
