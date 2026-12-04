(function(){
  var stage=document.getElementById('stage'); if(!stage) return;
  var frame=document.getElementById('gameFrame'), poster=document.getElementById('poster'),
      fsBtn=document.getElementById('fsBtn'), closeBtn=document.getElementById('closeBtn'),
      isTouch=window.matchMedia('(pointer: coarse)').matches, started=false;
  var exitLabel=closeBtn.textContent;
  function start(){
    if(!started){ frame.src=frame.dataset.src; started=true; }
    poster.hidden=true;
    if(isTouch){ document.body.classList.add('playing'); closeBtn.hidden=false; window.scrollTo(0,0); setTimeout(overlayLayout,0); }
    else { closeBtn.hidden=false; }
  }
  function goImmersive(){
    try {
      var cs0=getComputedStyle(stage), g0=parseFloat(cs0.getPropertyValue('--garr'))||1.3333;
      if(window.__gar>0) g0=window.__gar;
      var req=stage.requestFullscreen||stage.webkitRequestFullscreen; if(!req) return;
      var pr=req.call(stage); setTimeout(function(){ try{ frame.contentWindow.postMessage({bg:'fs', on:!!document.fullscreenElement}, '*'); }catch(e){} }, 800);
      var lock=function(){ try { if(g0>1 && screen.orientation && screen.orientation.lock){ screen.orientation.lock('landscape').catch(function(){}); } } catch(e){} setTimeout(overlayLayout,300); };
      if(pr && pr.then){ pr.then(lock).catch(function(){}); } else lock();
    } catch(e){}
  }
  function leaveImmersive(){
    try { if(screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch(e){}
    try { if(document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); } catch(e){}
  }
  function stopPlayMode(){
    leaveImmersive();
    document.body.classList.remove('playing'); closeBtn.hidden=true; clearOverlay();
    try { if(started && frame){
      try { frame.contentWindow.postMessage({bg:'close'}, '*'); } catch(err2){}
      setTimeout(function(){ try { frame.src='about:blank'; } catch(err3){} }, 30);
    } } catch(err){}
    started=false;
    if(poster){ poster.hidden=false; }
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
    if((selfHosted && turned) || turnedEmbed){
      // a portrait-shaped canvas on a sideways phone: turn the frame so it fills the screen
      var top0=(cs.position==='fixed')?0:Math.max(0,stage.getBoundingClientRect().top);
      var availW=(cs.position==='fixed')?window.innerWidth:Math.max(200,stage.clientWidth-2), availH=window.innerHeight-top0-bh-fh-8;
      var visA=selfHosted?(1/garr):(1/arE);                       // shape on screen after the turn
      var visH=Math.max(160,availH), visW=visH*visA;
      if(visW>availW){ visW=availW; visH=visW/visA; }
      fr.style.aspectRatio='auto'; fr.style.flex='0 0 auto';
      fr.style.width=Math.round(visW)+'px'; fr.style.height=Math.round(visH)+'px';
      if(ifr){
        ifr.style.position='absolute'; ifr.style.left='50%'; ifr.style.top='50%'; ifr.style.right='auto'; ifr.style.bottom='auto';
        ifr.style.width=Math.round(visH)+'px'; ifr.style.height=Math.round(visW)+'px';
        ifr.style.transform='translate(-50%,-50%) rotate(-90deg)';
      }
      document.body.classList.add('rot-play');
      return;
    }
    fr.style.aspectRatio=''; fr.style.flex='';
    document.body.classList.remove('rot-play');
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
  var cueBtn=document.getElementById('cueBtn');
  if(cueBtn) cueBtn.addEventListener('click', function(e){ e.stopPropagation(); goImmersive(); });
  poster.addEventListener('click', start);
  closeBtn.addEventListener('click', function(e){ e.stopPropagation(); try{ stopPlayMode(); }catch(err){} });
  document.addEventListener('fullscreenchange', function(){
    if (closeBtn) closeBtn.textContent = document.fullscreenElement ? exitLabel : closeBtn.textContent;
    try { frame.contentWindow.postMessage({bg:'fs', on:!!document.fullscreenElement}, '*'); } catch(e){}
  });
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
  var b=document.getElementById('fsBtn2'); if(!b) return;
  var box=document.getElementById('stage');
  b.addEventListener('click', function(){
    try{
      if(document.fullscreenElement){ document.exitFullscreen(); return; }
      var el=box||document.documentElement;
      if(el.requestFullscreen) el.requestFullscreen();
    }catch(e){}
  });
  document.addEventListener('fullscreenchange', function(){
    if(document.fullscreenElement){ b.setAttribute('data-on','1'); } else { b.removeAttribute('data-on'); }
  });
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
