const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PATH='/test-online-read/';
async function get(path,signal){
 const r=await fetch(PATH+path,{method:'GET',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',signal});
 if(!r.ok||!r.headers.get('content-type')?.toLowerCase().startsWith('application/json'))throw Error('Catalog unavailable');
 return r.json();
}
const names={ar:['نديم الحداد','رامي منصور','سامر الوادي','عادل مراد','مروان شاهين'],en:['Nadim Haddad','Rami Mansour','Samer Wadi','Adel Mourad','Marwan Shahin']};
const safeName=n=>typeof n==='string'&&n.trim().length>0&&n.length<=64;
export function practiceOffers(maps,lang,clock=Date.now()){
 const day=Math.floor(clock/86400000), titles=lang==='ar'?['الكمبيوتر · سهل','الكمبيوتر · متوسط','الكمبيوتر · صعب']:['Computer · Easy','Computer · Medium','Computer · Hard'];
 return {kind:'practice',items:titles.map((name,i)=>({id:`practice-${day}-${i}`,practice:true,ai:true,lvl:i+1,name,map:maps[(day+i)%maps.length],style:'cr',leader:'richard'}))};
}
export async function guestOffers(maps,lang,signal,clock=Date.now(),readList=null){
 const raw=readList?await readList(signal):await get('opponents',signal);
 if(!Array.isArray(raw)||raw.length>12)throw Error('Wrong catalog shape');
 if(raw.length===0){
  const day=Math.floor(clock/86400000),handles=names[lang==='ar'?'ar':'en'];
  return {kind:'opening',items:[0,1,2].map(i=>({id:`opening-${day}-${i}`,opening:true,ai:true,lvl:i+1,name:handles[(day+i)%handles.length],map:maps[(day+i)%maps.length],style:'cr',leader:'richard'}))};
 }
 const items=[],seen=new Set();
 for(const x of raw){
  if(!x||typeof x.id!=='string'||!UUID.test(x.id)||seen.has(x.id)||!safeName(x.name)||x.ai||!maps.includes(x.map))continue;
  seen.add(x.id);items.push({id:x.id,name:x.name,map:x.map,style:x.style==='ay'?'ay':'cr',leader:typeof x.leader==='string'?x.leader:'',online:x.online===true||x.online===1,power:Number.isInteger(x.power)&&x.power>0&&x.power<=1e7?x.power:null});
 }
 if(!items.length)throw Error('No valid entries in nonempty catalog');
 return {kind:'published',items};
}
const num=(x,lo,hi)=>typeof x==='number'&&Number.isFinite(x)&&x>=lo&&x<=hi;
const engineNames=['mangonel','ballista','springald'];
const level=x=>Number.isInteger(x)&&x>=1&&x<=5;
export async function guestSnapshot(item,maps,defs,troops,signal,readSnapshot=null){
 if(!item||!UUID.test(item.id))throw Error('Bad castle ID');
 const c=readSnapshot?await readSnapshot(item.id,signal):await get(`castle/${item.id}`,signal);
 if(!c||c.id!==item.id||!maps.includes(c.map)||!safeName(c.name)||typeof c.data!=='string'&&typeof c.data!=='object')throw Error('Wrong snapshot');
 const d=typeof c.data==='string'?JSON.parse(c.data):c.data;
 if(!d||!Number.isInteger(d.n)||d.n<32||d.n>512||!Array.isArray(d.buildings)||d.buildings.length>900||!Array.isArray(d.people)||d.people.length>1800)throw Error('Unsafe snapshot size');
 const bidx=new Map(),buildings=[],bridges=new Map();
 for(const [index,r] of d.buildings.entries()){
  if(!Array.isArray(r)||r[0]!==0||!Object.hasOwn(defs,r[1])||!Number.isInteger(r[2])||!Number.isInteger(r[3]))continue;
  const b=defs[r[1]],kind=r[1];if(r[2]<1||r[3]<1||r[2]+b.w>=d.n||r[3]+b.d>=d.n)continue;
  let rise=num(r[5],0,1)?r[5]:1,meta=null;
  if(b.bridge&&r[10]!=null){
   if(Array.isArray(r[10])&&r[10].length===6){
    const [key,j,count,axis,t,ready]=r[10];
    if(typeof key==='string'&&key.length>0&&key.length<=120&&Number.isInteger(j)&&Number.isInteger(count)&&j>=0&&j<count&&count<=20&&[0,1].includes(axis)&&num(t,0,10000)&&[0,1].includes(ready)){
     const group=bridges.get(key)||{count,axis,ready,indices:new Set(),items:[],bad:false};
     if(group.count!==count||group.axis!==axis||group.ready!==ready||group.indices.has(j))group.bad=true;
     group.indices.add(j);group.items.push(buildings.length);bridges.set(key,group);meta=[key,j,count,axis,t,ready];
    }
   }
   if(!meta)rise=Math.min(rise,.99);
  }
  bidx.set(index,buildings.length);
  buildings.push([0,kind,r[2],r[3],num(r[4],1,1e6)?r[4]:undefined,rise,null,b.gate&&engineNames.includes(r[7])?r[7]:null,b.gate&&['open','shut'].includes(r[8])?r[8]:null,r[9]===1?1:0,meta]);
 }
 for(const g of bridges.values())if(g.bad||g.count!==g.indices.size||!g.ready||g.items.some(i=>buildings[i][5]<1))for(const i of g.items){buildings[i][10][5]=0;buildings[i][5]=Math.min(buildings[i][5],.99);}
 if(!buildings.some(b=>b[1]==='keep'))throw Error('No published keep');
 const people=[],pidx=new Map(),civilGuards=[],wanted=new Set(Array.isArray(d.civilGuards)?d.civilGuards.slice(0,220):[]);
 for(const [i,r] of d.people.entries()){
  if(!Array.isArray(r)||r[0]!==0||!['soldier','lord'].includes(r[1])||!Object.hasOwn(troops,r[2])||!num(r[3],-d.n,d.n)||!num(r[4],-d.n,d.n))continue;
  if(wanted.has(i)&&civilGuards.length<110)civilGuards.push(people.length);
  const post=Array.isArray(r[6])&&r[6].length===2&&r[6].every(x=>num(x,-d.n,d.n))?[...r[6]]:null;
  pidx.set(i,people.length);people.push([0,r[1],r[2],r[3],r[4],num(r[5],1,1e5)?r[5]:null,post]);
  if(people.length>=500)break;
 }
 const guard=new Set(civilGuards);
 const chainGates=(Array.isArray(d.chainGates)?d.chainGates:[]).slice(0,900).flatMap(r=>Array.isArray(r)&&bidx.has(r[0])&&buildings[bidx.get(r[0])][1]==='gate'&&[1,2].includes(r[1])?[[bidx.get(r[0]),r[1]]]:[]);
 const castleGuardRoofs=(Array.isArray(d.castleGuardRoofs)?d.castleGuardRoofs:[]).slice(0,220).flatMap(r=>Array.isArray(r)&&guard.has(pidx.get(r[0]))?[[pidx.get(r[0]),bidx.get(r[1])??-1]]:[]);
 const lv=Object.fromEntries(['keep','walls','harbor','harborStrength','siege','armor','drill','work','lord','horse','fire','spear','sword','archer'].filter(k=>level(d.lv?.[k])).map(k=>[k,d.lv[k]]));
 const treeV=typeof d.treeV==='number'||typeof d.treeV==='string'&&d.treeV.length<=40?d.treeV:null;
 const felled=Array.isArray(d.felled)?d.felled.slice(0,4096).filter(i=>Number.isInteger(i)&&i>=0&&i<100000):[];
 const preparedHarbors=(Array.isArray(d.preparedHarbors)?d.preparedHarbors:[]).slice(0,900).flatMap(r=>{
  if(c.map!=='arena'||!Array.isArray(r)||r.length!==7||!bidx.has(r[0])||buildings[bidx.get(r[0])][1]!=='shipyard'||!r.slice(1,3).every(v=>Number.isInteger(v)&&v>=0&&v<d.n)||!r.slice(3).every(v=>num(v,-d.n,d.n)))return [];
  return [[bidx.get(r[0]),...r.slice(1)]];
 });
 const autoDryParts=(Array.isArray(d.autoDryParts)?d.autoDryParts:[]).slice(0,900).flatMap(i=>c.map==='arena'&&bidx.has(i)?[bidx.get(i)]:[]);
 const style=c.style==='ay'?'ay':'cr';
 return {id:item.id,name:c.name,map:c.map,style,leader:typeof c.leader==='string'?c.leader:'',data:{n:d.n,buildings,people,civilGuards,castleGuardRoofs,chainGates,lv,treeV,felled,preparedHarbors,autoDryParts,side:{style}}};
}
