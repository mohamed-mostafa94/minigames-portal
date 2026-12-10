#!/usr/bin/env python3
"""The Play badge on Arrow Maze's game page, pointing at our own page for the Android app.

The game page is written by build_arrowmiz_page at step 3 and then rewritten by b2.py at step 4,
so anything added there is gone by the end of the run. This pass runs late, after the page is
finished, and puts the badge under the lede: the same asset and the same words the product page
uses, so the two pages cannot describe the download differently.

Idempotent: a page that already carries the badge is left alone.
"""
import re
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[2]
DL = {"en": "/from-box-games/arrowmiz/", "ar": "/ar/from-box-games/arrowmiz/",
      "fr": "/fr/from-box-games/arrowmiz/"}
LEDE = re.compile(r'(<p class="(?:b2-g)?lede">.*?</p>)', re.S)
BLOCK = ('<p class="more-link" id="dlLink"><a href="%s" rel="noopener">'
         '<img src="/assets/own/play-badge-%s.png" alt="Google Play" width="646" height="250" '
         'loading="lazy" style="height:46px;width:auto;display:block"></a></p>')


def main() -> int:
    fixed = 0
    for lang, rel in (("en", "game/arrowmiz/index.html"), ("ar", "ar/game/arrowmiz/index.html"),
                      ("fr", "fr/game/arrowmiz/index.html")):
        p = ROOT / rel
        if not p.exists():
            continue
        s = p.read_text(encoding="utf-8")
        if 'id="dlLink"' in s:
            s = re.sub(r'<p class="more-link" id="dlLink">.*?</p>', "", s, count=1, flags=re.S)
        if not LEDE.search(s):
            print("fix_arrowmiz_dl: no lede on %s" % rel)
            continue
        s = LEDE.sub(lambda m: m.group(1) + BLOCK % (DL[lang], lang), s, count=1)
        p.write_text(s, encoding="utf-8")
        fixed += 1
    print("fix_arrowmiz_dl: badge on %d pages" % fixed)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
