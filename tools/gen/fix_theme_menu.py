"""The header theme control was a row of three icons on a wide screen and only became a
menu on a phone, and the menu it opened had no way out: Escape did nothing, and the
state was left set after a resize.

Now it is one menu at every width: the icon of the theme in use, and the three choices
in a small panel under it. Choosing applies at once and closes it; a click anywhere
else closes it; Escape closes it and puts focus back on the control.

Idempotent: both blocks are replaced in place on every run.
"""
import glob
import os
import re

ROOT = "/downloads/mp"

CSS = """<style data-fx="theme">.thm{position:relative;display:flex;align-items:center;justify-content:center;min-width:36px;min-height:36px;margin-inline-start:6px}
.thm .thm-b{display:none;width:36px;height:36px;place-items:center;padding:0;border:0;background:transparent;color:var(--mut,#5A6270);border-radius:8px;cursor:pointer;line-height:1}
.thm .thm-b svg{width:18px;height:18px}
.thm .thm-b:hover{color:var(--txt,#15181D)}
.thm .thm-b[aria-pressed="true"]{display:grid;color:var(--txt,#15181D)}
.thm[data-open="1"]{z-index:80}
.thm[data-open="1"]::before{content:"";position:absolute;top:100%;inset-inline-end:0;width:46px;height:142px;background:var(--bg2,var(--bg,#fff));border:1px solid var(--line,#DDE1E8);border-radius:10px;box-shadow:0 12px 28px rgba(0,0,0,.34);z-index:80}
.thm[data-open="1"] .thm-b{display:grid;position:absolute;inset-inline-end:1px;width:44px;height:44px;background:transparent;border:0;border-radius:0;z-index:81;color:var(--mut,#5A6270)}
.thm[data-open="1"] .thm-b[aria-pressed="true"]{color:var(--txt,#15181D)}
.thm[data-open="1"] .thm-b[data-t="system"]{top:calc(100% + 2px)}
.thm[data-open="1"] .thm-b[data-t="light"]{top:calc(100% + 48px)}
.thm[data-open="1"] .thm-b[data-t="dark"]{top:calc(100% + 94px)}
.thm[data-open="1"] .thm-b + .thm-b{box-shadow:0 -1px 0 var(--line,#DDE1E8)}
@media(max-width:759px){.thm{min-width:44px;min-height:44px}.thm .thm-b[aria-pressed="true"]{width:44px;height:44px}.thm .thm-b[aria-pressed="true"] svg{width:20px;height:20px}}</style>"""

JS = """<script data-fx="themesync">(function(){var K='bg_theme';
function groups(){return [].slice.call(document.querySelectorAll('#thmSeg,#themeSeg'))}
function mode(){try{var v=localStorage.getItem(K);return (v==='light'||v==='dark')?v:'system'}catch(e){return 'system'}}
function resolve(m){if(m==='light'||m==='dark')return m;return (window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light'}
function paint(){var c=mode();groups().forEach(function(g){[].forEach.call(g.querySelectorAll('[data-t]'),function(b){b.setAttribute('aria-pressed',b.getAttribute('data-t')===c?'true':'false')})})}
function apply(m){try{if(m==='system')localStorage.removeItem(K);else localStorage.setItem(K,m)}catch(e){}
document.documentElement.setAttribute('data-theme',resolve(m));paint()}
function closeAll(){groups().forEach(function(x){x.removeAttribute('data-open')})}
document.addEventListener('click',function(e){
var b=e.target.closest?e.target.closest('[data-t]'):null;
if(!b){closeAll();return}
var g=b.closest('#thmSeg,#themeSeg');if(!g)return;
e.preventDefault();
var s=b.closest('#thmSeg');
if(s&&!s.hasAttribute('data-open')&&b.getAttribute('aria-pressed')==='true'){s.setAttribute('data-open','1');return}
apply(b.getAttribute('data-t'));closeAll()},false);
document.addEventListener('keydown',function(e){
if(e.key!=='Escape'&&e.keyCode!==27)return;
if(!document.querySelector('#thmSeg[data-open],#themeSeg[data-open]'))return;
closeAll();var g=document.getElementById('thmSeg');
if(g){var a=g.querySelector('[aria-pressed="true"]');if(a&&a.focus)a.focus()}
e.preventDefault()},false);
window.addEventListener('resize',function(){closeAll()},false);
paint();
if(window.matchMedia){var mq=matchMedia('(prefers-color-scheme: dark)');
var on=function(){if(mode()==='system')document.documentElement.setAttribute('data-theme',resolve('system'))};
if(mq.addEventListener)mq.addEventListener('change',on);else if(mq.addListener)mq.addListener(on)}})();</script>"""

STYLE_RE = re.compile(r'<style data-fx="theme">.*?</style>', re.S)
SCRIPT_RE = re.compile(r'<script data-fx="themesync">.*?</script>', re.S)


def main():
    pages = 0
    for f in sorted(glob.glob(os.path.join(ROOT, "**", "index.html"), recursive=True)):
        rel = os.path.relpath(f, ROOT).split(os.sep)
        if rel[0] == "dist":
            continue
        s = old = open(f, encoding="utf-8", errors="replace").read()
        if 'data-fx="theme"' in s:
            s = STYLE_RE.sub(lambda m: CSS, s, count=1)
        if 'data-fx="themesync"' in s:
            s = SCRIPT_RE.sub(lambda m: JS, s, count=1)
        # the owned-product template carries the same .thm markup but none of the styling
        # or the behaviour, so it is given both here
        if 'data-fx="theme"' not in s and 'class="thm"' in s and "</head>" in s:
            s = s.replace("</head>", CSS + "</head>", 1)
        if 'data-fx="themesync"' not in s and 'data-t="' in s and "</body>" in s:
            s = s.replace("</body>", JS + "</body>", 1)
        if s != old:
            open(f, "w", encoding="utf-8").write(s)
            pages += 1
    print("theme menu: %d pages carry the closing menu" % pages)


if __name__ == "__main__":
    main()
