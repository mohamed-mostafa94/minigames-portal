#!/usr/bin/env python3
"""The game page's description, clamped to three lines with a Read more control.

The owner wants a game page to open like a book: a description you can read, then open, then the
sections. The body already sits under the player; what is missing is that the first paragraph runs
its full length before a reader has decided to read it. This clamps that paragraph to three lines
and adds a real button after it. The full text stays in the HTML and is only hidden with CSS, so
the word count the content gate reads does not change by a single word.

  python3 tools/gen/game_readmore.py <slug> [<slug> ...]   # all three languages
  python3 tools/gen/game_readmore.py --check <slug>        # report only
"""
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
DIRS = {"en": "game", "ar": "ar/game", "fr": "fr/game"}
LABEL = {"en": ("Read more", "Read less"), "ar": ("اقرأ المزيد", "اقرأ أقل"), "fr": ("Lire la suite", "Réduire")}
MARK = 'data-fx="game-readmore"'
OPENING = re.compile(r'(<div class="article">\s*(?:<h2[^>]*>.*?</h2>\s*)?)(.*?)(?=<h2|</div>)', re.S)

CSS = """<style %s>
.article .kh-desc, .article .kh-desc>p{display:-webkit-box!important;-webkit-line-clamp:3!important;-webkit-box-orient:vertical!important;overflow:hidden!important}
.article .kh-desc.rm-open{display:block!important;-webkit-line-clamp:unset!important;overflow:visible!important}
.kh-more{margin:.55rem 0 0;background:none;border:0;padding:0;font:inherit;font-weight:700;color:#1a5fd0;cursor:pointer;text-decoration:underline}
.kh-more[hidden]{display:none}
</style>"""

JS = """<script %s>
(function(){
  if(window.__khReadmoreArticle)return;window.__khReadmoreArticle=1;
  var ps=document.querySelectorAll('.article .kh-desc'),b=document.querySelector('.kh-more');
  if(!ps.length||!b)return;
  function twoLines(p){
    var cs=getComputedStyle(p),lh=parseFloat(cs.lineHeight);
    if(!lh||isNaN(lh)){lh=(parseFloat(cs.fontSize)||16)*1.65}
    return Math.round(lh*2);
  }
  /* 17 Dec 2026: measured against two lines of the paragraph's own line-height rather than
     scrollHeight against clientHeight, which a line-clamp can leave equal. */
  function anyClamped(){
    for(var i=0;i<ps.length;i++){if(ps[i].scrollHeight-twoLines(ps[i])>8)return true}
    return false;
  }
  function sync(){
    if(ps[0].classList.contains('rm-open')){b.hidden=false;return}
    b.hidden = !anyClamped();
  }
  b.addEventListener('click',function(){
    var open=!ps[0].classList.contains('rm-open');
    for(var i=0;i<ps.length;i++){ps[i].classList.toggle('rm-open',open)}
    b.textContent = open ? %s : %s;
    b.setAttribute('aria-expanded', open ? 'true' : 'false');
    b.hidden = false;
  });
  if(document.readyState!=='loading'){sync()}else{document.addEventListener('DOMContentLoaded',sync)}
  window.addEventListener('load',sync);
  setTimeout(sync,150);
})();
</script>"""


def patch(lang, slug, apply):
    path = ROOT / DIRS[lang] / slug / "index.html"
    if not path.exists():
        return "%s [%s]: no page" % (slug, lang)
    html = path.read_text(encoding="utf-8")
    if MARK in html:
        return "%s [%s]: already has it" % (slug, lang)
    m = OPENING.search(html)
    if not m or "<p" not in (m.group(2) or ""):
        return "%s [%s]: no opening paragraph in div.article" % (slug, lang)
    open_label, close_label = LABEL[lang]
    # Every paragraph of the opening section is clamped on its own - a CSS clamp on a container
    # that holds block children does nothing - and one button opens them all.
    body = re.sub(r"<p>", '<p class="kh-desc">', m.group(2))
    new = (m.group(1) + body +
           '\n<button class="kh-more" type="button" aria-expanded="false" hidden>%s</button>' % open_label)
    html = html[:m.start()] + new + html[m.end():]
    html = html.replace("</head>", CSS % MARK + "\n</head>", 1)
    html = html.replace("</body>", (JS % (MARK, repr(close_label).replace("'", '"'), repr(open_label).replace("'", '"'))) + "\n</body>", 1)
    if apply:
        path.write_text(html, encoding="utf-8")
    return "%s [%s]: %s" % (slug, lang, "clamped" if apply else "would clamp")


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    apply = "--check" not in sys.argv
    for slug in args:
        for lang in ("en", "ar", "fr"):
            print(patch(lang, slug, apply))
    return 0


if __name__ == "__main__":
    sys.exit(main())
