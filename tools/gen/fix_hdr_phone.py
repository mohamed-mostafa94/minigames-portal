#!/usr/bin/env python3
"""Make the phone header fit, and make the search read as a search box.

At 390 the header ran out of room: the theme control is inserted after the
language pills, so the flex row squeezed the search field to 56px, where its
magnifier shrank to nothing and the placeholder had no room to show. The owner
read that as "an empty blank pill with no placeholder and no icon".

  1. the theme control becomes an icon button (half / sun / moon) below 560px,
     with its label kept for wider screens and an aria-label carrying the state,
     so it is one 32px square instead of a 99px pill;
  2. the search field keeps a usable width, its magnifier no longer shrinks, and
     its placeholder is drawn at full opacity so it is visible;
  3. the game bar gets the same treatment, because it carries the same control.

Idempotent: the style block is replaced in place, and the button and its script
are matched as wholes.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]

STYLE = """<style id="hdr-phone">
.theme-btn .ti{display:block;flex:0 0 auto}
.theme-btn .tl{white-space:nowrap}
.b2-hd .b2-sq::placeholder{opacity:1}
.b2-gbar{position:relative}
.theme-menu{position:absolute;top:calc(100% + 6px);right:10px;min-width:152px;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:6px;display:flex;flex-direction:column;gap:2px;box-shadow:0 10px 30px rgba(0,0,0,.35);z-index:40}
.theme-menu[hidden]{display:none}
.theme-menu button{display:flex;align-items:center;gap:9px;padding:9px 12px;border:0;border-radius:7px;background:none;color:var(--txt);font:inherit;font-size:13px;text-align:left;cursor:pointer}
.theme-menu button[aria-current="true"]{background:var(--sf);font-weight:700}
.theme-menu svg{flex:0 0 14px}
@media (max-width:560px){
 .b2-hd{height:52px;gap:8px;padding:0 12px}
 .b2-hd .b2-bm{font-size:13px;letter-spacing:0}
 .b2-hd .b2-srch{flex:1 1 auto;min-width:96px;height:34px;padding:0 8px;gap:6px;border-radius:8px}
 .b2-hd .b2-srch svg{flex:0 0 14px}
 .b2-hd .b2-lgs{gap:4px}
 .b2-hd .b2-lg{min-width:28px;padding:0 5px}
 .b2-gbar{gap:8px;padding:0 10px}
 .b2-gbar .b2-mk{font-size:12px}
 .b2-gbar .b2-lg{min-width:28px;padding:0 5px}
 .theme-btn{width:32px;height:32px;padding:0;margin:0;display:grid;place-items:center;border-radius:8px}
 .theme-btn .tl{display:none}
}
</style>"""

BTN_RE = re.compile(r'<button class="theme-btn" id="themeBtn".*?</button>', re.S)

ICON = {
    "system": '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none"/>',
    "light": '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.6v2.4M12 19v2.4M2.6 12h2.4M19 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M18.7 5.3L17 7M7 17l-1.7 1.7"/>',
    "dark": '<path d="M20 14.6A8.6 8.6 0 0 1 9.4 4a8.8 8.8 0 1 0 10.6 10.6z"/>',
}

def svg(cls, size, key):
    return ('<svg class="%s" viewBox="0 0 24 24" width="%d" height="%d" fill="none" stroke="currentColor" '
            'stroke-width="2" stroke-linecap="round" aria-hidden="true">%s</svg>' % (cls, size, size, ICON[key]))

NEW_BTN = ('<button class="theme-btn" id="themeBtn" type="button" aria-label="Theme: System" '
           'title="Theme: System" aria-haspopup="true" aria-expanded="false" data-s="system">'
           + svg("ti", 16, "system") + '<span class="tl">Theme: System</span></button>')

MENU = ('<div class="theme-menu" id="themeMenu" hidden>'
        '<button type="button" data-t="system">' + svg("mi", 14, "system") + '<span>System</span></button>'
        '<button type="button" data-t="light">' + svg("mi", 14, "light") + '<span>Light</span></button>'
        '<button type="button" data-t="dark">' + svg("mi", 14, "dark") + '<span>Dark</span></button>'
        '</div>')

OLD_SCRIPT = re.compile(r"<script>\(function\(\)\{var b=document\.getElementById\('themeBtn'\).*?</script>", re.S)

NEW_SCRIPT = (
    "<script>(function(){var b=document.getElementById('themeBtn'),m=document.getElementById('themeMenu');"
    "if(!b||!m)return;var L=['system','light','dark'],N={system:'System',light:'Light',dark:'Dark'},"
    "I={system:'" + ICON["system"] + "',light:'" + ICON["light"] + "',dark:'" + ICON["dark"] + "'};"
    "function cur(){try{return localStorage.getItem('bg_theme')||'system'}catch(e){return 'system'}}"
    "function paint(){var c=cur();b.setAttribute('data-s',c);b.setAttribute('aria-label','Theme: '+N[c]);"
    "b.setAttribute('title','Theme: '+N[c]);b.querySelector('.ti').innerHTML=I[c];"
    "var t=b.querySelector('.tl');if(t)t.textContent='Theme: '+N[c];"
    "[].forEach.call(m.querySelectorAll('[data-t]'),function(o){"
    "if(o.getAttribute('data-t')===c)o.setAttribute('aria-current','true');else o.removeAttribute('aria-current');});}"
    "function apply(n){try{if(n==='system')localStorage.removeItem('bg_theme');else localStorage.setItem('bg_theme',n)}catch(e){}"
    "if(n==='system')document.documentElement.removeAttribute('data-theme');"
    "else document.documentElement.setAttribute('data-theme',n);paint();}"
    "function open(v){m.hidden=!v;b.setAttribute('aria-expanded',v?'true':'false');}"
    "b.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();open(m.hidden);});"
    "m.addEventListener('click',function(e){var o=e.target.closest('[data-t]');if(!o)return;"
    "e.stopPropagation();apply(o.getAttribute('data-t'));open(false);});"
    "document.addEventListener('click',function(){if(!m.hidden)open(false);});"
    "document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!m.hidden)open(false);});"
    "paint();})();</script>"
)


def main():
    pages = styled = buttons = scripts = 0
    for p in ROOT.rglob("*.html"):
        if any(part in (".git", "node_modules") for part in p.parts):
            continue
        s = p.read_text(encoding="utf-8")
        if 'class="b2-hd"' not in s and 'class="b2-gbar"' not in s:
            continue
        pages += 1
        n = s
        if '<style id="hdr-phone">' in n:
            n = re.sub(r'<style id="hdr-phone">.*?</style>', lambda m: STYLE, n, count=1, flags=re.S)
        else:
            n = n.replace("</head>", STYLE + "</head>", 1)
            styled += 1
        if BTN_RE.search(n):
            if NEW_BTN not in n:
                buttons += 1
            n = BTN_RE.sub(lambda m: NEW_BTN, n, count=1)
            if 'id="themeMenu"' not in n:
                n = n.replace(NEW_BTN, NEW_BTN + MENU, 1)
        if OLD_SCRIPT.search(n):
            n = OLD_SCRIPT.sub(lambda m: NEW_SCRIPT, n, count=1)
            scripts += 1
        if n != s:
            p.write_text(n, encoding="utf-8")
    print("fix_hdr_phone: %d pages, style added %d, button upgraded %d, script upgraded %d"
          % (pages, styled, buttons, scripts))


if __name__ == "__main__":
    main()
