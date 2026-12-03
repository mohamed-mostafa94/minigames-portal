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
