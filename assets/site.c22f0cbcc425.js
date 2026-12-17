(function(){
  var stage=document.getElementById('stage'); if(!stage) return;
  var frame=document.getElementById('gameFrame'), poster=document.getElementById('poster'),
    everStarted=false,
      closeBtn=document.getElementById('closeBtn'),
      isTouch=window.matchMedia('(pointer: coarse)').matches, started=false;
  // blankT: the timer that blanks the frame after a close. lastStart: the one-tap guard.
  // fLoaded/loadWatch: a frame that never fires load gets one more try.
  var blankT=0, lastStart=0, fLoaded=false, loadWatch=0;

  // ROTATE GATE. A landscape game on a phone held upright opens into a blank dark box, so the page
  // says to turn the phone and Play must not load anything until it is turned. This listens at the
  // document in the capture phase and registers before the poster's own handlers, so it swallows the
  // tap before any fallback path can open the player. Nothing else is affected: no data-rotgate, no
  // touch, or a phone already sideways all behave exactly as before.
  function rotGateOn(){
    return document.documentElement.hasAttribute('data-rotgate') && isTouch && window.innerWidth<=window.innerHeight;
  }
  function rotGateWatch(){
    document.body.classList.add('rot-gate');
    if(window.__rotGateOn) return;
    window.__rotGateOn=1;
    var onTurn=function(){
      if(window.innerWidth>window.innerHeight){
        document.body.classList.remove('rot-gate');
        window.__rotGateOn=0;
        window.removeEventListener('resize', onTurn);
        try{ start(); }catch(e0){}
      }
    };
    window.addEventListener('resize', onTurn);
  }
  document.addEventListener('click', function(e){
    if(!rotGateOn()) return;
    var t=e.target, hit=false;
    while(t && t!==document){ if(t.id==='poster'){ hit=true; break; } t=t.parentNode; }
    if(!hit) return;
    if(e.preventDefault) e.preventDefault();
    e.stopImmediatePropagation();
    rotGateWatch();
  }, true);
  var exitLabel=closeBtn.textContent;
  // fullscreen and orientation: a real requestFullscreen on the stage, so the site chrome and the
  // browser bar go away on Android Chrome. Every call is guarded: a browser that refuses, or a
  // phone that cannot lock, must leave the page exactly as it was.
  function fsEl(){ return document.fullscreenElement||document.webkitFullscreenElement||null; }
  function requestFS(el){ try{ var f=el.requestFullscreen||el.webkitRequestFullscreen; if(!f) return null; var r=f.call(el); if(r&&r.catch) r.catch(function(){}); return r||null; }catch(e){ return null; } }
  function exitFS(){ try{ if(!fsEl()) return; var x=document.exitFullscreen||document.webkitExitFullscreen; if(!x) return; var r=x.call(document); if(r&&r.catch) r.catch(function(){}); }catch(e){} }
  function lockOrient(on){ try{ var so=screen.orientation; if(!so||typeof so.lock!=='function') return;
    if(on){ var r=so.lock('landscape'); if(r&&r.catch) r.catch(function(){}); }
    else if(typeof so.unlock==='function'){ so.unlock(); } }catch(e){} }
  function landscapeGame(){ var cs=getComputedStyle(stage);
    var gr=(cs.getPropertyValue('--gar')||'').trim().split('/');
    var w=parseFloat(gr[0])||0, h=parseFloat(gr[1])||0;
    if(w>0&&h>0) return (w/h)>1;
    var g=parseFloat(cs.getPropertyValue('--gposr'))||0;
    if(!g){ g=parseFloat(cs.getPropertyValue('--garr'))||1.3333; } return g>1; }
  var expandBtn=document.getElementById('expandBtn');
  // 16 Dec 2026 (Main 11:51, from Mohamed): the control row must sit in the physical top-LEFT in
  // every language. Measured on /ar/game/arrowmiz/: a linked stylesheet rule, an RTL-specific one and
  // even an inline <style> with !important all leave it at rectLeft 335, while an inline !important
  // pair on the element moves it to 19. So it is pinned here, once, where the row is wired - not in
  // a loop and not in a requestAnimationFrame.
  var ctlRow=expandBtn && expandBtn.closest('.stage-ctl');
  if(ctlRow){
    /* PHYSICAL pair only. The logical pair must not be set here: in RTL `inset-inline-end` IS
       `left`, so declaring it after left:8px overrides it back to auto and the row returns to the
       right (measured: style attribute held both pairs and the row sat at rectLeft 335). */
    ctlRow.style.setProperty('left','8px','important');
    ctlRow.style.setProperty('right','auto','important');
  }
  // The expanded stage shows a back arrow on the same control that collapses it: same exit, clearer
  // promise. The glyph is injected here so every page gets it from one file, and the label it
  // announces stays the page's own localized Collapse string.
  if(expandBtn && !expandBtn.querySelector('.ic-back')){
    var bsvg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    bsvg.setAttribute('class','ic-back'); bsvg.setAttribute('viewBox','0 0 24 24');
    bsvg.setAttribute('aria-hidden','true'); bsvg.setAttribute('fill','none');
    bsvg.setAttribute('stroke','currentColor'); bsvg.setAttribute('stroke-width','2');
    bsvg.setAttribute('stroke-linecap','round'); bsvg.setAttribute('stroke-linejoin','round');
    bsvg.innerHTML='<path d="M19 12H5"/><path d="M11 18l-6-6 6-6"/>';
    var blab=expandBtn.querySelector('.expand-label');
    if(blab){ expandBtn.insertBefore(bsvg,blab); } else { expandBtn.appendChild(bsvg); }
  }
  function paintExpand(on){
    if(!expandBtn) return;
    expandBtn.setAttribute('aria-pressed', on?'true':'false');
    var txt=on?(expandBtn.dataset.off||''):(expandBtn.dataset.on||'');
    var lab=expandBtn.querySelector('.expand-label');
    if(txt){ if(lab){ lab.textContent=txt; } else { expandBtn.textContent=txt; } expandBtn.setAttribute('aria-label',txt); expandBtn.title=txt; }
  }
  function stageFrame(){ return stage.querySelector('.stage-frame'); }
  // From the tap until the game paints the stage would otherwise be black. The backdrop is the game's own
  // artwork with its name and a loading line, held until the player signals ready, the player is touched,
  // or a cap passes. After 4s it steps back to a small strip at the bottom so a game that has already
  // painted is never hidden behind it, and the hard cap is 8s.
  var loadEl=null, loadCap=0, loadSlow=0;
  var LOAD_TXT={en:['Loading the game…','Still loading…'],ar:['جارٍ تحميل اللعبة…','ما زال التحميل جارياً…'],fr:['Chargement du jeu…','Chargement en cours…']};
  var FIT_TXT={en:'Fitting the game to your screen…',ar:'جارٍ ضبط اللعبة على الشاشة…',fr:'Adaptation du jeu à votre écran…'};
  function loadLang(){ var l=(document.documentElement.getAttribute('lang')||'en').slice(0,2).toLowerCase(); return LOAD_TXT[l]?l:'en'; }
  function showLoad(line){
    if(!loadEl){
      var el=document.createElement('div'); el.className='bg-load'; el.setAttribute('aria-live','polite');
      var pbg=poster?poster.querySelector('.poster-bg'):null;
      if(pbg){ var im=document.createElement('img'); im.className='bg-load-bg'; im.alt=''; im.src=pbg.currentSrc||pbg.src; el.appendChild(im);
        var vl=document.createElement('div'); vl.className='bg-load-veil'; el.appendChild(vl); }
      var box=document.createElement('div'); box.className='bg-load-box';
      var ti=stage.querySelector('.stage-title');
      var nm=document.createElement('p'); nm.className='bg-load-name';
      nm.textContent=ti?ti.textContent.trim():(document.title||'').split(/[–|]/)[0].trim();
      var ln=document.createElement('p'); ln.className='bg-load-line'; ln.textContent=line||LOAD_TXT[loadLang()][0];
      var br=document.createElement('div'); br.className='bg-load-bar'; br.appendChild(document.createElement('i'));
      box.appendChild(nm); box.appendChild(ln); box.appendChild(br); el.appendChild(box);
      (stageFrame()||stage).appendChild(el); loadEl=el;
    }
    loadEl.hidden=false; document.body.classList.remove('load-slow');
    if(line){ var lx=loadEl.querySelector('.bg-load-line'); if(lx) lx.textContent=line; }
    clearTimeout(loadCap); clearTimeout(loadSlow);
    loadSlow=setTimeout(function(){ document.body.classList.add('load-slow');
      var l=loadEl?loadEl.querySelector('.bg-load-line'):null; if(l) l.textContent=LOAD_TXT[loadLang()][1]; },4000);
    loadCap=setTimeout(hideLoad,8000);
  }
  function hideLoad(){ clearTimeout(loadCap); clearTimeout(loadSlow); document.body.classList.remove('load-slow'); if(loadEl) loadEl.hidden=true; }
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
      // before Play there is still a fullscreen to leave, so the exit control is there too
      if(closeBtn) closeBtn.hidden=false;
      return;
    }
    var y=window.__expandScrollY, box=window.__expandBox, vp=window.__expandVP;
    window.__expandScrollY=undefined; window.__expandBox=undefined; window.__expandVP=undefined;
    document.body.classList.remove('expanded');
    if(closeBtn && !document.body.classList.contains('playing')) closeBtn.hidden=true;
    paintExpand(false);
    exitFS(); lockOrient(false);
    if(typeof y==='number'){ window.scrollTo(0,y); }
    var sameVP=!!vp && vp[0]===window.innerWidth && vp[1]===window.innerHeight;
    // the saved frame box only describes a playing stage; before Play the frame carries no inline
    // geometry, so restoring it there collapses the stage to zero height and the page loses its game
    if(box && sameVP && document.body.classList.contains('playing')){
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
    // a landscape game on a phone held upright opens into a blank dark box, and the page already says
    // to turn the phone. So Play keeps the poster and the cue, loads nothing, and starts on the turn.
    if(document.documentElement.hasAttribute('data-rotgate') && isTouch && window.innerWidth<=window.innerHeight){
      document.body.classList.add('rot-gate');
      if(!window.__rotGateOn){
        window.__rotGateOn=1;
        var onTurn=function(){
          if(window.innerWidth>window.innerHeight){
            document.body.classList.remove('rot-gate');
            window.__rotGateOn=0;
            window.removeEventListener('resize', onTurn);
            start();
          }
        };
        window.addEventListener('resize', onTurn);
      }
      return;
    }
    // a close schedules the frame to be blanked 30ms later; a tap inside that window used to set the
    // frame and then have it wiped back to about:blank, which is a player that never appears
    clearTimeout(blankT); blankT=0; clearTimeout(loadWatch); loadWatch=0;
    // a game we have confirmed really needs landscape carries data-rot on <html>; only then does the
    // player get the turn-your-phone hint, so a working game is never told its phone is the problem
    var src=frame.dataset.src||'';
    /* kh-nogl v1 (Main 16 Dec): ألعاب Godot على /from-box-games/ بتطلع بوكس خطأ أحمر خام لو WebGL2
       مش موجود (أندرويد قديم أو تسريع رسومات مقفول). الزائر لازم يشوف رسالة مفهومة، مش خطأ محرّك. */
    if(src.indexOf('/from-box-games/')>-1 && !khWebGL2ok()){ window.__khNoGL=1; }
    if(document.documentElement.hasAttribute('data-rot') && src.indexOf('/play-ext/')>-1 && src.indexOf('rot=')<0){
      src+=(src.indexOf('?')>-1?'&':'?')+'rot=1'; }
    var cur=frame.getAttribute('src')||'';
    if(!started || !cur || cur==='about:blank'){
      fLoaded=false; frame.src=src; started=true;
      // a frame that never loads is a stuck player, not a slow game: one retry, then leave it alone
      loadWatch=setTimeout(function(){ loadWatch=0;
        if(!fLoaded && document.body.classList.contains('playing')){ try{ frame.src=src; }catch(e0){}
          setTimeout(function(){ if(!fLoaded && document.body.classList.contains('playing')){ khNoGL(); } },11000); } }, 4000);
    }
    poster.hidden=true;
    showLoad();
    fitBar();
    if(isTouch){ if(!document.body.classList.contains('playing')){ window.__playScrollY=(window.pageYOffset||document.documentElement.scrollTop||0); } document.body.classList.add('playing'); closeBtn.hidden=false; window.scrollTo(0,0); setTimeout(overlayLayout,0);
      /* kh-fs v1 (Mohamed 16 Dec): التشغيل لازم يدخل شاشة كاملة حقيقية، مش CSS بس. لو المتصفح رفض
         (iOS Safari) الـCSS بتاع body.playing بيفضل fixed+inset:0 فالصفحة تفضل مليانة الشاشة. */
      /* kh-fs v2 (Mohamed 16 Dec): one fullscreen request, made in the tap itself. A second request
         inside the same gesture throws "Permissions check failed" on an element that is already
         fullscreen and the browser drops back out of it, which is why the player needed a second tap. */
      var __fsP=requestFS(stage);
      setTimeout(khOrientGuard,120);
      // the phone's back gesture closes the player, so the tap on Play leaves a history entry behind it
      if(!(history.state&&history.state.bgPlayer)){ try{ history.pushState({bgPlayer:1},'',location.href); }catch(e){} }
      if(landscapeGame()){ goLandscape(__fsP); } }
    else { closeBtn.hidden=false; try{ document.documentElement.style.overflowAnchor='none'; }catch(err0){}
      /* kh-fs v3 (Main 16 Dec): on a desktop there is no `pointer: coarse`, so the touch branch above
         never ran and Play never asked for fullscreen at all - measured on the live site: zero
         requestFullscreen calls at 1440x900 and 1920x1080, the player stayed in the card. Ask here
         too, inside the same click. requestFS already swallows a rejection, so a browser that
         refuses (or has no API) leaves the game in the card exactly as it was. */
      var __fsP=requestFS(stage);
      /* kh-fs v3b: inside fullscreen the player box is the biggest box of the game's own ratio, centred -
         the same geometry the expand control already produces (measured 1440x810 centred at 1440x900).
         Without it the frame kept its card geometry: 501x890 off-centre on a portrait game, 1440x810
         sitting 23px from the top instead of 45. */
      var __fr=stage.querySelector('.stage-frame');
      var __fitFS=function(){
        if(!__fr||document.fullscreenElement!==stage) return;
        var cs2=getComputedStyle(stage), gr=(cs2.getPropertyValue('--gar')||'').trim().split('/');
        var gw=parseFloat(gr[0])||0, gh=parseFloat(gr[1])||0;
        var rr=(gw>0&&gh>0)?(gw/gh):(parseFloat(cs2.getPropertyValue('--garr'))||1.3333);
        var W2=window.innerWidth, H2=window.innerHeight, bw=Math.min(W2,H2*rr), bh=bw/rr;
        if(!(bw>0)||!(bh>0)) return;
        __fr.style.setProperty('position','absolute','important'); __fr.style.setProperty('inset','0','important');
        __fr.style.setProperty('margin','auto','important');
        __fr.style.setProperty('width',Math.round(bw)+'px','important'); __fr.style.setProperty('height',Math.round(bh)+'px','important');
        var if2=__fr.querySelector('iframe');
        if(if2){ if2.style.setProperty('width',Math.round(bw)+'px','important'); if2.style.setProperty('height',Math.round(bh)+'px','important'); }
      };
      var __unfitFS=function(){
        if(document.fullscreenElement===stage||!__fr) return;
        ['position','inset','margin','width','height'].forEach(function(k){ __fr.style.removeProperty(k); });
        var if3=__fr.querySelector('iframe');
        if(if3){ ['width','height'].forEach(function(k){ if3.style.removeProperty(k); }); }
        document.removeEventListener('fullscreenchange',__fsChange);
        document.removeEventListener('webkitfullscreenchange',__fsChange);
      };
      var __fsChange=function(){ if(document.fullscreenElement===stage){ [0,120,400].forEach(function(t){ setTimeout(__fitFS,t); }); }
        else { [0,120].forEach(function(t){ setTimeout(__unfitFS,t); }); } };
      document.addEventListener('fullscreenchange',__fsChange);
      document.addEventListener('webkitfullscreenchange',__fsChange);
      if(__fsP&&__fsP.then){ __fsP.then(function(){ __fsChange(); }, function(){}); }
      [0,60,200,420].forEach(function(t){ setTimeout(deskAlign, t); }); }
    // the Close button is visible now, so measure the bar again
    fitBar(); [0,120,500].forEach(function(t){ setTimeout(fitBar,t); });
  }
  // screen.orientation.lock is only allowed once the document is fullscreen, so the lock waits for the
  // fullscreen promise and tries once more after the change lands. Every step fails quietly: a phone that
  // refuses both keeps the page exactly as it is.
  function goLandscape(p){
    var lock=function(){ lockOrient(true); };
    if(p&&p.then){ p.then(function(){ lock(); setTimeout(lock,350); }, function(){ lock(); setTimeout(lock,350); }); }
    else { lock(); setTimeout(lock,350); }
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
    document.body.classList.remove('playing'); closeBtn.hidden=true; hideLoad(); clearOverlay(); layoutFrame(); fitBar();
    try { if(started && frame){
      try { frame.contentWindow.postMessage({bg:'close'}, '*'); } catch(err2){}
      blankT=setTimeout(function(){ blankT=0; try { frame.src='about:blank'; } catch(err3){} }, 30);
    } } catch(err){}
    started=false; paintLabel();
    // the cover is a one-time gate: once the provider's player has started, it never returns.
    // closing after that reloads the page, which is the only honest way back to a clean cover.
    if(poster){ if(everStarted){ poster.hidden=true; } else { poster.hidden=false; } }
    if(typeof window.__playScrollY==='number'){ (function(y){ [0,60,200,420].forEach(function(t){ setTimeout(function(){ window.scrollTo(0,y); }, t); }); })(window.__playScrollY); window.__playScrollY=undefined; }
  }
  function layoutFrame(){
    sizeStage();
    var fr=stage.querySelector('.stage-frame'); if(!fr) return;
    if(stage.classList.contains('stage-fill') && document.fullscreenElement===stage){
      var _w=window.innerWidth,_h=window.innerHeight;
      fr.style.setProperty('width',_w+'px','important');fr.style.setProperty('height',_h+'px','important');
      fr.style.setProperty('max-width','none','important');fr.style.setProperty('max-height','none','important');
      fr.style.setProperty('aspect-ratio','auto','important');
      var _i=document.getElementById('gameFrame');
      if(_i){_i.style.setProperty('width',_w+'px','important');_i.style.setProperty('height',_h+'px','important');
        _i.style.setProperty('max-width','none','important');_i.style.setProperty('max-height','none','important');
        try{var _cw=_i.contentWindow;if(_cw)_cw.dispatchEvent(new Event('resize'));}catch(e){}}
      return; }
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
    // A page served through /play-ext/ is the publisher's shell, and while its consent overlay is up
    // the shell reports its own window shape (measured 2.6 on 1941 Frozen Front), not the game's. The
    // container owns the shape there: it comes from the game's own w/h, the box is right from the first
    // paint, and the overlay simply fills it. A report is trusted only when it comes from the game.
    var viaExt=((frame.getAttribute('data-src')||frame.getAttribute('src')||'').indexOf('/play-ext/')>-1);
    if(!selfHosted && !viaExt && window.__gar>0){
      if(Math.abs(window.__gar-chosen)>0.08 && !window.__garLogged){ window.__garLogged=1;
        try{ console.log('bg-ratio-mismatch', location.pathname, 'reported', window.__gar, 'feed', chosen); }catch(e){} }
      a=window.__gar; // the shape the player actually paints
    }
    var barIn=0; // the player's own bar lives inside the iframe, so the frame gets the whole box
    var W,H;
    var ifr=fr.querySelector('iframe');
    // never rotate the player iframe: touch mapping and the gamepix consent break when it is rotated, so a
    // landscape game in a portrait window gets the prompt instead and the phone's own rotation does the work
    var portraitLandscape=landscapeGame() && window.innerWidth<=window.innerHeight && document.body.classList.contains('playing') && document.documentElement.hasAttribute('data-rot');
    if(portraitLandscape){ document.body.classList.add('rot-play'); } else { document.body.classList.remove('rot-play'); }
    fr.style.aspectRatio='none'; fr.style.flex=selfHosted?'':'0 0 auto'; // embeds get the box we compute; self-hosted keeps its own sizing
    if(ifr){ ifr.style.transform=''; ifr.style.left=''; ifr.style.right=''; ifr.style.bottom=''; ifr.style.top=''; ifr.style.width=''; ifr.style.height=''; ifr.style.position=''; }
    if(cs.position==='fixed'){
      // While a game is running it owns the viewport: no header, no card, no bands. This is what the
      // provider's own player does, and what the game is drawn for: it gets the whole box and the player
      // inside sizes the game to it. The chosen ratio still rules the card the visitor lands on.
      // The stage carries the phone's safe-area padding, so the box a game may use is the stage's own
      // client box, not the raw viewport: a game's top bar must not land under the status bar or a notch.
      var padT=parseFloat(cs.paddingTop)||0, padB=parseFloat(cs.paddingBottom)||0;
      var padL=parseFloat(cs.paddingLeft)||0, padR=parseFloat(cs.paddingRight)||0;
      W=Math.max(0, window.innerWidth-padL-padR);
      H=Math.max(0, window.innerHeight-padT-padB-bh-fh-barIn);
    } else {
      var top=stage.getBoundingClientRect().top;
      var availW=Math.max(200, stage.clientWidth-2);
      var availH=Math.max(120, window.innerHeight-top-bh-fh-barIn-8);
      // On a phone, before play, the poster gets real height instead of the game's own thin band: a 4:5
      // box the art fills and crops inside is a picture, a 219px strip is not. The playing state never
      // comes through here (the stage is fixed by then), so the game still renders at its own ratio.
      // On a phone the box is the game's own shape: a portrait game fills the width and grows tall, a
      // landscape one keeps its aspect and letterboxes like a game frame. A fixed 4:5 box here put a
      // portrait game and a landscape game in the same 388x485 box, which is the white-gutter complaint.
      var pa = a;
      W=availW; H=W/pa; if(H>availH){ H=availH; W=H*pa; }
    }
    if(document.body.classList.contains('playing') && (W<80||H<80)) return; // a transition frame is not a size
    // set with !important: several page sheets carry a height or aspect-ratio for .stage-frame with
    // !important, and a plain inline value loses to them (measured: inline 388x259, painted 390x150).
    fr.style.setProperty('width',Math.round(W)+'px','important');
    fr.style.setProperty('height',Math.round(H+barIn)+'px','important');
  }
  function overlayLayout(){ if(document.body.classList.contains('playing')) layoutFrame(); }

  function clearOverlay(){
    document.body.classList.remove('rot-play');
    var fr=stage.querySelector('.stage-frame'); if(fr){ fr.style.width=''; fr.style.height=''; fr.style.aspectRatio=''; fr.style.flex=''; var ifr=fr.querySelector('iframe'); if(ifr){ ifr.style.transform=''; ifr.style.left=''; ifr.style.right=''; ifr.style.bottom=''; ifr.style.top=''; ifr.style.width=''; ifr.style.height=''; ifr.style.position=''; } }
  }
  window.addEventListener('message', function(e){
    var d=e.data;
    if(d && d.bg==='ready'){ clearTimeout(refitDone); refitDone=0; hideLoad(); return; }
    if(d && d.bg==='aspect' && typeof d.a==='number' && d.a>0){ window.__gar=d.a; window.__fill=!!d.fill; overlayLayout(); }
  });
  // Entering or leaving fullscreen re-composites the stage and the game's canvas inside it, and for a
  // moment the browser has no pixels to show: that gap was a black screen. Cover the stage with the game's
  // own art, re-fit at each settle point of the transition, and drop the cover when the player reports it
  // has re-laid out its own frame, or 2.5s in.
  var refitTimers=[], refitDone=0;
  function refitStage(){
    if(!document.body.classList.contains('playing')) return;
    refitTimers.forEach(clearTimeout); refitTimers=[]; clearTimeout(refitDone);
    var before=frameBox();
    showLoad(FIT_TXT[loadLang()]||FIT_TXT.en);
    [0,90,240,520,900,1500].forEach(function(t){ refitTimers.push(setTimeout(function(){ layoutFrame(); fitBar(); }, t)); });
    requestAnimationFrame(function(){ layoutFrame(); fitBar(); });
    // the player says ready when its own frame settles; if the box did not even change, the cover has no
    // reason to sit there, and if it did change we hold the cover long enough for a slow game to redraw
    refitTimers.push(setTimeout(function(){
      var now=frameBox();
      if(before&&now&&before.w===now.w&&before.h===now.h){ clearTimeout(refitDone); refitDone=0; hideLoad(); }
    }, 1100));
    refitDone=setTimeout(function(){ refitDone=0; hideLoad(); }, 2200);
  }
  ['fullscreenchange','webkitfullscreenchange'].forEach(function(ev){ document.addEventListener(ev, function(){
    // the phone's own way out (gesture or system button) must land the page back in its normal state
    if(!fsEl() && document.body.classList.contains('expanded')){ setExpanded(false); }
    if(fsEl() && document.body.classList.contains('playing') && landscapeGame()){ lockOrient(true); }
    refitStage();
  }); });
  window.addEventListener('resize', function(){ layoutFrame(); fitBar(); });
  window.addEventListener('orientationchange', function(){ [0,250,600].forEach(function(t){ setTimeout(function(){ layoutFrame(); fitBar(); },t); }); });
  /* kh-hist v2: لو الصفحة اتعملها reload واحنا جوه اللاعب، الـstate بيفضل bgPlayer وبيتكدّس.
     نمسحه عند التحميل بـreplaceState (مش بنضيف entry جديد). */
  try{ if(history.state&&history.state.bgPlayer){ history.replaceState(null,'',location.href); } }catch(eH0){}
  /* kh-fs v1: التدوير على أندرويد بيخرج من الشاشة الكاملة. لو اللاعب لسه شغال نطلبها تاني.
     لو المتصفح رفض (مفيش user gesture) الـCSS بتاع body.playing بيسد المكان. */
  /* kh-fs v2: the retry that used to sit here fired 250ms after the exit, outside any user gesture,
     so the browser refused it every time and it only added a failed request per exit. Gone. */

  /* kh-orient v1 (Mohamed 16 Dec): اللعبة البورتريه في وضع لاندسكيب بتطلع عمود رفيع وفراغ فاتح.
     بدل ما نملأ الشاشة، نقول للاعب يرجّع الموبايل - نفس اللي اللعبة نفسها بتقوله. والعكس للاندسكيب. */
  var khOvl=null;
  var __khGL2=null;
  function khWebGL2ok(){ try{
    if(__khGL2!==null) return __khGL2;
    var c=document.createElement('canvas'); c.width=64; c.height=64;
    var g=null; try{ g=c.getContext('webgl2',{failIfMajorPerformanceCaveat:false}); }catch(e1){ g=null; }
    __khGL2=!!g;
    if(g){ try{ var x=g.getExtension('WEBGL_lose_context'); if(x) x.loseContext(); }catch(e2){} }
    return __khGL2;
  }catch(e){ __khGL2=true; return true; } }
  function khNoGL(){
    var l=(document.documentElement.getAttribute('lang')||'ar').slice(0,2);
    var T={ ar:{m:'اللعبة لسه بتفتح. لو مفيش حاجة ظهرت، جرّب تفتحها تاني.', o:'ألعاب تانية', r:'إعادة المحاولة'},
            en:{m:'The game is still opening. If nothing shows, try opening it again.', o:'Other games', r:'Try again'},
            fr:{m:'Le jeu est encore en train de s\'ouvrir. Si rien ne s\'affiche, essayez de le relancer.', o:'Autres jeux', r:'Réessayer'} }[l] || null;
    if(!T){ T={m:'اللعبة لسه بتفتح. لو مفيش حاجة ظهرت، جرّب تفتحها تاني.', o:'ألعاب تانية', r:'إعادة المحاولة'}; }
    var d=document.getElementById('kh-nogl');
    if(!d){ d=document.createElement('div'); d.id='kh-nogl'; d.className='kh-nogl';
      d.innerHTML='<div class="kh-nogl-box"><p></p><a class="kh-nogl-link" href="/games/"></a><button type="button" class="kh-nogl-retry"></button></div>';
      document.body.appendChild(d);
      d.querySelector('a').addEventListener('click', function(){ d.style.display='none'; });
    }
    d.querySelector('p').textContent=T.m; d.querySelector('a').textContent=T.o;
    /* the frame is never hidden and never removed: the message sits over it and a retry is offered */
    var rb=d.querySelector('.kh-nogl-retry');
    if(rb){ rb.textContent=T.r; rb.onclick=function(){ d.style.display='none';
      try{ var f=document.getElementById('gameFrame'); if(f){ var s0=f.getAttribute('data-src')||''; if(s0){ f.src=s0; } } }catch(eR){} }; }
    d.style.display='flex';
  }
  function khOvlText(){
    var l=(document.documentElement.getAttribute('lang')||'ar').slice(0,2);
    if(l==='fr'){ return {p:'Remettez le téléphone à la verticale pour jouer', l:'Tournez le téléphone à l’horizontale pour jouer', c:'Fermer'}; }
    if(l==='en'){ return {p:'Turn your phone upright to play', l:'Turn your phone sideways to play', c:'Close'}; }
    return {p:'أدر هاتفك للوضع الرأسي للعب', l:'لفّ الهاتف للوضع الأفقي للعب', c:'إغلاق'};
  }
  function khOrientGuard(){
    var playing=document.body.classList.contains('playing');
    if(!playing){ if(khOvl){ khOvl.style.display='none'; } return; }
    var r=parseFloat(getComputedStyle(stage).getPropertyValue('--garr'))||parseFloat(getComputedStyle(stage).getPropertyValue('--gar'))||1.3333;
    var portraitGame=r<1, portraitDevice=window.innerHeight>window.innerWidth;
    var need=(portraitGame&&!portraitDevice)?'p':((!portraitGame&&portraitDevice)?'l':'');
    if(!need){ if(khOvl){ khOvl.style.display='none'; } return; }
    if(!khOvl){
      khOvl=document.createElement('div'); khOvl.className='kh-orient';
      var kimg=document.createElement('div'); kimg.className='kh-orient-bg'; khOvl.appendChild(kimg);
      var kbox=document.createElement('div'); kbox.className='kh-orient-box'; khOvl.appendChild(kbox);
      var ktxt=document.createElement('p'); ktxt.className='kh-orient-txt'; kbox.appendChild(ktxt);
      var kcl=document.createElement('button'); kcl.type='button'; kcl.className='kh-orient-btn'; kbox.appendChild(kcl);
      var kb=document.createElement('button'); kb.type='button'; kb.className='kh-orient-x'; kb.setAttribute('aria-label','close'); kb.textContent='\u00d7';
      khOvl.appendChild(kb);
      var doClose=function(ev){ if(ev){ev.stopPropagation();} var cb=document.getElementById('closeBtn'); if(cb){ cb.click(); } else { document.body.classList.remove('playing'); if(khOvl){khOvl.style.display='none';} } };
      kb.addEventListener('click', doClose); kcl.addEventListener('click', doClose);
      khOvl.__txt=ktxt; khOvl.__btn=kcl; khOvl.__bg=kimg;
      document.body.appendChild(khOvl);
    }
    var _pi=document.querySelector('.stage-frame img.poster-bg')||document.querySelector('img.poster-bg');
    if(_pi && _pi.currentSrc){ khOvl.__bg.style.backgroundImage='url("'+_pi.currentSrc+'")'; }
    var T=khOvlText(); khOvl.__txt.textContent = need==='p' ? T.p : T.l; khOvl.__btn.textContent = T.c;
    khOvl.style.display='flex';
  }
  /* الـoverlay لازم يختفي أول ما اللاعب يتقفل - مش بس على resize/تدوير */
  try{ new MutationObserver(function(){ khOrientGuard(); }).observe(document.body,{attributes:true,attributeFilter:['class']}); }catch(eMO){}
  /* kh-nogl v2: الفحص بدري - قبل ما الـiframe يحمّل المحرّك أصلاً، فالخطأ الأحمر ما يظهرش ولا لجزء من الثانية */
  setTimeout(function(){
    try{
      var f0=document.getElementById('gameFrame'); if(!f0) return;
      var s0=f0.getAttribute('data-src')||'';
      if(s0.indexOf('/from-box-games/')>-1 && !khWebGL2ok()){ window.__khNoGL=1; }
    }catch(e0){}
  }, 60);
  window.addEventListener('resize', function(){ setTimeout(khOrientGuard,60); });
  window.addEventListener('orientationchange', function(){ setTimeout(khOrientGuard,260); });
  document.addEventListener('fullscreenchange', function(){ setTimeout(khOrientGuard,300); });
  window.addEventListener('popstate', function(){
    if(document.body.classList.contains('playing')||document.body.classList.contains('expanded')){ stopPlayMode(); }
  });
  // The page lands as a page: the frame is laid out at the game's own shape inside the card, and the
  // full-viewport player opens from the Play control.
  function firstLayout(){ layoutFrame(); fitBar(); }
  if(document.readyState==='loading'){ document.addEventListener('DOMContentLoaded', firstLayout); } else { firstLayout(); }
  window.addEventListener('load', firstLayout);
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
  if(frame){ frame.addEventListener('load', function(){ fLoaded=true; if(started){ markEngine(); paintLabel(); } }); }
  // the size is on the play control itself and in the loading counter, so one tap goes straight in.
  // One tap starts once, and if start() throws the player still opens: the tap can never be a dead end.
  function startOnce(){
    var t=Date.now(); if(t-lastStart<350) return; lastStart=t;
    try{ start(); }catch(e1){}
    if(isTouch && !document.body.classList.contains('playing')){
      try{
        clearTimeout(blankT); blankT=0;
        var c=frame.getAttribute('src')||'';
        if(!c || c==='about:blank'){ frame.src=frame.dataset.src||''; started=true; }
        if(poster) poster.hidden=true;
        document.body.classList.add('playing'); closeBtn.hidden=false; window.scrollTo(0,0); setTimeout(overlayLayout,0);
      }catch(e2){}
    }
  }
  poster.addEventListener('click', function(e){ if(e&&e.preventDefault) e.preventDefault(); startOnce(); });
  // the same tap, caught at the document, so a listener that was lost or blocked cannot kill the control
  document.addEventListener('click', function(e){
    var t=e.target;
    while(t && t!==document){ if(t.id==='poster'){ startOnce(); return; } t=t.parentNode; }
  }, true);
  // The player loads while the poster is still up, so the first tap reveals a player that is already
  // there instead of starting a cold load. It does not remove the publisher's consent card or the
  // game's own Play: those are theirs. The poster stays in front until a tap, so nothing is played at
  // a visitor who did not ask for it.
  if(frame && !started){
    var preload=frame.getAttribute('data-src')||'';
    if(preload){ try{ frame.src=preload; started=true; }catch(eP){} }
  }
  closeBtn.addEventListener('click', function(e){ e.stopPropagation(); try{
    // once the game has started the cover is gone for good: closing returns to a clean page
    /* kh-hist v1: الرجوع خطوة واحدة. كل تشغيل كان بيضيف entry (pushState) والقفل كان بيعمل reload
       فيسيب الـentry ويزود واحد كمان: 2 entry لكل دورة تشغيل، والزائر بيدوس رجوع 5 مرات ويخرج من الموقع. */
    if(history.state&&history.state.bgPlayer){ try{ history.back(); }catch(eH){} return; }
    if(everStarted){ location.reload(); return; }
    stopPlayMode(); }catch(err){} });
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

// ---- game page signals: stars and like/dislike -------------------------------------------------
// The widget markup ships hidden. It only becomes visible when /api/sig answers, so a page whose
// store is not live yet shows nothing rather than a dead control. One vote per visitor per game per
// kind, stored server-side; the visitor's own choice is remembered locally for the next page view.
(function(){
  var box=document.getElementById('sig'); if(!box) return;
  var g=box.getAttribute('data-g'); if(!g) return;
  var stars=[].slice.call(box.querySelectorAll('.b2-star'));
  var votes=[].slice.call(box.querySelectorAll('.b2-vote'));
  var elAvg=box.querySelector('[data-avg]'), elCnt=box.querySelector('[data-cnt]');
  var elLike=box.querySelector('[data-like]'), elDis=box.querySelector('[data-dislike]');
  var LBL={en:'ratings',ar:'\u062a\u0642\u064a\u064a\u0645\u0627\u062a',fr:'notes'};
  var lang=(document.documentElement.getAttribute('lang')||'en').slice(0,2); if(!LBL[lang]) lang='en';
  var KEY='bgvote:'+g, mine={};
  try{ mine=JSON.parse(localStorage.getItem(KEY)||'{}')||{}; }catch(e){ mine={}; }

  function paint(d){
    var st=(d&&d.stars)||{}, rc=(d&&d.react)||{};
    var avg=+st.avg||0, n=+st.count||0;
    // no votes yet: leave the average empty rather than print a placeholder dash
    elAvg.textContent = n ? avg.toFixed(1) : '';
    elCnt.textContent = n ? n+' '+LBL[lang] : '';
    stars.forEach(function(b){
      var v=+b.getAttribute('data-v');
      b.classList.toggle('on', n>0 && avg>=v-0.5);
      b.classList.toggle('mine', +mine.star===v);
      b.setAttribute('aria-pressed', +mine.star===v?'true':'false');
    });
    if(elLike) elLike.textContent=+rc.like||0;
    if(elDis) elDis.textContent=+rc.dislike||0;
    votes.forEach(function(b){
      var on = +mine.react===+b.getAttribute('data-v');
      b.setAttribute('aria-pressed', on?'true':'false');
    });
  }
  function send(kind,value){
    if(box.getAttribute('data-busy')) return;
    box.setAttribute('data-busy','1');
    fetch('/api/sig',{method:'POST',credentials:'same-origin',
      headers:{'content-type':'application/json'},body:JSON.stringify({g:g,kind:kind,value:value})})
      .then(function(r){ if(!r.ok) throw 0; return r.json(); })
      .then(function(d){
        if(kind==='star'){ mine.star = value||0; } else { mine.react = value||0; }
        try{ localStorage.setItem(KEY, JSON.stringify(mine)); }catch(e){}
        paint(d);
      })
      .catch(function(){})
      .then(function(){ box.removeAttribute('data-busy'); });
  }
  stars.forEach(function(b){
    b.addEventListener('click', function(){
      var v=+b.getAttribute('data-v');
      send('star', +mine.star===v?0:v);
    });
  });
  votes.forEach(function(b){
    b.addEventListener('click', function(){
      var v=+b.getAttribute('data-v');
      send('react', +mine.react===v?0:v);
    });
  });
  fetch('/api/sig?g='+encodeURIComponent(g),{credentials:'same-origin'})
    .then(function(r){ if(!r.ok) throw 0; return r.json(); })
    .then(function(d){
      paint(d);
      // the block always shows once the store answers: the thumbs are how a game gets its first
      // vote. Only the average is conditional, and paint() leaves it empty when nobody has rated.
      box.hidden=false;
    })
    .catch(function(){ /* no store yet: the widget stays hidden */ });
})();

/* A keyboard-only game cannot be played on a phone, so a phone visitor gets the true line the poster
   already carries and four games from the same category that do run there. */
(function () {
  function start() {
    if (!document.querySelector('.poster .play-req')) return;
    document.documentElement.classList.add('kbpage');
    var cue = document.querySelector('.turn-cue');
    if (cue) cue.style.setProperty('display', 'none', 'important');
    var stage = document.querySelector('.stage');
    if (!stage || document.querySelector('.kbpicks')) return;
    var crumb = document.querySelectorAll('.crumbs a[href*="/category/"]');
    var cat = crumb.length ? crumb[crumb.length - 1].getAttribute('href').replace(/\/+$/, '').split('/').pop() : '';
    var lang = (document.documentElement.lang || 'en').slice(0, 2);
    var HEAD = { en: 'Games you can play on this phone', ar: '\u0623\u0644\u0639\u0627\u0628 \u062a\u0634\u062a\u063a\u0644 \u0639\u0644\u0649 \u0627\u0644\u0645\u0648\u0628\u0627\u064a\u0644', fr: 'Des jeux qui marchent sur ce telephone' };
    fetch('/assets/mobile-picks.json').then(function (r) { return r.json(); }).then(function (m) {
      var list = m[cat] || m.puzzle || [];
      if (!list.length) return;
      var wrap = document.createElement('div');
      wrap.className = 'kbpicks';
      var h = document.createElement('p');
      h.className = 'kbpicks-h';
      h.textContent = HEAD[lang] || HEAD.en;
      wrap.appendChild(h);
      var row = document.createElement('div');
      row.className = 'kbpicks-row';
      list.slice(0, 4).forEach(function (g) {
        var a = document.createElement('a');
        a.className = 'kbpick';
        a.href = '/' + (lang === 'en' ? '' : lang + '/') + 'game/' + g.slug + '/';
        var im = document.createElement('img');
        im.src = '/assets/icons/v2/' + g.slug + '-120.webp';
        im.alt = g.title; im.width = 120; im.height = 120; im.loading = 'lazy';
        var nm = document.createElement('span');
        nm.textContent = g.title;
        a.appendChild(im); a.appendChild(nm); row.appendChild(a);
      });
      wrap.appendChild(row);
      (document.querySelector('.b2-gcard') || stage).insertAdjacentElement('afterend', wrap);
    }).catch(function () {});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
