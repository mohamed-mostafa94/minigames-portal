(function(){
  var stage=document.getElementById('stage'); if(!stage) return;
  var frame=document.getElementById('gameFrame'), poster=document.getElementById('poster'),
      fsBtn=document.getElementById('fsBtn'), closeBtn=document.getElementById('closeBtn'),
      isTouch=window.matchMedia('(pointer: coarse)').matches, started=false;
  var exitLabel=closeBtn.textContent;
  function start(){
    if(!started){ frame.src=frame.dataset.src; started=true; }
    poster.hidden=true;
    if(isTouch){ document.body.classList.add('playing'); closeBtn.hidden=false; window.scrollTo(0,0); }
  }
  function stopPlayMode(){
    document.body.classList.remove('playing'); closeBtn.hidden=true;
    try { if(started && frame){ frame.src='about:blank'; } } catch(err){}
    started=false;
    if(poster){ poster.hidden=false; }
  }
  poster.addEventListener('click', start);
  closeBtn.addEventListener('click', function(e){ e.stopPropagation(); try{ stopPlayMode(); }catch(err){} });
  document.addEventListener('fullscreenchange', function(){
    if (closeBtn) closeBtn.textContent = document.fullscreenElement ? exitLabel : closeBtn.textContent;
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
