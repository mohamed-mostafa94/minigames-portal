// Recovery lives in an explicit, account-scoped, device-only draft, separate from the active Online save.
const MAPS=new Set(['green','hattin','jerusalem','acre','kerak','damietta']);
export function draftKey(owner,kind){
  if(typeof owner!=='string'||!/^[a-zA-Z0-9_-]{1,128}$/.test(owner)||!['device','published'].includes(kind))return null;
  return `saladin-oncastle-recovery-v1.${owner}.${kind}`;
}
export const recoveryMap=x=>MAPS.has(x)?x:'green';
export const isDraft=value=>value&&Array.isArray(value.sides)&&value.sides.length===2&&Array.isArray(value.buildings)&&Array.isArray(value.people);
const finite=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
const n=(x,min,max,initial)=>finite(x,min,max)?x:initial;
// Only fields available in the published raid snapshot can be recovered. Never reconstruct private orders or queues.
export function fromPublished(pub,{defaults,buildings,units,levels,leaders,resources,lang}){
  if(!pub||pub.v!==1||!Number.isInteger(pub.n)||!finite(pub.n,32,512)||!MAPS.has(pub.map)||!pub.side||!Array.isArray(pub.people)||!Array.isArray(pub.buildings)||pub.people.length>2500||pub.buildings.length>2500)return null;
  const clean=[], people=[];
  for(const row of pub.buildings){
    if(!Array.isArray(row)||row[0]!==0||typeof row[1]!=='string'||!Object.hasOwn(buildings,row[1])||!Number.isInteger(row[2])||!Number.isInteger(row[3])||!finite(row[2],0,pub.n-1)||!finite(row[3],0,pub.n-1))return null;
    const [_,kind,i,j,hp,rise,grow,engine,mode,wall]=row;
    clean.push([0,kind,i,j,n(hp,1,1e7,buildings[kind].hp||1),n(rise,0,1,1),n(grow,0,1e5,0),typeof engine==='string'&&Object.hasOwn(buildings,engine)?engine:0,['open','shut'].includes(mode)?mode:0,wall===1?1:0]);
  }
  if(!clean.some(row=>row[1]==='keep'))return null;
  for(const r of pub.people){
    if(!Array.isArray(r)||r[0]!==0||!['soldier','lord'].includes(r[1])||typeof r[2]!=='string'||!Object.hasOwn(units,r[2])||!finite(r[3],-1024,1024)||!finite(r[4],-1024,1024))return null;
    if(r[1]==='soldier'&&r[2]==='lord')return null;
    const post=Array.isArray(r[6])&&r[6].length===2&&r[6].every(x=>finite(x,-1024,1024))?r[6].slice():null;
    people.push([0,r[1],r[1]==='lord'?'lord':r[2],r[3],r[4],n(r[5],1,1e7,units[r[2]].hp||1),post]);
  }
  const style=pub.side.style==='cr'?'cr':'ay', foe=style==='ay'?'cr':'ay';
  const self=defaults(0,style), rival=defaults(1,foe);
  const leader=Object.hasOwn(leaders,pub.side.leader)?pub.side.leader:(style==='ay'?'saladin':'richard');
  const foeLead=foe==='ay'?'saladin':'richard';
  const res=Object.fromEntries(Object.keys(resources).map(k=>[k,n(pub.side.res?.[k],0,1e7,0)]));
  const lv=Object.fromEntries(Object.keys(levels).map(k=>[k,Number.isInteger(pub.lv?.[k])?n(pub.lv[k],1,5,1):1]));
  const guards=Array.isArray(pub.civilGuards)?[...new Set(pub.civilGuards.filter(i=>Number.isInteger(i)&&i>=0&&people[i]?.[1]==='soldier'))].slice(0,110):[];
  return {v:1,n:pub.n,map:pub.map,t:0,diff:'normal',warN:1,goalI:0,lang,glory:0,battleN:0,giftT:0,record:{},lv,
    sides:[{...self,ai:false,leader,col:leaders[leader]?.col||self.col,res},{...rival,ai:false,leader:foeLead,col:leaders[foeLead]?.col||rival.col,lost:true}],buildings:clean,people,felled:[],...(guards.length?{civilGuards:guards}:{})};
}
