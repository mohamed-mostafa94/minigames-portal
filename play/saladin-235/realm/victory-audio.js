// One approved recording per victory. The game still owns the outcome.
export function makeVictoryAudio({muted=()=>false,onTrack=()=>{}}={}){
 const names=['fall_roar','takbir_film'],key='saladin-muslim-victory-clip-next';
 const media=new Audio();media.preload='none';
 let token=0,next=0;
 try{next=localStorage.getItem(key)==='1'?1:0;}catch{}
 function stop(){token++;media.onended=media.onerror=null;media.pause();}
 function play(){
  if(muted()||document.hidden)return false;
  stop();const run=token,i=next,name=names[i];
  media.volume=i===0?.75:.78;
  media.src=new URL(`../sfx/${name}.ogg`,import.meta.url).href;
  media.play().then(()=>{
   if(run!==token)return;
   next=1-i;try{localStorage.setItem(key,String(next));}catch{}
   onTrack(name);
  }).catch(()=>{if(run===token)stop();});
  return true;
 }
 addEventListener('pagehide',stop);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
 return {play,stop};
}
