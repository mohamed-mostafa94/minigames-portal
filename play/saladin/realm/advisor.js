const TASKS=[
 ['الكاميرا','زوّم أو لفّ الكاميرا عشان تشوف القلعة والطريق اللي جاي منه العدو.'],
 ['السور والبوابة','افتح السور التلقائي وراجع مكان البوابة قبل البناء. السور بيحمي القلعة، والبوابة بتخلّي الطريق مفتوح لجيشك.'],
 ['البرج والرماة','ابنِ برج وطلّع عليه الرماة. من فوق هيشوفوا العدو بدري ويدافعوا من بعيد.'],
 ['تثبيت الحرس','ادّي أمر اثبت مكانك للحرس. كده يمسكوا مكانهم وما يجروش ورا العدو.'],
 ['أول موجة','دافع عن السور في أول موجة. خلّي الرماة يغطّوا الطريق والحرس ثابت عند البوابة.']
];
// An Arabic-only, local training experience. The caller owns simulation and proof of each action.
export function makeAdvisor({portrait,inspect,hint,wave,onExit,gameMuted,voiceOn=()=>true}){
 const q=id=>document.getElementById(id),card=q('advisor-card'),voice=new Audio();
 voice.preload='none';
 let step=-1,mode='welcome',target=null,toastAt=0,spoken=-2,muted=false;
 try{muted=localStorage.getItem('saladin-advisor-mute')==='1';}catch{}
 const stop=()=>{voice.pause();if(voice.readyState)voice.currentTime=0;};
 const announce=(s)=>{q('advisor-toast').textContent=s;q('advisor-toast').hidden=false;toastAt=performance.now()+3850;};
 function play(){
  stop();if(mode!=='active'||step<0||muted||gameMuted()||document.hidden||!voiceOn())return;
  const url=new URL(`../sfx/advisor/0${step+1}.ogg`,import.meta.url).href;
  if(voice.src!==url)voice.src=url;
  voice.play().catch(()=>{}); // an explicit Replay tap is available if autoplay is restricted
 }
 const clear=()=>{if(target)target.classList.remove('advisor-aim');target=null;};
 const setText=(id,text)=>{if(q(id).textContent!==text)q(id).textContent=text;};
 const main=q('advisor-main'),mute=q('advisor-mute'),replay=q('advisor-replay');
 main.onclick=()=>{
  if(mode==='welcome'){mode='active';step=0;update();}
  else if(mode==='finished'||mode==='lost')onExit(mode==='lost');
  else if(step===4&&!inspect().waveStarted){if(!wave())announce('ملقيناش مكان واضح للموجة. جرّب تاني.');update();}
 };
 q('advisor-skip').onclick=()=>{stop();clear();onExit(false);};
 mute.onclick=()=>{muted=!muted;try{localStorage.setItem('saladin-advisor-mute',muted?'1':'0');}catch{} if(muted)stop();else play();update();};
 replay.onclick=()=>play();
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
 addEventListener('pagehide',stop);
 q('advisor-img').src=portrait();
 function finish(success){mode=success?'finished':'lost';stop();clear();update();}
 function update(){
  if(gameMuted()&&!voice.paused)stop();
  const x=inspect(),active=mode==='active';
  if(toastAt&&performance.now()>toastAt){q('advisor-toast').hidden=true;toastAt=0;}
  if(active&&x.done?.[step]){
   const prev=TASKS[step][0];
   if(step===4){announce(`✓ تمت مهمة ${prev}.`);finish(true);return;}
   step++;announce(`✓ تمت مهمة ${prev}. التالي: ${TASKS[step][0]}.`);
  }
  card.hidden=!!x.covered;
  card.classList.toggle('advisor-chip',active&&!!x.placing);
  const current=mode==='active'?TASKS[step]:null;
  setText('advisor-counter',current?`${(step+1).toLocaleString('ar-EG')} / ٥`:'');
  setText('advisor-caption',current?current[1]:mode==='welcome'?'خمس خطوات سريعة تتعلم بيهم تحمي قلعتك. دي ساحة تدريب منفصلة عن قلعتك.':mode==='lost'?'القلعة وقعت في التدريب. تقدر تعيد التدريب بأمان.':'صدّيت الموجة الأولى. قلعتك المحفوظة ما اتغيرتش.');
  setText('advisor-detail',current?(x.details?.[step]||''):'');
  main.hidden=!!current&&(step!==4||x.waveStarted);
  setText('advisor-main',mode==='welcome'?'ابدأ مع المستشار':mode==='finished'?'ارجع للقائمة':mode==='lost'?'أعد التدريب':'ابدأ الموجة');
  mute.hidden=!current;replay.hidden=!current;
  mute.disabled=gameMuted();replay.disabled=gameMuted()||muted;
  setText('advisor-mute',muted||gameMuted()?'🔇':'🔊');
  mute.setAttribute('aria-label',muted?'تشغيل صوت المستشار':'كتم صوت المستشار');mute.setAttribute('aria-pressed',String(muted));
  q('advisor-skip').hidden=mode==='finished';
  const aim=current&&!x.covered?hint(step):null;
  if(aim!==target){clear();if(aim){target=aim;target.classList.add('advisor-aim');}}
  // A dialog is in the browser top layer, so its real confirmation button is outlined in place.
  const d=document.querySelector('#auto-perimeter-dialog[open],#defensive-tower-chooser[open]');
  if(d&&current&&(step===1||step===2)){
   const b=d.querySelector(step===1?'[data-ap=start]:not(:disabled)':'[data-tower=tower]');
   if(b&&b!==target){clear();target=b;b.classList.add('advisor-aim');}
   if(!d.querySelector('.advisor-dialog-chip')){const chip=document.createElement('span');chip.className='advisor-dialog-chip';chip.textContent=`المستشار • ${TASKS[step][0]}`;(d.querySelector('header,.overlay-topline')||d.firstElementChild).append(chip);}
  }
  if(current&&spoken!==step){spoken=step;play();}
 }
 update();const t=setInterval(()=>{if(card.isConnected)update();else clearInterval(t);},180);
 return {update,finish,stop,step:()=>step};
}
