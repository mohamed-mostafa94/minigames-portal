// Read-only engine-facing preview. No confirmation, wallet, movement, placement or save writer.
import {plan,editable,sealedInterior} from './draft.js';
import {auditGroundedDraft} from './grounded-audit.js';
export const FULL_TOWER_COUNTS=Object.freeze({mangtower:2,volleytower:1,tower:1});
export const fullTowerMix=t=>Array.isArray(t)&&t.length===4&&Object.entries(FULL_TOWER_COUNTS).every(([k,n])=>t.filter(x=>x.kind===k).length===n);
const towerKinds=new Set(['tower','mangtower','volleytower']);
const offsets=[[0,0],[1,0],[0,1],[1,1]], tag=p=>p.join(','), add=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s];
const compare=(a,b)=>b.usable-a.usable||(a.cost.bricks??0)-(b.cost.bricks??0)||a.ops.length-b.ops.length;
const boundKey=b=>`${b.left}:${b.right}:${b.top}:${b.bottom}`;
const rawArea=b=>(b.right-b.left-1)*(b.bottom-b.top-1);
export function enginePreview({W,defs,structures,root,entrances,missingDoors,check,pass,read,roadCells,units,existingTowers=[],protectedPlots=[],referenceBounds=null,full=false}){
 const plots=protectedPlots.flatMap(b=>b.cells),extent=[...structures.flatMap(b=>b.cells),...plots], all=[...extent,...entrances,root];
 const min=[Math.min(...all.map(x=>x[0])),Math.min(...all.map(x=>x[1]))],max=[Math.max(...all.map(x=>x[0])),Math.max(...all.map(x=>x[1]))];
 const domain={left:Math.max(1,min[0]-25),right:Math.min(W.N-2,max[0]+25),top:Math.max(1,min[1]-25),bottom:Math.min(W.N-2,max[1]+25)};
 const plotKeys=new Set(plots.map(tag));
 const roads=new Set(roadCells), atMemo=new Map(),placeMemo=new Map(),memo=new Map();
 const footprint=([i,j])=>offsets.map(([a,b])=>[i+a,j+b]);
 const inGrid=p=>W.inGrid(...p)&&p[0]>domain.left&&p[0]<domain.right&&p[1]>domain.top&&p[1]<domain.bottom;
 const nameAt=p=>{
  const id=tag(p);if(atMemo.has(id))return atMemo.get(id);
  let result='blocked';if(inGrid(p)){
   const k=W.idx(...p),b=read(k),flag=W.flags[k];
   if(b)result=b.side===0&&b.rise>=1&&(b.kind==='wall'||b.kind==='gate'||towerKinds.has(b.kind))?b.kind:'building';
   else if(flag&(W.F_WATER|W.F_FORD))result='water';else if(flag&W.F_TREE)result='tree';else if(flag&(W.F_CLAY|W.F_IRON))result='resource';
   else if(roads.has(k))result='road';else if(!check('wall',...p))result='clear';
  }
  atMemo.set(id,result);return result;
 };
 const canPlace=(kind,p)=>{
  const k=kind+tag(p);if(placeMemo.has(k))return placeMemo.get(k);
  const d=defs[kind];let lo=Infinity,hi=-Infinity;
  const clear=Array.from({length:d.w*d.d},(_,v)=>add(p,[v%d.w,(v/d.w)|0])).every(q=>{
   const tile=nameAt(q);if(tile!=='clear'&&(kind!=='gate'||tile!=='road'))return false;
   const h=W.groundHeight(...W.cellCenter(...q));lo=Math.min(lo,h);hi=Math.max(hi,h);return true;
  });
  const valid=clear&&hi-lo<=.45&&!check(kind,...p);placeMemo.set(k,valid);return valid;
 };
 const world={W,defs,read,check,pass,roadCells,entrances,units,root,transientUnits:full};
 const sides=b=>[
  [[b.left,b.top],[1,0],[0,1],b.right-b.left],[[b.right,b.top],[0,1],[-1,0],b.bottom-b.top],
  [[b.right,b.bottom],[-1,0],[0,-1],b.right-b.left],[[b.left,b.bottom],[0,-1],[1,0],b.bottom-b.top]
 ];
 function positions(b){
  const candidates=[];
  for(const [side,[s,along,inward,len]] of sides(b).entries())for(let k=2;k+3<len;k++){
   const a=add(s,along,k),c=add(a,along), ai=add(a,inward),ci=add(c,inward), base=[Math.min(a[0],c[0],ai[0],ci[0]),Math.min(a[1],c[1],ai[1],ci[1])];
   const near=add(a,inward,2),far=add(a,inward,-1),axis=along[0]?'north-south':'east-west';
   const bld=read(W.idx(...a)),existing=bld?.kind==='gate'&&bld.side===0&&bld.rise>=1&&bld.chainGateAxis===(along[0]?1:2)&&bld.gateMode!=='shut'&&footprint(base).every(p=>read(W.idx(...p))===bld);
   if(!existing&&!canPlace('gate',base))continue;
   if(![near,far].every(p=>inGrid(p)&&pass(W.idx(...p))>=0&&['clear','road'].includes(nameAt(p))))continue;
   const crossing=[a,c].map(tag),marked=footprint(base).filter(p=>nameAt(p)==='road').length;
   const dist=Math.hypot(root[0]-near[0],root[1]-near[1]);
   candidates.push({side,boundary:crossing,near,far,axis,existing,base,score:-(existing?80:0)-marked*16+dist});
  }
  return candidates.sort((a,b)=>a.score-b.score);
 }
 // Plan two safe gates together, so neither can be cut off by the other or by a tower.
 function fullLayout(b,dock,mandatory,existing){
  const occupied=new Set(units.map(tag)), protectedSet=new Set(all.map(tag));
  const no={ok:false,reason:'no-full-perimeter',bounds:b};
  const required=new Set(mandatory),covers=(a,c)=>mandatory.every(k=>a.boundary.includes(k)||c.boundary.includes(k));
  const short=sides(b).flatMap((unused,i)=>dock.filter(g=>g.side===i).slice(0,7));
  for(const g of dock)if(g.existing||g.boundary.some(k=>required.has(k))){if(!short.includes(g))short.push(g);}
  const pairs=[];
  for(const [n,a] of short.entries())for(const c of short.slice(n+1)){
   if(!covers(a,c)||a.boundary.some(k=>c.boundary.includes(k)))continue;
   pairs.push({a,c,n:a.score+c.score+(a.side===c.side?30:0)-(Math.abs(a.side-c.side)===2?4:0)});
  }
  pairs.sort((a,c)=>a.n-c.n);
  for(const {a,c} of pairs.slice(0,5)){
   const marked=new Set([...a.boundary,...c.boundary]);
   const at=p=>marked.has(tag(p))&&nameAt(p)!=='gate'?'road':nameAt(p);
   const cfg={size:W.N,domain,keep:root,protectedSites:all,roadLinks:[a,c],at,canPlace,v:0,fullJog:true};
   if(existing.some(t=>!FULL_TOWER_COUNTS[t.kind])||Object.entries(FULL_TOWER_COUNTS).some(([k,n])=>existing.filter(t=>t.kind===k).length>n))return no;
   const row=plan({...cfg,requestedTowers:existing},b);
   if(!row.ok||row.gates.length!==2||row.gates.some(g=>[...g.cells,g.link.near,g.link.far].some(p=>plotKeys.has(tag(p)))))continue;
   const edge=new Set(row.ops.filter(o=>o.kind==='wall').map(o=>tag(o.base)));
   const reserved=new Set([...row.gates.flatMap(g=>[...g.cells,g.link.near,g.link.far]),...row.towers.flatMap(t=>t.cells)].map(tag));
   const spots=[];
   for(const [side,[p,v,normal,len]] of sides(b).entries())for(const kind of Object.keys(FULL_TOWER_COUNTS)){
    const d=defs[kind],wide=d.w,deep=d.d;
    for(let k=2;k+wide+1<len;k++){
     const rim=Array.from({length:wide},(_,n)=>add(p,v,k+n));
     if(!rim.every(q=>edge.has(tag(q))))continue;
     const area=rim.flatMap(q=>Array.from({length:deep},(_,n)=>add(q,normal,n))),keys=area.map(tag);
     if(keys.some(k=>reserved.has(k)||occupied.has(k)||protectedSet.has(k))||!area.every(q=>nameAt(q)==='clear'))continue;
     const base=[Math.min(...area.map(q=>q[0])),Math.min(...area.map(q=>q[1]))];
     if(canPlace(kind,base))spots.push({side,base,keys,kind,rank:Math.abs(k+(wide-1)/2-len/2)/len});
    }
   }
   for(const t of row.towers)for(const [side,[p,v,,len]] of sides(b).entries()){
    const k=t.cells.find(q=>Array.from({length:len},(_,i)=>tag(add(p,v,i))).includes(tag(q)));if(k){t.side=side;break;}
   }
   spots.sort((a,c)=>a.rank-c.rank||a.base[1]-c.base[1]||a.base[0]-c.base[0]);
   const todo=Object.entries(FULL_TOWER_COUNTS).flatMap(([k,n])=>Array(n-row.towers.filter(t=>t.kind===k).length).fill(k));
   let answer=null, tries=0;
   function pick(i,list,used,bySide,spread){
    if(answer||tries>=6)return;
    if(i===todo.length){
     tries++;
     const planOut=plan({...cfg,requestedTowers:[...existing,...list]},b);
     if(!planOut.ok||planOut.gates.length!==2||!fullTowerMix(planOut.towers))return;
     const inside=sealedInterior(planOut.edge,W.N), built=new Set([...planOut.gates,...planOut.towers].flatMap(x=>x.cells).map(tag));
     if(!inside||plots.some(p=>!inside.has(W.idx(...p))||built.has(tag(p))))return;
     const audit=auditGroundedDraft(world,{...planOut,protectedPlots});
     if(audit.ok)answer={...planOut,checks:audit,cost:cost(planOut),candidateGates:dock.length,protectedPlots};
     return;
    }
    const kind=todo[i];
    for(const s of spots.filter(s=>s.kind===kind&&(!spread||!bySide.has(s.side))&&!s.keys.some(k=>used.has(k))).slice(0,14)){
     pick(i+1,[...list,{kind,base:s.base}],new Set([...used,...s.keys]),new Set([...bySide,s.side]),spread);
     if(answer||tries>=6)break;
    }
   }
   const bySide=new Set(row.towers.map(t=>t.side));
   pick(0,[],reserved,bySide,true);
   if(!answer){tries=0;pick(0,[],reserved,bySide,false);}
   if(answer)return answer;
  }
  return no;
 }
 const cost=row=>row.ops.reduce((r,x)=>{for(const [k,n] of Object.entries(defs[x.kind].cost))r[k]=(r[k]??0)+n;return r;},{});
 const reasons={};
 function replan(b,tower=''){
  const key=boundKey(b)+':'+tower;if(memo.has(key))return memo.get(key);
  const finish=p=>{memo.set(key,p);if(!p.ok)reasons[p.reason]=(reasons[p.reason]??0)+1;return p;};
  if(missingDoors.length)return finish({ok:false,reason:'entrances-not-verified',bounds:b});
  if(![...extent,...entrances].every(([i,j])=>i>b.left&&i<b.right&&j>b.top&&j<b.bottom))return finish({ok:false,reason:'would-exclude-castle-site',bounds:b});
  if(!inGrid([b.left-2,b.top-2])||!inGrid([b.right+2,b.bottom+2]))return finish({ok:false,reason:'out-of-preview',bounds:b});
  let last='no-confirmed-gate';
  const dock=positions(b);
  const mandatory=[];
  for(const [s,d,,len] of sides(b))for(let n=0;n<len;n++){
   const p=add(s,d,n);if(['road','gate'].includes(nameAt(p)))mandatory.push(tag(p));
  }
  const existing=existingTowers.filter(bld=>bld.cells.every(p=>atTower(p,bld)&&p[0]>=b.left&&p[0]<=b.right&&p[1]>=b.top&&p[1]<=b.bottom)&&sides(b).some(([s,d,,len])=>{
   const edge=new Set(Array.from({length:len},(_,n)=>tag(add(s,d,n))));
   return bld.cells.filter(p=>edge.has(tag(p))).length===defs[bld.kind].w;
  })).map(bld=>({kind:bld.kind,base:[bld.i0,bld.j0]}));
  function atTower(p,bld){return nameAt(p)===bld.kind&&read(W.idx(...p))===bld;}
  if(full)return finish(fullLayout(b,dock,mandatory,existing));
  const successes=[];
  for(const entry of dock.filter(g=>mandatory.every(tag=>g.boundary.includes(tag))).slice(0,8)){
   const at=p=>entry.boundary.includes(tag(p))&&!entry.existing?'road':nameAt(p);
   const cfg={size:W.N,domain,keep:root,protectedSites:all,roadLinks:[entry],at,canPlace,v:0};
   let row=plan({...cfg,requestedTowers:existing},b);
   if(!row.ok&&existing.length)row=plan(cfg,b);
   if(!row.ok){last=row.reason;continue;}
   if(tower){
    if(!towerKinds.has(tower))return finish({ok:false,reason:'tower-choice',bounds:b});
    const d=defs[tower],edge=new Set(row.ops.filter(o=>o.kind==='wall').map(o=>tag(o.base))), spots=[];
    for(const [s,v,inward,len] of sides(b))for(let k=2;k+d.w+1<len;k++){
     const rim=Array.from({length:d.w},(_,n)=>add(s,v,k+n));if(!rim.every(p=>edge.has(tag(p))))continue;
     const far=rim.map(p=>add(p,inward,d.d-1)), corners=[...rim,...far],base=[Math.min(...corners.map(p=>p[0])),Math.min(...corners.map(p=>p[1]))];
     if(!canPlace(tower,base))continue;
     spots.push({kind:tower,base,dist:Math.hypot(base[0]-entry.base[0],base[1]-entry.base[1])});
    }
    let found=null;
    for(const spot of spots.sort((a,b)=>a.dist-b.dist).slice(0,28)){
     const r=plan({...cfg,requestedTowers:[...row.towers,spot]},b);
     if(r.ok&&auditGroundedDraft(world,r).ok){found=r;break;}
    }
    if(!found){last='no-safe-tower';continue;}row=found;
   }
   // The actual placement and infantry pass rules get the last word.
   const audit=auditGroundedDraft(world,row);
   if(!audit.ok){last=audit.reason;continue;}
   successes.push({...row,checks:audit,cost:cost(row),candidateGates:dock.length});break;
  }
  return finish(successes[0]||{ok:false,reason:mandatory.length&&!dock.some(g=>mandatory.every(k=>g.boundary.includes(k)))?'protected-road-without-gate':last,bounds:b});
 }
 const choices=[];
 const boundsFor=(l,r,t,d)=>({left:min[0]-l,right:max[0]+r,top:min[1]-t,bottom:max[1]+d});
 const fits=b=>min[0]>b.left&&max[0]<b.right&&min[1]>b.top&&max[1]<b.bottom&&inGrid([b.left-2,b.top-2])&&inGrid([b.right+2,b.bottom+2])&&sides(b).every(([a,d,,n])=>nameAt(a)!=='blocked'&&nameAt(add(a,d,Math.floor(n/2)))!=='blocked');
 for(let l=2;l<=20;l+=3)for(let r=2;r<=20;r+=3)for(let t=2;t<=20;t+=3)for(let d=2;d<=20;d+=3){
  if(Math.abs(l-r)>15||Math.abs(t-d)>15)continue;
  const b=boundsFor(l,r,t,d);if(fits(b))choices.push(b);
 }
 // Dry but unbuildable ground is as relevant as water to a continuous stone wall.
 const score=b=>sides(b).reduce((n,[s,d,,len])=>{
  let run=0, penalty=0;
  for(let i=0;i<len;i++){
   const p=add(s,d,i),tile=nameAt(p);
   if(['clear','wall','road','gate'].includes(tile))run=0;
   else{run++;penalty+=1+Math.min(9,run)*.45+(i===0?100:0);}
  }
  return n+penalty;
 },0);
 for(const b of choices)b.bad=score(b);
 const large=choices.slice().sort((a,b)=>a.bad-b.bad||rawArea(b)-rawArea(a));
 const compact=choices.slice().sort((a,b)=>a.bad-b.bad||rawArea(a)-rawArea(b));
 const clean=b=>({left:b.left,right:b.right,top:b.top,bottom:b.bottom});
 const ordered=[];
 if(full){
  const seen=new Set(), add=b=>{if(b&&!seen.has(boundKey(b))){seen.add(boundKey(b));ordered.push(b);}};
  // Visit both the spacious and the compact variants; consecutive large variants often
  // share the same impossible edge. Move searches to different boundary families early.
  if(referenceBounds){
   add(referenceBounds);
   const reference=[];
   for(const dl of [0,1,-1,2,-2])for(const dr of [0,1,-1,2,-2,3,4,5,6,7,8,9])for(const dt of [0,1,-1,2,-2])for(const db of [0,1,-1,2,-2]){
    const b={left:referenceBounds.left+dl,right:referenceBounds.right+dr,top:referenceBounds.top+dt,bottom:referenceBounds.bottom+db};
    if(fits(b)){b.bad=score(b);reference.push(b);}
   }
   const target=reference.sort((a,b)=>a.bad-b.bad||rawArea(b)-rawArea(a));
   for(let n=0;n<Math.min(22,target.length);n++)add(target[n]);
  }
  for(let n=0;n<Math.max(large.length,compact.length)&&ordered.length<104;n++){add(large[n]);add(compact[n]);}
 }else ordered.push(...large);
 const ok=[];let limit=0;
 for(const b of ordered){if(limit>=(full?104:600)||full&&ok.length>=5)break;const best=ok.length&&!full?ok[0].usable:0;if(rawArea(b)<best)continue;limit++;
  const p=replan(clean(b));if(p.ok){ok.push(p);ok.sort(compare);}
 }
 let initial=ok[0];
 // Move one edge at a time to remove the coarse grid's three-tile jumps; never accept an unverified improvement.
 if(initial&&!full){for(let n=0;n<7;n++){
  const opts=['left','right','top','bottom'].map(d=>replan(editable(initial.bounds,d,1))).filter(x=>x.ok).sort(compare);
  if(!opts.length||compare(initial,opts[0])<=0)break;initial=opts[0];
 }}
 const base=initial?.bounds??{left:min[0]-8,right:max[0]+8,top:min[1]-8,bottom:max[1]+8};
 const viewport={left:Math.max(domain.left,base.left-6),right:Math.min(domain.right,base.right+6),top:Math.max(domain.top,base.top-6),bottom:Math.min(domain.bottom,base.bottom+6)};
 return {full,initial:initial??replan(base),replan,nameAt,viewport,choices:choices.length,probed:limit,reasons,missingDoors,roads:roads.size,structures:structures.length};
}
