#!/usr/bin/env python3
"""isFamilyFriendly on the ten new game pages only (main's 08:00 call, 8 December 2026).

false on the six violent ones, true stays on the three that are fine, and worms-zone drops
the field: its fact row says online arena with many players, so neither value is honest.
Every other page keeps its current value until main says otherwise.

Run from the repo root: python3 tools/gen/fix_family_friendly.py
"""
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
FALSE = ["1941-frozen-front", "brutal-zombies", "stickman-archero-fight",
         "stickman-street-fighting", "war-the-knights", "wild-west-gun-game"]
TRUE_STAYS = ["cat-clicker", "flip-trickster-parkour-simulator", "turbo-dismounting"]
DROP = []  # worms-zone retired to the shooting category on 10 Dec; its page is gone
LANGS = {"en": "game", "ar": "ar/game", "fr": "fr/game"}
FIELD = '"isFamilyFriendly": true'


def edit(path, slug):
    p = ROOT / path
    t = p.read_text(encoding="utf-8")
    if slug in DROP:
        # fix_jsonld writes the field last, so it can sit with the comma on either side.
        for old in (FIELD + ", ", ", " + FIELD):
            if old in t:
                if t.count(old) != 1:
                    raise SystemExit("%s: %d occurrences" % (path, t.count(old)))
                p.write_text(t.replace(old, ""), encoding="utf-8")
                return "dropped"
        if FIELD in t:
            raise SystemExit("%s: field present but not comma-separated as expected" % path)
        return "already dropped"
    if slug in TRUE_STAYS:
        return "true stays"
    if '"isFamilyFriendly": false' in t:
        return "already false"
    if t.count(FIELD) != 1:
        raise SystemExit("%s: %d occurrences of %s" % (path, t.count(FIELD), FIELD))
    p.write_text(t.replace(FIELD, '"isFamilyFriendly": false'), encoding="utf-8")
    return "false"


def main():
    for slug in FALSE + TRUE_STAYS + DROP:
        out = []
        for lang, base in LANGS.items():
            out.append("%s=%s" % (lang, edit("%s/%s/index.html" % (base, slug), slug)))
        print("%-32s %s" % (slug, " ".join(out)))


if __name__ == "__main__":
    main()
