#!/usr/bin/env python3
"""Put the colour control in the footer, where the owner asked for it.

The header at 390 had no room for it: the control took 99px of the 366 usable
pixels, which crushed the search field to 56px. The owner's decision is the
footer, at both widths, with the three states readable rather than a cycling
label. This step removes the header button and its script, and writes a
three-button segment into the footer, plus the contact link the owner asked
for in the same line as the other static links.

Idempotent: the block, its style and its script are replaced in place.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]

WORDS = {
    "en": ("Colour", "Colour theme", ("System", "Light", "Dark"), "Contact"),
    "ar": ("اللون", "نمط الألوان", ("النظام", "فاتح", "داكن"), "اتصل بنا"),
    "fr": ("Couleur", "Thème de couleur", ("Système", "Clair", "Sombre"), "Contact"),
}

STYLE = """<style id="foot-theme">
.foot-theme{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap;margin:16px 0 6px}
.foot-theme .ft-l{font-size:12.5px;font-weight:700;color:var(--dim)}
.foot-theme .ft-b{display:inline-flex;border:1px solid var(--line);border-radius:999px;overflow:hidden;background:var(--card)}
.foot-theme button{background:none;border:0;color:var(--txt);font:inherit;font-size:12.5px;padding:8px 15px;min-height:36px;cursor:pointer}
.foot-theme button+button{border-inline-start:1px solid var(--line)}
.foot-theme button[aria-pressed="true"]{background:var(--acc);color:#0A0A0B;font-weight:700}
:root[data-theme="light"] .foot-theme button[aria-pressed="true"]{color:#fff}
@media (prefers-color-scheme:light){:root:not([data-theme]) .foot-theme button[aria-pressed="true"]{color:#fff}}
.foot-theme button:hover:not([aria-pressed="true"]){color:var(--acc)}
</style>"""

SCRIPT = ("<script>(function(){var g=document.getElementById('themeSeg');if(!g)return;var K='bg_theme';"
          "function cur(){try{return localStorage.getItem(K)||'system'}catch(e){return 'system'}}"
          "function paint(){var c=cur();[].forEach.call(g.querySelectorAll('[data-t]'),function(b){"
          "b.setAttribute('aria-pressed',b.getAttribute('data-t')===c?'true':'false');});}"
          "g.addEventListener('click',function(e){var b=e.target.closest('[data-t]');if(!b)return;"
          "var n=b.getAttribute('data-t');"
          "try{if(n==='system')localStorage.removeItem(K);else localStorage.setItem(K,n)}catch(e){}"
          "if(n==='system')document.documentElement.removeAttribute('data-theme');"
          "else document.documentElement.setAttribute('data-theme',n);paint();});paint();})();</script>")

OLD_BTN = re.compile(r'<button class="theme-btn" id="themeBtn".*?</button>\s*', re.S)
OLD_SCR = re.compile(r"<script>\(function\(\)\{var b=document\.getElementById\('themeBtn'\).*?</script>", re.S)
OLD_STY = re.compile(r'<style id="foot-theme">.*?</style>', re.S)
OLD_BLK = re.compile(r'<div class="foot-theme">.*?</div>\s*<script>\(function\(\)\{var g=document\.getElementById\(\'themeSeg\'\).*?</script>', re.S)


def block(lang):
    label, aria, (a, b, c), _ = WORDS[lang]
    return ('<div class="foot-theme"><span class="ft-l">%s</span>'
            '<span class="ft-b" id="themeSeg" role="group" aria-label="%s">'
            '<button type="button" data-t="system" aria-pressed="true">%s</button>'
            '<button type="button" data-t="light" aria-pressed="false">%s</button>'
            '<button type="button" data-t="dark" aria-pressed="false">%s</button></span></div>'
            % (label, aria, a, b, c)) + SCRIPT


def main():
    pages = moved = linked = 0
    for p in sorted(ROOT.rglob("*.html")):
        if any(part in (".git", "node_modules") for part in p.parts):
            continue
        s = p.read_text(encoding="utf-8")
        if 'class="foot-legal"' not in s:
            continue
        pages += 1
        rel = p.relative_to(ROOT).as_posix()
        lang = "ar" if rel.startswith("ar/") else "fr" if rel.startswith("fr/") else "en"
        n = s
        # 1. out of the header
        n = OLD_BTN.sub("", n)
        n = OLD_SCR.sub("", n)
        # 2. into the footer
        n = OLD_BLK.sub(lambda m: block(lang), n, count=1)
        if 'class="foot-theme"' not in n:
            n = n.replace('<p class="foot-legal">', block(lang) + '<p class="foot-legal">', 1)
            moved += 1
        # 3. the style, once
        if '<style id="foot-theme">' in n:
            n = OLD_STY.sub(lambda m: STYLE, n, count=1)
        else:
            n = n.replace("</head>", STYLE + "</head>", 1)
        # 4. the contact link, in the legal line, with the same depth prefix
        m = re.search(r'<p class="foot-legal">(.*?)</p>', n, re.S)
        if m and "contact/" not in m.group(1):
            line = m.group(1)
            d = re.search(r'href="([^"]*)privacy/"', line)
            pre = d.group(1) if d else ""
            newline = line.rstrip() + ' · <a href="%scontact/">%s</a>' % (pre, WORDS[lang][3])
            n = n[:m.start(1)] + newline + n[m.end(1):]
            linked += 1
        if n != s:
            p.write_text(n, encoding="utf-8")
    print("fix_theme_footer: %d footer pages, control placed %d, contact link added %d"
          % (pages, moved, linked))


if __name__ == "__main__":
    main()
