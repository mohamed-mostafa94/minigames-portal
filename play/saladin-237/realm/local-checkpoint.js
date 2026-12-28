// Tie each completed build, its charge and the resume point to one game-save write.
// No browser hooks. Only an engine adapter may supply the validated preview and live audit.
const KINDS=new Set(['wall','gate','tower','mangtower','volleytower']);
const resources=new Set(['bricks','wood','iron']);
const safe=n=>Number.isInteger(n)&&n>=0&&n<=10000000;
const isShape=(s)=>s&&Array.isArray(s.buildings)&&Array.isArray(s.sides)&&s.sides[0]?.res&&Number.isInteger(s.n)&&s.n>0&&s.n<=512;
const read=(storage,key)=>{try{const raw=storage.getItem(key),data=JSON.parse(raw);return raw&&isShape(data)?{raw,data}:null;}catch{return null;}};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const opShape=(op,defs,n)=>{
 if(!KINDS.has(op?.kind)||!Array.isArray(op.base)||op.base.length!==2||!op.base.every(safe))return null;
 const [i,j]=op.base,d=defs[op.kind];
 if(!d||!safe(d.w)||!safe(d.d)||d.w<1||d.d<1||i+d.w>n||j+d.d>n||op.kind==='gate'&&!([1,2].includes(op.axis)))return null;
 if(!d.cost||Object.entries(d.cost).some(([k,v])=>!resources.has(k)||!safe(v)))return null;
 return {kind:op.kind,base:[i,j],...(op.kind==='gate'?{axis:op.axis}:{})};
};
function write(storage,key,raw,next){
 let proposed;
 try{
  if(storage.getItem(key)!==raw)return {status:'stale'};
  proposed=JSON.stringify(next);storage.setItem(key,proposed);
  if(storage.getItem(key)!==proposed)return {status:'needs-recovery'};
 }catch {return {status:'write-failed'};}
 return {status:'saved',raw:proposed};
}
export function confirmLocalDraft({storage,key,expected,plan,defs,verifyPlan,gates=[],edge,suggested=[]}){
 const r=read(storage,key);
 if(!r)return {status:'unreadable'};
 if(r.raw!==expected)return {status:'stale'};
 if(r.data.autoPerimeter?.status==='active')return {status:'already-active'};
 if(!Array.isArray(plan)||plan.length<1||plan.length>800)return {status:'bad-plan'};
 const ops=plan.map(x=>opShape(x,defs,r.data.n));
 // A new draft may only contain one piece per plot cell. Exact occupancy is audited separately.
 const used=new Set();
 for(const op of ops){
  if(!op)return {status:'bad-plan'};
  const [i,j]=op.base,{w,d}=defs[op.kind];
  for(let dj=0;dj<d;dj++)for(let di=0;di<w;di++){
   const k=(j+dj)*r.data.n+i+di;
   if(used.has(k))return {status:'bad-plan'};
   used.add(k);
  }
 }
 if(!verifyPlan(Object.freeze(ops),structuredClone(r.data)))return {status:'needs-review'};
 return write(storage,key,r.raw,{...r.data,autoPerimeter:{v:1,status:'active',map:r.data.map,n:r.data.n,cursor:0,ops,gates:structuredClone(gates),...(Array.isArray(edge)?{edge:structuredClone(edge)}:{}),...(suggested.length?{suggested:structuredClone(suggested)}:{})}});
}
export function checkpointLocalPiece({storage,key,expected,defs,verifyStep,hitPoints,index,practiceFree=false}){
 const r=read(storage,key);if(!r)return {status:'unreadable'};
 if(r.raw!==expected)return {status:'stale'};
 const journal=r.data.autoPerimeter;
 if(journal?.status!=='active')return {status:'not-active'};
 if(journal.v!==1||journal.map!==r.data.map||journal.n!==r.data.n||!Array.isArray(journal.ops)||!safe(journal.cursor)||journal.cursor>=journal.ops.length)return {status:'needs-review'};
 const pick=index??journal.cursor;
 if(!Number.isInteger(pick)||pick<journal.cursor||pick>=journal.ops.length)return {status:'needs-review'};
 const pending=journal.ops[pick],op=opShape(pending,defs,r.data.n);
 if(!op||!same(op,pending))return {status:'needs-review'};
 const [i,j]=op.base,spec=defs[op.kind],wallet={...r.data.sides[0].res};
 // Saved standing footprints must never be replaced; use real engine check again for terrain, roads, gates and troop access.
 for(const row of r.data.buildings){
  if(!Array.isArray(row)||!defs[row[1]]||!safe(row[2])||!safe(row[3]))return {status:'needs-review'};
  const [,,a,b]=row,d=defs[row[1]];
  if(i<a+d.w&&a<i+spec.w&&j<b+d.d&&b<j+spec.d)return {status:'needs-review'};
 }
 if(!verifyStep(structuredClone(op),structuredClone(r.data)))return {status:'needs-review'};
 const noCharge=practiceFree===true&&r.data.classicCheckpoint?.resourceLessonDone===true;
 for(const [k,n] of Object.entries(spec.cost)){if(noCharge)continue;if(!safe(wallet[k]))return {status:'needs-review'};if(wallet[k]<n)return {status:'waiting-materials'};wallet[k]-=n;}
 const hp=hitPoints(op.kind);if(!safe(hp)||!hp)return {status:'needs-review'};
 const n=r.data.buildings.length,nextCursor=journal.cursor+1,fin=nextCursor===journal.ops.length;
 // The building, flat-restore marker, gate orientation, balance and cursor all enter one saved object.
 const ops=journal.ops.slice();if(pick!==journal.cursor)[ops[journal.cursor],ops[pick]]=[ops[pick],ops[journal.cursor]];
 const next={...r.data,sides:[{...r.data.sides[0],res:wallet},...r.data.sides.slice(1)],
  buildings:[...r.data.buildings,[0,op.kind,i,j,hp,0,0,0,op.kind==='gate'?'open':0,0]],autoDryParts:[...(r.data.autoDryParts||[]),n],
  ...(op.kind==='gate'?{chainGates:[...(r.data.chainGates||[]),[n,op.axis]]}:{}),
  autoPerimeter:{...journal,ops,cursor:nextCursor,status:fin?'finished':'active'}};
 return write(storage,key,r.raw,next);
}
export function stopLocalDraft({storage,key,expected}){
 const r=read(storage,key);if(!r)return {status:'unreadable'};
 if(r.raw!==expected)return {status:'stale'};
 if(r.data.autoPerimeter?.status!=='active')return {status:'not-active'};
 return write(storage,key,r.raw,{...r.data,autoPerimeter:{...r.data.autoPerimeter,status:'stopped'}});
}
