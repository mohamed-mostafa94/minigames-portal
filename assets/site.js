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
  function stopPlayMode(){ document.body.classList.remove('playing'); closeBtn.hidden=true; }
  poster.addEventListener('click', start);
  closeBtn.addEventListener('click', function(e){ e.stopPropagation(); stopPlayMode(); });
  document.addEventListener('fullscreenchange', function(){
    if (closeBtn) closeBtn.textContent = document.fullscreenElement ? exitLabel : closeBtn.textContent;
  });
})();

// Language hint: if the browser language has a better-matching version of this page, offer it once.
(function(){
  try {
    var pageLang = document.body.getAttribute('data-lang');
    var nav = (navigator.language || '').slice(0,2).toLowerCase();
    if (!nav || nav === pageLang || ['ar','fr','en'].indexOf(nav) < 0) return;
    var target = document.body.getAttribute('data-' + nav);
    if (!target) return;
    var chosen = null;
    try { chosen = localStorage.getItem('bg_lang'); } catch(e) {}
    if (chosen) return;
    if (nav === 'ar') { location.replace(target); return; }
    var msg = {ar:'النسخة العربية متاحة — اضغط هنا', fr:'Version française disponible — cliquez ici', en:'English version available — tap here'}[nav];
    var d = document.createElement('a');
    d.href = target; d.id = 'langhint'; d.textContent = msg;
    d.style.cssText = 'display:block;text-align:center;background:#241d4d;color:#fff;padding:9px 14px;font-size:14px;font-weight:700;text-decoration:none;border-bottom:1px solid rgba(255,255,255,.18)';
    var wrap = document.querySelector('.wrap');
    if (wrap && wrap.firstChild) { wrap.insertBefore(d, wrap.firstChild); } else { document.body.insertBefore(d, document.body.firstChild); }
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
