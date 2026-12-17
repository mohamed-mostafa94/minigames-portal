#!/usr/bin/env python3
"""Add a "Read more" control to the long description on listing pages.

Main, 14 Dec 2026: the paragraph takes five lines on a phone before the cards. Clamp it to two
lines and let the reader open the rest. The full text stays in the HTML and is only hidden with
CSS, so Google still reads every word.

Main again, later the same day: the control has to be the LAST element of the block, after the
text it opens. The first version inserted it after .b2-lead, which is the count line, so it sat
above the heading and above the paragraph, and on the home page above the whole page. It is now
written into the HTML as a real button right after the last prose paragraph, and the script only
wires it up and unhides it when a paragraph is actually clamped. A button in the HTML is also
visible to a plain text check, which a button built at runtime is not.
"""
import re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LANGS = ("", "ar/", "fr/")

LABEL = {"": ("Read more", "Read less"), "ar/": ("اقرأ المزيد", "اقرأ أقل"), "fr/": ("Lire la suite", "Réduire")}

STYLE = (
    '<style data-fx="readmore">\n'
    "/* Main, 14 Dec 2026: two lines on screen, the whole paragraph still in the HTML */\n"
    ".b2-catprose,.b2-more{display:-webkit-box!important;-webkit-line-clamp:2!important;"
    "-webkit-box-orient:vertical!important;overflow:hidden!important}\n"
    ".b2-catprose.rm-open,.b2-more.rm-open{display:block!important;-webkit-line-clamp:unset!important;overflow:visible!important}\n"
    "/* 14 Dec 2026: the clamp was meant for the page's intro, the paragraph that pushed the cards\n"
    "   down. It also caught every paragraph of the written body, and the one control sits above the\n"
    "   grid, so a reader down at the article saw six two-line stubs with nothing to open them.\n"
    "   Measured on tag/box-games at 390 and at 1280: 7 paragraphs clipped, 1 button. The body is\n"
    "   read whole; only the intro is clamped. */\n"
    ".b2-body .b2-catprose{display:block!important;-webkit-line-clamp:unset!important;overflow:visible!important}\n"
    ".rm-btn{display:inline-block;margin:2px 12px 12px;padding:0;background:none;border:0;cursor:pointer;"
    "font:600 13px/1.4 system-ui,-apple-system,Segoe UI,sans-serif;color:var(--acc,#ff7a45)}\n"
    ".rm-btn[hidden]{display:none}\n"
    "</style>\n"
)

SCRIPT = (
    '<script data-fx="readmore">(function(){var MORE="__MORE__",LESS="__LESS__";'
    'if(window.__khReadmore)return;window.__khReadmore=1;'
    'var bs=[].slice.call(document.querySelectorAll(".rm-btn"));if(!bs.length)return;'
    'var hasHome=!!document.querySelector(\'script[data-fx="home-prose"]\');'
    'function cut(p){var cs=getComputedStyle(p);var lh=parseFloat(cs.lineHeight);'
    'if(!lh||isNaN(lh)){lh=(parseFloat(cs.fontSize)||16)*1.65;}'
    'return p.scrollHeight-Math.round(lh*2)>5;}'
    'bs.forEach(function(b){'
    'var p=b.previousElementSibling;if(!p||!p.classList.contains("b2-more"))return;'
    'if(!cut(p))return;'
    'b.hidden=false;b.textContent=MORE;b.setAttribute("aria-expanded","false");'
    'if(hasHome)return;'
    'b.addEventListener("click",function(){var open=!p.classList.contains("rm-open");'
    'p.classList.toggle("rm-open",open);'
    'b.textContent=open?LESS:MORE;b.setAttribute("aria-expanded",open?"true":"false");});'
    '});})();</script>\n'
)

PATS = ("category/*/index.html", "tag/*/index.html", "games/index.html", "computer-games/index.html",
        "games-without-download/index.html", "jeux-en-ligne-pc/index.html")

BTN = re.compile(r'\n?<button class="rm-btn"[^>]*>[^<]*</button>')
OLD = re.compile(r'<style data-fx="readmore">.*?</script>\n?', re.S)
PROSE = re.compile(r'<p class="b2-(?:catprose|more)">.*?</p>', re.S)


def main(argv):
    n = 0
    for lang in LANGS:
        more, less = LABEL[lang]
        block = (STYLE + SCRIPT).replace("__MORE__", more).replace("__LESS__", less)
        pages = [ROOT / lang / "index.html"] + [p for pat in PATS for p in sorted((ROOT / lang).glob(pat))]
        for p in pages:
            if not p.exists():
                continue
            s = p.read_text(encoding="utf-8")
            orig = s
            s = OLD.sub("", s, count=1)
            s = BTN.sub("", s)
            first = PROSE.search(s)
            if first is None:
                if s != orig:
                    p.write_text(s, encoding="utf-8")
                    n += 1
                continue
            btn = '<button class="rm-btn" type="button" hidden>%s</button>' % more
            s = s[:first.end()] + btn + s[first.end():]
            s = s.replace("</body>", block + "</body>", 1)
            if s != orig:
                p.write_text(s, encoding="utf-8")
                n += 1
    print("readmore: %d page(s)" % n)


if __name__ == "__main__":
    main(sys.argv[1:])
