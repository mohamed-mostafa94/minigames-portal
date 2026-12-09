#!/usr/bin/env python3
"""Point the page-level styles at the shared palette instead of their own.

Every page used to carry its own copy of a purple palette in an inline <style>:
a :root block, an html/body gradient and a set of literal surfaces. Because that
block sits after the shared sheet, it won the cascade and the theme never changed
anything. This step deletes the local palette and swaps each literal for the
variable that means the same thing, so one sheet owns every colour.

Idempotent: a second run finds nothing to replace.
"""
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]

ROOT_BLOCK = (":root{--bg1:#2a1b5e;--bg2:#150b33;--card:#221355;--line:#3d2a7d;"
              "--txt:#f2efff;--dim:#b9aee8;--acc:#ff7a45;--teal:#2dd4bf}")

MAP = [
    (ROOT_BLOCK, ""),
    ("html{min-height:100%;background:linear-gradient(160deg,#2a1b5e,#150b33) fixed}",
     "html{min-height:100%;background:var(--bg)}"),
    ("background:linear-gradient(160deg,var(--bg1),var(--bg2))", "background:var(--bg)"),
    # surfaces and text that were a fixed dark palette
    ("#0d0724", "var(--bg)"),
    ("#1b1440", "var(--card)"),
    ("#f2efff", "var(--txt)"),
    ("#b9aee8", "var(--dim)"),
    ("#3d2a7d", "var(--line)"),
    ("#ffd9c4", "var(--acc)"),
    ("#ffb08a", "var(--acc)"),
    ("#ffd9a0", "var(--acc)"),
    ("#eae7f7", "var(--txt)"),
    ("#e6e1ff", "var(--txt)"),
    ("#d9d4f2", "var(--txt)"),
    ("#05060A", "var(--bg)"),
    ("#05060a", "var(--bg)"),
    # translucent white surfaces are a dark-theme trick; the sheet owns that now
    ("rgba(255,255,255,.04)", "var(--glass)"),
    ("rgba(255,255,255,.06)", "var(--glass)"),
    ("rgba(255,255,255,.08)", "var(--glass)"),
    ("rgba(255,255,255,.1)", "var(--glass)"),
    ("rgba(255,255,255,.14)", "var(--glass)"),
    # header, bottom bar, toast and badges sat on fixed near-black
    ("rgba(13,11,30,.98)", "var(--bg)"),
    ("rgba(13,11,30,.85)", "var(--bg)"),
    ("rgba(13,11,30,0)", "transparent"),
    ("rgba(15,12,34,.96)", "var(--card)"),
    ("rgba(20,16,44,.96)", "var(--card)"),
    ("rgba(13,7,36,.85)", "var(--card)"),
]

# Left alone on purpose: scrims and veils that sit over a poster or screenshot need to stay
# dark in both themes, and the orange/yellow button gradient keeps its dark ink (#22122b).


import re

ROOT_RE = re.compile(r":root\s*\{\s*--bg1:#2a1b5e;[^}]*\}")
HTML_RE = re.compile(r"html\s*\{\s*min-height:100%;\s*background:linear-gradient\(160deg,#2a1b5e,#150b33\)"
                     r"(\s*fixed)?;?\s*\}")


def fix(s: str) -> str:
    # assets/site.css writes the same rules with spaces, so match them structurally
    s = ROOT_RE.sub("", s)
    s = HTML_RE.sub("html{min-height:100%;background:var(--bg)}", s)
    for a, b in MAP:
        s = s.replace(a, b)
    return s



PRE = ('<script>try{var t=localStorage.getItem(\'bg_theme\');'
       'if(t===\'light\'||t===\'dark\')document.documentElement.setAttribute(\'data-theme\',t);}catch(e){}</script>\n')
BTN = ' <button class="theme-btn" id="themeBtn" type="button">Theme: System</button>'
JS = ('<script>(function(){var b=document.getElementById(\'themeBtn\');if(!b)return;'
      'var L=[\'system\',\'light\',\'dark\'],N={system:\'System\',light:\'Light\',dark:\'Dark\'};'
      'function cur(){try{return localStorage.getItem(\'bg_theme\')||\'system\'}catch(e){return \'system\'}}'
      'function paint(){b.textContent=\'Theme: \'+N[cur()]}'
      'b.addEventListener(\'click\',function(){var c=cur(),n=L[(L.indexOf(c)+1)%3];'
      'try{if(n===\'system\')localStorage.removeItem(\'bg_theme\');else localStorage.setItem(\'bg_theme\',n)}catch(e){}'
      'if(n===\'system\')document.documentElement.removeAttribute(\'data-theme\');'
      'else document.documentElement.setAttribute(\'data-theme\',n);paint();});paint();})();</script>\n')

SKIP_DIRS = {"tools", "proto", "dist", "node_modules", ".git", "assets", "downloads"}


def theme_page(s: str) -> str:
    """Colours, then the two scripts that let a visitor choose and remember a theme."""
    s = fix(s)
    if "<head>" in s and "bg_theme" not in s:
        s = s.replace("<head>", "<head>\n" + PRE, 1)
        if '<p class="foot-legal">' in s and "</p>" in s.split('<p class="foot-legal">', 1)[1]:
            head, rest = s.split('<p class="foot-legal">', 1)
            para, tail = rest.split("</p>", 1)
            s = head + '<p class="foot-legal">' + para + BTN + "</p>" + tail
        elif "</footer>" in s:
            s = s.replace("</footer>", BTN + "</footer>", 1)
        if "</body>" in s:
            s = s.replace("</body>", JS + "</body>", 1)
    return s


def main() -> int:
    changed = []
    for lang in ("en", "ar", "fr"):
        p = ROOT / "tools" / "gen" / "template" / ("%s.tpl" % lang)
        s = p.read_text(encoding="utf-8")
        t = fix(s)
        if t != s:
            p.write_text(t, encoding="utf-8")
            changed.append(str(p.relative_to(ROOT)))
        c = ROOT / "tools" / "gen" / "cat-src" / lang / "index.html"
        if c.exists():
            s = c.read_text(encoding="utf-8")
            t = fix(s)
            if t != s:
                c.write_text(t, encoding="utf-8")
                changed.append(str(c.relative_to(ROOT)))
    css = ROOT / "assets" / "site.css"
    s = css.read_text(encoding="utf-8")
    t = fix(s)
    if t != s:
        css.write_text(t, encoding="utf-8")
        changed.append(str(css.relative_to(ROOT)))
    for p in sorted((ROOT / "tools" / "gen" / "static").glob("*.json")):
        raw = p.read_text(encoding="utf-8")
        t = fix(raw)
        if t != raw:
            p.write_text(t, encoding="utf-8")
            changed.append(str(p.relative_to(ROOT)))
    pages = 0
    for f in sorted(ROOT.rglob("*.html")):
        rel = f.relative_to(ROOT)
        if any(part in SKIP_DIRS for part in rel.parts):
            continue
        raw = f.read_text(encoding="utf-8")
        t = theme_page(raw)
        if t != raw:
            f.write_text(t, encoding="utf-8")
            pages += 1
    print("themeify: %d pages themed" % pages)
    for c in changed:
        print("themed", c)
    print("themeify: %d source files updated" % len(changed))
    return 0


if __name__ == "__main__":
    sys.exit(main())
