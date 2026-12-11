#!/usr/bin/env python3
"""The PC-only badge belongs on every card of a keyboard game, on every listing.

The badge is CSS on `a.b2-c.kb`, and the class was written by hand per page, so the same
game carried it on /games/ and not on the home grid or its category shelf: measured on
12 Dec, 25 of 472 games need a keyboard, /games/ badged all 25, the home grid 24, and
category/action 3 of the 8 action games that need one.

This reads tools/gen/control-allowance.tsv (the per-game record of what input a game
takes) and makes the class match it on every listing page. Idempotent.
"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
ALLOW = ROOT / "tools" / "gen" / "control-allowance.tsv"
PAGES = ["index.html", "games/index.html", "ar/index.html", "fr/index.html",
         "ar/games/index.html", "fr/games/index.html"]
PAGES += [p.relative_to(ROOT).as_posix() for p in ROOT.glob("category/*/index.html")]
PAGES += [p.relative_to(ROOT).as_posix() for p in ROOT.glob("*/category/*/index.html")]

CARD = re.compile(r'<a class="b2-c([^"]*)"([^>]*href="(?:/(?:ar|fr))?/game/([a-z0-9-]+)/"[^>]*)>')


def desktop():
    out = set()
    for line in ALLOW.read_text(encoding="utf-8").splitlines():
        if line.startswith("#") or not line.strip():
            continue
        f = line.split("\t")
        if len(f) > 2 and f[2].strip() == "desktop":
            out.add(f[0].strip())
    return out


def main():
    need = desktop()
    total_added = total_removed = 0
    for path in sorted(set(PAGES)):
        p = ROOT / path
        if not p.exists():
            continue
        s = p.read_text(encoding="utf-8")
        added = removed = 0

        def sub(m):
            nonlocal added, removed
            cls, rest, slug = m.group(1), m.group(2), m.group(3)
            parts = cls.split()
            has = "kb" in parts
            want = slug in need
            if want and not has:
                parts.append("kb")
                added += 1
            elif has and not want:
                parts = [x for x in parts if x != "kb"]
                removed += 1
            return '<a class="%s"%s>' % (" ".join(["b2-c"] + [x for x in parts if x != "b2-c"]), rest)

        out = CARD.sub(sub, s)
        if out != s:
            p.write_text(out, encoding="utf-8")
        total_added += added
        total_removed += removed
        print("%-32s +%d -%d" % (path, added, removed))
    print("kb badge: %d added, %d removed, %d games need a keyboard" % (total_added, total_removed, len(need)))


if __name__ == "__main__":
    main()
