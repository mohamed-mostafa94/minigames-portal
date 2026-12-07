(function(){
  var stage=document.getElementById('stage'); if(!stage) return;
  var frame=document.getElementById('gameFrame'), poster=document.getElementById('poster'),
      closeBtn=document.getElementById('closeBtn'),
      isTouch=window.matchMedia('(pointer: coarse)').matches, started=false;
  var exitLabel=closeBtn.textContent;
  var expandBtn=document.getElementById('expandBtn');
  function paintExpand(on){
    if(!expandBtn) return;
    expandBtn.setAttribute('aria-pressed', on?'true':'false');
    var txt=on?(expandBtn.dataset.off||''):(expandBtn.dataset.on||'');
    var lab=expandBtn.querySelector('.expand-label');
    if(txt){ if(lab){ lab.textContent=txt; } else { expandBtn.textContent=txt; } expandBtn.setAttribute('aria-label',txt); expandBtn.title=txt; }
  }
  function stageFrame(){ return stage.querySelector('.stage-frame'); }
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
      return;
    }
    var y=window.__expandScrollY, box=window.__expandBox, vp=window.__expandVP;
    window.__expandScrollY=undefined; window.__expandBox=undefined; window.__expandVP=undefined;
    document.body.classList.remove('expanded');
    paintExpand(false);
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
    if(isTouch){ if(!document.body.classList.contains('playing')){ window.__playScrollY=(window.pageYOffset||document.documentElement.scrollTop||0); } document.body.classList.add('playing'); closeBtn.hidden=false; window.scrollTo(0,0); setTimeout(overlayLayout,0); }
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
    document.body.classList.remove('playing'); closeBtn.hidden=true; clearOverlay(); fitBar();
    try { if(started && frame){
      try { frame.contentWindow.postMessage({bg:'close'}, '*'); } catch(err2){}
      setTimeout(function(){ try { frame.src='about:blank'; } catch(err3){} }, 30);
    } } catch(err){}
    started=false; paintLabel();
    if(poster){ poster.hidden=false; }
    if(typeof window.__playScrollY==='number'){ (function(y){ [0,60,200,420].forEach(function(t){ setTimeout(function(){ window.scrollTo(0,y); }, t); }); })(window.__playScrollY); window.__playScrollY=undefined; }
  }
  function layoutFrame(){
    var fr=stage.querySelector('.stage-frame'); if(!fr) return;
    var bar=stage.querySelector('.stage-bar'), foot=stage.querySelector('.stage-foot');
    // landscape with a game playing: the frame is the screen, so the bar stops reserving height
    var landFull = !stage.classList.contains('stage-self') && window.innerWidth > window.innerHeight && document.body.classList.contains('playing');
    if(landFull){ document.body.classList.add('land-full'); } else { document.body.classList.remove('land-full'); }
    var bh=bar?bar.offsetHeight:0, fh=foot?foot.offsetHeight:0;
    if(landFull){ bh=0; fh=0; }
    if(document.body.classList.contains('expanded') && document.body.classList.contains('playing')){ fh=0; }
    var cs=getComputedStyle(stage);
    var garr=parseFloat(cs.getPropertyValue('--garr'))||1.3333;
    var selfHosted=stage.classList.contains('stage-self');
    var turned=(garr>1)!==(window.innerWidth>window.innerHeight);
    var a=(turned&&!selfHosted)?(1/garr):garr;
    if(!selfHosted && window.__gar>0) a=window.__gar; // the shape the player actually paints
    var barIn=0; // the player's own bar lives inside the iframe, so the frame gets the whole box
    var W,H;
    var ifr=fr.querySelector('iframe');
    var arE=(window.__gar>0)?window.__gar:garr;
    var turnedEmbed=false; // never rotate the player iframe: touch mapping and the gamepix consent break when it is rotated
    var portraitLandscape=!selfHosted && arE>1 && window.innerWidth<=window.innerHeight && document.body.classList.contains('playing');
    if(portraitLandscape){ document.body.classList.add('rot-play'); document.body.classList.add('rot-full'); } else { document.body.classList.remove('rot-play'); document.body.classList.remove('rot-full'); }
    // portrait with a sideways game: the stage itself wears the poster, darkened, behind the notice
    var pimg=document.querySelector('#poster img');
    if(portraitLandscape && pimg && pimg.src){
      stage.style.backgroundImage="linear-gradient(rgba(9,7,22,.68),rgba(9,7,22,.68)),url('"+pimg.src+"')";
      stage.style.backgroundSize='cover'; stage.style.backgroundPosition='center center';
    } else { stage.style.backgroundImage=''; }
    fr.style.aspectRatio='none'; fr.style.flex=selfHosted?'':'0 0 auto'; // embeds get the box we compute; self-hosted keeps its own sizing
    if(ifr){ ifr.style.transform=''; ifr.style.left=''; ifr.style.right=''; ifr.style.bottom=''; ifr.style.top=''; ifr.style.width=''; ifr.style.height=''; ifr.style.position=''; }
    if(cs.position==='fixed'){
      var availW=window.innerWidth, availH=window.innerHeight-bh-fh-barIn;
      if(landFull){
        // the visual viewport, not the layout viewport: a frame as wide as the layout can widen the
        // layout itself, and each resize would then grow it again
        var vv=window.visualViewport;
        W=Math.round((vv&&vv.width)||document.documentElement.clientWidth||window.innerWidth);
        H=Math.round((vv&&vv.height)||document.documentElement.clientHeight||window.innerHeight);
      }
      else { W=availW; H=W/a; if(H>availH){ H=availH; W=H*a; } }
      // (a) a landscape embed in a portrait box gets the shape it actually paints, so the black band the
      // provider letterboxes inside is not part of our page; what is left of the screen is our own background
      // and the turn-your-phone strip above the stage already tells people how to get the big version.
      if(!landFull && window.__fill && !selfHosted && !portraitLandscape){ W=availW; H=availH; }
    } else {
      var top=stage.getBoundingClientRect().top;
      var availH=window.innerHeight-top-bh-fh-barIn-8;
      W=Math.max(200, Math.min(stage.clientWidth-2, availH*a)); H=W/a;
    }
    fr.style.width=Math.round(W)+'px'; fr.style.height=Math.round(H+barIn)+'px';
  }
  function overlayLayout(){ if(document.body.classList.contains('playing')) layoutFrame(); }

  function clearOverlay(){
    document.body.classList.remove('rot-play'); document.body.classList.remove('rot-full'); document.body.classList.remove('land-full');
    var fr=stage.querySelector('.stage-frame'); if(fr){ fr.style.width=''; fr.style.height=''; fr.style.aspectRatio=''; fr.style.flex=''; var ifr=fr.querySelector('iframe'); if(ifr){ ifr.style.transform=''; ifr.style.left=''; ifr.style.right=''; ifr.style.bottom=''; ifr.style.top=''; ifr.style.width=''; ifr.style.height=''; ifr.style.position=''; } }
  }
  window.addEventListener('message', function(e){
    var d=e.data;
    if(d && d.bg==='aspect' && typeof d.a==='number' && d.a>0){ window.__gar=d.a; window.__fill=!!d.fill; overlayLayout(); }
  });
  window.addEventListener('resize', function(){ overlayLayout(); fitBar(); });
  window.addEventListener('orientationchange', function(){ setTimeout(function(){ overlayLayout(); fitBar(); },250); });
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

/* Hero stage takes the poster's own aspect ratio. The poster is an <img> on the
   page, so its real shape is knowable without any provider metadata: read the
   image, fall back to a plain 4:3 frame when there is no usable image.
   The sideways-phone reserve is gated on the rotation cue: a page that shows
   the upright gate keeps the smaller reserve (room for the cue and the h1 under
   it), a page with no gate drops it and lets the frame use the fold. */
(function(){
  var stage=document.getElementById('stage'); if(!stage) return;
  var frame=stage.querySelector('.stage-frame');
  var img=stage.querySelector('.poster-bg');
  if(!frame||!img) return;
  try{
    var css='.stage-frame{aspect-ratio:var(--gpos,4/3)}';
    css+='@media (orientation:landscape) and (max-height:520px){';
    css+='body:has(.layout) .stage-frame{height:calc(100vh - 173px);height:calc(100dvh - 173px)}';
    css+='body:has(.layout) .stage:has(.up-cue) .stage-frame{height:calc(100vh - 235px);height:calc(100dvh - 235px)}';
    css+='}';
    var s=document.createElement('style');
    s.textContent=css;
    document.head.appendChild(s);
  }catch(e){}
  function apply(){
    var w=img.naturalWidth||0, h=img.naturalHeight||0;
    if(!w||!h){ stage.style.setProperty('--gpos','4/3'); return; }
    stage.style.setProperty('--gpos', w+'/'+h);
    stage.style.setProperty('--gposr', (w/h).toFixed(5));
  }
  apply();
  if(!img.complete){ img.addEventListener('load', apply); }
  img.addEventListener('error', function(){ stage.style.setProperty('--gpos','4/3'); });
})();
