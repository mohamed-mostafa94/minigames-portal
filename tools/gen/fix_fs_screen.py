#!/usr/bin/env python3
"""Make the expanded player look and behave like fullscreen on every device.

What was measured (15 Dec 2026, mobile video from Mohamed, game car-smash-simulator-crash--tune):
the expand control already calls the real Fullscreen API on the stage (site.js, requestFS), and
that path WORKS where the browser has it (headless Chrome: document.fullscreenElement === #stage,
stage 844x390 fills the viewport). But where the API is missing or refused - iOS Safari has no
element fullscreen at all - the CSS fallback took over and the page kept its LIGHT theme
background: a 16:9 game on a portrait phone became a 390x219 strip floating in a white page, with
the browser chrome still on screen. That is the "small window, not fullscreen" complaint.

This pass keeps the real API (it is not replaced) and fixes the fallback:
  * the expanded screen paints dark edge to edge, so the player never floats in page background;
  * the controls sit fixed at the top right, above the player, at every width;
  * a landscape game on a portrait phone says "turn the phone" INSIDE the expanded screen
    (body.pf-turn is already set by the playerfit pass) instead of leaving a dark void;
  * the page behind cannot scroll.

Idempotent: a page that already carries the block with the same bytes is left alone.
"""
import glob
import os

MARK = 'data-fx="fs-screen"'
BLOCK = (
    '<style data-fx="fs-screen">\n'
    '/* expanded = fullscreen, also where the Fullscreen API does not exist (iOS Safari) */\n'
    'html body.expanded{background:#05080d!important;overflow:hidden!important;overscroll-behavior:none!important}\n'
    'html body.expanded .stage{background:#05080d!important}\n'
    'body.expanded .stage-frame{box-shadow:0 0 0 100vmax #05080d!important}\n'
    'body.expanded .stage-ctl{position:fixed!important;top:calc(env(safe-area-inset-top,0px) + 10px)!important;'
    'right:calc(env(safe-area-inset-right,0px) + 10px)!important;z-index:90!important;display:flex!important;gap:8px!important}\n'
    'body.expanded .stage-ctl .bar-btn{background:rgba(10,14,20,.82)!important;color:#fff!important;'
    'border-color:rgba(255,255,255,.28)!important;box-shadow:0 6px 18px rgba(0,0,0,.5)!important}\n'
    'body.expanded.pf-turn .stage .turn-cue{display:flex!important;position:fixed!important;left:50%!important;'
    'bottom:calc(env(safe-area-inset-bottom,0px) + 16px)!important;top:auto!important;transform:translateX(-50%)!important;'
    'z-index:85!important;width:auto!important;max-width:min(92vw,440px)!important;margin:0!important;'
    'border-radius:999px!important;padding:10px 16px!important;text-align:center!important;'
    'background:rgba(255,122,69,.18)!important;border:1px solid rgba(255,122,69,.5)!important;color:#fff!important}\n'
    '</style>\n'
    '<script data-fx="fs-screen">\n'
    '/* the real Fullscreen API is asked for by site.js; this only covers the case where it did not\n'
    '   engage, and it never fights a successful request */\n'
    '(function(){\n'
    '  var stage=document.getElementById("stage");if(!stage)return;\n'
    '  var doc=document.documentElement;\n'
    '  function fsEl(){return document.fullscreenElement||document.webkitFullscreenElement||null}\n'
    '  function ask(el){try{var f=el.requestFullscreen||el.webkitRequestFullscreen;if(!f)return false;\n'
    '    var r=f.call(el);if(r&&r.catch)r.catch(function(){});return true}catch(e){return false}}\n'
    '  function leave(){try{if(!fsEl())return;var x=document.exitFullscreen||document.webkitExitFullscreen;if(!x)return;\n'
    '    var r=x.call(document);if(r&&r.catch)r.catch(function(){});}catch(e){}}\n'
    '  var asked=false;\n'
    '  /* other scripts on the page write the stage box INLINE with !important, and an inline\n'
    '     !important beats any stylesheet rule. Measured: the stage shrank to the frame (693px of an\n'
    '     844px screen) and the frame sat 17px low. So the expanded geometry is written inline here,\n'
    '     and cleared again on collapse so the page returns exactly as it was. */\n'
    '  var mine=["position","inset","top","left","right","bottom","width","height","max-width","max-height","margin","padding"];\n'
    '  function fill(){stage.style.setProperty("position","fixed","important");stage.style.setProperty("inset","0","important");\n'
    '    stage.style.setProperty("width","100vw","important");stage.style.setProperty("height","100dvh","important");\n'
    '    stage.style.setProperty("max-width","none","important");stage.style.setProperty("max-height","none","important");\n'
    '    stage.style.setProperty("margin","0","important");stage.style.setProperty("padding","0","important");}\n'
    '  function unfill(){for(var i=0;i<mine.length;i++){stage.style.removeProperty(mine[i]);}\n'
    '    try{window.dispatchEvent(new Event("resize"));}catch(e){}}\n'
    '  var frame=document.querySelector(".stage-frame"),ifr=document.getElementById("gameFrame");\n'
    '  /* the biggest box of the game own ratio that fits the screen, written inline so no other\n'
    '     script on the page can leave the player 17px past the bottom edge (measured in landscape) */\n'
    '  function fitFrame(){\n'
    '    if(!frame)return;\n'
    '    var r=parseFloat(getComputedStyle(stage).getPropertyValue("--garr"))||1.3333;\n'
    '    var W=window.innerWidth,H=window.innerHeight;\n'
    '    /* the player fills the screen, it is not letterboxed inside it. A landscape game on a\n'
    '       portrait phone is rotated a quarter turn so the game gets a landscape viewport of the\n'
    '       screen long side; a portrait game on a landscape phone is rotated the same way. */\n'
    '    var rot=(r>1&&H>W)||(r<1&&W>H);\n'
    '    var bw=rot?H:W,bh=rot?W:H;\n'
    '    if(!(bw>0)||!(bh>0))return;\n'
    '    frame.style.setProperty("position","fixed","important");\n'
    '    frame.style.setProperty("inset","auto","important");\n'
    '    frame.style.setProperty("left","50%","important");frame.style.setProperty("top","50%","important");\n'
    '    frame.style.setProperty("right","auto","important");frame.style.setProperty("bottom","auto","important");\n'
    '    frame.style.setProperty("margin","0","important");\n'
    '    frame.style.setProperty("max-width","none","important");frame.style.setProperty("max-height","none","important");\n'
    '    frame.style.setProperty("width",Math.round(bw)+"px","important");frame.style.setProperty("height",Math.round(bh)+"px","important");\n'
    '    frame.style.setProperty("transform-origin","50% 50%","important");\n'
    '    frame.style.setProperty("transform","translate(-50%,-50%)"+(rot?" rotate(90deg)":""),"important");\n'
    '    if(ifr){ifr.style.setProperty("width",Math.round(bw)+"px","important");ifr.style.setProperty("height",Math.round(bh)+"px","important");\n'
    '      ifr.style.setProperty("max-width","none","important");ifr.style.setProperty("max-height","none","important");\n'
    '      ifr.style.setProperty("border","0","important");ifr.style.setProperty("display","block","important");\n'
    '      /* our own builds (same origin) size the canvas from the window: tell them it changed */\n'
    '      try{var w=ifr.contentWindow;if(w){w.dispatchEvent(new Event("resize"));}}catch(e){}}\n'
    '  }\n'
    '  function unframe(){guardStop();if(!frame)return;\n'
    '    var k=["position","inset","left","top","right","bottom","margin","width","height","max-width","max-height","transform","transform-origin"];\n'
    '    for(var i=0;i<k.length;i++){frame.style.removeProperty(k[i]);}\n'
    '    if(ifr){var j=["width","height","max-width","max-height","border","display"];for(var m=0;m<j.length;m++){ifr.style.removeProperty(j[m]);}}}\n'
    '  /* the player-fit pass on the page also writes the frame box inline and runs after this\n'
    '     block on the same events. Rather than race it, the expanded box is re-asserted for about\n'
    '     a second after the screen fills, then left alone. */\n'
    '  var settleTimer=null;\n'
    '  function settle(){if(settleTimer)clearInterval(settleTimer);var n=0;\n'
    '    guardStart();settleTimer=setInterval(function(){n++;fitFrame();if(n>=12){clearInterval(settleTimer);settleTimer=null;}},120);}\n'
    '  /* a later pass on the page keeps rewriting the frame box while the screen is full. The box\n'
    '     is re-asserted on every write, and the write made here is suppressed so it cannot loop. */\n'
    '  var guard=null,busy=false;\n'
    '  function guardStart(){if(guard||!frame)return;\n'
    '    guard=new MutationObserver(function(){if(busy)return;\n'
    '      if(!(fsEl()||document.body.classList.contains("expanded")))return;\n'
    '      busy=true;fitFrame();setTimeout(function(){busy=false;},0);});\n'
    '    guard.observe(frame,{attributes:true,attributeFilter:["style","class"]});\n'
    '    if(ifr)guard.observe(ifr,{attributes:true,attributeFilter:["style","width","height"]});}\n'
    '  function guardStop(){if(guard){guard.disconnect();guard=null;}}\n'
    '  function sync(){\n'
    '    var on=document.body.classList.contains("expanded"),live=!!fsEl();\n'
    '    doc.classList.toggle("kh-fs-live",on&&live);\n'
    '    doc.classList.toggle("kh-fs-fallback",on&&!live);\n'
    '    if(on){fill();fitFrame();settle();}else if(stage.style.getPropertyValue("position")==="fixed"){unframe();unfill();}\n'
    '    /* the real API path never sets body.expanded: the player is fullscreen because the browser\n'
    '       says so, and the frame inside still has to cover the screen instead of letterboxing. */\n'
    '    if(live&&!on){fitFrame();settle();}\n'
    '    if(on&&!live&&!asked){asked=true;ask(stage);}\n'
    '    if(!on){if(asked){asked=false;leave();}}\n'
    '  }\n'
    '  window.addEventListener("resize",function(){if(document.body.classList.contains("expanded")||fsEl())fitFrame();});\n'
    '  window.addEventListener("orientationchange",function(){setTimeout(function(){if(document.body.classList.contains("expanded"))fitFrame();},120);});\n'
    '  var wasLive=!!fsEl();\n'
    '  /* leaving fullscreen with ESC or the system gesture never removed `expanded`, so the page\n'
    '     stayed fixed, the bottom nav stayed hidden and nothing scrolled. Drop the class on exit and\n'
    '     the observer above puts the stage and the frame back. */\n'
    '  function onFsChange(){var live=!!fsEl();if(live){wasLive=true;fitFrame();settle();return;}\n'
    '    if(wasLive){wasLive=false;if(document.body.classList.contains("expanded")){document.body.classList.remove("expanded");}else{unframe();}}}\n'
    '  document.addEventListener("fullscreenchange",onFsChange);\n'
    '  document.addEventListener("webkitfullscreenchange",onFsChange);\n'
    '  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:["class"]});\n'
    '  sync();\n'
    '})();\n'
    '</script>\n'
)

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def pages():
    for pat in ('game/*/index.html', 'ar/game/*/index.html', 'fr/game/*/index.html'):
        for p in sorted(glob.glob(os.path.join(ROOT, pat))):
            yield p


def main():
    written = skipped = 0
    for p in pages():
        s = open(p, encoding='utf-8').read()
        if MARK in s:
            a = s.find('<style data-fx="fs-screen">')
            b = s.find('</script>', s.find('<script data-fx="fs-screen">')) + len('</script>\n')
            if a > 0 and b > a and s[a:b] == BLOCK:
                skipped += 1
                continue
            if a > 0 and b > a:
                s = s[:a] + BLOCK + s[b:]
                open(p, 'w', encoding='utf-8').write(s)
                written += 1
                continue
        i = s.rfind('</body>')
        if i < 0:
            continue
        s = s[:i] + BLOCK + s[i:]
        open(p, 'w', encoding='utf-8').write(s)
        written += 1
    print('fs-screen: wrote %d pages, %d already had it' % (written, skipped))


if __name__ == '__main__':
    main()
