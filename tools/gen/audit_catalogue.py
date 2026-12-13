#!/usr/bin/env python3
"""Report where the catalogue and the built pages disagree.

The chip numbers are not stored anywhere: b2.py recomputes them from GAMES, the
list in tools/gen/catalogue.json. The listings are built from the same list. So a
chip can only disagree with its page when a game page exists that the catalogue
does not carry, or the catalogue carries a category the page's listing does not
show.

This compares what the built pages actually list against what the catalogue says,
and names every game that is on a page but not in the catalogue. It changes
nothing.
"""
import json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
CATS = ("action", "arcade", "puzzle", "sports", "racing", "shooting", "strategy", "two-player")
# Games that are built on purpose but deliberately NOT offered: noindex and kept out of
# /games/. They are named here one by one so nobody can drop a page from the catalogue by
# accident and still see a green build. Adding a page to this set is a decision.
KNOWN_EXCLUDED = {
    "wiggly-whirl": "noindex,follow and not linked from /games/ - kept out of the catalogue on purpose (13 Dec 2026)",
}
GAME_LINK = re.compile(r'href="(?:https://boxgames\.online)?/game/([^"/]+)/"')


def listed(path):
    if not path.exists():
        return set()
    return set(GAME_LINK.findall(path.read_text(encoding="utf-8")))


def main():
    cat = json.load(open(ROOT / "tools/gen/catalogue.json", encoding="utf-8"))
    by = {g["slug"]: g for g in cat["games"]}
    pages = {p.parent.name for p in (ROOT / "game").glob("*/index.html")}
    all_listed = listed(ROOT / "games" / "index.html")

    # A page that is noindex and kept out of the /games/ listing is not offered to
    # players, so it is not a catalogue game and its absence is deliberate. Report
    # it, but do not call it drift.
    excluded = sorted(
        slug for slug in pages - all_listed
        if slug in KNOWN_EXCLUDED
        and "noindex" in (ROOT / "game" / slug / "index.html").read_text(encoding="utf-8")[:4000]
    )
    missing = sorted(pages - set(by) - set(excluded))
    orphan = sorted(set(by) - pages)
    print("catalogue entries:", len(by))
    print("built game pages :", len(pages))
    print("games list shows :", len(all_listed))
    print()
    print("game pages excluded on purpose (noindex, unlisted):", len(excluded))
    for s2 in excluded:
        print("    %s  (%s)" % (s2, KNOWN_EXCLUDED[s2]))
    print("game pages with NO catalogue entry:", len(missing))
    for s in missing:
        print("   ", s)
    print("catalogue entries with NO page:", len(orphan))
    for s in orphan:
        print("   ", s)
    print()
    print("%-12s %-12s %-12s" % ("category", "catalogue", "listed on page"))
    drift = []
    for c in CATS:
        # two-player is built from the flag, not from the primary category, so the
        # counter and the shelf agree only when the same rule is used for both
        if c == "two-player":
            cat_n = sum(1 for g in by.values() if g.get("tp") or g["cat"] == c)
        else:
            cat_n = sum(1 for g in by.values() if g["cat"] == c)
        page_n = len(listed(ROOT / "category" / c / "index.html"))
        if cat_n != page_n:
            drift.append((c, cat_n, page_n))
        print("%-12s %-12d %-12d%s" % (c, cat_n, page_n, "" if cat_n == page_n else "   <-- drift"))
    all_n = sum(1 for g in by.values() if g["cat"] in CATS)
    print("%-12s %-12d %-12d%s" % ("ALL", all_n, len(all_listed),
                                   "" if all_n == len(all_listed) else "   <-- drift"))
    print()
    print("clean" if not (missing or orphan or drift) else "drift found: %d game(s), %d category(ies)" % (len(missing) + len(orphan), len(drift)))
    return 0 if not (missing or orphan or drift) else 1


if __name__ == "__main__":
    sys.exit(main())
