#!/usr/bin/env python3
"""A game that needs a keyboard says so before the frame loads, not after.

The listing cards already refuse a touch device: a `a.kb` card under `pointer:coarse`
raises a toast and does not navigate. A phone that arrives from a search result never
touches a card, so on these pages the Play button used to start a game with no touch
controls. This adds, for every game the allowance file marks `desktop`:

  * a fixed line above the stage in the page's own language, plus a quiet
    "open anyway" for a tablet with a keyboard attached;
  * a capture-phase gate on the poster button: on a coarse pointer it shows the same
    toast and stops the frame from loading, unless the reader chose to go on.

The style and script are inert where no `.kbnote` exists, so the templates carry them
for every page and only a desktop-platform game gets the line. Idempotent.
"""
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parents[2]
ALLOW = ROOT / "tools" / "gen" / "control-allowance.tsv"
TEMPLATES = ["tools/gen/template/en.tpl", "tools/gen/template/ar.tpl", "tools/gen/template/fr.tpl"]
LANGS = ["", "ar/", "fr/"]

NOTE = {
    "en": ("This game needs a keyboard. Open it on a computer.", "Open it anyway"),
    "ar": ("هذه اللعبة تحتاج لوحة مفاتيح. افتحها على الكمبيوتر.", "افتحها على أي حال"),
    "fr": ("Ce jeu nécessite un clavier. Ouvrez-le sur un ordinateur.", "L'ouvrir quand même"),
}

CSS = """<style data-fx="kbgate">
.kbnote{display:none}
@media (pointer:coarse),(any-pointer:coarse){
 .kbnote{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;justify-content:center;
  margin:8px 12px 0;padding:9px 12px;border-radius:10px;border:1px solid var(--line);
  background:var(--sf);color:var(--txt);font-size:13px;line-height:1.45;text-align:center}
 .kbnote button{flex:0 0 auto;background:none;border:0;padding:2px 2px;color:var(--dim);
  font:inherit;font-size:12px;text-decoration:underline;cursor:pointer}
 .stage.kb-block .stage-frame{pointer-events:none}
}
</style>"""

SCRIPT = """<script data-fx="kbgate">(function(){
function run(){
 var n=document.querySelector('.kbnote'); if(!n) return;
 if(!window.matchMedia||!matchMedia('(pointer:coarse),(any-pointer:coarse)').matches) return;
 var fr=document.getElementById('gameFrame');
 var st=n.closest('.stage')||document.querySelector('.stage'); if(st) st.classList.add('kb-block');
 function say(m){var d=document.getElementById('kbtoast');
  if(!d){d=document.createElement('div');d.id='kbtoast';d.className='kbtoast';
   d.setAttribute('role','status');document.body.appendChild(d);}
  d.textContent=m;d.className='kbtoast on';
  clearTimeout(window.__kbt);window.__kbt=setTimeout(function(){d.className='kbtoast';},3600);}
 window.addEventListener('click',function(e){
  var t=e.target; if(!t||!t.closest) return;
  if(t.closest('.kbnote button')){window.__kbforce=1;n.style.display='none';
   var s2=n.closest('.stage')||document.querySelector('.stage'); if(s2) s2.classList.remove('kb-block');
   e.preventDefault();return;}
  if(window.__kbforce) return;
  if(!window.matchMedia||!matchMedia('(pointer:coarse),(any-pointer:coarse)').matches) return;
  if(t.closest('#poster')||t.closest('.poster')){
   e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
   var s=n.querySelector('span'); say(s?s.textContent:'');}
 },true);
}
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',run)}else{run()}
})();</script>"""


def desktop_slugs():
    out = []
    for line in ALLOW.read_text(encoding="utf-8").splitlines():
        if line.startswith("#") or not line.strip():
            continue
        f = line.split("\t")
        if len(f) > 2 and f[2].strip() == "desktop":
            out.append(f[0].strip())
    return out


def add(s, lang, note=True):
    fresh = False
    for tag, block in (("style", CSS), ("script", SCRIPT)):
        m = re.search(r'<%s data-fx="kbgate">.*?</%s>' % (tag, tag), s, re.S)
        if m:
            if m.group(0) != block:
                s = s[:m.start()] + block + s[m.end():]
                fresh = True
        else:
            s = s.replace("</head>", block + "</head>", 1)
            fresh = True
    if note and 'data-fx="kbnote"' not in s:
        t, a = NOTE[lang]
        block = ('<p class="kbnote" role="note" data-fx="kbnote"><span>%s</span>'
                 '<button type="button">%s</button></p>' % (t, a))
        if '<div class="stage-frame">' not in s:
            return s, fresh
        s = s.replace('<div class="stage-frame">', block + '<div class="stage-frame">', 1)
        fresh = True
    return s, fresh


def main():
    changed = []
    for path in TEMPLATES:
        p = ROOT / path
        if not p.exists():
            continue
        s = p.read_text(encoding="utf-8")
        out, ok = add(s, "en", note=False)
        if ok:
            p.write_text(out, encoding="utf-8")
            changed.append(path)
    for slug in desktop_slugs():
        for pre in LANGS:
            p = ROOT / ("%sgame/%s/index.html" % (pre, slug))
            if not p.exists():
                continue
            s = p.read_text(encoding="utf-8")
            out, ok = add(s, pre[:2] or "en")
            if ok:
                p.write_text(out, encoding="utf-8")
                changed.append(p.relative_to(ROOT).as_posix())
    print("kb gate: %d files changed" % len(changed))
    for c in changed[:8]:
        print("  " + c)


if __name__ == "__main__":
    main()
