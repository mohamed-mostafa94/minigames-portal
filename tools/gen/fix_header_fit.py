#!/usr/bin/env python3
"""Keep the phone header inside the viewport, and keep the language switch reachable.

He caught it on his phone at 390 on the Arabic contact page: the site name clipped on its left, the
three language pills pushed off the left edge, the search field squeezed until its placeholder read
"ابحث عن ل". Measured at 390 CSS px the row is 390 px wide exactly, so any narrower viewport, any
larger text setting or any longer string tips it over, and in RTL the overflow is clipped on the start
side, which is what he saw.

Below 431px the header now carries only what it needs: the menu button, the name, and the search as a
single 34px icon that submits the same form. The language pills move into the drawer as a row of their
own, copied from the header so they point at the same page in the other two languages. The name never
shrinks or ellipsises, and the row cannot overflow.

Idempotent: the style block and the drawer row are replaced in place.
"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
MARK = 'id="hdr-fit"'
STYLE = """<style id="hdr-fit">
.dw-lgs{display:flex;gap:8px;padding:12px 16px 4px;border-top:1px solid var(--line);margin-top:8px}
.dw-lgs a{flex:1;height:38px;display:grid;place-items:center;border:1px solid var(--line);border-radius:8px;font-size:13px;font-weight:700;color:var(--mut);text-decoration:none}
.dw-lgs a.on{color:var(--txt);border-color:#3a3d44}
@media (max-width:430px){
 .b2-hd .b2-lgs-dw{display:none}
 .b2-hd{overflow:hidden;gap:8px;padding:0 10px}
 .b2-hd .b2-bm{flex:0 0 auto;min-width:0}
 .b2-hd .b2-srch{flex:0 0 34px;width:34px;height:34px;padding:0;justify-content:center;margin-inline-start:auto}
 .b2-hd .b2-srch input.b2-sq{display:none}
 .b2-hd .b2-srch svg{width:16px;height:16px;flex:0 0 16px}
.b2-gbar{overflow:hidden}
 .b2-gbar .b2-lgs-dw{display:none}
 .b2-gbar .b2-srch{flex:0 0 34px;width:34px;height:34px;padding:0;justify-content:center}
 .b2-gbar .b2-srch input.b2-sq{display:none}
 .b2-gbar .b2-srch svg{width:16px;height:16px;flex:0 0 16px}
 .b2-lgs{gap:2px}
 .b2-lg{min-width:24px;padding:0 4px;font-size:10px;height:28px}
}
</style>"""


PLACEHOLDER = {"ar": ("Search games", "ابحث عن لعبة"),
               "fr": ("Search games", "Rechercher un jeu")}


def localise(s, lang):
    """The game bar carried the English placeholder onto the Arabic and French pages."""
    if lang not in PLACEHOLDER:
        return s
    en, loc = PLACEHOLDER[lang]
    return s.replace('placeholder="%s"' % en, 'placeholder="%s"' % loc).replace(
        'aria-label="%s"' % en, 'aria-label="%s"' % loc)


def main():
    n = drawer = 0
    for p in sorted(ROOT.rglob('*.html')):
        if 'tools/' in str(p.relative_to(ROOT)):
            continue
        s = p.read_text(encoding='utf-8')
        m = re.search(r'<span class="b2-lgs[^"]*">(.*?)</span>', s, re.S)
        if not m:
            continue
        if '<div class="dw-lgs">' not in s and 'id="navDrawer"' in s:
            row = '<div class="dw-lgs">' + m.group(1) + '</div>'
            row = row.replace('class="b2-lg on"', 'class="on"').replace('class="b2-lg"', '')
            s, k = re.subn(r'</nav>\s*</aside>', '</nav>' + row + '</aside>', s, count=1)
            if k:
                s = s.replace('<span class="b2-lgs">', '<span class="b2-lgs b2-lgs-dw">', 1)
            drawer += 1
        lang = 'ar' if str(p.relative_to(ROOT)).startswith('ar/') else ('fr' if str(p.relative_to(ROOT)).startswith('fr/') else 'en')
        s = localise(s, lang)
        if MARK in s:
            s = re.sub(r'<style id="hdr-fit">.*?</style>', STYLE, s, count=1, flags=re.S)
        else:
            s = s.replace('</body>', STYLE + '</body>', 1)
        p.write_text(s, encoding='utf-8')
        n += 1
    print('fix_header_fit: %d pages, language row added to %d drawers' % (n, drawer))


if __name__ == '__main__':
    main()
