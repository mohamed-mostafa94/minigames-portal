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
    # two paragraph colours that were written straight into the home intro and the category
    # prose and never went through the palette. On the light ground they measured 1.64:1 and
    # 1.51:1, pale lavender-grey on near-white, which is the block he caught on the live site.
    ("#c3bee0", "var(--dim)"),
    ("#C3BEE0", "var(--dim)"),
    ("#C6CAD2", "var(--dim)"),
    ("#c6cad2", "var(--dim)"),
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


POSTER_INK = [("color:var(--txt)", "color:#fff"), ("color: var(--txt)", "color:#fff"),
              ("color:var(--dim)", "color:#e6e1ff"), ("color: var(--dim)", "color:#e6e1ff"),
              # the poster is a screenshot of a dark game, anchored to the bottom of a taller
              # frame: the strip above it has to be the game's own dark, not the page's, or the
              # light theme shows a pale band across the top of every game.
              ("background-color:var(--bg)", "background-color:#0B1220"),
              ("background-color: var(--bg)", "background-color:#0B1220")]


def keep_poster_ink(s: str, css: bool = False) -> str:
    """Text drawn over a poster stays light in both themes.

    The play label and its sub-line sit on .poster-veil, a dark scrim over the game's own
    artwork, and that scrim is dark in both themes on purpose. Repointing their ink at
    --txt made them near-black on a dark veil in the light theme: the label all but vanished.
    """
    def one(block: str) -> str:
        if ".poster" not in block:
            return block
        for a, b in POSTER_INK:
            block = block.replace(a, b)
        return block

    rule = re.compile(r"[^{}]+\{[^{}]*\}")
    if css:
        return rule.sub(lambda m: one(m.group(0)), s)
    return re.sub(r"(<style[^>]*>)(.*?)(</style>)",
                  lambda m: m.group(1) + rule.sub(lambda mm: one(mm.group(0)), m.group(2)) + m.group(3),
                  s, flags=re.S)


def fix(s: str) -> str:
    # assets/site.css writes the same rules with spaces, so match them structurally
    s = ROOT_RE.sub("", s)
    s = HTML_RE.sub("html{min-height:100%;background:var(--bg)}", s)
    for a, b in MAP:
        s = s.replace(a, b)
    return keep_poster_ink(s)



PRE = ("<script>try{var bgT=localStorage.getItem('bg_theme');if(bgT!=='light'&&bgT!=='dark'){bgT=(window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';}document.documentElement.setAttribute('data-theme',bgT);}catch(e){}</script>" + '\n')
BTN_CORE = '<button class="theme-btn" id="themeBtn" type="button">Theme: System</button>'
BTN = ' ' + BTN_CORE
JS = ('<script>(function(){var b=document.getElementById(\'themeBtn\');if(!b)return;'
      'var L=[\'system\',\'light\',\'dark\'],N={system:\'System\',light:\'Light\',dark:\'Dark\'};'
      'function cur(){try{return localStorage.getItem(\'bg_theme\')||\'system\'}catch(e){return \'system\'}}'
      'function paint(){b.textContent=\'Theme: \'+N[cur()]}'
      'b.addEventListener(\'click\',function(){var c=cur(),n=L[(L.indexOf(c)+1)%3];'
      'try{if(n===\'system\')localStorage.removeItem(\'bg_theme\');else localStorage.setItem(\'bg_theme\',n)}catch(e){}'
      'if(n===\'system\')document.documentElement.removeAttribute(\'data-theme\');'
      'else document.documentElement.setAttribute(\'data-theme\',n);paint();});paint();})();</script>\n')

SKIP_DIRS = {"tools", "proto", "dist", "node_modules", ".git", "assets", "downloads"}


def relocate(s: str) -> str:
    """Put the control in the top bar, wherever an earlier build left it.

    It shipped once inside the footer legal line, which on a phone is three screens below the
    article. A page that already carries it there is moved, not left alone, so a rebuild fixes
    the pages built before the move.
    """
    if BTN.strip() not in s:
        return s
    for cls in ('b2-gbar', 'b2-hd', 'hdr'):
        tag = '<div class="%s"' % cls
        if tag not in s:
            continue
        head, rest = s.split(tag, 1)
        close = rest.find("</div>")
        if close < 0:
            continue
        if BTN.strip() in rest[:close]:
            return s
        # Drop every copy first, then put exactly one in the top bar. Removing "the first"
        # afterwards deleted the copy just inserted, which is why the button stayed in the footer.
        body = rest.replace(BTN, "", 1).replace(BTN_CORE, "", 1)
        return head + tag + body[:close] + BTN + body[close:]
    return s


def put_control(s: str) -> str:
    """Put exactly one theme control on the page, in the top bar when there is one.

    The button used to be added inside the same branch as the head script, so a page that got
    the script but no button on an earlier run was skipped for ever: the guard saw bg_theme in
    the page and never came back for the control. The two are separate steps now.
    """
    if BTN.strip() in s:
        return s
    # The top bar first, beside the language chips: it is the only place a visitor reaches
    # without scrolling, and it exists on every page built from the shared shell.
    for tag in ('<div class="b2-gbar"', '<div class="b2-hd"', '<div class="hdr"'):
        if tag in s:
            head, rest = s.split(tag, 1)
            close = rest.find("</div>")
            if close > 0:
                return head + tag + rest[:close] + BTN + rest[close:]
    for closer in ("</header>", "</footer>", "</body>"):
        if closer in s:
            # No separator space on this path: fix_theme_footer strips the button again, and a
            # space inserted before it survived every cycle, growing the page by one byte a run.
            return s.replace(closer, BTN_CORE + closer, 1)
    return s


def theme_page(s: str, control: bool = True) -> str:
    """Colours, then the two scripts that let a visitor choose and remember a theme.

    control=False for the engine and player shells under play/ and play-ext/: those documents
    are the inside of an iframe, they cannot see the page's theme choice, and a button drawn
    there would sit on top of the game.
    """
    s = fix(s)
    s = relocate(s)
    if "<head>" in s and "bg_theme" not in s:
        s = s.replace("<head>", "<head>\n" + PRE, 1)
    if control:
        s = put_control(s)
    if "</body>" in s and "getElementById('themeBtn')" not in s:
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
    t = keep_poster_ink(fix(s), css=True)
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
        t = theme_page(raw, control=rel.parts[0] not in ("play", "play-ext"))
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
