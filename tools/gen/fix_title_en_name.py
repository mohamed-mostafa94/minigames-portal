#!/usr/bin/env python3
"""The game's English name goes in the title tag on every language of its page.

Our rule is that a game keeps its English name in Arabic and French. The title tag is where
that matters most, because it is what a search result shows. This adds the name to the front
of an ar or fr title that does not carry it, in the form "<English name> — <existing title>",
and leaves every title that already carries it alone. Idempotent: the name is tested for
first, so a second build writes nothing.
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


def main() -> int:
    games = json.loads(CAT.read_text(encoding="utf-8"))["games"]
    changed = 0
    for g in games:
        slug = g["slug"]
        name = re.split(r"\s+(?:online\s+)?[–-]\s+", g["title"]["en"])[0].strip()
        name = re.sub(r"\s+online$", "", name).strip()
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
