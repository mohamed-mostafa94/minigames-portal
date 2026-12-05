(function(){
  var stage=document.getElementById('stage'); if(!stage) return;
  var frame=document.getElementById('gameFrame'), poster=document.getElementById('poster'),
      closeBtn=document.getElementById('closeBtn'),
      isTouch=window.matchMedia('(pointer: coarse)').matches, started=false;
  var exitLabel=closeBtn.textContent;
  function start(){
    if(!started){ frame.src=frame.dataset.src; started=true; }
    poster.hidden=true;
    if(isTouch){ if(!document.body.classList.contains('playing')){ window.__playScrollY=(window.pageYOffset||document.documentElement.scrollTop||0); } document.body.classList.add('playing'); closeBtn.hidden=false; window.scrollTo(0,0); setTimeout(overlayLayout,0); }
    else { closeBtn.hidden=false; }
  }
  function stopPlayMode(){
    document.body.classList.remove('playing'); closeBtn.hidden=true; clearOverlay();
    try { if(started && frame){
      try { frame.contentWindow.postMessage({bg:'close'}, '*'); } catch(err2){}
      setTimeout(function(){ try { frame.src='about:blank'; } catch(err3){} }, 30);
    } } catch(err){}
    started=false;
    if(poster){ poster.hidden=false; }
    if(typeof window.__playScrollY==='number'){ (function(y){ [0,60,200,420].forEach(function(t){ setTimeout(function(){ window.scrollTo(0,y); }, t); }); })(window.__playScrollY); window.__playScrollY=undefined; }
  }
  function layoutFrame(){
    var fr=stage.querySelector('.stage-frame'); if(!fr) return;
    var bar=stage.querySelector('.stage-bar'), foot=stage.querySelector('.stage-foot');
    var bh=bar?bar.offsetHeight:0, fh=foot?foot.offsetHeight:0;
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
    if(portraitLandscape){ document.body.classList.add('rot-play'); } else { document.body.classList.remove('rot-play'); }
    fr.style.aspectRatio=''; fr.style.flex='';
    if(ifr){ ifr.style.transform=''; ifr.style.left=''; ifr.style.right=''; ifr.style.bottom=''; ifr.style.top=''; ifr.style.width=''; ifr.style.height=''; ifr.style.position=''; }
    if(cs.position==='fixed'){
      var availW=window.innerWidth, availH=window.innerHeight-bh-fh-barIn;
      W=availW; H=W/a; if(H>availH){ H=availH; W=H*a; }
    } else {
      var top=stage.getBoundingClientRect().top;
      var availH=window.innerHeight-top-bh-fh-barIn-8;
      W=Math.max(200, Math.min(stage.clientWidth-2, availH*a)); H=W/a;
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
    if(d && d.bg==='aspect' && typeof d.a==='number' && d.a>0){ window.__gar=d.a; overlayLayout(); }
  });
  window.addEventListener('resize', overlayLayout);
  window.addEventListener('orientationchange', function(){ setTimeout(overlayLayout,250); });
  var firstNote=document.getElementById('firstNote'), firstGo=document.getElementById('firstGo'),
      playSize=document.getElementById('playSize'), ENGINE_KEY='bg_engine_ok';
  function engineSaved(){ try{ return localStorage.getItem(ENGINE_KEY)==='1'; }catch(e){ return false; } }
  function markEngine(){ try{ localStorage.setItem(ENGINE_KEY,'1'); }catch(e){} }
  if(playSize && playSize.dataset.cached && engineSaved()){ playSize.textContent=playSize.dataset.cached; }
  var firstNo=document.getElementById('firstNo'), stageEl=document.getElementById('stage');
  function showNote(){ if(!firstNote){ return; } firstNote.hidden=false; document.body.classList.add('note-open'); }
  function hideNote(){ if(firstNote){ firstNote.hidden=true; } document.body.classList.remove('note-open'); }
  poster.addEventListener('click', function(){
    // the shared engine is a one-time 10 MB download: say so once per browser, then never again
    if(firstNote && !engineSaved() && firstNote.hidden){ showNote(); return; }
    start();
  });
  if(firstGo){ firstGo.addEventListener('click', function(e){ e.stopPropagation(); markEngine(); hideNote(); start(); }); }
  if(firstNo){ firstNo.addEventListener('click', function(e){ e.stopPropagation(); hideNote(); }); }
  // clicking anywhere else in the stage dismisses the note and leaves the poster in place
  document.addEventListener('click', function(e){
    if(!firstNote || firstNote.hidden){ return; }
    if(firstNote.contains(e.target)){ return; }
    if(stageEl && stageEl.contains(e.target)){ hideNote(); e.stopPropagation(); e.preventDefault(); }
  }, true);
  document.addEventListener('keydown', function(e){
    if(e.key==='Escape' && firstNote && !firstNote.hidden){ hideNote(); }
  });
  closeBtn.addEventListener('click', function(e){ e.stopPropagation(); try{ stopPlayMode(); }catch(err){} });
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
