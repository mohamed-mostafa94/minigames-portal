// A dry, bounded candidate search. Layout boxes remain save-row references, not new objects.
const offsets=[...Array(15)].flatMap((_,z)=>[...Array(15)].map((_,x)=>[x-7,z-7])).filter(([x,z])=>x||z).sort((a,b)=>a[0]**2+a[1]**2-b[0]**2-b[1]**2||Math.abs(a[0])+Math.abs(a[1])-Math.abs(b[0])-Math.abs(b[1])||a[1]-b[1]||a[0]-b[0]);
export const gapConflict=(a,b)=>a.i<=b.i+b.w&&a.i+a.w>=b.i&&a.j<=b.j+b.d&&a.j+a.d>=b.j;
const overlap=(a,b)=>a.i<b.i+b.w&&a.i+a.w>b.i&&a.j<b.j+b.d&&a.j+a.d>b.j;
export function snappedPlot(i,j,legal,radius=3){
 if(legal(i,j))return [i,j];
 for(const [dx,dz] of offsets)if(dx*dx+dz*dz<=radius**2&&legal(i+dx,j+dz))return [i+dx,j+dz];
 return null;
}
export function planStreetRetrofit(original,legal,{radius=6,maxMoves=32}={}){
 const work=original.map(b=>({...b})),pairs=()=>{
   let out=[];for(let a=0;a<work.length;a++)for(let b=a+1;b<work.length;b++)if(work[a].needsGap&&work[b].needsGap&&gapConflict(work[a],work[b]))out.push([work[a].index,work[b].index]);return out;
 };
 const initial=pairs().length,moves=[];
 for(let step=0;step<maxMoves;step++){
   const conflict=pairs();if(!conflict.length)break;
   const degrees=new Map();for(const line of conflict)for(const id of line)degrees.set(id,(degrees.get(id)||0)+1);
   let best=null;
   for(const b of work.filter(x=>x.movable&&degrees.has(x.index)&&!moves.some(m=>m.index===x.index))){
     const near=work.filter(x=>x!==b&&Math.abs(b.i-x.i)<radius+b.w+x.w+2&&Math.abs(b.j-x.j)<radius+b.d+x.d+2);
     for(const [di,dj] of offsets){
       const dist=di*di+dj*dj;if(dist>radius**2)continue;
       if(best&&best.gain===degrees.get(b.index)&&dist>=best.cost)break;
       const dest={...b,i:b.i+di,j:b.j+dj};
       if(near.some(x=>overlap(dest,x)||x.needsGap&&dest.needsGap&&gapConflict(dest,x)))continue;
       if(!legal(b,dest))continue;
       const gain=degrees.get(b.index),cost=dist+b.w*b.d*.13;
       if(!best||gain>best.gain||gain===best.gain&&cost<best.cost)best={b,dest,gain,cost};
       break;
     }
   }
   if(!best)break;
   const {b,dest}=best;
   moves.push({index:b.index,from:[b.i,b.j],to:[dest.i,dest.j]});Object.assign(b,dest);
 }
 return {initial,remaining:pairs().length,moves,layout:work};
}
export function applyStreetRows(rows,moves){
 if(!Array.isArray(rows)||!Array.isArray(moves))return null;
 const idx=new Map();
 for(const m of moves){
  if(!Number.isInteger(m.index)||m.index<0||m.index>=rows.length||idx.has(m.index)||!m.from?.every(Number.isInteger)||m.from.length!==2||!m.to?.every(Number.isInteger)||m.to.length!==2)return null;
  const r=rows[m.index];if(!Array.isArray(r)||r[0]!==0||r[2]!==m.from[0]||r[3]!==m.from[1])return null;
  idx.set(m.index,m.to);
 }
 return rows.map((r,i)=>{const to=idx.get(i);if(!to)return r.slice();const out=r.slice();out[2]=to[0];out[3]=to[1];return out;});
}

// These planners operate on copied rectangles and a read-only terrain mask. No scene or save writes.
export function streetEnvelope(a,b){
 if(a.skipGap||b.skipGap||!a.needsGap&&!b.needsGap)return false;
 const gap=a.needsGap&&b.needsGap?2:1;
 return a.i<b.i+b.w+gap&&a.i+a.w+gap>b.i&&a.j<b.j+b.d+gap&&a.j+a.d+gap>b.j;
}
const rearrangeOffsets=Array.from({length:57*57},(_,n)=>[n%57-28,(n/57|0)-28]).sort((a,b)=>a[0]**2+a[1]**2-b[0]**2-b[1]**2||a[1]-b[1]||a[0]-b[0]);
function rowBounds(rows,N){return rows.reduce((b,r)=>[Math.min(b[0],Math.max(1,r.i-5)),Math.max(b[1],Math.min(N-2,r.i+r.w+5)),Math.min(b[2],Math.max(1,r.j-5)),Math.max(b[3],Math.min(N-2,r.j+r.d+5))],[N-2,1,N-2,1]);}
const borderKeys=(N,r,side)=>{
 const out=[];
 const vertical=side===1||side===3,len=vertical?r.d:r.w;
 for(let i=0;i<len;i++){
   const x=vertical?(side===1?r.i+r.w:r.i-1):r.i+i,z=vertical?r.j+i:(side===0?r.j-1:r.j+r.d);
   if(x>0&&x<N-1&&z>0&&z<N-1)out.push(z*N+x);
 }
 return out;
};
function occupancy(rows,N){
 const grid=new Int32Array(N*N);grid.fill(-1);
 for(let at=0;at<rows.length;at++){const r=rows[at];for(let y=Math.max(0,r.j);y<Math.min(N,r.j+r.d);y++)for(let x=Math.max(0,r.i);x<Math.min(N,r.i+r.w);x++)grid[y*N+x]=at;}
 return grid;
}
export function auditWholeDistrict(rows,{N,terrain,units=[],reference=null,bounds=null}){
 const city=rows.filter(r=>r.owned&&r.needsGap),volume=bounds||rowBounds(city,N),[xl,xr,zl,zr]=volume,grid=occupancy(rows,N),labels=new Uint32Array(N*N),queue=new Int32Array(N*N),sizes=[0];
 const walk=k=>{const r=rows[grid[k]];return r?.passWater?true:terrain(k)&&(!r||!r.blocks);};
 const local=k=>Number.isInteger(k)&&k>=0&&k<N*N&&k%N>=xl&&k%N<=xr&&(k/N|0)>=zl&&(k/N|0)<=zr;
 let largest=0;
 for(let z=zl;z<=zr;z++)for(let x=xl;x<=xr;x++){
   const root=z*N+x;if(labels[root]||!walk(root))continue;
   const id=sizes.length;let head=0,tail=1;labels[root]=id;queue[0]=root;
   const visit=k=>{if(!labels[k]&&walk(k)){labels[k]=id;queue[tail++]=k;}};
   while(head<tail){const k=queue[head++],i=k%N,j=k/N|0;if(i>xl)visit(k-1);if(i<xr)visit(k+1);if(j>zl)visit(k-N);if(j<zr)visit(k+N);}
   sizes.push(tail);if(tail>sizes[largest])largest=id;
 }
 // A castle with open gates can reach its largest district from the keep's front.
 const keep=city.find(r=>r.kind==='keep');const keepLabels=keep?Array.from({length:4},(_,i)=>borderKeys(N,keep,i)).flat().map(k=>labels[k]).filter(Boolean):[];
 const main=keepLabels.sort((a,b)=>sizes[b]-sizes[a])[0]||largest;
 const pairs=[];
 for(let a=0;a<rows.length;a++)for(let b=a+1;b<rows.length;b++){
   const x=rows[a],y=rows[b];if((x.owned&&x.needsGap||y.owned&&y.needsGap)&&streetEnvelope(x,y))pairs.push([x.index,y.index]);
 }
 const access=[],blockedSides=[];
 for(const b of city){
    const status=Array.from({length:4},(_,i)=>{const keys=borderKeys(N,b,i);return {reachable:keys.some(k=>labels[k]===main&&main),natural:keys.some(terrain)};});
    if(!status.some(s=>s.reachable))access.push(b.index);
    if(b.movable)for(const [i,s] of status.entries())if(s.natural&&!s.reachable)blockedSides.push([b.index,i]);
 }
 const pockets=units.filter(k=>local(k)&&labels[k]!==main&&(!reference||reference(k)));
 return {pairs,access,blockedSides,pockets,mainTiles:sizes[main]||0,region:volume,canReach:k=>local(k)&&!!main&&labels[k]===main};
}
export function planWholeDistrict(input,opts){
 const fixed=input.filter(r=>!r.movable),movable=input.filter(r=>r.movable),size=opts.N;
 const counts=new Map();for(const [a,b] of auditWholeDistrict(input,opts).pairs){counts.set(a,(counts.get(a)||0)+1);counts.set(b,(counts.get(b)||0)+1);}
 const area=r=>r.w*r.d;let best=null;
 // Different deterministic orders help pack awkward districts without shuffling the actual save between attempts.
 const sorts=[(a,b)=>area(b)-area(a)||(counts.get(b.index)||0)-(counts.get(a.index)||0)||a.index-b.index,
              (a,b)=>(counts.get(a.index)||0)-(counts.get(b.index)||0)||area(b)-area(a)||a.index-b.index,
              (a,b)=>b.j-a.j||area(b)-area(a)||a.index-b.index];
 const bounds=rowBounds(input.filter(r=>r.owned&&r.needsGap),size).map((v,i)=>i%2?Math.min(size-2,v+14):Math.max(1,v-14));
 for(const sort of sorts){
   const layout=fixed.map(r=>({...r})),order=[...movable].sort(sort);let impossible=false;
   for(const r of order){
     let p=null;
     for(const [di,dj] of rearrangeOffsets){
       if(di*di+dj*dj>28**2)break;
       const i=r.i+di,j=r.j+dj;
       if(i<1||j<1||i+r.w>size-1||j+r.d>size-1)continue;
       const t={...r,i,j};
       if(layout.some(q=>overlap(q,t)||streetEnvelope(q,t)))continue;
       if(!opts.legal(r,t))continue;
       p=t;break;
     }
     if(!p){impossible=true;break;}layout.push(p);
   }
   if(impossible)continue;
   const audit=auditWholeDistrict(layout,{...opts,bounds});
   const original=new Map(input.map(r=>[r.index,r]));
   const moves=layout.filter(r=>{const orig=original.get(r.index);return r.i!==orig.i||r.j!==orig.j;}).map(r=>{const orig=original.get(r.index);return {index:r.index,from:[orig.i,orig.j],to:[r.i,r.j]};}).sort((a,b)=>a.index-b.index);
   const complete=!audit.pairs.length&&!audit.access.length&&!audit.blockedSides.length&&!audit.pockets.length;
   const cost=moves.reduce((n,m)=>n+Math.abs(m.to[0]-m.from[0])+Math.abs(m.to[1]-m.from[1])+4,0);
   const bad=audit.pairs.length+audit.access.length+audit.blockedSides.length+audit.pockets.length;
   if(!best||complete&&!best.complete||complete===best.complete&&(bad<best.bad||bad===best.bad&&cost<best.cost))best={layout,moves,audit,complete,cost,bad};
 }
 return best||{layout:input,moves:[],audit:auditWholeDistrict(input,{...opts,bounds}),complete:false};
}

// Treat each local edge as an exit, then verify placing a footprint will not cut an existing route from
// a nearby ground unit to all the exits. The old and new passes run on the same bounded window.
export function keepsLocalExit({N,pass,plot,units,span=15}){
 if(!units.length)return true;
 const [xl,xr,zl,zr]=[Math.max(1,plot.i-span),Math.min(N-2,plot.i+plot.w+span-1),Math.max(1,plot.j-span),Math.min(N-2,plot.j+plot.d+span-1)];
 const w=xr-xl+1,h=zr-zl+1;if(w<3||h<3)return false;
 const keys=[...new Set(units)].map(k=>[k%N,k/N|0]).filter(([x,z])=>x>=xl&&x<=xr&&z>=zl&&z<=zr);
 if(!keys.length)return true;
 if(keys.some(([x,z])=>x>=plot.i&&x<plot.i+plot.w&&z>=plot.j&&z<plot.j+plot.d))return false;
 const paths=withPlot=>{
   const hit=new Uint8Array(w*h),queue=new Int32Array(w*h);let head=0,tail=0;
   const add=(x,z)=>{
     const i=(z-zl)*w+(x-xl);if(hit[i]||!pass(z*N+x)||withPlot&&x>=plot.i&&x<plot.i+plot.w&&z>=plot.j&&z<plot.j+plot.d)return;
     hit[i]=1;queue[tail++]=i;
   };
   for(let x=xl;x<=xr;x++){add(x,zl);add(x,zr);}for(let z=zl+1;z<zr;z++){add(xl,z);add(xr,z);}
   while(head<tail){const k=queue[head++],x=xl+k%w,z=zl+(k/w|0);if(x>xl)add(x-1,z);if(x<xr)add(x+1,z);if(z>zl)add(x,z-1);if(z<zr)add(x,z+1);}
   return hit;
 };
 const before=paths(false),after=paths(true);
 return !keys.some(([x,z])=>before[(z-zl)*w+x-xl]&&!after[(z-zl)*w+x-xl]);
}
