#!/usr/bin/env python3
"""Every game that has a page and art must have a poster, and the poster must not appear by itself.

The poster is assets/posters/<slug>-l.webp and it is made by tools/gen/fix_poster_crop.py, on
purpose, by a person. It is never generated during a build: a page's picture changing because
someone ran the build is the kind of change nobody asked for.

So this gate does not build anything. It fails when a game has art (assets/shots/<slug>-1-v*.webp)
and no poster, and it names the games.

The denominator is games with a page, not games with art. Art with no page is art nobody can see:
on 14 Dec 2026 this gate printed "539 posters" while 26 of those posters belonged to games with no
page in any language, so the number said the site was covered when a visitor could reach 513 of
them. Games with art and no page are reported on the same line and never counted, because a poster
for an unpublished game is not coverage - it is a file waiting for a page. Known misses live in poster_missing_debt.txt - debt, not an exception - so the build is not
blocked by what already exists. The file carries its own count, and the gate prints it on every
build: a debt file whose size changed without the count line changing is an error, so debt can only
move on purpose. An entry whose poster has since been made is reported, so the file shrinks instead
of quietly lying.

  check_posters.py            exit 1 when a game has art and no poster that is not already debt
  check_posters.py --list     print every game with art and no poster, and exit 0
"""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SHOTS, POSTERS = ROOT / "assets/shots", ROOT / "assets/posters"
DEBT = pathlib.Path(__file__).resolve().parent / "poster_missing_debt.txt"


def games_with_art():
    out = {}
    for f in SHOTS.glob("*-1-v*.webp"):
        m = re.match(r"(.+)-1-v\d+\.webp$", f.name)
        if m:
            out.setdefault(m.group(1), f.name)
    return out


def has_page(slug):
    return any((ROOT / lang / "game" / slug / "index.html").exists() for lang in ("", "ar", "fr"))


def posters():
    # A poster's filename changes with its content: assets/*.webp is served immutable for a year,
    # so the same name would keep showing the old picture (Main, 14 Dec 2026 19:34). <slug>-l.webp,
    # -l2.webp and -l3.webp are the same poster at different revisions.
    return {m.group(1) for m in (re.match(r"(.+)-l\d*\.webp$", f.name) for f in POSTERS.glob("*-l*.webp")) if m}


def debt():
    if not DEBT.exists():
        return set(), None
    lines = DEBT.read_text(encoding="utf-8").splitlines()
    recorded = None
    for l in lines:
        m = re.match(r"#\s*count:\s*(\d+)", l)
        if m:
            recorded = int(m.group(1))
    return {l.split("#")[0].strip() for l in lines if l.split("#")[0].strip()}, recorded


def main():
    art, have, kn = games_with_art(), posters(), debt()[0]
    recorded = debt()[1]
    art_page = {s: f for s, f in art.items() if has_page(s)}
    art_nopage = {s: f for s, f in art.items() if s not in art_page}
    missing = sorted(set(art_page) - have)
    if "--list" in sys.argv:
        for s in missing:
            print(s)
        return 0
    new = [s for s in missing if s not in kn]
    stale = sorted(s for s in kn if s in have)
    print("posters: %d games with art and a page, %d posters, %d missing | debt %d entries "
          "(file records %s) | new %d | %d games with art and no page (%d of them have a poster, "
          "not counted)"
          % (len(art_page), len(have & set(art_page)), len(missing), len(kn), recorded, len(new),
             len(art_nopage), len(set(art_nopage) & have)))
    for s in new:
        print("  NO POSTER: %s (art: %s)" % (s, art[s]))
    for s in sorted(set(art_nopage) & have):
        print("  NO PAGE, so this poster reaches nobody: %s" % s)
    for s in stale:
        print("  KNOWN ENTRY NOW HAS A POSTER, remove it from poster_missing_debt.txt: %s" % s)
    if recorded is None:
        print("  DEBT FILE HAS NO '# count:' LINE - the count is what stops debt from growing quietly")
        return 1
    if len(kn) != recorded:
        print("  DEBT FILE CHANGED SIZE: it records %d entries, it now has %d."
              % (recorded, len(kn)))
        print("  Update the '# count:' line in the same commit as the change. Debt moves on purpose.")
        return 1
    if new:
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
