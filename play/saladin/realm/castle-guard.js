// Local-only prototype. There are no production endpoints in this module.
export const LOCAL_SLOT='saladin-oncastle-1';
const META='saladin-oncastle-guard-local-v1';
import {castleSnapshot} from './online.js?v=b140-guard-candidate';
export const project=castleSnapshot;
const canonical=v=>Array.isArray(v)?'['+v.map(canonical).join(',')+']':v&&typeof v==='object'?'{'+Object.keys(v).filter(k=>v[k]!==undefined).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}':JSON.stringify(v??null);
const same=(a,b)=>canonical(a)===canonical(b);
const asSave=s=>s&&Array.isArray(s.sides)&&s.sides.length===2&&Array.isArray(s.people)&&Array.isArray(s.buildings);
export function guard({storage=localStorage, transport, sourceKey='saladin-save-1'}) {
  let active=null, initial=null, running=false;
  const read=k=>{try{return JSON.parse(storage.getItem(k)||'null');}catch{return null;}};
  const put=(k,v)=>storage.setItem(k,JSON.stringify(v));
  const status=(id,rev,pending=false)=>({id,rev,...(pending?{pending:true}:{})});
  const attach=(p,rev,legacy,save,{pending=false,fresh=false}={})=>{active={id:p.id,rev,legacy,pending:legacy&&pending,fresh};return {kind:'ready',save,legacy};};
  async function open(p){
    active=null;initial=null;
    if(!p?.id||!p.secret)return {kind:'no-profile'};
    let current;try{current=await transport('read',p,{});}catch{return {kind:'offline'};}
    const prior=read(META), separate=read(LOCAL_SLOT);
    const legacy=current.legacy===true;
    if (asSave(separate) && prior?.id===p.id && (current.enrolled || legacy)){
      if(prior.rev===current.rev)return attach(p,current.rev,legacy,separate,{pending:prior.pending===true,fresh:!current.published});
      // A successful save may reach the server just before Android closes the page or drops the response.
      // Reattach only when the server already has exactly this local castle's public projection.
      // Different publications or accounts still require conflict handling, never a write here.
      if(Number.isSafeInteger(prior.rev) && Number.isSafeInteger(current.rev) && current.rev>prior.rev && current.published && same(project(separate),current.published)){
        try{put(META,status(p.id,current.rev));}catch{return {kind:'storage'};}
        return attach(p,current.rev,legacy,separate);
      }
    }
    // Never overwrite a local fork for a different or stale account; it is recoverable.
    if (separate!==null && (sourceKey!==LOCAL_SLOT || prior!==null)) return {kind:'conflict'};
    const shared=read(sourceKey);
    if(current.published && (!asSave(shared)||!same(project(shared),current.published)))return {kind:'conflict'};
    if(!current.published&&asSave(shared)&&!legacy)return {kind:'conflict'}; // a pilot must explicitly manage which castle to migrate
    const adopted=current.published&&asSave(shared)?shared:null; // for a new guest, keep the campaign separate and untouched
    let enrolled=current;
    try{if(!current.enrolled&&!legacy)enrolled=await transport('enroll',p,{expected:current.rev,published:current.published});}catch(e){return {kind:e.status===409?'conflict':'offline'};}
    if(enrolled.rev==null)return {kind:'offline'};
    try{if(adopted)put(LOCAL_SLOT,adopted);put(META,status(p.id,enrolled.rev));}catch{return {kind:'storage'};}
    return attach(p,enrolled.rev,legacy,adopted,{fresh:!current.published});
  }
  function baseline(data){if(active&&initial===null)initial=canonical(project(data));}
  async function write(p,data,{quiet=false,name,style,leader}={}){
    if (!active||p?.id!==active.id)return {kind:'held'};
    const body=project(data), mark=canonical(body), opened=active;
    if (opened.legacy) {
      opened.lastLocal=mark;
      if (initial!==null && initial!==mark && !opened.pending) {
        try{put(META,status(p.id,opened.rev,true));opened.pending=true;}catch{return {kind:'storage'};}
      }
      if(quiet)return {kind:'local-only'};
    }
    if(running)return {kind:'held'};
    if (initial!==null && initial===mark && !(opened.legacy&&(opened.pending||opened.fresh)))return {kind:'unchanged'};
    // First background callback only establishes the local restored-engine baseline.
    if (initial===null && quiet){baseline(data);return {kind:'unchanged'};}
    const expected=opened.rev;running=true;
    try{const r=await transport('write',p,{expected,body,name,style,leader,...(opened.legacy?{legacy:true}:{})});if(active!==opened||opened.rev!==expected)return {kind:'held'};
      const pending=opened.legacy&&opened.lastLocal!==mark;
      put(META,status(p.id,r.rev,pending));opened.rev=r.rev;opened.pending=pending;opened.fresh=false;initial=mark;return {kind:'synced'};
    }catch(e){if(e.status===409){active=null;return {kind:'conflict'};}return {kind:'offline'};}
    finally{running=false;}
  }
  return {open,write,baseline,isOpen:p=>!!active&&active.id===p?.id};
}
