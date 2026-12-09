#!/usr/bin/env python3
"""A page that exists in one language must exist in all three.

A single missing language is invisible: the page is fine in the two you look at, the third 404s,
and nothing in the build notices. This fails the build instead.

The games-like hub and its child pages are en+ar by instruction and are listed as the one
exception; they are reported, not failed.
"""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
# en+ar by decision, not by accident: the hub pages were written in two languages on purpose,
# and towam-privacy stays on its own. Neither is a gap the build should fail on.
BY_DECISION = ("games-like", "towam-privacy")
# Not pages of the site: the root index is the home (its localisations are the ar/ and fr/
# directories themselves), dist is build output, and play, play-ext and arena are the bundled
# games and the technical frames that host them.
NOT_A_PAGE = ("index.html", "ar/index.html", "fr/index.html",
              "dist/", "play/", "play-ext/", "arena/")


def rel_pages(lang):
    base = ROOT if not lang else ROOT / lang
    out = set()
    for pat in ("game/*/index.html", "category/*/index.html", "tag/*/index.html", "*/index.html"):
        for p in base.glob(pat):
            out.add(str(p.relative_to(base)))
    return out


def main():
    en, ar, fr = rel_pages(""), rel_pages("ar"), rel_pages("fr")
    bad, excused = [], 0
    for rel in sorted(en | ar | fr):
        if rel.startswith(BY_DECISION):
            excused += 1
            continue
        if rel in NOT_A_PAGE or rel.startswith(tuple(x for x in NOT_A_PAGE if x.endswith("/"))):
            continue
        have = [name for name, s in (("en", en), ("ar", ar), ("fr", fr)) if rel in s]
        if len(have) != 3:
            missing = [name for name in ("en", "ar", "fr") if name not in have]
            bad.append((rel, ",".join(have), ",".join(missing)))
    print("check_language_parity: %d page paths, %d missing a language, %d excused"
          % (len(en | ar | fr), len(bad), excused))
    for rel, have, missing in bad:
        print("  MISSING %s has [%s] needs [%s]" % (rel, have, missing))
    if bad:
        raise SystemExit("check_language_parity: %d pages are not in all three languages" % len(bad))


if __name__ == "__main__":
    main()
