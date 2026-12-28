// Presentation-only roads: never writes into terrain, occupancy, path costs, or save rows.
export const DISTRICT_KINDS=new Set(['keep','house','barracks','granary','stockpile','armory','worship','khan','kiln','mill','bakery','bowyer','spearmaker','smith','stable','potter']);
export function gapConflict(i,j,w,d,other){
    return i<=other.i+other.w&&i+w>=other.i&&j<=other.j+other.d&&j+d>=other.j;
}
export function roadNetwork(N,start,ends,walk,{budget=6000,limit=620}={}){
    if(!Number.isInteger(start)||start<0||start>=N*N||!walk(start))return [];
    const parent=new Int32Array(N*N);parent.fill(-2);parent[start]=-1;
    const goal=new Set(ends.filter(k=>Number.isInteger(k)&&k>=0&&k<N*N&&walk(k)));goal.delete(start);
    const todo=new Int32Array(Math.min(parent.length,budget));todo[0]=start;
    let head=0,tail=1;
    const visit=(k,from)=>{if(tail>=todo.length||parent[k]!==-2||!walk(k))return;parent[k]=from;todo[tail++]=k;goal.delete(k);};
    while(head<tail&&goal.size){const k=todo[head++],i=k%N,j=(k/N)|0;
        if(i>0)visit(k-1,k);if(j+1<N)visit(k+N,k);if(i+1<N)visit(k+1,k);if(j>0)visit(k-N,k);
    }
    const selected=new Set();
    const routes=[];
    for(const end of new Set(ends)){
        if(parent[end]===undefined||parent[end]===-2)continue;
        const route=[];for(let k=end;k>=0;k=parent[k])route.push(k);routes.push(route);
    }
    routes.sort((a,b)=>a.length-b.length||a[0]-b[0]);
    for(const route of routes){const extras=route.filter(k=>!selected.has(k));if(selected.size+extras.length>limit)continue;for(const k of route)selected.add(k);}
    return [...selected].sort((a,b)=>a-b);
}

// Each doorway can have alternative dry approaches. A walled-off neighborhood with
// enough buildings may have its own local path, but never gets joined through a wall.
export function districtRoadNetwork(N,groups,walk,{budget=9200,limit=620}={}){
 const len=N*N,seen=new Int32Array(len),parent=new Int32Array(len),todo=new Int32Array(Math.min(len,budget));
 const doors=groups.map(a=>[...new Set(a)].filter(k=>Number.isInteger(k)&&k>=0&&k<len&&walk(k)));
 const chosen=new Set(),served=new Set();let component=0,visited=0;
 const starts=doors.flatMap((doors,i)=>doors.map(k=>[i,k]));
 for(const [i,start] of starts){
  if(visited>=budget||chosen.size>=limit)break;
  if(seen[start]||(i&&served.has(i)))continue;
  let head=0,tail=1;component++;todo[0]=start;seen[start]=component;parent[start]=-1;visited++;
  const visit=(k,d)=>{if(visited>=budget||seen[k]||!walk(k))return;seen[k]=component;parent[k]=d;todo[tail++]=k;visited++;};
  while(head<tail&&visited<budget){const k=todo[head++],x=k%N,z=(k/N)|0;
   if(x>0)visit(k-1,k);if(x+1<N)visit(k+1,k);if(z>0)visit(k-N,k);if(z+1<N)visit(k+N,k);
  }
  const routes=[];
  for(let j=1;j<doors.length;j++){
   if(j===i||served.has(j))continue;const end=doors[j].find(k=>seen[k]===component);if(end===undefined)continue;
   const route=[];for(let k=end;k>=0;k=parent[k])route.push(k);if(route.length>1)routes.push([j,route]);
  }
  routes.sort((a,b)=>a[1].length-b[1].length||a[0]-b[0]);
  for(const [j,route] of routes){const added=route.filter(k=>!chosen.has(k));if(chosen.size+added.length>limit)continue;for(const k of route)chosen.add(k);served.add(j);if(i)served.add(i);}
 }
 return [...chosen].sort((a,b)=>a-b);
}
