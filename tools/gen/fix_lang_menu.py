#!/usr/bin/env python3
"""The language control in the phone header: one small button, a short menu.

Below 431px the header carries the menu button, the name and the search icon; the three language
pills are hidden there, which left the language control only inside the drawer. The user wants it
visible in the header: one small button showing the current language, and pressing it opens a short
list of EN, FR, AR.

Each entry points at this same page in the other language, read from the hreflang alternates the
page already carries in its head, so the switch keeps the visitor on the same game and never sends
them to the homepage. The menu is fixed-positioned and clamped inside the viewport, so it cannot be
clipped by the header's overflow rule, and it is opened by a tap, not by hover.

Idempotent: the button, its style block and its script are replaced in place.
"""
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parents[2]
STYLE_MARK = 'id="lang-menu"'
BTN = 'id="langBtn"'
CODES = {"en": "EN", "fr": "FR", "ar": "AR"}
ORDER = ("en", "fr", "ar")

STYLE = """<style id="lang-menu">
.b2-lgw{position:relative;display:block}
.b2-gbar .b2-lgs,.b2-hd .b2-lgs{display:none}
.b2-lgb{display:grid;place-items:center;width:34px;height:34px;padding:0;border:1px solid var(--line);border-radius:8px;background:transparent;color:var(--txt);font:700 11px/1 inherit;letter-spacing:.02em;cursor:pointer}
.b2-lgb:focus-visible{outline:2px solid currentColor;outline-offset:2px}
.b2-lgm[hidden]{display:none!important}
.b2-lgm{position:fixed;z-index:60;min-width:92px;margin:0;padding:4px;list-style:none;background:var(--card,#14181f);border:1px solid var(--line);border-radius:10px;box-shadow:0 10px 28px rgba(0,0,0,.28)}
.b2-lgm a{display:block;padding:9px 12px;border-radius:7px;font-size:13px;font-weight:700;color:var(--txt);text-decoration:none;text-align:center}
.b2-lgm a.on{background:rgba(127,127,127,.18)}
@media (max-width:430px){.b2-lgw{flex:0 0 auto}}
</style>"""

SCRIPT = """<script data-fx="langmenu">(function(){var b=document.getElementById("langBtn"),m=document.getElementById("langMenu");if(!b||!m)return;
function place(){var r=b.getBoundingClientRect(),w=m.offsetWidth||96;var left=(getComputedStyle(document.documentElement).direction==="rtl")?r.left:r.right-w;left=Math.max(8,Math.min(left,window.innerWidth-w-8));m.style.left=left+"px";m.style.top=(r.bottom+6)+"px";}
function open(){m.hidden=false;place();b.setAttribute("aria-expanded","true");}
function close(){m.hidden=true;b.setAttribute("aria-expanded","false");}
b.addEventListener("click",function(e){e.preventDefault();e.stopPropagation();if(m.hidden)open();else close();});
document.addEventListener("click",function(e){if(!m.hidden&&!m.contains(e.target)&&e.target!==b)close();});
document.addEventListener("keydown",function(e){if(e.key==="Escape")close();});
window.addEventListener("resize",function(){if(!m.hidden)place();});
})();</script>"""


def lang_of(path, s):
    m = re.search(r'<body[^>]*data-lang="([a-z]{2})"', s)
    if m:
        return m.group(1)
    return "ar" if str(path).startswith("ar/") else "fr" if str(path).startswith("fr/") else "en"


def alts(s):
    """The page's own alternates, as {lang: href}."""
    out = {}
    for m in re.finditer(r'<link rel="alternate" hreflang="([a-z]{2})" href="([^"]+)"', s):
        out.setdefault(m.group(1), m.group(2))
    return out


def main():
    done = 0
    for p in sorted(ROOT.rglob("*.html")):
        rel = p.relative_to(ROOT)
        if str(rel).startswith(("tools/", "tmpcopy/")):
            continue
        s = p.read_text(encoding="utf-8")
        if 'class="b2-gbar"' not in s and 'class="b2-hd"' not in s:
            continue
        lang = lang_of(rel, s)
        A = alts(s)
        # Two languages is still a language switch: the games-like family exists in English
        # and Arabic only, and those pages were shipping with no globe at all.
        if len(A) < 2:
            continue
        cur = CODES.get(lang, "EN")
        items = "".join(
            '<li><a href="%s" hreflang="%s"%s>%s</a></li>' % (A[l], l, ' class="on"' if l == lang else "", CODES[l])
            for l in ORDER if l in A)
        # One small icon, not a labelled button: a globe, and the current language is the one
        # marked inside the menu it opens.
        globe = ('<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" '
                 'stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="12" r="9"/>'
                 '<path d="M3 12h18M12 3c2.5 2.6 3.8 5.7 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.7-3.8-9S9.5 5.6 12 3z"/>'
                 '</svg>')
        block = ('<div class="b2-lgw"><button class="b2-lgb" id="langBtn" type="button" aria-haspopup="true" '
                 'aria-expanded="false" aria-controls="langMenu" aria-label="Language">%s</button>'
                 '<ul class="b2-lgm" id="langMenu" hidden>%s</ul></div>' % (globe, items))
        # every copy, not just the first: an earlier insertion point left duplicates behind
        # every copy, and tolerate whitespace between </ul> and its </div>: an earlier
        # insertion left a copy with a space there that this pattern first missed.
        s = re.sub(r'<div class="b2-lgw">.*?</ul>\s*</div>', '', s, flags=re.S)
        # The button sits between the logo and the search box: in RTL that reads search,
        # language, then logo and menu; in LTR the same order mirrored. The search box does
        # not move.
        # The search form is in the bar on every template (home, game, category, static), so it
        # is the anchor: the button goes immediately before it, which puts it between the logo
        # and the search box in both directions.
        i = s.find('<form class="b2-srch"')
        if i < 0:
            continue
        s = s[:i] + block + s[i:]
        # style once per page, before </head>
        if STYLE_MARK in s:
            s = re.sub(r'<style id="lang-menu">.*?</style>', STYLE, s, count=1, flags=re.S)
        else:
            s = s.replace("</head>", STYLE + "</head>", 1)
        if 'data-fx="langmenu"' in s:
            s = re.sub(r'<script data-fx="langmenu">.*?</script>', SCRIPT, s, count=1, flags=re.S)
        else:
            s = s.replace("</body>", SCRIPT + "</body>", 1)
        p.write_text(s, encoding="utf-8")
        done += 1
    print("language button on %d pages" % done)


main()
