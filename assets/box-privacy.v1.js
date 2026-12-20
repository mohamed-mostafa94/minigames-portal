/* Box Games first-party consent v1.1. Analytics only: this bar controls Google Analytics and nothing else.
   It does NOT cover advertising. Page ads come from Playgama (assets/pg-ads.v2.js), which
   loads on its own, before any choice here, and is not gated by this bar.
   v1.1 (Main, 15 Dec 2026 22:54, from Mohamed): the consent was a centred modal that took the
   middle of the screen and, when it opened or closed, moved the page. It is a small bar at the
   bottom now: one line, two small buttons, under 60px on a phone, and choosing never scrolls or
   reloads the page. */
(()=>{'use strict';
  const key='bg_privacy_v1', measurement='G-VQQ0YD6HRC', disable='ga-disable-'+measurement, lifetime=180*24*60*60*1000;
  const locale=(document.documentElement.lang||'en').split('-')[0];
  const messages={
    en:['Privacy settings','We use Google Analytics to count visits. Ads inside the games come from Playgama and are not ours.','Continue','Go back','You are free to choose - want to continue? Continue. Want to go back? Go back.','Cookie policy','Your choice was saved.','Your browser sent a privacy opt-out signal. Optional tracking stays off.','Analytics is on.','Analytics is allowed on this browser.','This browser is not saving your choice.'],
    ar:['إعدادات الخصوصية','بنستخدم Google Analytics لعدّ الزوار. الإعلانات جوّه الألعاب بتيجي من Playgama ومش بتاعتنا.','تمام، كمّل','رجوع','ليك حرية الاختيار — عايز تكمّل؟ كمّل. عايز ترجع؟ ارجع.','سياسة الخصوصية','تم حفظ اختيارك.','المتصفح أرسل إشارة لرفض مشاركة البيانات. القياس الاختياري هيفضل مقفول.','قياس الزيارات شغال.','قياس الزيارات مسموح على المتصفح ده.','المتصفح ده مش بيحفظ اختيارك.'],
    fr:['Paramètres de confidentialité','Nous utilisons Google Analytics pour compter les visites. Les publicités dans les jeux viennent de Playgama et ne sont pas les nôtres.','Continuer','Revenir','Vous êtes libre de choisir — continuer ? Continuer. Revenir ? Revenir.','Politique de cookies','Votre choix a été enregistré.','Votre navigateur a envoyé un signal de refus. Le suivi facultatif reste désactivé.','La mesure d’audience est active.','La mesure d’audience est autorisée dans ce navigateur.','Ce navigateur n’enregistre pas votre choix.']
  };
  const words=messages[locale]||messages.en, prefix=locale==='ar'||locale==='fr'?'/'+locale:'';
  /* v2 (Main, 17 Dec 2026): ads need their own consent, and only where the law asks for it.
     /api/geo answers "is this visitor in the EU/EEA/UK" - the browser cannot read CF-IPCountry,
     so the Function does. Gated visitors get a three-choice bar before the Playgama SDK may
     load; everyone else is granted at once and never sees it. A failed geo call counts as
     gated: one extra tap beats writing identifiers without consent. */
  const adsKey='bg_ads_v1';
  const gate={
    en:['Accept all','Analytics only','Reject','We use analytics and a game ad network (Playgama). Choose what may load.'],
    ar:['قبول الكل','تحليلات فقط','رفض','بنستخدم تحليلات وشبكة إعلانات ألعاب (Playgama). اختار إيه اللي يتحمّل.'],
    fr:['Tout accepter','Mesure uniquement','Refuser','Nous utilisons la mesure d’audience et une régie publicitaire de jeux (Playgama). Choisissez ce qui peut se charger.']
  };
  const gateWords=gate[locale]||gate.en;
  const isFrame=window.top!==window, hasGPC=()=>navigator.globalPrivacyControl===true;
  let didLoad=false, bar, stateLabel, allowButton, withdrawButton, tag, unsaved=false;
  let gated=true, adsChosen=false, gateMode=false, lineEl, actionsEl, gateActions;
  window[disable]=true;
  function valid(v){const age=Date.now()-v?.at;return (v?.version===1&&Number.isSafeInteger(v.at)&&age>=0&&age<lifetime&&typeof v.analytics==='boolean')?v:null;}
  function cookieRaw(key){try{const m=document.cookie.match(new RegExp('(?:^|;\\s*)'+(key||'bg_privacy_v1')+'=([^;]*)'));return m?m[1]:null;}catch(_){return null;}}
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
  function writeCookie(payload,key){
    try{
      document.cookie=(key||'bg_privacy_v1')+'='+encodeURIComponent(payload)+'; Max-Age='+Math.floor(lifetime/1000)+'; Path=/; SameSite=Lax'+(location.protocol==='https:'?'; Secure':'');
      return cookieRaw()!==null;
    }catch(_){return false;}
  }
  function readAds(){
    const parse=v=>{try{const o=JSON.parse(v);return (o&&o.version===1&&Number.isSafeInteger(o.at)&&typeof o.ads==='boolean')?o:null;}catch(_){return null;}};
    let raw=null;
    try{raw=localStorage.getItem(adsKey);}catch(_){raw=null;}
    if(raw){const v=parse(raw);if(v)return v;}
    const c=cookieRaw(adsKey);
    return c?parse(decodeURIComponent(c)):null;
  }
  function writeAds(allow){
    const payload=JSON.stringify({version:1,at:Date.now(),ads:allow});
    let stored=false;
    try{localStorage.setItem(adsKey,payload);stored=true;}catch(_){stored=false;}
    if(!stored)stored=writeCookie(payload,adsKey);
    return stored;
  }
  /* A reject has to undo what an earlier visit already wrote: the SDK sets these before any ad
     arrives (measured 17 Dec on a clean profile), and leaving them behind would keep the
     identifier we were told not to use. */
  function purgeAds(){
    const host=location.hostname;
    const domains=['']; if(host==='boxgames.online'||host.endsWith('.boxgames.online'))domains.push('; Domain=boxgames.online');
    for(const name of ['pg_ppid','pg_sdk_uac'])for(const domain of domains){
      try{document.cookie=name+'=; Max-Age=0; Path=/; SameSite=Lax'+domain;}catch(_){}
    }
    for(const name of ['_pubcid','_pubcid_cst','_pubcid_exp']){try{localStorage.removeItem(name);}catch(_){}}
  }
  function setAds(allow){
    adsChosen=true;
    writeAds(allow);
    window.bgAdsConsent=allow?'granted':'denied';
    if(!allow)purgeAds();
    try{window.dispatchEvent(new CustomEvent('bg-ads-decision',{detail:{ads:allow}}));}catch(_){}
  }
  function purge(){
    const cookies=['_ga','_ga_'+measurement.split('-')[1]];
    const host=location.hostname;
    const domains=['']; if(host==='boxgames.online'||host.endsWith('.boxgames.online'))domains.push('; Domain=boxgames.online');
    for(const name of cookies)for(const domain of domains){try{document.cookie=name+'=; Max-Age=0; Path=/; SameSite=Lax'+domain;}catch(_){}}
  }
  /* v3 (Main, 18 Dec 2026 19:40, from Mohamed: "جوجل يعدّ كل الزوار حتى لو ماوافقش"): the tag
     loads for every visitor. stop() survives only for GPC, the browser's own opt-out, which Main
     kept. There is no refusal path left: no withdraw, no ga-disable, no purge. */
  function stop(){window[disable]=true;if(tag?.isConnected)tag.remove();tag=null;}
  function start(){
    if(didLoad||isFrame||hasGPC())return;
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
  function apply(){if(hasGPC())stop();else start();paint();}
  function hide(){if(bar)bar.hidden=true;reserve();}
  /* 2026-12-20 (from Mohamed): the bar never covers a card. While it is on screen the page
     reserves its height at the bottom, so the last row of cards stays reachable. */
  function reserve(){const h=(bar&&!bar.hidden)?bar.offsetHeight:0;document.documentElement.style.setProperty('--bg-privacy-h',h+'px');}
  function show(){if(bar){bar.hidden=false;bar.classList.toggle('bg-privacy-unsaved',unsaved);paint();reserve();}}
  function save(analytics){
    const on=analytics&&!hasGPC();
    const payload=JSON.stringify({version:1,at:Date.now(),analytics:on});
    let stored=false;
    try{localStorage.setItem(key,payload);stored=true;}catch(_){stored=false;}
    if(!stored)stored=writeCookie(payload);
    start();
    unsaved=!stored;
    if(bar)bar.classList.toggle('bg-privacy-unsaved',unsaved);
    /* 2026-12-20 (from Mohamed): the button works even when the browser refuses to store
       anything - it closes the bar at once and the choice is simply not remembered. Storage
       is a convenience, never a condition for the bar to close. */
    hide();
  }
  function paintGate(){
    if(!bar)return;
    bar.classList.add('bg-privacy-gate');
    if(lineEl){lineEl.textContent=words[1]+' ';const link=node('a',words[5]);link.href=prefix+'/cookie-policy/';lineEl.append(link);}
    if(actionsEl)actionsEl.hidden=true;
    if(gateActions)gateActions.hidden=true;
  }
  function applyGate(){
    const stored=readAds();
    if(stored){adsChosen=true;setAds(stored.ads);if(!read()&&!hasGPC())show();return;}
    /* 2026-12-19 (Main): a visitor who was never asked must not carry a stored "yes". This used to
       call setAds(true), which wrote bg_ads_v1 {ads:true} into their browser and set bgAdsConsent
       to granted - a consent nobody gave. The ad code does not read either value, so the ads run
       exactly as before; what changes is the record: nothing is written until the visitor clicks. */
    if(!gated){adsChosen=false;window.bgAdsConsent='unknown';if(!read()&&!hasGPC())show();return;}
    gateMode=true;
    if(bar){bar.hidden=false;paintGate();reserve();}
  }
  /* The visitor's country decides whether the gate exists at all. No answer, a slow answer and a
     broken answer all mean gated: one tap too many is cheaper than an identifier we were not
     allowed to write. */
  function fetchGeo(){
    if(typeof fetch!=='function'){gated=true;applyGate();return;}
    let ctl=null, timer=0;
    try{ctl=typeof AbortController==='function'?new AbortController():null;}catch(_){ctl=null;}
    if(ctl)timer=setTimeout(()=>{try{ctl.abort();}catch(_){}},1500);
    fetch('/api/geo',{cache:'no-store',credentials:'same-origin',signal:ctl?ctl.signal:undefined})
      .then(r=>r.ok?r.json():null)
      .then(j=>{clearTimeout(timer);gated=!(j&&j.gated===false);applyGate();})
      .catch(()=>{clearTimeout(timer);gated=true;applyGate();});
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
    const line=node('p',null,'bg-privacy-line');lineEl=line;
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
    /* 2026-12-19 (Main, from Mohamed): the two buttons promised a choice that had no effect -
       save() called start() on both paths, so analytics loaded either way. They are gone; the
       sentence states what actually happens. */
    /* 2026-12-19 (Main, from Mohamed): this is a notice with a way out, not a consent question.
       Continue closes the bar and changes nothing; Go back returns to the previous page. Neither
       writes a record and neither touches the ads or the analytics. */
    /* 2026-12-20 (from Mohamed): one line of text and two buttons. The second sentence
       (words[4]) left the bar; the same words still open the choice from the privacy button. */
    const cont=node('button',words[2],'bg-privacy-option');cont.type='button';
    cont.addEventListener('click',()=>{save(true);});
    const back=node('button',words[3],'bg-privacy-option');back.type='button';
    back.addEventListener('click',()=>{save(false);if(history.length>1)history.back();else location.href='/';});
    actions.append(cont,back);actionsEl=actions;
    /* The gate has three answers and only exists where /api/geo says consent is required. It sits
       on its own row under the text: measured at 390 on 17 Dec 2026, three buttons beside the text
       squeeze it to 92px wide (bar 146px); under it the bar is 77px, which Main approved. */
    gateActions=node('div',null,'bg-privacy-actions bg-privacy-gate-actions');
    gateActions.hidden=true;
    const all=node('button',gateWords[0],'bg-privacy-option');all.dataset.choice='all';all.type='button';
    all.addEventListener('click',()=>{save(true);setAds(true);});
    const ana=node('button',gateWords[1],'bg-privacy-option');ana.dataset.choice='analytics';ana.type='button';
    ana.addEventListener('click',()=>{save(true);setAds(false);});
    const no=node('button',gateWords[2],'bg-privacy-option');no.dataset.choice='reject';no.type='button';
    no.addEventListener('click',()=>{save(false);setAds(false);});
    gateActions.append();
    bar.append(line,actions,gateActions);document.body.append(bar);
    document.addEventListener('click',event=>{const source=event.target?.closest?.('[data-bg-privacy-open]');if(source){event.preventDefault();show();}});
    apply();
    /* which bar shows depends on the country, so nothing shows until /api/geo answers */
    fetchGeo();
  }
  window.addEventListener('storage',e=>{if(e.key===key||e.key===null)apply();});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
/* v1.1.1 (19 Dec 2026, Main): the file bytes are the cache key, so this comment is what gives the
   corrected wording a URL the edge has never served. Nothing else in this file changed. */
