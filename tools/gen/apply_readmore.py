#!/usr/bin/env python3
"""Add a "Read more" control to the long description on listing pages.

Main, 14 Dec 2026: the paragraph takes five lines on a phone before the cards. Clamp it to two
lines and let the reader open the rest. The full text stays in the HTML and is only hidden with
CSS, so Google still reads every word.
"""
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LANGS = ("", "ar/", "fr/")

LABEL = {"": ("Read more", "Read less"), "ar/": ("اقرأ المزيد", "اقرأ أقل"), "fr/": ("Lire la suite", "Réduire")}

BLOCK = (
    '<style data-fx="readmore">\n'
    "/* Main, 14 Dec 2026: two lines on screen, the whole paragraph still in the HTML */\n"
    ".b2-catprose{display:-webkit-box!important;-webkit-line-clamp:2!important;"
    "-webkit-box-orient:vertical!important;overflow:hidden!important}\n"
    ".b2-catprose.rm-open{display:block!important;-webkit-line-clamp:unset!important;overflow:visible!important}\n"
    ".rm-btn{display:inline-block;margin:2px 12px 12px;padding:0;background:none;border:0;cursor:pointer;"
    "font:600 13px/1.4 system-ui,-apple-system,Segoe UI,sans-serif;color:var(--acc,#ff7a45)}\n"
    "</style>\n"
    '<script data-fx="readmore">(function(){var MORE="__MORE__",LESS="__LESS__";'
    'document.querySelectorAll(".b2-catprose").forEach(function(p){'
    'if(p.scrollHeight-p.clientHeight<6)return;'
    'var b=document.createElement("button");b.type="button";b.className="rm-btn";b.textContent=MORE;'
    'b.setAttribute("aria-expanded","false");'
    'b.addEventListener("click",function(){var open=p.classList.toggle("rm-open");'
    'b.textContent=open?LESS:MORE;b.setAttribute("aria-expanded",open?"true":"false");});'
    'p.parentNode.insertBefore(b,p.nextSibling);});})();</script>\n'
)


def main(argv):
    n = 0
    for lang in LANGS:
        more, less = LABEL[lang]
        block = BLOCK.replace("__MORE__", more).replace("__LESS__", less)
        for pat in ("category/*/index.html", "tag/*/index.html", "games/index.html", "computer-games/index.html"):
            for p in sorted((ROOT / lang).glob(pat)):
                s = p.read_text(encoding="utf-8")
                if 'data-fx="readmore"' in s or 'b2-catprose' not in s:
                    continue
                s = s.replace("</body>", block + "</body>", 1)
                p.write_text(s, encoding="utf-8")
                n += 1
    print("readmore: %d page(s)" % n)


if __name__ == "__main__":
    main(sys.argv[1:])
