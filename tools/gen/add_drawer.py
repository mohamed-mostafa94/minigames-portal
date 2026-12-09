#!/usr/bin/env python3
"""A menu button at the start of the header opens a drawer of categories with counts.
On game pages the button takes the place of the back arrow, and the back arrow moves into the
drawer so going back stays one tap. The bottom bar goes to four columns so it stops wrapping."""
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
LANGS = {"": ("Categories", "From Box Games", "Back", "Close", "Menu"),
         "ar": ("الفئات", "أعمالنا", "رجوع", "إغلاق", "القائمة"),
         "fr": ("Catégories", "Nos créations", "Retour", "Fermer", "Menu")}
CATS = ("action", "arcade", "puzzle", "sports", "racing", "shooting", "strategy", "two-player")

CSS = """<style id="dwCss">
.b2-hd{position:relative}
.mnu-btn{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;flex:0 0 auto;padding:0;background:none;border:0;color:var(--txt);cursor:pointer;border-radius:10px}
.mnu-btn:hover{background:rgba(127,127,127,.12)}
.mnu-btn svg{width:22px;height:22px;stroke:currentColor;stroke-width:2;stroke-linecap:round;fill:none}
.b2-gbar .mnu-btn{width:36px;height:36px;color:inherit}
.dw-scrim{position:fixed;inset:0;z-index:78;background:rgba(4,6,12,.55);backdrop-filter:blur(2px);opacity:0;transition:opacity .2s}
.dw-scrim.on{opacity:1}
.dw{position:fixed;inset-block:0;inset-inline-start:0;z-index:79;width:min(84vw,340px);max-width:100%;background:var(--card);border-inline-end:1px solid var(--line);box-shadow:0 10px 40px rgba(0,0,0,.35);transform:translateX(-101%);transition:transform .22s ease;display:flex;flex-direction:column;overflow:auto}
[dir="rtl"] .dw{transform:translateX(101%)}
.dw.open{transform:translateX(0)}
.dw-h{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:14px 16px;border-bottom:1px solid var(--line);font-weight:800}
.dw-x{width:40px;height:40px;border:0;background:none;color:var(--txt);font-size:24px;line-height:1;cursor:pointer;border-radius:10px}
.dw-x:hover{background:rgba(127,127,127,.12)}
.dw-list{display:flex;flex-direction:column;padding:8px}
.dw-list a{display:flex;align-items:center;gap:10px;min-height:48px;padding:10px 12px;border-radius:12px;color:var(--txt);text-decoration:none;font-weight:600}
.dw-list a:hover,.dw-list a:focus-visible{background:rgba(127,127,127,.12)}
.dw-list a span{margin-inline-start:auto;font-weight:700;font-size:12.5px;color:var(--dim);background:rgba(127,127,127,.14);border-radius:999px;padding:2px 9px}
.dw-list a.dw-back{color:var(--dim);font-weight:600}
.dw-list a.dw-own{border-top:1px solid var(--line);margin-top:6px;padding-top:14px;border-radius:0}
@media (prefers-reduced-motion:reduce){.dw{transition:none}.dw-scrim{transition:none}}
</style>"""

JS = """<script id="dwJs">(function(){
var b=document.getElementById('menuBtn'),d=document.getElementById('navDrawer'),s=document.getElementById('dwScrim');
if(!b||!d||!s) return;
var last=null;
function open(){last=document.activeElement;s.hidden=false;d.hidden=false;requestAnimationFrame(function(){s.classList.add('on');d.classList.add('open');});b.setAttribute('aria-expanded','true');document.body.style.overflow='hidden';var f=d.querySelector('a,button');if(f)f.focus();}
function close(){s.classList.remove('on');d.classList.remove('open');b.setAttribute('aria-expanded','false');document.body.style.overflow='';setTimeout(function(){s.hidden=true;d.hidden=true;},220);if(last&&last.focus)last.focus();}
b.addEventListener('click',function(){d.classList.contains('open')?close():open();});
s.addEventListener('click',close);
d.querySelector('.dw-x').addEventListener('click',close);
d.querySelectorAll('a').forEach(function(a){a.addEventListener('click',function(){close();});});
document.addEventListener('keydown',function(e){
 if(e.key==='Escape'&&d.classList.contains('open')){e.preventDefault();close();}
 if(e.key==='Tab'&&d.classList.contains('open')){
  var f=d.querySelectorAll('a,button'),first=f[0],lastEl=f[f.length-1];
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();lastEl.focus();}
  else if(!e.shiftKey&&document.activeElement===lastEl){e.preventDefault();first.focus();}
 }
});
})();</script>"""

MENU = ('<button class="mnu-btn" id="menuBtn" type="button" aria-label="%s" aria-expanded="false" '
        'aria-controls="navDrawer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>')


def counts(lang):
    base = ROOT / lang
    out = []
    for c in CATS:
        p = base / "category" / c / "index.html"
        if not p.exists():
            continue
        h = p.read_text(encoding='utf-8', errors='ignore')
        n = len({m for m in re.findall(r'href="[^"]*/game/([a-z0-9-]+)/"', h)})
        name = None
        g = re.search(r'href="[^"]*/game/([a-z0-9-]+)/"', h)
        if g:
            gp = base / "game" / g.group(1) / "index.html"
            if gp.exists():
                ch = re.search(r'class="chip"[^>]*>(.*?)<', gp.read_text(encoding='utf-8', errors='ignore'), re.S)
                if ch:
                    name = re.sub(r'<[^>]+>', '', ch.group(1)).strip()
        if not name:
            t = re.search(r'<h1[^>]*>(.*?)</h1>', h, re.S)
            name = re.sub(r'<[^>]+>', '', t.group(1)).strip() if t else c.title()
        out.append((c, name, n))
    return out


def drawer(lang):
    cats_l, own_l, back_l, close_l, menu_l = LANGS[lang]
    pre = "/" + lang + "/" if lang else "/"
    items = "".join('<a href="%scategory/%s/">%s<span>%d</span></a>' % (pre, c, n, k)
                    for c, n, k in counts(lang))
    return ('<div class="dw-scrim" id="dwScrim" hidden></div>'
            '<aside class="dw" id="navDrawer" role="dialog" aria-modal="true" aria-label="%s" hidden>'
            '<div class="dw-h"><span>%s</span><button class="dw-x" type="button" aria-label="%s">&times;</button></div>'
            '<nav class="dw-list"><a class="dw-back" href="javascript:history.back()">%s</a>%s'
            '<a class="dw-own" href="%sfrom-box-games/">%s</a></nav></aside>') % (
        cats_l, cats_l, close_l, back_l, items, pre, own_l)


def main() -> int:
    pages = done = 0
    for lang in LANGS:
        base = ROOT / lang if lang else ROOT
        pre = "/" + lang + "/" if lang else "/"
        menu_l = LANGS[lang][4]
        dw = drawer(lang)
        for p in base.rglob("*.html"):
            rel = p.relative_to(base)
            if rel.parts and rel.parts[0] in {"tools", "proto", "node_modules", "ar", "fr"}:
                continue
            pages += 1
            t = p.read_text(encoding='utf-8', errors='ignore')
            if 'id="navDrawer"' in t:
                continue
            # four columns, so the bar stops wrapping onto a second row
            t = t.replace("grid-template-columns:repeat(3,1fr);background:var(--card);border-top",
                          "grid-template-columns:repeat(4,1fr);background:var(--card);border-top")
            t = t.replace(".bnav a,.bnav button{display:flex;flex-direction:column;align-items:center;gap:3px;font-size:10.5px",
                          ".bnav a,.bnav button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:48px;font-size:10px")
            if '<header class="b2-hd">' in t:
                t = t.replace('<header class="b2-hd">', '<header class="b2-hd">' + (MENU % menu_l), 1)
            elif 'class="b2-gbar"' in t:
                t = re.sub(r'<a class="b2-bk"[^>]*>[^<]*</a>', MENU % menu_l, t, count=1)
            else:
                continue
            t = t.replace('</head>', CSS + '</head>', 1)
            t = t.replace('</body>', dw + JS + '</body>', 1)
            p.write_text(t, encoding='utf-8')
            done += 1
    print('add_drawer: %d of %d pages got the menu and drawer' % (done, pages))
    return 0 if done else 1


if __name__ == '__main__':
    raise SystemExit(main())
