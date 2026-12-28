// A separate Test identity; never read/import the production app's identity or save.
const STORAGE='saladin-test-published-profile-v1';
export const TEST_LIVE_ORIGIN='https://saladin-online.mmaa20020000.workers.dev';
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const TKN=/^[0-9a-f-]{72}$/;
const clean=v=>typeof v==='string'?v.trim().replace(/[\u0000-\u001f\u007f]/g,'').slice(0,24):'';
function isProfile(p){return UUID.test(p?.id||'')&&TKN.test(p?.secret||'')&&!!clean(p?.name);}
const limit=195000;
export function publicCastle(d){
 if(d?.testCastlePlaced!==true||d.v!==1||!Number.isInteger(d.n)||d.n<32||d.n>512||!/^[a-z]+$/.test(d.map)||!Array.isArray(d.buildings)||!Array.isArray(d.people)||!d.sides?.[0])throw Error('Build your Test castle first');
 const buildIndex=new Map(),b=[];for(const [i,row] of d.buildings.entries())if(row?.[0]===0){buildIndex.set(i,b.length);b.push(row.slice(0,11));}
 if(b.length>900)throw Error('Castle too large');
 if(!b.some(x=>x[1]==='keep'))throw Error('No keep to publish');
 const idx=new Set(Array.isArray(d.civilGuards)?d.civilGuards:[]),guard=[],rows=[],peopleIndex=new Map();
 const aboard=new Set((Array.isArray(d.ferryTrips)?d.ferryTrips:[]).flatMap(r=>Array.isArray(r?.[2])?r[2]:[]));
 for(const [i,p] of d.people.entries()){
  if(p?.[0]!==0||!['soldier','lord'].includes(p[1])||aboard.has(i))continue;
  peopleIndex.set(i,rows.length);
  if(p[1]==='soldier'&&idx.has(i)&&guard.length<110)guard.push(rows.length);
  rows.push(p.slice(0,7));if(rows.length>500)throw Error('Garrison too large');
 }
 const side={style:d.sides[0].style==='cr'?'cr':'ay'},leader=String(d.sides[0].leader||'').slice(0,20);
 const lv=Object.fromEntries(Object.entries(d.lv||{}).filter(([k,v])=>/^[a-z]+$/i.test(k)&&Number.isInteger(v)&&v>=1&&v<=5));
 const protectedPeople=new Set(guard);
 const roofs=Array.isArray(d.castleGuardRoofs)?d.castleGuardRoofs.flatMap(r=>Array.isArray(r)&&Number.isInteger(r[0])&&Number.isInteger(r[1])&&protectedPeople.has(peopleIndex.get(r[0]))?[[peopleIndex.get(r[0]),buildIndex.get(r[1])??-1]]:[]):[];
 const gates=Array.isArray(d.chainGates)?d.chainGates.flatMap(r=>Array.isArray(r)&&buildIndex.has(r[0])&&b[buildIndex.get(r[0])][1]==='gate'&&[1,2].includes(r[1])?[[buildIndex.get(r[0]),r[1]]]:[]):[];
 const arena=d.map==='arena';
 const preparedHarbors=arena&&Array.isArray(d.preparedHarbors)?d.preparedHarbors.flatMap(r=>Array.isArray(r)&&r.length===7&&r.every(Number.isFinite)&&buildIndex.has(r[0])?[[buildIndex.get(r[0]),...r.slice(1)]]:[]):[];
 const autoDryParts=arena&&Array.isArray(d.autoDryParts)?d.autoDryParts.flatMap(i=>buildIndex.has(i)?[buildIndex.get(i)]:[]):[];
 const data=JSON.stringify({preparedHarbors,autoDryParts,v:d.v,n:d.n,map:d.map,side,lv,buildings:b,people:rows,civilGuards:guard,castleGuardRoofs:roofs,chainGates:gates,treeV:d.treeV,felled:Array.isArray(d.felled)?d.felled.filter(Number.isInteger).slice(0,4096):[]});
 if(data.length>limit)throw Error('Castle too large');
 return {leader,style:side.style,map:d.map,power:b.reduce((n,x)=>n+(x[1]==='keep'?20:/wall|tower|gate/.test(x[1])?3:2),0)+rows.filter(x=>x[1]==='soldier').length*5,data};
}
export function makeTestLive({storage,fetcher=fetch,origin=TEST_LIVE_ORIGIN}){
 let writeBusy=false;
 const profile=()=>{try{const p=JSON.parse(storage.getItem(STORAGE)||'null');return isProfile(p)?p:null;}catch(_){return null;}};
 function auth(){const p=profile();if(!p)throw Error('No Test profile');return {id:p.id,secret:p.secret};}
 async function call(path,body,signal){
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),8500);
  const stop=()=>ctl.abort();if(signal?.aborted)stop();else signal?.addEventListener('abort',stop,{once:true});
  try{
   const r=await fetcher(origin+path,{method:body?'POST':'GET',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer', signal:ctl.signal,...(body?{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
   if(!r.ok||!r.headers.get('content-type')?.toLowerCase().startsWith('application/json'))throw Error('Online service unavailable');
   return r.json();
  }finally{clearTimeout(timer);signal?.removeEventListener('abort',stop);}
 }
 async function write(run){if(writeBusy)throw Error('Another online action is in progress');writeBusy=true;try{return await run();}finally{writeBusy=false;}}
 async function register(name,save=null){return write(async()=>{
  if(profile())throw Error('This installation already has a Test profile');
  if(storage.getItem(STORAGE))throw Error("A previous registration could not be confirmed; contact support before retrying");
  name=clean(name);if(!name)throw Error('Choose a display name');
  const s=save?.sides?.[0],leader=String(s?.leader||(s?.style==='cr'?'richard':'saladin')).slice(0,20),style=s?.style==='cr'?'cr':'ay';
  storage.setItem(STORAGE,JSON.stringify({pending:true}));
  const r=await call('/register',{name,leader,style});
  const p={id:r.id,secret:r.secret,name};if(!isProfile(p))throw Error('Registration could not be confirmed');
  storage.setItem(STORAGE,JSON.stringify(p));return {name};
 });}
 async function status(){
  const a=auth(), m=await call('/me?id='+a.id);
  if(typeof m.ready!=='boolean'&&![0,1].includes(m.ready))throw Error('Publication state could not be confirmed');
  return {ready:!!m.ready,name:clean(m.name)||profile().name, attacks:Array.isArray(m.attacks)?m.attacks.slice(0,10).filter(x=>typeof x.name==='string'&&x.name.length<=64&&Number.isFinite(x.at)):[]};
 }
 async function publish(save){return write(async()=>{
  const a=auth(),s=publicCastle(save),r=await call('/castle',{...a,...s});
  if(r.ok!==true)throw Error('Castle upload could not be confirmed');
  const w=await call('/ready',{...a,ready:true});
  if(w.ok!==true||w.ready!==true)throw Error('Roster status could not be confirmed');
  const m=await status();if(!m.ready)throw Error('Roster status could not be confirmed');return m;
 });}
 async function unpublish(){return write(async()=>{
  const w=await call('/ready',{...auth(),ready:false});
  if(w.ok!==true||w.ready!==false)throw Error('Roster status could not be confirmed');
  const m=await status();if(m.ready)throw Error('Roster status could not be confirmed');return m;
 });}
 const target=id=>{if(!UUID.test(id)||id===profile()?.id)throw Error('Unknown rival');return id;};
 const opponents=signal=>call('/opponents?n=6&id='+auth().id,null,signal);
 async function beginRanked(id){return write(async()=>{const a=auth(),r=await call('/raid-start',{...a,defender:target(id)});if(r.ok!==true)throw Error('Raid could not be confirmed');return a.id;});}
 async function finishRanked(id,won,account){return write(async()=>{const a=auth();if(a.id!==account)throw Error('Test profile changed');const r=await call('/result',{...a,defender:target(id),won:won===true});if(!Number.isFinite(r.delta)||!Number.isFinite(r.trophies))throw Error('Result could not be confirmed');return r;});}
 async function deletionCode(){return write(async()=>{const r=await call('/account/delete-code',{...auth(),confirm:true});if(typeof r.code!=='string'||r.code.length>150)throw Error('Deletion code could not be confirmed');return r.code;});}
 return {liveAuth:()=>{const p=profile();return p?{id:p.id,secret:p.secret}:null;},profile:()=>{const p=profile();return p?{id:p.id,name:p.name}:null;},pending:()=>{try{return !profile()&&!!storage.getItem(STORAGE);}catch{return false;}},status,register,publish,unpublish,opponents,beginRanked,finishRanked,deletionCode};
}
