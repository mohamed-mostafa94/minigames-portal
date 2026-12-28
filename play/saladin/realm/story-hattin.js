import {playArabicStory} from './story-arabic-narration.js';
// Chapter-only cinematic accents and language tracks.
import { TRACKS } from './hattin-tracks.js?v=3';
export { TRACKS };
import { captionAt } from './hattin-captions.js?v=b233';
const clamp=x=>Math.max(0,Math.min(1,x));
const ease = x => {const t=clamp(x);return t*t*(3-2*t);};
const mix = (a,b,x) => a+(b-a)*x;
function cameraTo(cam,key,k){for(const [i,p] of ['tx','tz','dist','yaw','pitch'].entries())cam[p]=mix(key[0][i],key[1][i],k);}
export function makeHattinScene({W,cam,crowd,root,narration,caption,filmFade,filmTitle,onReady,locale,arabicTrack=null}) {
 let playing=false,last=0,elapsed=0,visual=[],clockStarted=false,usingAudio=false,cue=null,stage='',track=TRACKS.ar,run='ar',waited=0,lead,hero,speech=null;
 const modern=()=>run==='ar'?arabicTrack:null;
 narration.preload='auto';
 function select(){const lang=locale();run=TRACKS[lang]?lang:(TRACKS.en?'en':'ar');const a=modern();track=a?{file:a.audio,duration:a.duration,cues:a.sceneBeats,handoff:a.finalHandoffPhrase}:TRACKS[run];const src='sfx/'+track.file;if(!a&&narration.getAttribute('src')!==src)narration.src=src;}
 const paintCaption=line=>{if(line!==cue){caption.textContent=cue=line;caption.hidden=!line;}};
 const mark=(name)=>{if(stage!==name){stage=name;root.dataset.shot=name;}};
 function show(t){
  const marks=track.cues,end=track.duration;
  if(!modern())paintCaption(captionAt(run,t,track));
  const tMid=marks[2],tEnd=marks[3],marchSplit=Math.min(tMid-.55,marks[1]*.75+1.10);
  for(const {f,x,z,enemy,chief,actor,phase0} of visual){
   // The armies appear in different shots, not at different marching speeds.
   const start=enemy?0:tMid, stop=enemy?tMid:tEnd+.8;
   const travelled=1.41*Math.max(0,Math.min(t,stop)-start);
   f.x=x+(enemy?-travelled:travelled);f.z=z;f.y=W.groundHeight(f.x,f.z);
   f.walk=t>=start&&t<stop?1:0;
   f.rot=chief?1.10:enemy?-Math.PI/2:Math.PI/2;
   f.phase=phase0+travelled*Math.PI/.95;
   Object.assign(actor,{x:f.x,y:f.y,z:f.z,rot:f.rot});
  }
  let dark=0;
  if(t<marchSplit){
   // Wide fly-in and descent over the approach. Follow the lead rider rather than orbiting empty land.
   mark('approach');const k=ease(t/marchSplit);
   cameraTo(cam,[[lead.x+3.5,lead.z,54,.67,.69],[lead.x-2.2,lead.z+.3,23,-1.02,.27]],k);
   dark=(1-ease(t/.65))*.91;
  }else if(t<tMid){
   // At rider height, the front passes in profile as thirst becomes the point of the narration.
   mark('march');const k=ease((t-marchSplit)/(tMid-marchSplit));
   cameraTo(cam,[[lead.x-2.2,lead.z+.3,23,-1.02,.27],[lead.x+.8,lead.z-.8,17,-1.23,.22]],k);
   dark=ease((t-(tMid-.32))/.32)*.95;
  }else if(t<tEnd){
   mark('reveal');const k=ease((t-tMid)/(tEnd-tMid));
   cameraTo(cam,[[hero.x-.35,hero.z+.25,18,1.08,.50],[hero.x+.25,hero.z-.20,14,.80,.43]],k);
   dark=(1-ease((t-tMid)/.32))*.95;
  }else{
   // Pull out to the formation, then hold the chapter's name over the field before handing off.
   mark('title');const k=ease((t-tEnd)/Math.max(1.1,(end-tEnd)*.67));
   cameraTo(cam,[[hero.x+.25,hero.z-.20,14,.80,.43],[hero.x-4.2,hero.z+.25,32,.69,.56]],k);
   dark=.21*ease((t-tEnd)/.7);
  }
  cam.goal=null;cam.ty=undefined;
  filmFade.style.opacity=String(dark);filmTitle.hidden=stage!=='title';
 }
 function remove(){playing=false;if(speech){speech.close();speech=null;}else narration.pause();for(const {f} of visual)crowd.remove(f);visual=[];filmTitle.hidden=true;filmFade.style.opacity='0';}
 function finish(){if(!playing)return;remove();onReady();}
 function start(){
  if(playing)return;
  select();playing=true;usingAudio=false;clockStarted=false;elapsed=0;waited=0;stage='';last=performance.now();cue=null;
  caption.lang=modern()||run==='ar'?'ar':'en';caption.dir=caption.lang==='ar'?'rtl':'ltr';root.dataset.voice=run;delete root.dataset.voiceStatus;
  if(narration.readyState>0)narration.currentTime=0;
  for(const enemy of [true,false])for(let r=0;r<(enemy?8:7);r++)for(let c=0;c<5;c++){
   const chief=!enemy&&r===0&&c===2;
   const type=chief?'ay-lord':(enemy?'cr-':'ay-')+(r<2?'cav':(c%3===1?'archer':c%3===0?'spear':'sword'));
   const x=enemy?35+r*2.68+(c%2)*.35:-29-r*2.43,z=(enemy?11:-6)+(c-2)*2.10;
   const f=crowd.add(type,x,W.groundHeight(x,z),z);if(chief){hero=f;f.size=1.17;f.tint=1;f.pose='guard';}if(enemy&&r===0&&c===2)lead=f;
   visual.push({f,x,z,enemy,chief,phase0:((r*7+c*3)%13)*.305,actor:{id:visual.length+1,side:enemy?1:0,role:chief?'lord':'soldier',troop:type.split('-')[1],fig:f,x:f.x,y:f.y,z:f.z,rot:f.rot}});
  }
  root.dataset.phase='watch';show(0);
  if(modern()){speech=playArabicStory(narration,modern(),{onEnd:finish,onCaption:paintCaption,onUnavailable:()=>{root.dataset.voiceStatus='unavailable';}});return;}
  narration.play().then(()=>{if(!playing)return;usingAudio=true;clockStarted=true;}).catch(()=>{if(!playing)return;usingAudio=false;clockStarted=true;root.dataset.voiceStatus='unavailable';});
 }
 function tick(){
  if(!playing)return;const now=performance.now(),delta=Math.min(.15,Math.max(0,(now-last)/1000));last=now;
  if(document.hidden)return;
  if(speech){const sound=speech,t=sound.time();if(playing&&sound.active())show(t);return;}
  if(!clockStarted){waited+=delta;if(waited<2.5)return;clockStarted=true;}
  if(usingAudio&&!narration.paused&&!narration.ended)elapsed=Math.max(elapsed,narration.currentTime);
  else if(!usingAudio)elapsed+=delta;
  if(!usingAudio&&elapsed>=track.duration){finish();return;}show(elapsed);
 }
 narration.addEventListener('ended',()=>{if(!modern())finish();});
 narration.addEventListener('error',()=>{if(!modern()&&playing){usingAudio=false;clockStarted=true;root.dataset.voiceStatus='unavailable';}});
 function suspend(){if(speech)speech.suspend();else if(playing&&usingAudio)narration.pause();}
 function resume(){if(speech)speech.resume();else if(playing&&usingAudio){last=performance.now();narration.play().catch(()=>{usingAudio=false;});}}
 select();return {start,tick,finish,remove,suspend,resume,suspendArabic:()=>speech?.suspend(),resumeArabic:()=>speech?.resume(),active:()=>playing,roster:()=>visual.map(o=>o.actor)};
}
