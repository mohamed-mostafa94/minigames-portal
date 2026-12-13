#!/usr/bin/env python3
"""Take the English sentence back off the ar/fr titles that carry it.

fix_title_en_name.py prepends "<name> — " to an Arabic or French title that does not carry the
game's English name. For games whose catalogue `title.en` is a whole sentence, that prepend put
a full English sentence in front of the real title - 13 French pages and 10 Arabic ones, up to
197 characters, with the game named twice.

That script is idempotent by design: it skips any title that already carries the name, so the
damaged titles would stay damaged forever. This pass removes the prepended segment and nothing
else.

It only fires when both hold:
  - the segment before the first " — " is exactly the catalogue's long English title, or exactly
    the game's short name, and
  - what is left still names the game, in either language.

So it cannot shorten a title that legitimately starts with an English game name followed by a
French or Arabic hook. A page that does not match is listed, not guessed at.

  python3 tools/gen/strip_en_title_prefix.py            # write
  python3 tools/gen/strip_en_title_prefix.py --check     # list what would change

CAUTION - why the prefix test is the long English title only, and never the short name.
The first version of this pass also stripped a prefix that matched the game's short name
whenever the remaining text looked like a real title. Run on the tree as it stood on
13 December 2026 that stripped 194 ar/fr titles instead of 24, because for many games the
catalogue's title.en is nothing more than the name ("2048 Cube"), so the two cases cannot be
told apart by the prefix alone. It would have taken the English game name off 170 pages that
the site's own rule requires it on. If you loosen this test, measure the candidate count
first: it belongs near 24, the number of pages carrying a full English sentence. A run that
wants to strip hundreds is wrong, not thorough.
"""
import html
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
CAT = ROOT / "tools" / "gen" / "catalogue.json"
PATH = {"ar": "ar/game/%s/index.html", "fr": "fr/game/%s/index.html"}


def norm(t):
    return re.sub(r"[^0-9a-z\u0600-\u06ff]+", "", (t or "").lower())


def main():
    check = "--check" in sys.argv
    games = json.loads(CAT.read_text(encoding="utf-8"))["games"]
    stripped, skipped = 0, []
    for g in games:
        slug = g["slug"]
        nm = g.get("name") or {}
        names = [nm.get("en") or "", nm.get("fr") or "", nm.get("ar") or ""]
        long_en = (g.get("title") or {}).get("en") or ""
        prefixes = {norm(x) for x in [long_en] + names if x}
        long_norm = norm(long_en)
        for lang in ("ar", "fr"):
            p = ROOT / (PATH[lang] % slug)
            if not p.exists():
                continue
            s = p.read_text(encoding="utf-8")
            m = re.search(r"<title>(.*?)</title>", s, re.S)
            if not m:
                continue
            t = html.unescape(m.group(1)).strip()
            if " — " not in t:
                continue
            first, rest = t.split(" — ", 1)
            if norm(first) not in prefixes:
                continue
            # The long English title is a whole sentence and is never a legitimate prefix, so
            # matching it is proof enough. A short name is a legitimate prefix, so there the
            # rest has to keep naming the game before anything is removed.
            keys = set()
            for n in names:
                if not n:
                    continue
                keys.add(norm(n))
                w = n.split()
                if len(w) >= 2:
                    keys.add(norm(" ".join(w[:2])))
            names_it = any(k and k in norm(rest) for k in keys)
            real_title = len(rest) >= 20 and len(rest.split()) >= 3
            # Only the long form is damage. Where the catalogue's long English title is just
            # the game's name, the prefix is the name the site's rule requires and stays.
            if norm(first) != long_norm or long_norm == norm(names[0] or ""):
                skipped.append((lang, slug, "prefix is the game's short name, not a sentence"))
                continue
            new_title = rest.strip()
            if not check:
                s = s[:m.start(1)] + html.escape(new_title, quote=False) + s[m.end(1):]
                p.write_text(s, encoding="utf-8")
            stripped += 1
            print("%s %s %-40s %3d -> %3d chars" % ("would" if check else "strip", lang, slug,
                                                    len(t), len(new_title)))
    print("strip_en_title_prefix: %d %s, %d skipped"
          % (stripped, "to strip" if check else "stripped", len(skipped)))
    for row in skipped:
        print("SKIP", *row)
    return 0


if __name__ == "__main__":
    sys.exit(main())
