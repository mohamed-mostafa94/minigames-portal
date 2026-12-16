/* Box Games first-party consent v1.1. Analytics only. No advertising SDK, no IAB API.
   v1.1 (Main, 15 Dec 2026 22:54, from Mohamed): the consent was a centred modal that took the
   middle of the screen and, when it opened or closed, moved the page. It is a small bar at the
   bottom now: one line, two small buttons, under 60px on a phone, and choosing never scrolls or
   reloads the page. */
(()=>{'use strict';
  const key='bg_privacy_v1', measurement='G-VQQ0YD6HRC', disable='ga-disable-'+measurement, lifetime=180*24*60*60*1000;
  const locale=(document.documentElement.lang||'en').split('-')[0];
  const messages={
    en:['Privacy settings','Analytics cookies only.','Allow','Reject','Withdraw','Cookie policy','Your choice was saved.','Your browser sent a privacy opt-out signal. Optional tracking stays off.','Analytics is off.','Analytics is allowed on this browser.','This browser is not saving your choice.'],
    ar:['إعدادات الخصوصية','كوكيز القياس بس.','سماح','رفض','سحب الموافقة','سياسة الكوكيز','تم حفظ اختيارك.','المتصفح أرسل إشارة لرفض مشاركة البيانات. القياس الاختياري هيفضل مقفول.','قياس الزيارات مقفول.','قياس الزيارات مسموح على المتصفح ده.','المتصفح ده مش بيحفظ اختيارك.'],
    fr:['Paramètres de confidentialité','Cookies de mesure uniquement.','Autoriser','Refuser','Retirer','Politique de cookies','Votre choix a été enregistré.','Votre navigateur a envoyé un signal de refus. Le suivi facultatif reste désactivé.','La mesure d’audience est désactivée.','La mesure d’audience est autorisée dans ce navigateur.','Ce navigateur n’enregistre pas votre choix.']
  };
  const words=messages[locale]||messages.en, prefix=locale==='ar'||locale==='fr'?'/'+locale:'';
  const isFrame=window.top!==window, hasGPC=()=>navigator.globalPrivacyControl===true;
  let didLoad=false, bar, stateLabel, allowButton, withdrawButton, tag, unsaved=false;
  window[disable]=true;
  function valid(v){const age=Date.now()-v?.at;return (v?.version===1&&Number.isSafeInteger(v.at)&&age>=0&&age<lifetime&&typeof v.analytics==='boolean')?v:null;}
  function cookieRaw(){try{const m=document.cookie.match(/(?:^|;\s*)bg_privacy_v1=([^;]*)/);return m?m[1]:null;}catch(_){return null;}}
  function read(){
    let raw=null;
    try{raw=localStorage.getItem(key);}catch(_){raw=null;}
    if(raw){try{const v=valid(JSON.parse(raw));if(v)return v;}catch(_){}}
    const c=cookieRaw();
    if(c){try{return valid(JSON.parse(decodeURIComponent(c)));}catch(_){return null;}}
    return null;
  }
  /* A phone browser that refuses site storage (in-app webviews, private tabs, "block all
     cookies") throws on setItem. Until v1.2 that path hid the bar and saved nothing, so the bar
     came back on every page. Now the choice goes to a first-party cookie as well, and if that is
     refused too the bar stays and says so instead of disappearing. */
  function writeCookie(payload){
    try{
      document.cookie='bg_privacy_v1='+encodeURIComponent(payload)+'; Max-Age='+Math.floor(lifetime/1000)+'; Path=/; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');
      return cookieRaw()!==null;
    }catch(_){return false;}
  }
  function purge(){
    const cookies=['_ga','_ga_'+measurement.split('-')[1]];
    const host=location.hostname;
    const domains=['']; if(host==='boxgames.online'||host.endsWith('.boxgames.online'))domains.push('; Domain=boxgames.online');
    for(const name of cookies)for(const domain of domains){try{document.cookie=name+'=; Max-Age=0; Path=/; SameSite=Lax'+domain;}catch(_){}}
  }
  function stop(){window[disable]=true;if(tag?.isConnected)tag.remove();tag=null;purge();}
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
  function paint(){
    if(!bar)return;
    const on=!hasGPC()&&read()?.analytics===true;
    if(stateLabel)stateLabel.textContent=unsaved?words[10]:(hasGPC()?words[7]:(on?words[9]:words[8]));
    if(allowButton)allowButton.hidden=hasGPC()||on;
    if(withdrawButton)withdrawButton.hidden=!on;
  }
  function apply(){if(hasGPC()||read()?.analytics!==true)stop();else start();paint();}
  function hide(){if(bar)bar.hidden=true;}
  function show(){if(bar){bar.hidden=false;bar.classList.toggle('bg-privacy-unsaved',unsaved);paint();}}
  function save(analytics){
    const on=analytics&&!hasGPC();
    const payload=JSON.stringify({version:1,at:Date.now(),analytics:on});
    let stored=false;
    try{localStorage.setItem(key,payload);stored=true;}catch(_){stored=false;}
    if(!stored)stored=writeCookie(payload);
    if(!on)stop(); else start();
    unsaved=!stored;
    if(bar)bar.classList.toggle('bg-privacy-unsaved',unsaved);
    if(stored)hide(); else {if(bar)bar.hidden=false;paint();}
  }
  if(isFrame)return;
  function mount(){
    const placement=document.querySelector('[data-bg-privacy-mount]')||document.querySelector('footer')||document.body;
    const tools=node('div',null,'bg-privacy-tools');
    const openBtn=node('button',words[0],'bg-privacy-open');openBtn.type='button';
    openBtn.addEventListener('click',show);
    tools.append(openBtn);placement.append(tools);

    bar=node('div',null,'bg-privacy-bar');bar.id='bg-privacy-choice';bar.hidden=true;
    bar.setAttribute('role','region');bar.setAttribute('aria-label',words[0]);
    const line=node('p',null,'bg-privacy-line');
    const link=node('a',words[5]);link.href=prefix+'/cookie-policy/';
    stateLabel=node('span',null,'bg-privacy-state');stateLabel.setAttribute('role','status');
    line.append(document.createTextNode(words[1]+' '),link,document.createTextNode(' '),stateLabel);
    const actions=node('div',null,'bg-privacy-actions');
    const allow=node('button',words[2],'bg-privacy-option');allow.dataset.choice='allow';allow.type='button';
    allow.addEventListener('click',()=>save(true));allowButton=allow;
    const deny=node('button',words[3],'bg-privacy-option');deny.dataset.choice='deny';deny.type='button';
    deny.addEventListener('click',()=>save(false));
    const withdraw=node('button',words[4],'bg-privacy-option');withdraw.dataset.choice='withdraw';withdraw.type='button';
    withdraw.addEventListener('click',()=>save(false));withdrawButton=withdraw;
    actions.append(allow,deny,withdraw);
    bar.append(line,actions);document.body.append(bar);
    document.addEventListener('click',event=>{const source=event.target?.closest?.('[data-bg-privacy-open]');if(source){event.preventDefault();show();}});
    apply();
    if(!read()&&!hasGPC())show();
  }
  window.addEventListener('storage',e=>{if(e.key===key||e.key===null)apply();});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
