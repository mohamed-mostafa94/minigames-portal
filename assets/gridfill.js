/* 19 Dec 2026 (Main, item 8, decision ب): the card grid is filled by the page itself, so the build
   cannot know the final count - /ar/ holds 524 cards in the HTML and the same 524 once the page is
   done. v2 (19 Dec 22:24): counting cards was the wrong test. /ar/ has 524 cards - an even number -
   so v1 skipped it, yet the last row still held ONE card (measured: last row count = 1, last card
   174px at x=192 in RTL). What matters is the row, not the total: if the last card sits alone on its
   line, one more tile of the same size joins it and links to the full listing. */
(function(){
  function fill(){
    var grids=document.querySelectorAll('.b2-g');
    for(var i=0;i<grids.length;i++){
      var g=grids[i];
      if(g.querySelector(':scope > .b2-c-more')) continue;
      var cards=g.querySelectorAll(':scope > .b2-c');
      if(cards.length<2) continue;
      var gw=g.getBoundingClientRect().width;
      var last=cards[cards.length-1].getBoundingClientRect();
      var prev=cards[cards.length-2].getBoundingClientRect();
      if(last.width>gw*0.6) continue;              /* a card that spans the row needs nothing */
      if(Math.abs(last.top-prev.top)<4) continue;  /* the last row already has two cards */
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
