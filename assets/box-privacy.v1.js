/* Box Games first-party consent v1. Analytics only. No advertising SDK or IAB API. */
(()=>{'use strict';
  const key='bg_privacy_v1', measurement='G-VQQ0YD6HRC', disable='ga-disable-'+measurement, lifetime=180*24*60*60*1000;
  const locale=(document.documentElement.lang||'en').split('-')[0];
  const messages={
    en:['Privacy settings','We use browser storage to run Box Games and remember your choices. With your permission, we use Google Analytics to count visits and understand which pages and games people use. You can play without allowing analytics.','Allow analytics','Reject optional use','Withdraw analytics consent','Cookie policy','Your choice was saved.','Your browser sent a privacy opt-out signal. Optional tracking stays off.','Analytics is off.','Analytics is allowed on this browser.'],
    ar:['إعدادات الخصوصية','بنستخدم التخزين في متصفحك لتشغيل بوكس جيمز وحفظ اختياراتك. لو وافقت، هنستخدم Google Analytics علشان نقيس الزيارات ونعرف الصفحات والألعاب اللي الناس بتستخدمها. تقدر تلعب من غير ما تسمح بقياس الزيارات.','السماح بقياس الزيارات','رفض الاستخدام الاختياري','سحب الموافقة على قياس الزيارات','سياسة ملفات تعريف الارتباط','تم حفظ اختيارك.','المتصفح أرسل إشارة لرفض مشاركة البيانات. القياس الاختياري هيفضل مقفول.','قياس الزيارات مقفول.','قياس الزيارات مسموح على المتصفح ده.'],
    fr:['Paramètres de confidentialité','Box Games utilise le stockage de votre navigateur pour faire fonctionner le site et mémoriser vos choix. Si vous l’acceptez, Google Analytics nous aide à compter les visites et à comprendre quelles pages et quels jeux sont utilisés. Vous pouvez jouer sans autoriser la mesure d’audience.','Autoriser la mesure d’audience','Refuser l’usage facultatif','Retirer mon consentement','Politique de cookies','Votre choix a été enregistré.','Votre navigateur a envoyé un signal de refus. Le suivi facultatif reste désactivé.','La mesure d’audience est désactivée.','La mesure d’audience est autorisée dans ce navigateur.']
  };
  const words=messages[locale]||messages.en, prefix=locale==='ar'||locale==='fr'?'/'+locale:'';
  const isFrame=window.top!==window, hasGPC=()=>navigator.globalPrivacyControl===true;
  const readingNotice=/^\/(?:ar\/|fr\/)?(?:privacy|cookie-policy|contact)(?:\/index\.html|\/)?$/.test(location.pathname);
  let didLoad=false, dialog, stateLabel, allowButton, withdrawButton, tag, focusBack=null, openedAt=null, heading=null;
  // Until valid consent is read, put Google Analytics in opt-out mode even if another local script tries to reference it.
  window[disable]=true;
  function read(){
    try {const v=JSON.parse(localStorage.getItem(key));const age=Date.now()-v?.at;return (v?.version===1&&Number.isSafeInteger(v.at)&&age>=0&&age<lifetime&&typeof v.analytics==='boolean')?v:null;}
    catch(_){return null;}
  }
  function purge(){
    const cookies=['_ga','_ga_'+measurement.split('-')[1]];
    const host=location.hostname;
    const domains=['']; if(host==='boxgames.online'||host.endsWith('.boxgames.online'))domains.push('; Domain=boxgames.online');
    for(const name of cookies)for(const domain of domains){try{document.cookie=name+'=; Max-Age=0; Path=/; SameSite=Lax'+domain;}catch(_){}}
  }
  function stop(){window[disable]=true;if(tag?.isConnected)tag.remove();purge();}
  function start(){
    if(didLoad||isFrame||hasGPC()||read()?.analytics!==true)return;
    didLoad=true;
    window[disable]=false;
    window.dataLayer=window.dataLayer||[];
    const queue=function(){window.dataLayer.push(arguments);};
    queue('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'granted'});
    queue('set','allow_google_signals',false);
    queue('set','allow_ad_personalization_signals',false);
    queue('js',new Date());
    queue('config',measurement,{allow_google_signals:false,allow_ad_personalization_signals:false});
    tag=document.createElement('script');tag.async=true;tag.src='https://www.googletagmanager.com/gtag/js?id='+measurement;document.head.append(tag);
  }
  function node(type,text,cl){const n=document.createElement(type);if(text)n.textContent=text;if(cl)n.className=cl;return n;}
  function paint(message){if(!dialog)return;const on=!hasGPC()&&read()?.analytics===true;stateLabel.textContent=hasGPC()?words[7]:message||(on?words[9]:words[8]);allowButton.hidden=hasGPC()||on;withdrawButton.hidden=!on;}
  function apply(){if(hasGPC()||read()?.analytics!==true)stop();else start();paint();}
  function restoreOffset(at){if(at&&(scrollX!==at.x||scrollY!==at.y))window.scrollTo({left:at.x,top:at.y,behavior:'instant'});}
  function quietFocus(el){if(el?.isConnected){try{el.focus({preventScroll:true});}catch(_){el.focus();}}}
  function close(){
    const at=openedAt, from=focusBack;
    openedAt=null;focusBack=null;
    if(dialog?.open)dialog.close();
    quietFocus(from);restoreOffset(at);
  }
  function save(analytics){
    const on=analytics&&!hasGPC();
    try{localStorage.setItem(key,JSON.stringify({version:1,at:Date.now(),analytics:on}));}catch(_){stop();paint(words[8]);close();return;}
    if(!on){const prior=didLoad;stop();close();if(prior)location.reload();return;}
    if(didLoad&&window[disable]){close();location.reload();return;}
    start();paint(words[6]);close();
  }
  function open(source=null){
    if(isFrame||!dialog||dialog.open||typeof dialog.showModal!=='function')return;
    openedAt={x:scrollX,y:scrollY};focusBack=source;
    paint();dialog.showModal();quietFocus(heading);restoreOffset(openedAt);
  }
  if(isFrame)return;
  function mount(){
    const placement=document.querySelector('[data-bg-privacy-mount]')||document.querySelector('footer')||document.body;
    const tools=node('div',null,'bg-privacy-tools');
    const btn=node('button',words[0],'bg-privacy-open');btn.type='button';btn.addEventListener('click',()=>open(btn));tools.append(btn);placement.append(tools);
    dialog=node('dialog',null,'bg-privacy-dialog');dialog.id='bg-privacy-choice';dialog.setAttribute('aria-labelledby','bg-privacy-title');
    const title=node('h2',words[0]);title.id='bg-privacy-title';title.tabIndex=-1;heading=title;
    const link=node('a',words[5]);link.href=prefix+'/cookie-policy/';
    stateLabel=node('p',null,'bg-privacy-state');stateLabel.setAttribute('role','status');
    const actions=node('div',null,'bg-privacy-actions');
    const buttons=[['allow',words[2],true],['deny',words[3],false],['withdraw',words[4],false]];
    for(const [id,text,on] of buttons){const el=node('button',text,'bg-privacy-option');el.dataset.choice=id;el.type='button';el.addEventListener('click',()=>save(on));actions.append(el);if(id==='allow')allowButton=el;if(id==='withdraw')withdrawButton=el;}
    dialog.append(title,node('p',words[1]),link,stateLabel,actions);document.body.append(dialog);
    document.addEventListener('click',event=>{const source=event.target?.closest?.('[data-bg-privacy-open]');if(source){event.preventDefault();open(source);}});
    dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
    apply();if(!readingNotice&&!read()&&!hasGPC())open();
  }
  window.addEventListener('storage',e=>{if(e.key===key||e.key===null){const prior=didLoad;apply();if(prior&&window[disable])location.reload();}});
  window.addEventListener('pageshow',()=>{const prior=didLoad;apply();if(prior&&window[disable])location.reload();});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
