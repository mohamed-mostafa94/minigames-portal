// Private diagnostic: snapshots only read-only map attributes into a disposable diagram.
const tone={free:'#629a65',water:'#437caa',building:'#a67669',keep:'#ffdda0',wall:'#f0e3cb',tree:'#1d572f',clay:'#cf9a53',iron:'#8277a8',road:'#cab58f',far:'#424753',blocked:'#aa627e'};
export function readPerimeterGrid({W,S,byId,roads,check}){
 const keep=S.sides[0]?.keep;if(!keep?.alive)return null;
 const [ci,cj]=W.cellOf(keep.x,keep.z), near=S.buildings.filter(b=>b.side===0&&b.alive&&Math.max(Math.abs(b.x-keep.x),Math.abs(b.z-keep.z))<=50);
 let i0=ci-21,j0=cj-21,i1=ci+21,j1=cj+21;
 for(const b of near){i0=Math.min(i0,b.i0-8);j0=Math.min(j0,b.j0-8);i1=Math.max(i1,b.i0+b.def.w+7);j1=Math.max(j1,b.j0+b.def.d+7);}
 i0=Math.max(0,i0);j0=Math.max(0,j0);i1=Math.min(W.N-1,i1);j1=Math.min(W.N-1,j1);
 const paths=new Set(roads||[]), rows=[];
 for(let j=j0;j<=j1;j++){
  const row=[];rows.push(row);
  for(let i=i0;i<=i1;i++){
   const k=W.idx(i,j),f=W.flags[k],ob=W.occ[k]>=0?byId.get(W.occ[k]):null;
   const why=check('wall',i,j),gate=check('gate',i,j);
   const kind=f&(W.F_WATER|W.F_FORD)?'water':ob?.alive?(ob===keep?'keep':ob.side===0&&['wall','gate'].includes(ob.kind)?'wall':'building'):(f&W.F_TREE)&&W.trees[W.treeAt[k]]?.alive?'tree':f&W.F_CLAY?'clay':f&W.F_IRON?'iron':paths.has(k)?'road':why==='pFar'||why==='pOut'?'far':why?'blocked':'free';
   row.push({kind,why,gate});
  }
 }
 return {i0,j0,w:i1-i0+1,h:j1-j0+1,rows};
}
export function showPerimeterGrid(grid,ar,translate){
 if(!grid)return;
 const wrap=document.getElementById('perimeter-scan-dialog');if(!wrap||wrap.open)return;
 const cv=wrap.querySelector('canvas'),stat=wrap.querySelector('output'),keys=wrap.querySelector('.map-key'), close=wrap.querySelector('#perimeter-bottom-close'),top=wrap.querySelector('#perimeter-top-x');
 const title=ar?'فحص السور حوالين قلعتك':'Castle perimeter check';wrap.dir=ar?'rtl':'ltr';wrap.querySelector('h2').textContent=title;
 wrap.querySelector('.map-note').textContent=ar?'عرض فقط. الأخضر ينفع للسور هندسيًا؛ سيب طرق المشاة والموارد فاضية. دوس على مربع لفحصه.':'View only. Green fits a wall geometrically. Keep paths and resources clear. Tap a tile to check it.';
 stat.textContent=ar?'اللون العاجي هو السور والبوابات الموجودة. المربع الذهبي هو القلعة.':'Ivory: existing wall or gate. Gold: keep.';
 close.textContent=ar?'قفل':'Close';close.onclick=top.onclick=()=>wrap.close();
 const labels=ar?['أرض مناسبة','مياه','مباني','القلعة','سور موجود','شجر','طين','حديد','طريق','خارج المدى','مانع تاني']:['Clear ground','Water','Buildings','Keep','Existing wall','Trees','Clay','Iron','Path','Out of reach','Other block'];
 keys.replaceChildren(...Object.entries(tone).map(([kind,color],n)=>{const e=document.createElement('span'),sw=document.createElement('i');sw.style.backgroundColor=color;e.append(sw,labels[n]);return e;}));
 cv.width=grid.w*12;cv.height=grid.h*12;cv.style.width=`min(84vw, ${56*grid.w/grid.h}dvh, ${cv.width}px)`;cv.setAttribute('aria-label',title);
 const cx=cv.getContext('2d');if(!cx)return;
 const draw=(a=-1,b=-1)=>{for(const [j,row] of grid.rows.entries())for(const [i,p] of row.entries()){cx.fillStyle=tone[p.kind];cx.fillRect(i*12,j*12,12,12);cx.fillStyle='#171f2055';cx.fillRect(i*12,j*12,1,12);cx.fillRect(i*12,j*12,12,1);}
 if(a>=0){cx.strokeStyle='#fff';cx.lineWidth=2;cx.strokeRect(a*12+1,b*12+1,10,10);}};
 draw();
 cv.onclick=e=>{const r=cv.getBoundingClientRect(),i=Math.floor((e.clientX-r.left)*grid.w/r.width),j=Math.floor((e.clientY-r.top)*grid.h/r.height),p=grid.rows[j]?.[i];if(!p)return;draw(i,j);const protect=['road','clay','iron'].includes(p.kind)?(ar?' | سيب الطريق أو المورد فاضي.':' | Keep this path or resource clear.'):'';stat.textContent=`${grid.i0+i},${grid.j0+j} | ${ar?'سور':'Wall'}: ${p.why?translate(p.why):ar?'ينفع':'fits'} | ${ar?'بوابة ٢×٢':'2×2 gate'}: ${p.gate?translate(p.gate):ar?'تنفع هندسيًا':'fits geometrically'}${protect}`;};
 wrap.addEventListener('close',()=>{cv.onclick=null;cv.width=0;cv.height=0;stat.textContent='';},{once:true});
 wrap.showModal();
}
