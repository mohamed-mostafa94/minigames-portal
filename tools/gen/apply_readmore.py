#!/usr/bin/env python3
"""Add a "Read more" control to the long description on listing pages.

Main, 14 Dec 2026: the paragraph takes five lines on a phone before the cards. Clamp it to two
lines and let the reader open the rest. The full text stays in the HTML and is only hidden with
CSS, so Google still reads every word.
"""
import re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LANGS = ("", "ar/", "fr/")
HOME = ("index.html",)

LABEL = {"": ("Read more", "Read less"), "ar/": ("اقرأ المزيد", "اقرأ أقل"), "fr/": ("Lire la suite", "Réduire")}

BLOCK = (
    '<style data-fx="readmore">\n'
    "/* Main, 14 Dec 2026: two lines on screen, the whole paragraph still in the HTML */\n"
    ".b2-catprose,.b2-more{display:-webkit-box!important;-webkit-line-clamp:2!important;"
    "-webkit-box-orient:vertical!important;overflow:hidden!important}\n"
    ".b2-catprose.rm-open,.b2-more.rm-open{display:block!important;-webkit-line-clamp:unset!important;overflow:visible!important}\n"
    ".rm-btn{display:inline-block;margin:2px 12px 12px;padding:0;background:none;border:0;cursor:pointer;"
    "font:600 13px/1.4 system-ui,-apple-system,Segoe UI,sans-serif;color:var(--acc,#ff7a45)}\n"
    "</style>\n"
    # Main, 14 Dec 2026: one control per page, not one per paragraph. The old script built a
    # button for every clamped paragraph, so a tag page showed up to 14 of them. The owner's
    # words: one read-more for all the paragraphs together.
    '<script data-fx="readmore">(function(){var MORE="__MORE__",LESS="__LESS__";'
    'var ps=[].slice.call(document.querySelectorAll(".b2-catprose,.b2-more")).filter(function(p){'
    'return p.scrollHeight-p.clientHeight>5;});'
    'if(!ps.length)return;'
    'var b=document.createElement("button");b.type="button";b.className="rm-btn";b.textContent=MORE;'
    'b.setAttribute("aria-expanded","false");'
    'b.addEventListener("click",function(){var open=!ps[0].classList.contains("rm-open");'
    'ps.forEach(function(p){p.classList.toggle("rm-open",open);});'
    'b.textContent=open?LESS:MORE;b.setAttribute("aria-expanded",open?"true":"false");});'
    'var last=ps[ps.length-1];'
    'last.parentNode.insertBefore(b,last.nextSibling);})();</script>\n'
)


def main(argv):
    n = 0
    for lang in LANGS:
        more, less = LABEL[lang]
        block = BLOCK.replace("__MORE__", more).replace("__LESS__", less)
        # 14 Dec 2026 (Mohamed): the home page needs the same one control. Its long intro is the
        # paragraph under the last <h2 class="sec"> and carries no clamp class of its own.
        for rel in HOME:
            hp = ROOT / lang / rel
            if not hp.exists():
                continue
            h = hp.read_text(encoding="utf-8")
            h2 = h.rfind('<h2 class="sec">')
            if h2 > 0:
                mm = re.compile(r'<p(?! class=)>').search(h, h2)
                if mm:
                    h = h[:mm.start()] + '<p class="b2-more">' + h[mm.end():]
            if 'b2-more' in h and 'data-fx="readmore"' not in h:
                h = h.replace("</body>", block + "</body>", 1)
                hp.write_text(h, encoding="utf-8")
                n += 1
        for pat in ("category/*/index.html", "tag/*/index.html", "games/index.html", "computer-games/index.html", "games-without-download/index.html", "jeux-en-ligne-pc/index.html"):
            for p in sorted((ROOT / lang).glob(pat)):
                s = p.read_text(encoding="utf-8")
                if 'b2-catprose' not in s:
                    continue
                if 'data-fx="readmore"' in s:
                    # migration: the old block built one button per paragraph, replace it
                    after = re.sub(r'<style data-fx="readmore">.*?</script>\n?', block, s, count=1, flags=re.S)
                else:
                    after = s.replace("</body>", block + "</body>", 1)
                if after != s:
                    p.write_text(after, encoding="utf-8")
                    n += 1
    print("readmore: %d page(s)" % n)


if __name__ == "__main__":
    main(sys.argv[1:])
