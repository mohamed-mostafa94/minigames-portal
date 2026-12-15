#!/usr/bin/env python3
"""Home page prose: full-width headings, a theme-safe read-more hover, and 3 lines up front.

Mohamed, 15 Dec 2026 (screenshots of boxgames.online/ar):
1. the hero/description block read as one long clipped line and the headings inside it did not
   line up with their paragraphs. Cause: the intro prose was appended INSIDE `.ends`, which is
   `display:flex;flex-wrap:wrap;align-items:center` for the pill row - so every h2/p became a
   shrink-to-fit flex item and the headings drifted to the edge of the line.
2. hovering the block turned it into a black box with dark text. Cause: `.b2-more:hover{
   background:#1E1E24}` - a hard-coded near-black that only makes sense on the dark theme.
3. he wants 3-4 lines visible with the rest behind «اقرأ المزيد», not the whole paragraph.

All three are CSS. The text is untouched: the paragraph keeps every word in the HTML, the clamp
only decides how many lines show before «اقرأ المزيد». A paragraph is clamped ONLY when the
read-more button actually follows it (`:has(+.rm-btn)`), so no paragraph can be hidden without a
way to open it.

Idempotent: a page that already carries the block with the same bytes is left alone.
"""
import glob
import os

MARK = 'data-fx="home-prose"'
BLOCK = (
    '<style data-fx="home-prose">\n'
    '/* the intro prose lives inside .ends (a flex row built for the pill line), so every h2 and p\n'
    '   shrank to its content and the headings drifted to the edge. One element per row again. */\n'
    '.ends>h2,.ends>p,.ends>.b2-more{flex:1 1 100%!important;width:100%!important;max-width:100%!important;'
    'margin-left:0!important;margin-right:0!important}\n'
    '/* the read-more hover was a hard-coded near-black: on the light theme that is a black box with\n'
    '   dark text. Follow the theme instead. */\n'
    '.b2-more:hover{background:var(--sf,#fff)!important;color:var(--txt)!important;'
    'border-color:var(--acc,#4c7a00)!important}\n'
    '/* three lines up front, the rest behind «اقرأ المزيد» - and only where the button exists */\n'
    '.b2-more:has(+.rm-btn){display:-webkit-box!important;-webkit-line-clamp:3!important;'
    '-webkit-box-orient:vertical!important;overflow:hidden!important}\n'
    '.b2-more.rm-open:has(+.rm-btn){-webkit-line-clamp:unset!important;overflow:visible!important;display:block!important}\n'
    '</style>\n'
    '<script data-fx="home-prose">\n'
    '/* the read-more button had no handler on this page: clicking it did nothing (measured 15 Dec).\n'
    '   One delegated listener opens and closes the paragraph it belongs to, and says so in the label. */\n'
    '(function(){\n'
    '  function label(b,open){var L=(document.documentElement.lang||"ar").slice(0,2);\n'
    '    var m={ar:["اقرأ المزيد","اقرأ أقل"],en:["Read more","Read less"],fr:["Lire plus","Lire moins"]};\n'
    '    var w=m[L]||m.ar;b.textContent=open?w[1]:w[0];}\n'
    '  document.addEventListener("click",function(e){\n'
    '    var b=e.target&&e.target.closest?e.target.closest(".rm-btn"):null;if(!b)return;\n'
    '    var p=b.previousElementSibling;if(!p||!p.classList.contains("b2-more"))return;\n'
    '    e.preventDefault();\n'
    '    var open=p.classList.toggle("rm-open");\n'
    '    b.setAttribute("aria-expanded",open?"true":"false");\n'
    '    label(b,open);\n'
    '  });\n'
    '})();\n'
    '</script>\n'
)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
PAGES = ('index.html', 'ar/index.html', 'fr/index.html')


def main():
    written = skipped = 0
    for rel in PAGES:
        p = os.path.join(ROOT, rel)
        if not os.path.exists(p):
            continue
        s = open(p, encoding='utf-8').read()
        if MARK in s:
            a = s.find('<style data-fx="home-prose">')
            b = s.find('</style>', a) + len('</style>\n')
            if a > 0 and s[a:b] == BLOCK:
                skipped += 1
                continue
            if a > 0:
                s = s[:a] + BLOCK + s[b:]
                open(p, 'w', encoding='utf-8').write(s)
                written += 1
                continue
        i = s.rfind('</body>')
        if i < 0:
            continue
        s = s[:i] + BLOCK + s[i:]
        open(p, 'w', encoding='utf-8').write(s)
        written += 1
    print('home-prose: wrote %d pages, %d already had it' % (written, skipped))


if __name__ == '__main__':
    main()
