// Read-only adapter for a draft. It never places, levels, reserves or saves cells.
// A successful result proves connectivity against the supplied exact occupancy/path snapshot, not against a future save.
const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
const dry=(W,idx)=>!(W.flags[idx]&(W.F_WATER|W.F_FORD|W.F_EDGE|W.F_CLAY|W.F_IRON));
const tileKey=(W,p)=>Array.isArray(p)&&p.length===2&&p.every(Number.isInteger)&&W.inGrid(...p)?W.idx(...p):-1;
const coords=(W,k)=>[k%W.N,(k/W.N)|0];
const kinds=new Set(['wall','gate','tower','mangtower','volleytower']);
const shape=(def,[i,j])=>Array.from({length:def.w*def.d},(_,n)=>[i+n%def.w,j+((n/def.w)|0)]);
const has=(a,b)=>a.length===b.length&&new Set(a).size===a.length&&b.every(v=>a.includes(v));
function reach(W,at,pass){
 const queue=[],seen=new Uint8Array(W.N*W.N);if(at<0||!pass(at))return seen;
 queue.push(at);seen[at]=1;
 for(let h=0;h<queue.length;h++){
  const [i,j]=coords(W,queue[h]);
  for(const [di,dj] of dirs){const p=[i+di,j+dj],k=tileKey(W,p);if(k>=0&&!seen[k]&&pass(k)){seen[k]=1;queue.push(k);}}
 }
 return seen;
}
export function auditGroundedDraft({W,defs,read,check,pass,roadCells,entrances,units=[],root,transientUnits=false},draft){
 const fail=(reason,detail)=>({ok:false,reason,detail});
 if(!draft?.ok||!Array.isArray(draft.ops)||!Array.isArray(draft.gates)||!draft.gates.length||!Array.isArray(roadCells)||!Array.isArray(entrances)||!entrances.length)return fail('missing-grounding');
 const road=new Set(roadCells);
 if([...road].some(k=>!Number.isInteger(k)||k<0||k>=W.N*W.N))return fail('invalid-road-cell');
 const toKey=p=>tileKey(W,p),base=root&&toKey(root),block=new Set(),green=new Set(),gateByFoot=new Map(),newGates=new Map(),protectedRoads=new Set();
 for(const g of draft.gates){
  if(toKey(g.base)<0||!defs.gate||!['north-south','east-west'].includes(g.link?.axis))return fail('unknown-gate-orientation',g.base);
  const k=toKey(g.base),foot=shape(defs.gate,g.base).map(toKey);
  if(!has(g.cells.map(toKey),foot)||foot.includes(-1)||gateByFoot.has(k))return fail('gate-footprint',g.base);
  const n=toKey(g.link.near),f=toKey(g.link.far);
  if(n<0||f<0||foot.includes(n)||foot.includes(f))return fail('missing-gate-approaches',g.base);
  const crossZ=g.link.axis==='north-south',dim=crossZ?1:0,other=1-dim,step=g.link.near[dim]<g.link.far[dim]?1:-1;
  const lo=g.base[dim],hi=lo+(crossZ?defs.gate.d:defs.gate.w)-1,width=crossZ?defs.gate.w:defs.gate.d;
  if(g.link.near[dim] !== (step===1?lo-1:hi+1)||g.link.far[dim] !== (step===1?hi+1:lo-1)||
    [g.link.near,g.link.far].some(p=>p[other]<g.base[other]||p[other]>=g.base[other]+width))return fail('approach-does-not-match-axis',g.base);
  const requiredAxis=crossZ?1:2;
  if(g.kept){const b=read(k);if(!b||b.kind!=='gate'||b.side!==0||b.rise<1||b.gateMode==='shut'||b.chainGateAxis!==requiredAxis||foot.some(p=>read(p)!==b))return fail('existing-gate-not-verified',g.base);}
  else newGates.set(k,g);
  for(const c of foot){if(green.has(c))return fail('gate-overlap',g.base);green.add(c);}
  protectedRoads.add(n);protectedRoads.add(f);gateByFoot.set(k,{foot,n,f});
 }
 const reserved=new Set();
 for(const op of draft.ops){
  const def=defs[op.kind],i=toKey(op.base);
  if(!kinds.has(op.kind)||!def||i<0||!op.cells||check(op.kind,...op.base))return fail('engine-placement-rejected',op.base);
  const foot=shape(def,op.base).map(toKey);
  if(!has(op.cells.map(toKey),foot)||foot.includes(-1))return fail('invalid-footprint',op.base);
  if(op.kind==='gate'){if(!newGates.has(i))return fail('unverified-new-gate',op.base);newGates.delete(i);}
  for(const c of foot){
   if(reserved.has(c)||read(c)||!dry(W,c)||(green.has(c)&&op.kind!=='gate')||protectedRoads.has(c)||road.has(c)&&op.kind!=='gate')return fail('would-cover-kept-cell',coords(W,c));
   reserved.add(c);if(op.kind!=='gate')block.add(c);
  }
 }
 if(newGates.size)return fail('unbuilt-gate');
 if(draft.edge!==undefined){
  if(!Array.isArray(draft.edge)||draft.edge.length<8||draft.edge.length>1800)return fail('invalid-perimeter-edge');
  for(const p of draft.edge){
   const k=toKey(p),b=k<0?null:read(k);
   if(k<0||(!reserved.has(k)&&!green.has(k)&&!(b?.side===0&&kinds.has(b.kind)&&b.alive!==false)))return fail('perimeter-piece-missing',p);
  }
 }
 const plots=new Set(),suggested=Array.isArray(draft.protectedPlots)?draft.protectedPlots:[];
 for(const p of suggested){
  if(!defs[p.kind]||!Array.isArray(p.cells)||!has(p.cells.map(toKey),shape(defs[p.kind],p.base).map(toKey)))return fail('suggestion-footprint');
  for(const k of p.cells.map(toKey)){
   if(k<0||reserved.has(k)||plots.has(k)||read(k))return fail('suggestion-overlap',p.base);
   plots.add(k);
  }
 }
 const actual=k=>pass(k)>=0,after=k=>!block.has(k)&&(green.has(k)||actual(k));
 if(!Number.isInteger(base)||base<0||green.has(base)||!actual(base))return fail('invalid-keep-entrance');
 const before=reach(W,base,actual),a=reach(W,base,after);
 for(const p of entrances){const k=toKey(p);if(k<0||!before[k])return fail('existing-entrance-unverified',p);if(block.has(k)||!a[k])return fail('entrance-cut-off',p);}
 for(const p of units){const k=toKey(p);if(k<0)continue;if(block.has(k)){if(!transientUnits)return fail('friendly-ground-unit-trapped',p);continue;}if(before[k]&&!a[k])return fail('friendly-ground-unit-trapped',p);}
 if(suggested.length){
  const predicted=reach(W,base,k=>after(k)&&!plots.has(k));
  for(const p of suggested){
   const door=toKey(p.door),shore=p.shore?toKey(p.shore):null;
   if(door<0||!predicted[door]||shore!==null&&(shore<0||!predicted[shore]))return fail('suggestion-access-cut-off',p.base);
  }
  for(const p of entrances){const k=toKey(p);if(!predicted[k])return fail('suggestion-cuts-existing-entrance',p);}
 }
 for(const g of gateByFoot.values()){
  // A gated crossing must work through this 2x2 footprint, not through a different hole in the perimeter.
  const allowed=new Set([...g.foot,g.n,g.f]);
  if(!a[g.n]||!reach(W,g.n,k=>allowed.has(k)&&after(k))[g.f])return fail('gate-passage-not-verified',coords(W,g.n));
 }
 return {ok:true,entrances:entrances.length,gates:gateByFoot.size,occupiedPlanned:reserved.size};
}
