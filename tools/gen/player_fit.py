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
/* the frame is the game's own ratio, and it fills the phone */
.stage-frame{aspect-ratio:var(--gar,16/9)!important}
.stage-frame>iframe{display:block;width:100%!important;height:100%!important;border:0}
.stage:fullscreen,.stage:-webkit-full-screen{position:fixed;inset:0;z-index:9999;width:100%!important;max-width:none!important;height:100%!important;margin:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;background:#000}
.stage:fullscreen .stage-frame,.stage:-webkit-full-screen .stage-frame{aspect-ratio:auto!important;flex:1 1 auto!important;width:100%!important;height:auto!important;max-height:none!important;margin:0!important}
@media(max-width:759px){
.stage{width:100%!important;max-width:100%!important;margin:0!important;border:0!important;border-radius:0!important;box-shadow:none!important}
.stage-frame{width:100%!important;max-height:100dvh!important}
}
body.pf-turn .stage .turn-cue{display:flex!important}
body.pf-up .stage .up-cue{display:flex!important}
</style>
<script data-fx="playerfit">
(function(){
var st=document.getElementById('stage'),fr=document.getElementById('gameFrame');
if(!st||!fr)return;
var src=fr.getAttribute('data-src')||fr.getAttribute('src')||'';
var m=/[?&]w=(\\d+)[^&"]*&h=(\\d+)/.exec(src);
var w=m?+m[1]:16,h=m?+m[2]:9;
if(!w||!h){w=16;h=9}
var r=w/h;
st.style.setProperty('--gar',w+'/'+h);
st.style.setProperty('--garr',r.toFixed(5));
st.style.setProperty('--garp',r.toFixed(5));
st.classList.toggle('pf-land',w>h);st.classList.toggle('pf-port',h>=w);
function orient(){
var wide=window.innerWidth>window.innerHeight;
document.body.classList.toggle('pf-turn',w>h&&!wide);
document.body.classList.toggle('pf-up',h>w&&wide);
}
orient();
window.addEventListener('resize',orient);
window.addEventListener('orientationchange',orient);
var btn=document.getElementById('expandBtn');
function isFull(){return document.fullscreenElement||document.webkitFullscreenElement}
if(btn){btn.hidden=false;btn.addEventListener('click',function(e){
e.preventDefault();
if(isFull()){(document.exitFullscreen||document.webkitExitFullscreen).call(document);return}
if(st.requestFullscreen){st.requestFullscreen().catch(function(){document.body.classList.toggle('playing')})}
else if(st.webkitRequestFullscreen){st.webkitRequestFullscreen()}
else{document.body.classList.toggle('playing')}
});}
document.addEventListener('fullscreenchange',function(){
if(btn)btn.setAttribute('aria-pressed',isFull()?'true':'false');
});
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
        out = html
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
