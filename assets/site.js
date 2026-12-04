(function(){
  var stage=document.getElementById('stage'); if(!stage) return;
  var frame=document.getElementById('gameFrame'), poster=document.getElementById('poster'),
      fsBtn=document.getElementById('fsBtn'), closeBtn=document.getElementById('closeBtn'),
      isTouch=window.matchMedia('(pointer: coarse)').matches, started=false;
  var fsLabel=fsBtn.textContent, exitLabel=closeBtn.textContent;
  if(!isTouch && document.fullscreenEnabled){ fsBtn.hidden=false; }
  function start(){
    if(!started){ frame.src=frame.dataset.src; started=true; }
    poster.hidden=true;
    if(isTouch){ document.body.classList.add('playing'); closeBtn.hidden=false; window.scrollTo(0,0); }
  }
  function stopPlayMode(){ document.body.classList.remove('playing'); closeBtn.hidden=true; }
  poster.addEventListener('click', start);
  closeBtn.addEventListener('click', function(e){ e.stopPropagation(); stopPlayMode(); });
  fsBtn.addEventListener('click', function(){
    if(document.fullscreenElement){ document.exitFullscreen(); } else { stage.requestFullscreen(); }
  });
  document.addEventListener('fullscreenchange', function(){
    fsBtn.textContent = document.fullscreenElement ? exitLabel : fsLabel;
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
    var msg = {ar:'النسخة العربية متاحة — اضغط هنا', fr:'Version française disponible — cliquez ici', en:'English version available — tap here'}[nav];
    var d = document.createElement('a');
    d.href = target; d.id = 'langhint'; d.textContent = msg;
    d.style.cssText = 'position:fixed;bottom:calc(12px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);z-index:90;background:#241d4d;color:#fff;padding:10px 18px;border-radius:999px;font-size:14px;font-weight:700;text-decoration:none;border:1px solid rgba(255,255,255,.25);box-shadow:0 8px 30px rgba(0,0,0,.5)';
    document.body.appendChild(d);
    setTimeout(function(){ if (d.parentNode) d.parentNode.removeChild(d); }, 15000);
  } catch(e) {}
})();
