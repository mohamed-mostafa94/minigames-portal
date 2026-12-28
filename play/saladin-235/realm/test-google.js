import {publicCastle} from './test-live-online.js';
const SERVICE='https://saladin-test-identity.mmaa20020000.workers.dev'; // Private Test profile service, never the production Online endpoint.
const KEY='saladin-test-google-session-v1';
const noncePattern=/^[a-f0-9]{64}$/;
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
export function makeTestGoogle({origin=SERVICE,storage=sessionStorage,fetcher=fetch,picker=window.TestGooglePicker}={}){
 let busy=false;
 const available=()=>!!origin&&typeof picker?.postMessage==='function';
 const session=()=>{
  try{const p=JSON.parse(storage.getItem(KEY)||'null');if(p&&uuid.test(p.id)&&noncePattern.test(p.token)&&Number.isInteger(p.expires)&&p.expires>Date.now()/1000&&typeof p.name==='string'&&p.name.length>0&&p.name.length<=24)return p;}catch{}
  return null;
 };
 const forget=()=>storage.removeItem(KEY);
 async function send(path,body={},authorized=false,signal=null){
  if(!available())throw Error('Unavailable');
  const sessionToken=authorized?session()?.token:null;
  if(authorized&&!sessionToken)throw Error('Sign in again');
  const timeout=new AbortController(),timer=setTimeout(()=>timeout.abort(),8500),abort=()=>timeout.abort();
  if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
  try{
   const r=await fetcher(origin+path,{method:'POST',credentials:'omit',redirect:'error',cache:'no-store',referrerPolicy:'no-referrer',signal:timeout.signal,headers:{'Content-Type':'application/json',...(sessionToken?{Authorization:`Bearer ${sessionToken}`}:{})},body:JSON.stringify(body)});
   if(r.status===401&&authorized)forget();
   if(!r.ok||!r.headers.get('content-type')?.startsWith('application/json'))throw Error('Could not confirm request');
   return r.json();
  }finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
 }
 async function signIn(name){
  if(!available()||busy)throw Error('Unavailable');
  busy=true;
  try{
   const {nonce}=await send('/auth/start');if(!noncePattern.test(nonce))throw Error('Malformed request');
   const response=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{picker.onmessage=null;reject(Error('Picker timed out'));},185000);
    picker.onmessage=e=>{let m;try{m=JSON.parse(e.data);}catch{return;}if(m?.nonce!==nonce)return;clearTimeout(timer);picker.onmessage=null;resolve(m.idToken);};
    try{picker.postMessage(nonce);}catch(e){clearTimeout(timer);picker.onmessage=null;reject(e);}
   });
   if(typeof response!=='string'||response.length>10000)throw Error('Sign-in cancelled');
   const p=await send('/auth/finish',{nonce,idToken:response,name});
   if(!uuid.test(p?.id)||!noncePattern.test(p?.token)||!Number.isInteger(p.expires)||p.expires<=Date.now()/1000||typeof p.name!=='string'||p.name.length<1||p.name.length>24)throw Error('Invalid session');
   storage.setItem(KEY,JSON.stringify({id:p.id,token:p.token,expires:p.expires,name:p.name}));return {id:p.id,name:p.name};
  }finally{busy=false;}
 }
 async function close(path,body){try{const r=await send(path,body,true);if(r.ok!==true)throw Error('Could not confirm request');}finally{if(path==='/auth/signout')forget();}forget();}
 async function ready(flag){const r=await send('/app/ready',{ready:flag},true);if(r.ok!==true||r.ready!==flag)throw Error('Roster state unconfirmed');return status();}
 async function status(){const m=await send('/app/me',{},true);if(typeof m.ready!=='boolean')throw Error('Could not confirm profile');return m;}
 return {available,liveAuth:()=>{const p=session();return p?{bearer:p.token}:null;},profile:()=>{const p=session();return p?{id:p.id,name:p.name}:null;},signIn,signOut:()=>close('/auth/signout',{}),remove:()=>close('/auth/delete',{confirm:true}),status,register:null,pending:()=>false,
  opponents:signal=>send('/app/opponents',{},true,signal),snapshot:(id,signal)=>send('/app/castle/read',{id},true,signal),publish:async save=>{if((await send('/app/castle',publicCastle(save),true)).ok!==true)throw Error('Castle upload unconfirmed');return ready(true);},unpublish:()=>ready(false)};
}
