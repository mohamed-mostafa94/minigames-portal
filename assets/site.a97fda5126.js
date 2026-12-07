(function(){
  var stage=document.getElementById('stage'); if(!stage) return;
  var frame=document.getElementById('gameFrame'), poster=document.getElementById('poster'),
      closeBtn=document.getElementById('closeBtn'),
      isTouch=window.matchMedia('(pointer: coarse)').matches, started=false;
  var exitLabel=closeBtn.textContent;
  // fullscreen and orientation: a real requestFullscreen on the stage, so the site chrome and the
  // browser bar go away on Android Chrome. Every call is guarded: a browser that refuses, or a
  // phone that cannot lock, must leave the page exactly as it was.
  function fsEl(){ return document.fullscreenElement||document.webkitFullscreenElement||null; }
  function requestFS(el){ try{ var f=el.requestFullscreen||el.webkitRequestFullscreen; if(!f) return; var r=f.call(el); if(r&&r.catch) r.catch(function(){}); }catch(e){} }
  function exitFS(){ try{ if(!fsEl()) return; var x=document.exitFullscreen||document.webkitExitFullscreen; if(!x) return; var r=x.call(document); if(r&&r.catch) r.catch(function(){}); }catch(e){} }
  function lockOrient(on){ try{ var so=screen.orientation; if(!so||typeof so.lock!=='function') return;
    if(on){ var r=so.lock('landscape'); if(r&&r.catch) r.catch(function(){}); }
    else if(typeof so.unlock==='function'){ so.unlock(); } }catch(e){} }
  function landscapeGame(){ var g=parseFloat(getComputedStyle(stage).getPropertyValue('--gposr'))||0;
    if(!g){ g=parseFloat(getComputedStyle(stage).getPropertyValue('--garr'))||1.3333; } return g>1; }
  var expandBtn=document.getElementById('expandBtn');
  function paintExpand(on){
    if(!expandBtn) return;
    expandBtn.setAttribute('aria-pressed', on?'true':'false');
    var txt=on?(expandBtn.dataset.off||''):(expandBtn.dataset.on||'');
    var lab=expandBtn.querySelector('.expand-label');
    if(txt){ if(lab){ lab.textContent=txt; } else { expandBtn.textContent=txt; } expandBtn.setAttribute('aria-label',txt); expandBtn.title=txt; }
  }
  function stageFrame(){ return stage.querySelector('.stage-frame'); }
  // dvh is the first choice in CSS, but an Android browser older than dvh support ignores it and the
  // stage falls back to whatever the card was. The measured number is the guarantee.
  function sizeStage(){
    if(document.body.classList.contains('playing')) stage.style.height = window.innerHeight + 'px';
    else stage.style.height = ''; // the card sizes itself again once the player closes
  }
  function frameBox(){ var fr=stageFrame(); return fr?{w:fr.style.width,h:fr.style.height,ar:fr.style.aspectRatio,flex:fr.style.flex}:null; }
  function applyBox(b){ var fr=stageFrame(); if(!fr||!b) return; fr.style.width=b.w; fr.style.height=b.h; fr.style.aspectRatio=b.ar; fr.style.flex=b.flex; }
  function setExpanded(on){
    var already=document.body.classList.contains('expanded');
    if(on===already){ paintExpand(on); return; }
    if(on){
      // remember exactly where we came from: scroll offset, frame geometry and viewport
      window.__expandScrollY=(window.pageYOffset||document.documentElement.scrollTop||0);
      window.__expandBox=frameBox();
      window.__expandVP=[window.innerWidth,window.innerHeight];
      document.body.classList.add('expanded');
      paintExpand(true);
      window.scrollTo(0,0);
      overlayLayout(); deskAlign();
      requestFS(stage);
      if(landscapeGame()) lockOrient(true);
      return;
    }
    var y=window.__expandScrollY, box=window.__expandBox, vp=window.__expandVP;
    window.__expandScrollY=undefined; window.__expandBox=undefined; window.__expandVP=undefined;
    document.body.classList.remove('expanded');
    paintExpand(false);
    exitFS(); lockOrient(false);
    if(typeof y==='number'){ window.scrollTo(0,y); }
    var sameVP=!!vp && vp[0]===window.innerWidth && vp[1]===window.innerHeight;
    if(box && sameVP){
      // collapse lands back on the geometry measured before expanding, never on a fresh re-fit
      applyBox(box);
      if(typeof y==='number'){ requestAnimationFrame(function(){ window.scrollTo(0,y); }); }
    } else {
      overlayLayout(); deskAlign();
    }
    fitBar();
  }
  // the bar shares its row between the category chip, the title and three buttons:
  // give the title room in stages (drop the chip, then the expand label) so a long name is never sliced
  function fitBar(){
    var bar=stage.querySelector('.stage-bar'); if(!bar) return;
    var ti=bar.querySelector('.stage-title'), chip=bar.querySelector('.chip');
    bar.classList.remove('bar-tight','bar-tighter','bar-tightest');
    if(!ti || document.body.classList.contains('expanded')) return;
    var over=function(){ return ti.scrollWidth>ti.clientWidth+1 || bar.scrollWidth>bar.clientWidth+1; };
    // the chip label may shrink and truncate; once it is too small to read, drop it
    if(chip && (chip.getBoundingClientRect().width<44)){ bar.classList.add('bar-tight'); }
    if(!over()) return;
    bar.classList.add('bar-tight');
    if(!over()) return;
    bar.classList.add('bar-tighter');
    if(!over()) return;
    bar.classList.add('bar-tightest');
  }
  if(expandBtn){ expandBtn.addEventListener('click', function(e){ e.stopPropagation(); setExpanded(!document.body.classList.contains('expanded')); }); }
  document.addEventListener('keydown', function(e){ if((e.key==='Escape'||e.key==='Esc') && document.body.classList.contains('expanded')){ e.preventDefault(); setExpanded(false); } });
  function start(){
    if(!started){ frame.src=frame.dataset.src; started=true; }
    poster.hidden=true;
    fitBar();
    if(isTouch){ if(!document.body.classList.contains('playing')){ window.__playScrollY=(window.pageYOffset||document.documentElement.scrollTop||0); } document.body.classList.add('playing'); closeBtn.hidden=false; window.scrollTo(0,0); setTimeout(overlayLayout,0);
      if(landscapeGame()){ requestFS(stage); lockOrient(true); } }
    else { closeBtn.hidden=false; try{ document.documentElement.style.overflowAnchor='none'; }catch(err0){}
      [0,60,200,420].forEach(function(t){ setTimeout(deskAlign, t); }); }
    // the Close button is visible now, so measure the bar again
    fitBar(); [0,120,500].forEach(function(t){ setTimeout(fitBar,t); });
  }
  function deskAlign(){
    if(document.body.classList.contains('expanded')){ layoutFrame(); return; }
    var hdr=document.querySelector('header.hdr')||document.querySelector('header');
    var hh=hdr?Math.round(hdr.getBoundingClientRect().height):0;
    var top=stage.getBoundingClientRect().top;
    if(top<hh+8){ window.scrollTo(0, Math.max(0, Math.round((window.pageYOffset||0)+top-hh-8))); }
    layoutFrame();
  }
  function stopPlayMode(){
    if(document.body.classList.contains('expanded')) setExpanded(false);
    if(fsEl()) exitFS(); lockOrient(false);
    document.body.classList.remove('playing'); closeBtn.hidden=true; clearOverlay(); layoutFrame(); fitBar();
    try { if(started && frame){
      try { frame.contentWindow.postMessage({bg:'close'}, '*'); } catch(err2){}
      setTimeout(function(){ try { frame.src='about:blank'; } catch(err3){} }, 30);
    } } catch(err){}
    started=false; paintLabel();
    if(poster){ poster.hidden=false; }
    if(typeof window.__playScrollY==='number'){ (function(y){ [0,60,200,420].forEach(function(t){ setTimeout(function(){ window.scrollTo(0,y); }, t); }); })(window.__playScrollY); window.__playScrollY=undefined; }
  }
  function layoutFrame(){
    sizeStage();
    var fr=stage.querySelector('.stage-frame'); if(!fr) return;
    var bar=stage.querySelector('.stage-bar'), foot=stage.querySelector('.stage-foot');
    var bh=bar?bar.offsetHeight:0, fh=foot?foot.offsetHeight:0;
    if(document.body.classList.contains('playing')) bh=0; // the bar overlays the frame, it must not eat height
    if(document.body.classList.contains('expanded') && document.body.classList.contains('playing')){ fh=0; }
    var cs=getComputedStyle(stage);
    var garr=parseFloat(cs.getPropertyValue('--garr'))||1.3333;
    var selfHosted=stage.classList.contains('stage-self');
    // The ratio we chose from the game's orientation decides the box in every state, before the player
    // reports one, so no element's own size can decide it. The player's reported ratio replaces it, and a
    // disagreement is logged: it means the provider is mislabelling the game.
    var gw=parseFloat(cs.getPropertyValue('--garw'))||0, gh=parseFloat(cs.getPropertyValue('--garh'))||0;
    if(!gw||!gh){ var gr=(cs.getPropertyValue('--gar')||'').trim().split('/'); gw=parseFloat(gr[0])||0; gh=parseFloat(gr[1])||0; }
    var chosen=(gw>0&&gh>0)?(gw/gh):0;
    if(!chosen){ chosen=parseFloat(cs.getPropertyValue('--gposr'))||0; }
    if(!chosen){ chosen=(window.innerWidth>window.innerHeight)?1.5:0.8; }
    var a=chosen;
    if(!selfHosted && window.__gar>0){
      if(Math.abs(window.__gar-chosen)>0.08 && !window.__garLogged){ window.__garLogged=1;
        try{ console.log('bg-ratio-mismatch', location.pathname, 'reported', window.__gar, 'feed', chosen); }catch(e){} }
      a=window.__gar; // the shape the player actually paints
    }
    var barIn=0; // the player's own bar lives inside the iframe, so the frame gets the whole box
    var W,H;
    var ifr=fr.querySelector('iframe');
    var arE=(window.__gar>0)?window.__gar:garr;
    var turnedEmbed=false; // never rotate the player iframe: touch mapping and the gamepix consent break when it is rotated
    var portraitLandscape=!selfHosted && arE>1 && window.innerWidth<=window.innerHeight && document.body.classList.contains('playing');
    if(portraitLandscape){ document.body.classList.add('rot-play'); } else { document.body.classList.remove('rot-play'); }
    fr.style.aspectRatio='none'; fr.style.flex=selfHosted?'':'0 0 auto'; // embeds get the box we compute; self-hosted keeps its own sizing
    if(ifr){ ifr.style.transform=''; ifr.style.left=''; ifr.style.right=''; ifr.style.bottom=''; ifr.style.top=''; ifr.style.width=''; ifr.style.height=''; ifr.style.position=''; }
    if(cs.position==='fixed'){
      var availW=window.innerWidth, availH=window.innerHeight-bh-fh-barIn;
      W=availW; H=W/a; if(H>availH){ H=availH; W=H*a; }
      // (a) a landscape embed in a portrait box gets the shape it actually paints, so the black band the
      // provider letterboxes inside is not part of our page; what is left of the screen is our own background
      // and the turn-your-phone strip above the stage already tells people how to get the big version.
      if(window.__fill && !selfHosted && !portraitLandscape){ W=availW; H=availH; }
    } else {
      var top=stage.getBoundingClientRect().top;
      var availW=Math.max(200, stage.clientWidth-2);
      var availH=Math.max(120, window.innerHeight-top-bh-fh-barIn-8);
      W=availW; H=W/a; if(H>availH){ H=availH; W=H*a; }
    }
    fr.style.width=Math.round(W)+'px'; fr.style.height=Math.round(H+barIn)+'px';
  }
  function overlayLayout(){ if(document.body.classList.contains('playing')) layoutFrame(); }

  function clearOverlay(){
    document.body.classList.remove('rot-play');
    var fr=stage.querySelector('.stage-frame'); if(fr){ fr.style.width=''; fr.style.height=''; fr.style.aspectRatio=''; fr.style.flex=''; var ifr=fr.querySelector('iframe'); if(ifr){ ifr.style.transform=''; ifr.style.left=''; ifr.style.right=''; ifr.style.bottom=''; ifr.style.top=''; ifr.style.width=''; ifr.style.height=''; ifr.style.position=''; } }
  }
  window.addEventListener('message', function(e){
    var d=e.data;
    if(d && d.bg==='aspect' && typeof d.a==='number' && d.a>0){ window.__gar=d.a; window.__fill=!!d.fill; overlayLayout(); }
  });
  ['fullscreenchange','webkitfullscreenchange'].forEach(function(ev){ document.addEventListener(ev, function(){
    // the phone's own way out (gesture or system button) must land the page back in its normal state
    if(!fsEl() && document.body.classList.contains('expanded')){ setExpanded(false); }
  }); });
  window.addEventListener('resize', function(){ layoutFrame(); fitBar(); });
  window.addEventListener('orientationchange', function(){ setTimeout(function(){ layoutFrame(); fitBar(); },250); });
  // The owner's rule: opening a game goes straight into the full-viewport layout, with no chrome of ours
  // around the frame and no tap needed for that. The game itself still starts from its own play control.
  // Close is always visible, and the phone's back gesture closes the player through the history entry
  // pushed here instead of leaving the site.
  function autoPlayer(){ if(document.body.classList.contains('expanded')) return;
    document.body.classList.add('playing'); if(closeBtn) closeBtn.hidden=false; window.scrollTo(0,0);
    try{ history.pushState({bgPlayer:1},'',location.href); }catch(e){}
    sizeStage(); setTimeout(function(){ layoutFrame(); fitBar(); },0); }
  window.addEventListener('popstate', function(){
    if(document.body.classList.contains('playing')||document.body.classList.contains('expanded')){ stopPlayMode(); }
  });
  if(document.readyState==='loading'){ document.addEventListener('DOMContentLoaded', autoPlayer); } else { autoPlayer(); }
  fitBar(); window.addEventListener('load',fitBar); if(document.fonts&&document.fonts.ready){ document.fonts.ready.then(fitBar); } requestAnimationFrame(fitBar);
  var playLabel=document.getElementById('playLabel'), ENGINE_KEY='bg_engine_ok';
  function engineSaved(){ try{ return localStorage.getItem(ENGINE_KEY)==='1'; }catch(e){ return false; } }
  function markEngine(){ try{ localStorage.setItem(ENGINE_KEY,'1'); }catch(e){} }
  function paintLabel(){
    if(!playLabel) return;
    var d=playLabel.dataset;
    if(engineSaved()){ if(d.cached) playLabel.textContent=d.cached; }
    else if(started && d.loading){ playLabel.textContent=d.loading; }
    else if(d.cost){ playLabel.textContent=d.cost; }
  }
  paintLabel();
  if(frame){ frame.addEventListener('load', function(){ if(started){ markEngine(); paintLabel(); } }); }
  // the size is on the play control itself and in the loading counter, so one tap goes straight in
  poster.addEventListener('click', function(){ start(); });
  closeBtn.addEventListener('click', function(e){ e.stopPropagation(); try{ stopPlayMode(); }catch(err){} });
})();


(function(){
  try {
    if(localStorage.getItem('bg_engine_ok')==='1'){
      Array.prototype.forEach.call(document.querySelectorAll('.sz[data-cached]'), function(e){ e.textContent=e.dataset.cached; });
    }
  } catch(e) {}
})();


(function(){
  try {
    Array.prototype.forEach.call(document.querySelectorAll('.langs a, .foot a'), function(a){
      a.addEventListener('click', function(){
        var m = (a.getAttribute('href')||'').match(/^\/(ar|fr)(\/|$)/);
        try { localStorage.setItem('bg_lang', m ? m[1] : 'en'); } catch(e) {}
      });
    });
  } catch(e) {}
})();


(function(){
  var b=document.getElementById('muteBtn'), f=document.getElementById('gameFrame'); if(!b||!f) return;
  var m=false; try{ m=localStorage.getItem('bg_mute')==='1'; }catch(e){}
  function paint(){ b.firstChild.textContent=m?'\uD83D\uDD07':'\uD83D\uDD0A'; b.setAttribute('aria-pressed', m?'true':'false'); }
  function send(){ try{ f.contentWindow.postMessage({bg:'mute',on:m},'*'); }catch(e){} }
  b.addEventListener('click',function(e){ e.stopPropagation(); m=!m; try{ localStorage.setItem('bg_mute', m?'1':'0'); }catch(x){} paint(); send(); });
  f.addEventListener('load',function(){ send(); setTimeout(send,1500); setTimeout(send,4000); });
  paint();
})();
