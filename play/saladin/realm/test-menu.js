/* Decorative icons only. The original button elements, labels and handlers remain in place. */
(()=>{
 if(!/^https:\/\/(appassets\.androidplatform\.net|(www\.)?boxgames\.online)$/.test(location.origin))return;
 const path={
  cont:'M12 21V13m-4 4 4-4 4 4M5 12V3l7 2 7-2v9M5 9h14',
  'mm-next-castle':'M3 20V9h4V4h3v5h4V4h3v5h4v11zM10 20v-5h4v5',
  'mm-new':'M3 20V8h4V4h3v4h4V4h3v4h4v12zM10 20v-4h4v4',
  'mm-online':'M4 6h6v5H4zM14 13h6v5h-6zM10 9h5v4M9 14v3h5',
  'mm-train':'M12 4a8 8 0 1 0 8 8m-3 0a5 5 0 1 1-5-5M12 12l7-7m-4 0h4v4',
  'mm-story':'M5 6c3-2 5-1 7 0 2-1 4-2 7 0v13c-3-2-5-1-7 0-2-1-4-2-7 0zM12 6v13',
  'mm-qb':'M4 4l14 14m-3 0 3-3m-1 2 3 3m0-16L6 18m0-3 3 3m-2-1-3 3',
  'mm-reserves':'M5 7l7-3 7 3v6c0 4-3 6-7 8-4-2-7-4-7-8zM9 12h6m-3-3v6',
  'mm-medals':'M8 4l4 5 4-5m-7 8a4 4 0 1 0 8 0 4 4 0 0 0-8 0zM11 16l-2 4 3-1 3 1-2-4',
  'mm-set':'M5 7h14M5 12h14M5 17h14M9 5v4m6 1v4m-5 1v4',
  'mm-intro':'M5 6h14v12H5zM10 9l5 3-5 3z'
 };
 for(const [id,d] of Object.entries(path)){
  const b=document.getElementById(id);if(!b)continue;
  const i=b.querySelector(':scope > i')||document.createElement('i');i.setAttribute('aria-hidden','true');
  i.innerHTML=`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
  if(!i.isConnected){for(const t of [...b.childNodes])if(t.nodeType===3)t.remove();b.prepend(i);}
 }
})();

/* Decor only. Load nothing invisible and pause as soon as the main menu leaves view. */
(()=>{
 const root=document.documentElement, menu=document.getElementById('start'), main=document.getElementById('mm');
 if(!/^https:\/\/(appassets\.androidplatform\.net|(www\.)?boxgames\.online)$/.test(location.origin)||!root.classList.contains('saladin-test-skin')||!menu||!main)return;
 const scene=document.createElement('div');scene.className='test-menu-edge-scene';scene.setAttribute('aria-hidden','true');menu.prepend(scene);
 const reduce=matchMedia('(prefers-reduced-motion:reduce)');let clip;
 const sync=()=>{
   const show=!reduce.matches&&menu.classList.contains('on')&&main.style.display!=='none'&&!document.hidden;
   if(!show){clip?.pause();return;}
   if(!clip){clip=document.createElement('video');clip.muted=true;clip.defaultMuted=true;clip.playsInline=true;clip.loop=true;clip.preload='metadata';clip.poster='img/menu/menu-background-poster.webp';clip.src='img/menu/menu-background-review.mp4';scene.append(clip);}
   if(clip.paused)clip.play().catch(()=>{});
 };
 const observe=new MutationObserver(sync);observe.observe(menu,{attributes:true,attributeFilter:['class']});observe.observe(main,{attributes:true,attributeFilter:['style']});reduce.addEventListener('change',sync);document.addEventListener('visibilitychange',sync);sync();
})();
