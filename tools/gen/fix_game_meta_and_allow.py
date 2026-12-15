#!/usr/bin/env python3
"""Every game page: the frame may go fullscreen, and its share text is its own title.

Two defects measured on the live site on 15 Dec 2026, both fixed at the source here so the next
build keeps them fixed:

1. `allow="fullscreen; ..."` was on 60 of 1635 game pages. The legacy `allowfullscreen` attribute
   is not enough for the nested frame, so the game's own fullscreen request was refused.
2. `og:title` on 25 pages and `twitter:title` on 17 still carried the "| Box Games" suffix or an
   em dash after title_cleanup.py ran (it cleans `<title>` only), and 11 pages carried the 2048
   share title of a different game. Both are one bug: the share text was not the page's own
   `<title>`. Copying the page's own `<title>` fixes the suffix, the dash and the wrong game at
   once, and cannot introduce a new title.

  python3 tools/gen/fix_game_meta_and_allow.py --dry-run
  python3 tools/gen/fix_game_meta_and_allow.py
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
ALLOW = 'allow="fullscreen; autoplay; gamepad; clipboard-write"'
PAGES = [ROOT / "game", ROOT / "ar" / "game", ROOT / "fr" / "game"]


def one(p, apply):
    s = p.read_text(encoding="utf-8")
    before = s
    # The frame's attributes are not in a fixed order: seven games carry
    # `<iframe allowfullscreen="" data-src=... id="gameFrame">`, so matching on
    # `<iframe id="gameFrame"` skipped them and left 21 pages without the permission.
    s = re.sub(r'<iframe(?=[^>]*\bid="gameFrame")(?![^>]*\ballow=)([^>]*?)>',
               lambda m: "<iframe" + m.group(1) + " " + ALLOW + ">", s, count=1)
    t = re.search(r"<title>(.*?)</title>", s, re.S)
    if t:
        title = t.group(1)
        for pat in (r'(<meta property="og:title" content=")[^"]*(")',
                    r'(<meta name="twitter:title" content=")[^"]*(")'):
            s = re.sub(pat, lambda m: m.group(1) + title + m.group(2), s, count=1)
    changed = s != before
    if changed and apply:
        p.write_text(s, encoding="utf-8")
    return changed


def main():
    apply = "--dry-run" not in sys.argv
    total = changed = 0
    for base in PAGES:
        for p in sorted(base.glob("*/index.html")):
            total += 1
            changed += one(p, apply)
    print("fix_game_meta_and_allow: %d pages, %d changed%s"
          % (total, changed, "" if apply else " (dry run)"))
    return 0


if __name__ == "__main__":
    sys.exit(main())
