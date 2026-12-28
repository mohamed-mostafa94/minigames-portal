// Pure geometric perimeter planning. Engine occupancy and live access are audited separately.
const steps=[[1,0],[-1,0],[0,1],[0,-1]],key=([x,z])=>`${x},${z}`;
const add=([x,z],[u,v],n=1)=>[x+u*n,z+v*n];
const specs={wall:{size:1,cost:{bricks:1}},gate:{size:2,cost:{bricks:14}},tower:{size:2,cost:{bricks:12}},mangtower:{size:3,cost:{bricks:30,wood:40,iron:6}},volleytower:{size:3,cost:{bricks:30,wood:30,iron:4}}};
const sum=(q,c)=>{for(const [r,v] of Object.entries(c))q[r]=(q[r]??0)+v;return q;};
const graph=(start,pass)=>{const seen=new Set(),q=[];if(pass(start)){seen.add(key(start));q.push(start);}for(let u=0;u<q.length;u++)for(const d of steps){const p=add(q[u],d),k=key(p);if(!seen.has(k)&&pass(p)){seen.add(k);q.push(p);}}return seen;};
const footprint=(p,n)=>Array.from({length:n*n},(_,u)=>add(p,[u%n,(u/n)|0]));
const inRect=([x,z],b)=>x>=b.left&&x<=b.right&&z>=b.top&&z<=b.bottom;
const frame=b=>[
 [[b.left,b.top],[1,0],[0,1],b.right-b.left],[[b.right,b.top],[0,1],[-1,0],b.bottom-b.top],
 [[b.right,b.bottom],[-1,0],[0,-1],b.right-b.left],[[b.left,b.bottom],[0,-1],[1,0],b.bottom-b.top]
];
// Geometry only: gates seal the planning rim, regardless of in-game open state.
export function sealedInterior(edge,size){
 if(!Array.isArray(edge)||edge.length<8||edge.length>1800||!Number.isInteger(size)||size<8)return null;
 if(edge.some(p=>!Array.isArray(p)||p.length!==2||p.some(x=>!Number.isInteger(x)||x<=0||x>=size-1)))return null;
 if(edge.some((p,i)=>{const q=edge[(i+1)%edge.length];return Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])!==1;}))return null;
 const rim=new Set(edge.map(([x,y])=>y*size+x));if(rim.size!==edge.length)return null;
 const l=Math.min(...edge.map(p=>p[0]))-1,r=Math.max(...edge.map(p=>p[0]))+1,t=Math.min(...edge.map(p=>p[1]))-1,b=Math.max(...edge.map(p=>p[1]))+1;
 const outside=new Set([t*size+l]),q=[[l,t]];
 for(let i=0;i<q.length;i++)for(const d of steps){const [x,y]=add(q[i],d),k=y*size+x;if(x>=l&&x<=r&&y>=t&&y<=b&&!rim.has(k)&&!outside.has(k)){outside.add(k);q.push([x,y]);}}
 const inside=new Set();for(let y=t+1;y<b;y++)for(let x=l+1;x<r;x++){const k=y*size+x;if(!rim.has(k)&&!outside.has(k))inside.add(k);}
 return inside.size?inside:null;
}
function editable(b,edge,delta){const out={...b};if(!(edge in out)||![-1,1].includes(delta))throw Error('unknown edge');out[edge]+=delta*(edge==='left'||edge==='top'?-1:1);return out;}
function plan(config,bounds){
 const {size,keep,protectedSites,roadLinks,at,canPlace,v,requestedTower=null,domain={left:0,top:0,right:size-1,bottom:size-1}}=config;
 const requests=config.requestedTowers??(requestedTower?[requestedTower]:[]), selectedTowers=new Map();
 for(const r of requests){if(!['tower','mangtower','volleytower'].includes(r.kind))return {ok:false,reason:'tower-choice'};for(const p of footprint(r.base,specs[r.kind].size))selectedTowers.set(key(p),r.kind);}
 if(![bounds.left,bounds.right,bounds.top,bounds.bottom].every(Number.isInteger)||bounds.right-bounds.left<8||bounds.bottom-bounds.top<8)return {ok:false,reason:'too-small'};
 const inside=p=>p[0]>=0&&p[1]>=0&&p[0]<size&&p[1]<size&&inRect(p,domain);
 const good=p=>inside(p)&&['clear','wall','road'].includes(at(p));
 const wallLike=p=>inside(p)&&(selectedTowers.has(key(p))&&at(p)===selectedTowers.get(key(p))||good(p)&&at(p)!=='road'&&(at(p)==='wall'||canPlace('wall',p)));
 const edgeTiles=[],gates=[];
 // User-selected road crossings describe its width and a safe near/far anchor. Never infer access from a brown pixel.
 for(const [start,d,normal,len] of frame(bounds)){
  let k=0;
  while(k<len){
   const p=add(start,d,k),tile=inside(p)&&at(p);
   if(tile==='road'||tile==='gate'){
    const link=roadLinks.find(link=>[key(p),key(add(p,d))].sort().join('|')===link.boundary.slice().sort().join('|')&&link.axis===(d[0]?'north-south':'east-west'));
    if(!link||k===0||k+2>=len)return {ok:false,reason:'protected-road-without-gate'};
    const wrap=[p,add(p,d),add(p,normal),add(add(p,d),normal)],base=[Math.min(...wrap.map(q=>q[0])),Math.min(...wrap.map(q=>q[1]))];
    const kept=wrap.every(q=>at(q)==='gate')&&link.existing===true;
    if(!kept&&(!wrap.every(good)||!canPlace('gate',base)))return {ok:false,reason:'gate-footprint'};
    gates.push({kind:'gate',base,cells:wrap,covered:wrap.slice(0,2),link,kept});edgeTiles.push(...wrap.slice(0,2));k+=2;continue;
   }
   if(wallLike(p)){edgeTiles.push(p);k++;continue;}
   if(k===0||!edgeTiles.length)return {ok:false,reason:'blocked-corner'};
   // Route around the obstruction, inward or outward. Outward jogs are useful near an outlying workshop.
   // Reject any detour that hits another edge, covers a protected plot, or breaks the final closed loop.
   let done=null;
   const usedRim=new Set(edgeTiles.map(key));
   const safe=p=>wallLike(p)&&!usedRim.has(key(p))&&!protectedSites.some(q=>q[0]===p[0]&&q[1]===p[1]);
   const jogs=[];
   for(let d=1;d<=(config.fullJog?6:4);d++)for(const sign of (config.fullJog?[1,-1]:[1]))jogs.push(d*sign);
   for(const depth of jogs){
    if(done)break;const sign=Math.sign(depth),dist=Math.abs(depth);
    for(let reach=k+1;reach<Math.min(k+(config.fullJog?13:8),len-1)&&!done;reach++){
     const a=add(start,d,k-1),end=add(start,d,reach),route=[];
     for(let n=1;n<=dist;n++)route.push(add(a,normal,n*sign));
     for(let t=k;t<=reach;t++)route.push(add(add(start,d,t),normal,depth));
     for(let n=dist-1;n>=0;n--)route.push(add(end,normal,n*sign));
     if(route.every(safe))done={route,reach};
    }
   }
   if(!done)return {ok:false,reason:'no-safe-jog'};
   edgeTiles.push(...done.route);k=done.reach+1;
  }
 }
 const edge=new Set(edgeTiles.map(key));if(edge.size!==edgeTiles.length)return {ok:false,reason:'self-crossing'};
 if(edgeTiles.some((p,i)=>{const q=edgeTiles[(i+1)%edgeTiles.length];return Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])!==1;}))return {ok:false,reason:'not-continuous'};
 const internal=graph(keep,p=>inside(p)&&!edge.has(key(p)));
 const leaks=[...internal].some(k=>{const [i,j]=k.split(',').map(Number);return i===domain.left||i===domain.right||j===domain.top||j===domain.bottom;});
 if(leaks||!internal.size||protectedSites.some(p=>!internal.has(key(p))))return {ok:false,reason:'would-exclude-castle-site'};
 if(!gates.length)return {ok:false,reason:'no-verified-gate-access'};
 const used=new Set(gates.flatMap(g=>g.cells.map(key))),towers=[];
 for(const rt of requests){const spec=specs[rt.kind];
  const cells=footprint(rt.base,spec.size),cover=cells.filter(p=>edge.has(key(p)));
  if(cover.length!==spec.size||!(cover.every(p=>p[0]===cover[0][0])||cover.every(p=>p[1]===cover[0][1]))||cells.some(p=>used.has(key(p))||!inside(p)||!['clear','tower','mangtower','volleytower'].includes(at(p))||(!edge.has(key(p))&&!internal.has(key(p)))))return {ok:false,reason:'tower-footprint'};
  const kept=cells.every(p=>at(p)===rt.kind);
  if(!kept&&(!cells.every(p=>at(p)==='clear')||!canPlace(rt.kind,rt.base)))return {ok:false,reason:'tower-footprint'};
  towers.push({kind:rt.kind,base:rt.base,cells,kept});cells.forEach(p=>used.add(key(p)));
 }
 const blocks=new Set(edgeTiles.filter(p=>!used.has(key(p))).map(key));for(const tower of towers)tower.cells.forEach(p=>blocks.add(key(p)));
 const walker=p=>inside(p)&&!blocks.has(key(p))&&['clear','road','gate'].includes(at(p));
 for(const g of gates){const {near,far}=g.link;const seen=graph(near,walker);if(!internal.has(key(near))||internal.has(key(far))||!seen.has(key(far))||!g.cells.every(walker))return {ok:false,reason:'gate-access'};}
 const ops=[...gates.filter(g=>!g.kept).map(g=>({...g,cost:specs.gate.cost})),...towers.filter(t=>!t.kept).map(t=>({...t,cost:specs[t.kind].cost})),...edgeTiles.filter(p=>at(p)==='clear'&&!used.has(key(p))).map(p=>({kind:'wall',base:p,cells:[p],cost:specs.wall.cost}))];
 const usable=[...internal].filter(k=>at(k.split(',').map(Number))==='clear'&&!used.has(k)).length;
 return {ok:true,bounds,revision:v,ops,gates,tower:towers[0]??null,towers,edge:edgeTiles,usable,cost:ops.reduce((o,p)=>sum(o,p.cost),{})};
}
function choose(config,choices){let winner=null;const failures={};for(const b of choices){const p=plan(config,b);if(!p.ok){failures[p.reason]=(failures[p.reason]??0)+1;continue;}if(!winner||p.usable>winner.usable||p.usable===winner.usable&&p.ops.length<winner.ops.length)winner=p;}return winner??{ok:false,failures};}
function confirm(p,worldRevision){if(!p.ok||p.revision!==worldRevision)throw Error('needs fresh preview');return {v:1,p:structuredClone(p),cursor:0,status:'active'};}
// Pure serialized transaction: wallet, physical receipt and cursor commit together in fixture storage only.
function processOne(store,audit){const {job}=store;if(!job||job.status!=='active')return store;
 if(job.cursor===job.p.ops.length)return {...store,job:{...job,status:'finished'}};
 const op=job.p.ops[job.cursor];
 if(!audit(op,store))return {...store,job:{...job,status:'needs-review'}};
 if(Object.entries(op.cost).some(([r,v])=>(store.wallet[r]??0)<v))return store;
 const wallet={...store.wallet};for(const [r,v] of Object.entries(op.cost))wallet[r]-=v;
 return {...store,wallet,built:[...store.built,op],job:{...job,cursor:job.cursor+1,status:job.cursor+1===job.p.ops.length?'finished':'active'}};
}
const stop=store=>!store.job||store.job.status==='finished'?store:{...store,job:{...store.job,status:'stopped'}};
export {plan,choose,editable,confirm,processOne,stop};
