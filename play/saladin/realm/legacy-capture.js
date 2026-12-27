// Local Castle only. Older Test builds could promote the defeated keep to activeKeep.
// A second keep is not proof. Require the earlier on-device capture backup to identify both seats.
const seat=b=>b.slice(2,4), key=b=>`${b[1]}:${b[2]}:${b[3]}`;
const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===2&&b.length===2&&a[0]===b[0]&&a[1]===b[1];
const xy=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite);
const list=v=>Array.isArray(v)?v:[];
export function legacyCapturePlan(data,before,layout){
 if(data?.v!==1||before?.v!==1||data.map!==before.map||data.n!==before.n||data.n!==layout.n||data.map!==layout.map||
    data.pendingCastleCapture||before.pendingCastleCapture||data.classicCheckpoint||!Array.isArray(data.buildings)||!Array.isArray(before.buildings)||
    !Array.isArray(data.people)||data.sides?.length!==2||before.sides?.length!==2||!Number.isInteger(data.warN)||!Number.isInteger(before.warN)||
    data.warN<=before.warN||!Number.isFinite(data.t)||!Number.isFinite(before.t)||data.t<before.t||
    !data.sides[0]?.leader||data.sides[0].leader!==before.sides[0]?.leader||data.sides[0].style!==before.sides[0].style||
    !data.sides[1]?.leader||data.sides[1].leader===before.sides[1]?.leader||!xy(data.activeKeep)||!xy(before.sides[0].rally))return null;
 const buildings=rows=>rows.every(b=>Array.isArray(b)&&[0,1].includes(b[0])&&typeof b[1]==='string'&&b.slice(2,4).every(x=>Number.isInteger(x)&&x>=0&&x<layout.n));
 if(!buildings(data.buildings)||!buildings(before.buildings))return null;
 const keeps=(d,s)=>d.buildings.filter(b=>b[0]===s&&b[1]==='keep');
 const original=keeps(before,0),enemy=keeps(before,1),own=keeps(data,0),currentEnemy=keeps(data,1);
 if(original.length!==1||enemy.length!==1||own.length!==2||currentEnemy.length!==1)return null;
 const home=seat(original[0]),captured=seat(enemy[0]);
 if(!same(data.activeKeep,captured)||same(home,captured)||same(seat(currentEnemy[0]),captured)||same(seat(currentEnemy[0]),home)||
    !own.some(b=>same(seat(b),home))||!own.some(b=>same(seat(b),captured))||before.activeKeep&&!same(before.activeKeep,home)||
    before.sides[0]?.lost||data.sides[0]?.lost||!layout.sameHomeRally(original[0],before.sides[0].rally))return null;
 const matching=(d,side)=>new Map(d.buildings.filter(b=>b[0]===side).map(b=>[key(b),b]));
 const ownBy=matching(data,0),priorHome=matching(before,0),priorEnemy=matching(before,1);
 if([...priorHome].filter(([k,b])=>b[1]!=='keep'&&ownBy.has(k)).length<2||
    [...priorEnemy].filter(([k,b])=>b[1]!=='keep'&&ownBy.has(k)).length<2)return null;
 const gone=new Set();
 for(const [i,b] of data.buildings.entries()){
  if(b[0]!==0||!priorEnemy.has(key(b))||priorHome.has(key(b)))continue;
  const old=priorEnemy.get(key(b));
  // Do not delete a site which the player rebuilt with a new mounted weapon or bridge configuration.
  if((old[7]||0)!==(b[7]||0)||JSON.stringify(old[10]||null)!==JSON.stringify(b[10]||null))return null;
  gone.add(i);
 }
 if([...gone].filter(i=>data.buildings[i][1]==='keep').length!==1)return null;
 for(const [field,slot] of [['ferryTrips',0],['paidSiegeJobs',2],['castleGuardRoofs',1],['mobileGateMounts',1],['fixedRoofMounts',0]])
   if(list(data[field]).some(r=>gone.has(r?.[slot])))return null;
 if(list(data.autoDryParts).some(i=>gone.has(i)))return null;
 const forfeitedBases=new Set([...gone].map(i=>data.buildings[i].slice(2,4).join(':')));
 if(list(data.autoPerimeter?.ops).some(op=>xy(op?.base)&&forfeitedBases.has(op.base.join(':'))))return null;
 const buildingRemap=new Map(),kept=[];
 for(const [i,b] of data.buildings.entries())if(!gone.has(i)){buildingRemap.set(i,kept.length);kept.push(b);}
 const ref=i=>Number.isInteger(i)&&i>=0?buildingRemap.get(i)??-1:i;
 const people=data.people;
 const protectedUnits=new Set(list(data.civilGuards));
 for(const row of list(data.mobileGateMounts))protectedUnits.add(row?.[0]);
 for(const row of list(data.ferryTrips)){for(const p of [...list(row?.[2]),...list(row?.[3]?.[1])])protectedUnits.add(p);}
 const orders=data.playerOrders;
 const byPerson=new Map(list(orders?.rows).filter(r=>Array.isArray(r)&&Number.isInteger(r[0])).map(r=>[r[0],r]));
 for(const r of list(orders?.rows))if(Array.isArray(r)&&(r[2]&2)&&!gone.has(r[3]))protectedUnits.add(r[0]);
 const returning=[];
 for(const [i,p] of people.entries()){
  if(!Array.isArray(p)||p[0]!==0||!['soldier','lord'].includes(p[1]))continue;
  if(!Number.isFinite(p[3])||!Number.isFinite(p[4])||!Number.isFinite(p[5])||p[5]<=0)return null;
  const r=byPerson.get(i),inFormerFort=layout.inFormerDistrict(enemy[0],p[3],p[4]);
  if(protectedUnits.has(i)){
   if(inFormerFort)return null; // ferry and transferred guards require an explicit safe recovery route
   continue;
  }
  if(inFormerFort||gone.has(r?.[3])||gone.has(r?.[4])||xy(p[6])&&layout.inFormerDistrict(enemy[0],...p[6]))returning.push(i);
 }
 const slots=layout.homeSlots(original[0],before.sides[0].rally,kept,people,new Set(returning));
 if(!Array.isArray(slots)||slots.length<Math.max(1,returning.length)||!slots.every(xy))return null;
 const returnTo=new Map(returning.map((i,j)=>[i,slots[j]]));
 const newPeople=people.map((p,i)=>returnTo.has(i)?[...p.slice(0,3),...returnTo.get(i),p[5],returnTo.get(i).slice(),...p.slice(7)]:p);
 const newData={...data,activeKeep:home,buildings:kept,people:newPeople,sides:[{...data.sides[0],rally:before.sides[0].rally.slice()},data.sides[1]]};
 if(list(data.sides[0].ring).length&&list(before.sides[0].ring).length===0)return null; // do not move a newer defensive ring from its own seat
 for(const [field,slot] of [['ferryTrips',0],['paidSiegeJobs',2],['castleGuardRoofs',1],['mobileGateMounts',1],['fixedRoofMounts',0],['chainGates',0],['enemyRaidOrders',1]])
  if(Array.isArray(data[field]))newData[field]=data[field].flatMap(r=>{if(!Array.isArray(r))return [r];if(field==='chainGates'&&gone.has(r[slot]))return [];const a=r.slice();a[slot]=ref(a[slot]);return [a];});
 if(Array.isArray(data.autoDryParts))newData.autoDryParts=data.autoDryParts.map(ref);
 if(orders&&Array.isArray(orders.rows)){
   const split=g=>Array.isArray(g)?g.filter(i=>!returnTo.has(i)):g;
   const nr=Array.isArray(orders.rally)?orders.rally.slice():null;
   if(nr){nr[0]=split(nr[0]);nr[1]=ref(nr[1]);if(!(nr[0]?.length)||nr[1]<0){if(nr[0]?.length)return null;}}
   const nb=Array.isArray(orders.battle)?orders.battle.slice():null;
   if(nb)nb[0]=split(nb[0]);
   const rows=orders.rows.flatMap(r=>{if(!Array.isArray(r))return [r];if(returnTo.has(r[0]))return r[1]||r[2]||r[3]>=0?[[r[0],0,1,-1,-1,null,-1]]:[];const a=r.slice();a[3]=ref(a[3]);a[4]=ref(a[4]);return [a];});
   newData.playerOrders={...orders,rows,rally:nr?.[0]?.length?nr:null,battle:nb?.[0]?.length?nb:null};
 }
 const view=data.castleView;
 if(Array.isArray(view)&&view.length===5&&view.every(Number.isFinite)&&layout.inFormerDistrict(enemy[0],...view.slice(0,2)))newData.castleView=[...before.sides[0].rally,...view.slice(2)];
 return {data:newData,home,captured,removed:gone.size,returned:returning.length};
}

// Commit only without concurrent save changes, and only after a byte-exact copy of the old current save exists.
export function commitLegacyCapture(storage,key,backupKey,expected,next){
 try{
  if(storage.getItem(key)!==expected)return false;
  const oldBackup=storage.getItem(backupKey);
  if(oldBackup!==null&&oldBackup!==expected)return false;
  if(oldBackup===null)storage.setItem(backupKey,expected);
  if(storage.getItem(backupKey)!==expected||storage.getItem(key)!==expected)return false;
  storage.setItem(key,next);
  return storage.getItem(key)===next;
 }catch{return false;}
}
