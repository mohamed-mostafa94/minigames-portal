#!/usr/bin/env python3
"""Arrow Maze's game page, built from the writer's copy like every other game page.

One addition on top of the shared builder: the Play badge that leads to our own page for the
Android app, /from-box-games/arrowmiz/, which is the canonical download page since the separate
/download/arrowmiz/ page was retired. The badge is the same asset and the same words the product
page uses, so the two pages cannot describe the download differently.
"""
import re
import sys
import pathlib

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_gm  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parents[2]
DL = {"en": "/from-box-games/arrowmiz/", "ar": "/ar/from-box-games/arrowmiz/",
      "fr": "/fr/from-box-games/arrowmiz/"}
LEDE = re.compile(r'(<p class="b2-glede">.*?</p>)', re.S)
BLOCK = ('<p class="more-link" id="dlLink"><a href="%s" rel="noopener">'
         '<img src="/assets/own/play-badge-%s.png" alt="Google Play" width="646" height="250" '
         'loading="lazy" style="height:46px;width:auto;display:block"></a></p>')


def add_download_link(path, lang):
    p = ROOT / path
    s = p.read_text(encoding="utf-8")
    if 'id="dlLink"' in s or not LEDE.search(s):
        return False
    s = LEDE.sub(lambda m: m.group(1) + BLOCK % (DL[lang], lang), s, count=1)
    p.write_text(s, encoding="utf-8")
    return True


made = 0
for lang in ("en", "ar", "fr"):
    out = build_gm.build("arrowmiz", lang)
    if out:
        rel = ("" if lang == "en" else lang + "/") + "game/arrowmiz/index.html"
        add_download_link(rel, lang)
        made += 1
print("build_arrowmiz_page: %d pages built, each with the Play badge to the download page" % made)
