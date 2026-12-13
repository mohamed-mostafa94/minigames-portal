#!/usr/bin/env python3
"""Give every game page a frame that matches the game, fills the phone and can go fullscreen.

Every page shipped the same inline geometry (--gar:800/1150, --garp:0.69565), so a 1280x720
game was boxed in a portrait frame and cropped. This block reads the game's own declared
size from its embed URL and sets the frame from it, wires the expand button to real
fullscreen, and turns the rotate cue on only when the game and the screen disagree.

    python3 tools/gen/player_fit.py goods-sort-puzzle ...   # named games
    python3 tools/gen/player_fit.py --all                   # every game page
    python3 tools/gen/player_fit.py --check                 # exit 1 when a page is stale
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
GEN = ROOT / "tools/gen"
LANGS = ("", "ar/", "fr/")
MARK = 'data-fx="playerfit"'

BLOCK = '''<style data-fx="playerfit">
/* the frame is the game's own shape: full card width, height from the ratio */
.stage-frame{width:100%!important;height:auto!important;aspect-ratio:var(--gar,16/9)!important;max-height:none!important}
.stage-frame>iframe{display:block;width:100%!important;height:100%!important;border:0}
@media(max-width:759px){
.stage{width:100%!important;max-width:100%!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;box-shadow:none!important}
}
/* the expanded player owns the screen; the frame is the biggest box of the game's own ratio that
   fits inside it, centred, so the player paints the game edge to edge instead of in a band */
body.expanded .stage{position:fixed!important;inset:0!important;width:auto!important;max-width:none!important;height:100dvh!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;display:flex!important;flex-direction:column!important;overflow:hidden!important;z-index:70}
body.expanded .stage-frame,body.playing .stage-frame,.stage:fullscreen .stage-frame,.stage:-webkit-full-screen .stage-frame{width:min(100%,calc(100dvh * var(--garr,1.3333)))!important;height:auto!important;aspect-ratio:var(--gar,16/9)!important;max-height:100dvh!important;margin:auto!important;flex:0 0 auto!important;min-height:0!important}
.stage:fullscreen,.stage:-webkit-full-screen{width:auto!important;max-width:none!important;height:100dvh!important;margin:0!important;padding:0!important;border:0!important;border-radius:0!important;box-shadow:none!important}
/* the player paints the game inside this box, so the box the player gets must be the game's own
   shape. The frame's own size is written by other scripts on their own timers; this rule does not
   depend on that timing: the iframe takes the full height of the frame and derives its width. */
body.expanded .stage-frame,body.playing .stage-frame,.stage:fullscreen .stage-frame{display:flex!important;align-items:center!important;justify-content:center!important;overflow:hidden!important}
body.expanded .stage-frame>iframe,body.playing .stage-frame>iframe,.stage:fullscreen .stage-frame>iframe{position:relative!important;inset:auto!important;left:auto!important;right:auto!important;top:auto!important;bottom:auto!important;transform:none!important;width:min(100%,calc(100dvh * var(--garr,1.3333)))!important;height:auto!important;aspect-ratio:var(--gar,16/9)!important;max-width:100%!important;max-height:100%!important;margin:auto!important;flex:0 0 auto!important}
body.pf-turn .stage .turn-cue{display:flex!important}
body.pf-up .stage .up-cue{display:flex!important}
</style>
<script data-fx="playerfit">
(function(){
var st=document.getElementById('stage'),fr=document.getElementById('gameFrame');
if(!st||!fr)return;
var src=fr.getAttribute('data-src')||fr.getAttribute('src')||'';
var m=/[?&]w=(\d+)[^&"]*&h=(\d+)/.exec(src);
var w=m?+m[1]:16,h=m?+m[2]:9;
if(!w||!h){w=16;h=9}
var r=w/h;
st.style.setProperty('--gar',w+'/'+h);
st.style.setProperty('--garr',r.toFixed(5));
st.style.setProperty('--garp',r.toFixed(5));
st.classList.toggle('pf-land',w>h);st.classList.toggle('pf-port',h>=w);
/* the turn cue is a phone cue: a desktop window keeps the frame's own shape and stays quiet */
function phone(){return window.matchMedia('(pointer:coarse)').matches||window.innerWidth<=759}
function orient(){
var wide=window.innerWidth>window.innerHeight,p=phone();
document.body.classList.toggle('pf-turn',p&&w>h&&!wide);
document.body.classList.toggle('pf-up',p&&h>w&&wide);
}
orient();
window.addEventListener('resize',orient);
window.addEventListener('orientationchange',orient);
/* the site writes the stage box inline with priority in the expanded and phone states, so the
   full-viewport box is written here too, with priority, and removed when the state ends */
var EXP=[['position','fixed'],['inset','0'],['width','auto'],['max-width','none'],['height','100vh'],['height','100dvh'],['margin','0'],['padding','0'],['border','0'],['border-radius','0'],['box-shadow','none'],['transform','none'],['justify-self','auto'],['display','flex'],['flex-direction','column'],['overflow','hidden'],['z-index','70']];
function put(el,list,on){ if(!el)return; for(var i=0;i<list.length;i++){ if(on){el.style.setProperty(list[i][0],list[i][1],'important');} else {el.style.removeProperty(list[i][0]);} } }
var isExp=false;
/* the frame carries an inline width/height with priority in the player states, so the box that
   keeps the game's own ratio is written here too: the biggest fit inside the screen, centred */
var FRM=[['margin','auto'],['aspect-ratio','auto'],['max-height','none'],['max-width','none'],['flex','0 0 auto']];
function fitFrame(){
/* the frame carries another script's inline width/height with priority, in the card as well as in
   the player, so the game's own ratio is written here every time and wins by being written last */
var W=window.innerWidth,H=window.innerHeight,fw,fh;
if(document.body.classList.contains('expanded')||document.body.classList.contains('playing')){ fw=Math.min(W,H*r); }
else { var top=st.getBoundingClientRect().top||0; fw=Math.min(st.clientWidth||W,(H-top-10)*r); }
if(!(fw>0))return;
fr.style.setProperty('width',Math.round(fw)+'px','important');
fr.style.setProperty('height',Math.round(fh)+'px','important');
for(var j=0;j<FRM.length;j++){fr.style.setProperty(FRM[j][0],FRM[j][1],'important');}
/* the player's own frame carries inline sizes with priority too, and it is the box the game is
   painted into: it gets the same fit, so a landscape game on a portrait phone is not stretched */
var ifr=document.getElementById('gameFrame');
var play=document.body.classList.contains('expanded')||document.body.classList.contains('playing');
if(ifr){
 if(play){
  var iw=Math.min(window.innerWidth,window.innerHeight*r),ih=iw/r;
  ifr.style.setProperty('width',Math.round(iw)+'px','important');
  ifr.style.setProperty('height',Math.round(ih)+'px','important');
  ifr.style.setProperty('position','relative','important');
  ifr.style.setProperty('inset','auto','important');
  ifr.style.setProperty('margin','auto','important');
 } else {
  ['width','height','position','inset','margin'].forEach(function(k){ ifr.style.removeProperty(k); });
 }
}
}
/* other scripts write the frame box on their own timers, so the fit is re-asserted for a moment
   after each state change and kept while the player owns the screen */
var fitT=0;
function fitSoon(){ [0,90,240,520,1000,1600].forEach(function(t){ setTimeout(fitFrame,t); }); clearInterval(fitT); fitT=setInterval(fitFrame,500); }
function expandedBox(on){
if(on===isExp)return; isExp=on;
put(st,EXP,on);
put(document.documentElement,[['overflow','hidden']],on); put(document.body,[['overflow','hidden']],on);
if(on){ fitSoon(); } else { clearInterval(fitT); fitT=0; setTimeout(fitFrame,0); }
}
window.addEventListener('resize',fitFrame);
window.addEventListener('load',function(){ [0,120,400].forEach(function(t){ setTimeout(fitFrame,t); }); });
[0,120,400,900].forEach(function(t){ setTimeout(fitFrame,t); });
function watch(){ expandedBox(document.body.classList.contains('expanded')||document.body.classList.contains('playing')); }
new MutationObserver(watch).observe(document.body,{attributes:true,attributeFilter:['class']});
watch();
})();
</script>
'''


def pages(slug):
    return [ROOT / f"{pref}game/{slug}/index.html" for pref in LANGS]


def embed_size(html):
    m = re.search(r'play-ext/\?u=[^"]*?[?&]w=(\d+)[^"]*?[?&]h=(\d+)', html)
    return (int(m[1]), int(m[2])) if m else None


def fitted(html):
    """The page with the playerfit block in place and the frame's geometry corrected."""
    size = embed_size(html)
    if MARK in html:
        css = re.search(r'<style data-fx="playerfit">.*?</style>', BLOCK, re.S).group(0)
        js = re.search(r'<script data-fx="playerfit">.*?</script>', BLOCK, re.S).group(0)
        out = re.sub(r'<style data-fx="playerfit">.*?</style>', lambda m: css, html, count=1, flags=re.S)
        out = re.sub(r'<script data-fx="playerfit">.*?</script>', lambda m: js, out, count=1, flags=re.S)
    else:
        out = html.replace("</body>", BLOCK + "</body>", 1)
    if size:
        w, h = size
        ratio = w / h
        geom = (f"--gar:{w}/{h};--garr:{ratio:.5f};--garp:{ratio:.5f}")
        out = re.sub(r"--gar:\d+/\d+;--garr:[\d.]+;--garp:[\d.]+", geom, out, count=1)
    return out


def apply(slugs, check=False):
    stale = []
    for slug in slugs:
        for path in pages(slug):
            if not path.exists():
                stale.append(f"{path.relative_to(ROOT)}: missing page")
                continue
            html = path.read_text(encoding="utf-8")
            new = fitted(html)
            if new == html:
                continue
            stale.append(str(path.relative_to(ROOT)))
            if not check:
                path.write_text(new, encoding="utf-8")
    return stale


def all_slugs():
    data = json.loads((GEN / "catalogue.json").read_text(encoding="utf-8"))
    return [g["slug"] for g in data["games"]]


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("-")]
    slugs = all_slugs() if "--all" in sys.argv else args
    if not slugs:
        raise SystemExit(__doc__)
    changed = apply(slugs, check="--check" in sys.argv)
    for name in changed[:20]:
        print(("stale: " if "--check" in sys.argv else "fitted: ") + name)
    print(f"playerfit: {len(changed)} page(s) {'stale' if '--check' in sys.argv else 'updated'}")
    raise SystemExit(bool(changed) and "--check" in sys.argv)
