// Story-only victory sequence and historical cards. No new unit art or battle state.
const scenes=[
 {at:0,key:[-7,3,44,.85,.68]},
 {at:1.8,key:[0,0,20,-.37,.52]},
 {at:4.4,key:[0,0,15,-.67,.42]},
 {at:6.0,key:[-4,0,31,-.79,.59]}
];
const shade=t=>{t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);};
const clear=x=>x.hidden=true;
export function makeHattinEnding({W,cam,crowd,S,root,title,skip,hist,histTitle,histNote,histBody,histNext,onResult,copy,call,hasNext=()=>false,openNext=()=>{},nextLabel="",interlude=null}){
 let phase='idle',fin=false,last=0,t=0,step=0,figs=[],anchor=[0,0];
 function textPhase(){
  histTitle.textContent=copy(step===0?'hattinAfterHattin':'hattinAfterJerusalem');
  histBody.textContent=copy(step===0?'hattinAfterHattinBody':'hattinAfterJerusalemBody');
  histNote.hidden=step===0;histNote.textContent=copy('hattinNotPlayable');
  histNext.textContent=copy(step===0?'hattinContinueHistory':'hattinSeeResult');hist.dataset.page=String(step+1);
  if(step===1&&hasNext()){histNote.hidden=true;histNext.textContent=nextLabel;}
 }
 function clearFig(){for(const f of figs)crowd.remove(f);figs=[];}
 function dismissVisual(){root.hidden=true;document.body.classList.remove('hattin-film');clearFig();}
 function history(at=0){if(phase==='victory')dismissVisual();phase='history';step=at===1?1:0;hist.hidden=false;document.body.classList.add('hattin-film');textPhase();histNext.focus();}
 function result(){if(phase==='victory')dismissVisual();clear(hist);document.body.classList.remove('hattin-film');phase='result';onResult();}
 function next(){if(step===0){step=1;if(interlude&&fin)interlude(()=>{hist.hidden=false;textPhase();histNext.focus();});else textPhase();}else if(hasNext())openNext();else result();}
 function begin(){
  if(fin)return;fin=true;phase='victory';t=0;last=performance.now();
  const [rx,rz]=S.sides[0].rally;anchor=[rx+14,rz+6];
  const kinds=S.people.filter(p=>p.side===0&&p.role==='soldier'&&!p.dead&&!p.down&&!p.fig?.k?.mounted&&!p.docked&&p.fig?.name&&/^(ay-(spear|sword|archer|lord))/.test(p.fig.name));
  // Retain the victor's surviving class mix without teleporting combatants or resurrecting Saladin.
  const n=Math.min(kinds.length,20);for(let i=0;i<n;i++){
    const x=anchor[0]+(i%5-2)*2.06,z=anchor[1]+((i/5)|0)*-1.81;
    const f=crowd.add(kinds[i].fig.name,x,W.groundHeight(x,z),z);f.pose='cheer';f.rot=.55;f.walk=0;figs.push(f);
  }
  root.hidden=false;root.dataset.shot='banner';root.dataset.frames='0';title.textContent=copy('hattinVictoryTitle');document.body.classList.add('hattin-film');skip.focus();call();
 }
 function tick(dt){
  if(phase!=='victory')return false;const now=performance.now(),delta=Math.min(1,Math.max(0,(now-last)/1000));last=now;
  if(document.hidden)return true;
  t+=delta;root.dataset.frames=String(Math.round(t*30));root.dataset.shot=t<1.8?'banner':t<4.4?'cheer':'pullback';
  let i=0;while(i<scenes.length-2&&t>scenes[i+1].at)i++;
  const a=scenes[i],b=scenes[i+1],k=shade((t-a.at)/(b.at-a.at));
  for(const [j,name] of ['tx','tz','dist','yaw','pitch'].entries())cam[name]=(j<2?anchor[j]:0)+a.key[j]+(b.key[j]-a.key[j])*k;
  cam.goal=null;cam.ty=undefined;
  if(t>=scenes.at(-1).at)history();return true;
 }
 skip.onclick=()=>history();histNext.onclick=next;
 document.addEventListener('visibilitychange',()=>{last=performance.now();});
 return {begin,history,result,tick,rewind:()=>history(),playing:()=>phase==='victory',over:()=>phase==='history',checkBack:()=>{if(phase==='victory'){result();return true;}if(phase==='history'){if(step>0){history(0);}else if(fin){result();}else{clear(hist);document.body.classList.remove('hattin-film');phase='idle';return false;}return true;}return false;}};
}
