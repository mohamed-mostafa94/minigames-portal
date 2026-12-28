// Bundled files only. A chapter not listed keeps its live-rendered opening.
export const chapterVideo=Object.freeze({jerusalem:'img/jerusalem-chapter-film.mp4',tiberias:'img/story/tiberias.mp4',ascalon:'img/story/ascalon.mp4',acre:'img/story/acre.mp4',arsuf:'img/story/arsuf.mp4'});
// These are general lead-ins, not replacements for the Egypt and Jaffa scenes.
// 25 Dec 2026: the silent prologue lead-in (soldiers walking to a fort) is gone: he found it added nothing.
// 25 Dec 2026: the silent Jaffa lead-in is gone too; the chapter opens on its narrated intro.
export const preludeVideo=Object.freeze({});
// Only list checked and bundled voices. No placeholder speech in a released build.
export const answers=Object.freeze(['sfx/troops/troop-ack-01-my-lord.ogg','sfx/troops/troop-ack-03-ready-commander.ogg']);

export function quietFilm(el,src,span,onFinish){
 if(!src)return null;
 let closed=false;
 const close=()=>{
    if(closed)return;
    closed=true;el.onplaying=el.onerror=el.onloadedmetadata=el.onended=null;el.pause();el.hidden=true;
    el.removeAttribute('src');el.load();
 };
 const finish=()=>{if(!closed){close();onFinish?.();}};
 const play=()=>{if(!closed&&!el.ended)el.play().catch(finish);};
 el.hidden=true;el.muted=true;el.disableRemotePlayback=true;el.loop=false;
 el.onerror=el.onended=finish;el.onplaying=()=>{if(!closed)el.hidden=false;};
 el.onloadedmetadata=()=>{if(Number.isFinite(el.duration)&&Number.isFinite(span)&&span>0)el.playbackRate=Math.min(1.5,Math.max(.65,el.duration/span));};
 el.src=src;play();
 return {close,play,pause:()=>el.pause()};
}

export function troopVoice({muted,permitted=()=>true}){
 const audio=new Audio();audio.preload='none';audio.volume=.72;
 let at=-Infinity,index=0,seq=0;
 const stop=()=>{seq++;audio.pause();audio.removeAttribute('src');audio.load();};
 const say=()=>{
    const now=performance.now();
    if(!answers.length||muted()||document.hidden||!permitted()||now-at<1600)return false;
    at=now;const run=++seq;
    audio.pause();audio.src=answers[index];
    audio.play().then(()=>{if(run===seq)index=(index+1)%answers.length;}).catch(()=>{});
    return true;
 };
 addEventListener('pagehide',stop);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
 return {say,stop};
}
