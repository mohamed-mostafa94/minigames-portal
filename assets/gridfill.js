/* 19 Dec 2026 (Main, item 8, decision ب): the card grid is filled by the page itself, so the build
   cannot know the final count - /ar/ holds 524 cards in the HTML and 527 once the page is done.
   After the cards are in, an odd grid gets one more tile of the same size that links to the full
   listing, so the last row is level and no game is hidden or stretched. */
(function(){
  function fill(){
    var grids=document.querySelectorAll('.b2-g');
    for(var i=0;i<grids.length;i++){
      var g=grids[i];
      if(g.querySelector(':scope > .b2-c-more')) continue;
      var n=g.querySelectorAll(':scope > .b2-c').length;
      if(n%2===0) continue;
      var l=(document.body&&document.body.getAttribute('data-lang'))||'en';
      var href=l==='ar'?'/ar/games/':(l==='fr'?'/fr/games/':'/games/');
      var txt=l==='ar'?'كل الألعاب':(l==='fr'?'Tous les jeux':'See all games');
      var a=document.createElement('a');
      a.className='b2-c b2-c-more';
      a.href=href;
      a.innerHTML='<span class="b2-art b2-art-more"><span class="b2-more-t"></span></span>';
      a.querySelector('.b2-more-t').textContent=txt;
      g.appendChild(a);
    }
  }
  if(document.readyState!=='loading'){setTimeout(fill,400);}
  else{document.addEventListener('DOMContentLoaded',function(){setTimeout(fill,400);});}
})();
