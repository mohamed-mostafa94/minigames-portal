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
/* Anything that is not the game must be an overlay, never a flex item. `.stage-frame` becomes a
   centred flex row while playing, so a static child of any width moves the iframe by half that
   width and the frame clips the overflow. Measured 16 Dec 2026 on a 390x844 phone: a 284px
   `.bg-load` backdrop put the iframe at x=+142 with its right 142px cut off, and a 284px load cue
   did the same. Both are pinned to the frame's box instead of the row. */
body.playing .stage-frame>.bg-load,body.expanded .stage-frame>.bg-load,.stage:fullscreen .stage-frame>.bg-load{position:absolute!important;inset:0!important;width:100%!important;max-width:100%!important;height:100%!important;margin:0!important;flex:0 0 auto!important;z-index:0!important;pointer-events:none!important}
body.playing .stage-frame>div[id$="-status"],body.expanded .stage-frame>div[id$="-status"],.stage:fullscreen .stage-frame>div[id$="-status"]{position:absolute!important;left:0!important;right:0!important;top:50%!important;bottom:auto!important;transform:translateY(-50%)!important;width:auto!important;max-width:100%!important;margin:0!important;flex:0 0 auto!important;z-index:4!important;pointer-events:none!important}
body.playing .stage-frame>div[id$="-status"]>*,body.expanded .stage-frame>div[id$="-status"]>*,.stage:fullscreen .stage-frame>div[id$="-status"]>*{pointer-events:auto!important}
body.playing .stage-frame>iframe,body.expanded .stage-frame>iframe,.stage:fullscreen .stage-frame>iframe{position:relative!important;z-index:1!important}
body.pf-up .stage .up-cue{display:flex!important}
</style>
<script data-fx="playerfit">
(function(){
var stage=document.getElementById('stage'),frameEl=document.querySelector('.stage-frame'),ifr=document.getElementById('gameFrame');
if(!stage||!frameEl||!ifr)return;
var src=ifr.getAttribute('data-src')||ifr.getAttribute('src')||'';
/* The ratio is written on the page at build time (data-gw/data-gh). It is never read back from
   the DOM and never guessed: a page without a size gets no fit at all and keeps its old
   behaviour, because a wrong ratio is worse than no ratio (a 16/9 guess turned a portrait game
   landscape on phones). */
var gw=parseFloat(ifr.getAttribute('data-gw')||stage.getAttribute('data-gw'))||0;
var gh=parseFloat(ifr.getAttribute('data-gh')||stage.getAttribute('data-gh'))||0;
var m=/[?&]w=(\d+)[^&"]*&h=(\d+)/.exec(src);
var w=(m?+m[1]:0)||gw,h=(m?+m[2]:0)||gh;
if(!(w>0)||!(h>0)){return}
var r=w/h;
stage.style.setProperty('--gar',w+'/'+h);
stage.style.setProperty('--garr',r.toFixed(5));
stage.style.setProperty('--garp',r.toFixed(5));
stage.classList.toggle('pf-land',w>h);stage.classList.toggle('pf-port',h>=w);
/* the turn cue is a phone cue; a desktop window keeps the frame's own shape and says nothing */
function phone(){return window.matchMedia('(pointer:coarse)').matches||window.innerWidth<=759}
function orient(){
var wide=window.innerWidth>window.innerHeight,p=phone();
document.body.classList.toggle('pf-turn',p&&w>h&&!wide);
document.body.classList.toggle('pf-up',p&&h>w&&wide);
}
orient();
window.addEventListener('resize',orient);
window.addEventListener('orientationchange',orient);
function playState(){var c=document.body.classList;return c.contains('expanded')||c.contains('playing')}
function box(el,bw,bh){
/* 17 Dec 2026 (Main: "player_fit.py ميحطّش style.width ولا style.height على الفريم خالص"): no geometry
   is written from here at all. Inline width/height with !important outrank every stylesheet rule, which
   is how a portrait game stayed 404px wide inside a 903px column. The frame's shape now comes from
   assets/overrides.css (one frame per orientation) and the game letterboxes itself inside it. */
[el].forEach(function(e){if(!e)return;
e.style.removeProperty('width');e.style.removeProperty('height');
e.style.removeProperty('flex');e.style.removeProperty('margin');});
}
/* The player box is written by more than one script, and the inline !important they write beats any
   stylesheet rule. So the same box is written here, for the card frame and for the player frame the
   game is painted into, from the game's own ratio: the biggest fit inside the space it has. */
function fit(){
var W=window.innerWidth,H=window.innerHeight,bw,bh;
if(playState()){ bw=Math.min(W,H*r); bh=bw/r;
  ifr.style.setProperty('position','relative','important');
  ifr.style.setProperty('inset','auto','important');
} else {
  /* A landscape phone has almost no vertical room, and H-top mixes the page's own scroll position
     into the game's height, so the same page settled on a different frame on different loads
     (measured 100x178, 164x292 and 138x245 at 844x390 with identical CSS). There the frame comes
     from the stage's own height minus the control bar instead. */
  var avail;
  if(matchMedia('(min-width:700px) and (max-height:520px)').matches){
    var barEl=document.querySelector('.stage-bar');
    var barH=(barEl&&barEl.offsetHeight)||44;
    avail=(stage.clientHeight||0)-barH;
    if(!(avail>0)){ avail=H-((stage.getBoundingClientRect().top)||0)-10; }
  } else {
    var top=stage.getBoundingClientRect().top||0;
    avail=H-top-10;
  }
  /* 17 Dec 2026 (Main): in the normal state the box is the COLUMN, not the game's ratio. The
   frame takes the stage's own width and the height the stylesheet gives it (calc(100dvh - 160px)),
   and the game letterboxes inside - which is what Playgama does (their frame is 972x844 on a 1280
   screen for a PORTRAIT game, ratio 1.15, nothing like the game's own shape). Writing avail*r here
   is what kept a portrait game 403px wide inside a 903px column. */
bw=(stage.clientWidth||W); bh=(H-160);
}
if(!(bw>0)||!(bh>0))return;
/* 17 Dec 2026 (Main): a phone gets its geometry from the stylesheet, never from here. Written
   inline on 390 the frame took stage.clientWidth, and the card is fit-content there - so the
   card shrank to the frame, the frame shrank to the card, and the page ended up with a 125px
   strip. Clearing the inline values is what lets width:100% do its job. */
if(window.innerWidth<=820){[frameEl,ifr].forEach(function(el){if(!el)return;el.style.removeProperty('width');el.style.removeProperty('height');el.style.removeProperty('flex');el.style.removeProperty('margin');});return;}
box(frameEl,bw,bh); box(ifr,bw,bh);
/* on a landscape phone the card is exactly the frame plus its 12px side padding, so the stage is not
   a wide empty box with a small game in the corner and no page content sits beside the game */
var cardEl=stage.closest?stage.closest('.b2-gcard'):null;
if(cardEl&&matchMedia('(min-width:700px) and (max-height:520px)').matches){
  /* the card width is the stylesheet's job now (17 Dec 2026): a card pinned to the game's own
     ratio is what made two games of the same orientation measure differently. */
  /* the page scrolls to the player on load but stops short of the top, which left the bottom of the
     frame below the fold (measured: stage at y=120 in a 390px viewport, 76px of frame cut off). In
     landscape the card goes to the top of the screen once, so the whole frame is visible. */
  if(!window.__khFitScrolled){
    var cardTop=cardEl.getBoundingClientRect().top+window.pageYOffset;
    if(Math.abs(window.pageYOffset-cardTop)>4){ window.scrollTo(0,cardTop); window.__khFitScrolled=true; }
  }
}else if(cardEl&&cardEl.style.getPropertyValue('width')){
  cardEl.style.removeProperty('width');
}
}
var tick=0;
function startFit(){ if(tick) return; tick=setInterval(fit,300); }
function stopFit(){ if(tick){clearInterval(tick);tick=0;} fit(); }
function watch(){ if(playState()){ fit(); startFit(); } else { stopFit(); } }
new MutationObserver(watch).observe(document.body,{attributes:true,attributeFilter:['class']});
window.addEventListener('resize',fit);
window.addEventListener('load',function(){ [0,120,400].forEach(function(t){ setTimeout(fit,t); }); });
[0,120,400,900].forEach(function(t){ setTimeout(fit,t); });
watch();
})();
</script>
'''


def pages(slug):
    return [ROOT / f"{pref}game/{slug}/index.html" for pref in LANGS]


LOCAL_SIZES = json.loads((GEN / "game_sizes.json").read_text(encoding="utf-8"))


def embed_size(html, slug=None):
    """The game's own size: the size the embed URL declares, then a measured override.

    The URL first, because it is what the player is actually asked for: game_sizes.json carried
    fifteen entries that disagreed with their own page (jelly-mash said 1080x1920 for a 390x844
    embed), and an override that outranks the page it describes silently keeps a wrong box alive.
    """
    m = re.search(r'play-ext/\?u=[^"]*?[?&]w=(\d+)[^"]*?[?&]h=(\d+)', html)
    if m:
        w, h = int(m[1]), int(m[2])
        # a provider can declare nonsense (hatch-or-steal-online asks for w=1&h=6); a box that shape
        # is worse than the override, so only a plausible shape is taken from the URL
        if w >= 200 and h >= 200 and 0.25 <= w / h <= 4:
            return (w, h)
    entry = LOCAL_SIZES.get(slug) if slug else None
    if isinstance(entry, dict) and isinstance(entry.get("size"), list):
        w, h = entry["size"]
        return (int(w), int(h))
    return None


def fitted(html, slug=None):
    """The page with the playerfit block in place and the frame's geometry corrected."""
    size = embed_size(html, slug)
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
        out = _stamp_size(out, w, h)
    return out


def _stamp_size(html, w, h):
    """Write the game's own size onto the player iframe, where the runtime script reads it."""
    def one(m):
        tag = re.sub(r'\s+data-g[wht]="[^"]*"', '', m.group(1))
        return f'{tag} data-gw="{w}" data-gh="{h}">'
    return re.sub(r'(<iframe(?=[^>]*\bid="gameFrame")[^>]*?)>', one, html, count=1)


def apply(slugs, check=False):
    stale = []
    for slug in slugs:
        for path in pages(slug):
            if not path.exists():
                stale.append(f"{path.relative_to(ROOT)}: missing page")
                continue
            html = path.read_text(encoding="utf-8")
            new = fitted(html, slug)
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
