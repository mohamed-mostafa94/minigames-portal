#!/usr/bin/env python3
"""Make the VideoGame schema say what the page actually is.

Two fields were written once into tools/gen/template/*.tpl and copied to every game page:

  operatingSystem  "Any"          every game runs in a browser, so say so
  playMode         "SinglePlayer" wrong for a game whose own listing is two-player

The operating system is the same for every game, so the template now carries the right value and
this script fixes the pages already built. playMode cannot live in a shared template: it depends
on the game, so it is corrected here from the catalogue's own two-player listing. Idempotent.

    python3 tools/gen/fix_playmode.py [--check]
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = ("", "ar/", "fr/")


def two_player_slugs():
    data = json.loads((ROOT / "tools/gen/catalogue.json").read_text(encoding="utf-8"))
    games = data["games"] if isinstance(data, dict) else data
    return {g["slug"] for g in games if "two-player" in (g.get("listed_in") or [])}


def main(argv):
    check = "--check" in argv
    two = two_player_slugs()
    changed = 0
    multi = 0
    for pre in LANGS:
        for page in sorted((ROOT / pre / "game").glob("*/index.html")):
            slug = page.parent.name
            s = page.read_text(encoding="utf-8")
            new = s.replace('"operatingSystem": "Any"', '"operatingSystem": "Web Browser"')
            if slug in two:
                new = new.replace('"playMode": "SinglePlayer"', '"playMode": "MultiPlayer"')
                if '"playMode": "MultiPlayer"' in new and '"playMode": "MultiPlayer"' not in s:
                    multi += 1
            if new != s:
                changed += 1
                if not check:
                    page.write_text(new, encoding="utf-8")
    print("%d page(s) %s, %d now MultiPlayer (two-player listing: %d games)"
          % (changed, "would change" if check else "updated", multi, len(two)))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
