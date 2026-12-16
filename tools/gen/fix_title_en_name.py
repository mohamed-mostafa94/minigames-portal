#!/usr/bin/env python3
"""The game's English name goes in the title tag on every language of its page.

Our rule is that a game keeps its English name in Arabic and French. The title tag is where
that matters most, because it is what a search result shows. This adds the name to the front
of an ar or fr title that does not carry it, in the form "<English name> — <existing title>",
and leaves every title that already carries it alone. Idempotent: the name is tested for
first, so a second build writes nothing.

The name comes from catalogue.json's `name` field, not from `title`. `title` is the long form
and for many games it is a whole sentence - "Stronghold Saladin Online: two armies, six
minutes, and a supply pool that decides the fight". Splitting that on a dash found nothing to
split, so the sentence itself was prepended, and eight pages in each of Arabic and French went
out with a full English sentence in front of the real title. `name` is the short name the site
already uses in its grids and h1s, and it is what belongs in front of a title.

The dash split is kept as a fallback for a game whose catalogue record has no `name`.
"""
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
CAT = ROOT / "tools" / "gen" / "catalogue.json"
PATH = {"ar": "ar/game/%s/index.html", "fr": "fr/game/%s/index.html"}


def norm(t):
    return re.sub(r"[^0-9a-z\u0600-\u06ff]+", "", t.lower())


def short_name(g):
    """The name to put in front of a title: the catalogue's own short name, when it has one."""
    name = ((g.get("name") or {}).get("en") or "").strip()
    if name:
        return re.sub(r"\s+online$", "", name).strip()
    # kh-safe 2026-12-16: a catalogue row without a title falls back to its name or slug
    # instead of raising KeyError and stopping the whole build.
    _t = (g.get("title") or {}).get("en") or (g.get("name") or {}).get("en") or g["slug"]
    name = re.split(r"\s+(?:online\s+)?[–-]\s+", _t)[0].strip()
    return re.sub(r"\s+online$", "", name).strip()


def main() -> int:
    games = json.loads(CAT.read_text(encoding="utf-8"))["games"]
    changed = 0
    for g in games:
        slug = g["slug"]
        name = short_name(g)
        for lang in ("ar", "fr"):
            p = ROOT / (PATH[lang] % slug)
            if not p.exists():
                continue
            s = p.read_text(encoding="utf-8")
            m = re.search(r"<title>(.*?)</title>", s, re.S)
            if not m:
                continue
            t = m.group(1)
            if norm(name) in norm(t):
                continue
            new = "%s — %s" % (name, t.strip())
            s = s[:m.start(1)] + new + s[m.end(1):]
            p.write_text(s, encoding="utf-8")
            changed += 1
    print("fix_title_en_name: %d titles rewritten" % changed)
    return 0


if __name__ == "__main__":
    sys.exit(main())
