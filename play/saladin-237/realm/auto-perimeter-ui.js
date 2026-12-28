import {editable} from './draft.js';
import { L } from './i18n.js';
const colors={clear:'#607f52',tree:'#2b5239',water:'#366d8f',building:'#9b6751',wall:'#87958a',gate:'#8d775a',tower:'#c4964b',mangtower:'#c4964b',volleytower:'#b091e7',road:'#be9f73',resource:'#65587f',blocked:'#344231'};
export function openAutoPerimeter({model,arabic,progress,confirm,stop,demo=false,guide='',lang='en',available=null,practice=false,onAdvice=null,free=false}){
 document.getElementById('auto-perimeter-dialog')?.remove();
 const d=document.createElement('dialog');d.id='auto-perimeter-dialog';d.dataset.plan=model?.reduced?'reduced':(model?.full?'full':'plain');d.dir=arabic?'rtl':'ltr';if(practice)d.dataset.practice='1';d.setAttribute('aria-labelledby','auto-perimeter-title');
 const t=(ar,en)=>arabic?ar:en;
 const header=model?.full?L('pFullPerimeter'):t('السور التلقائي','Automatic perimeter'), close=t('إغلاق','Close');
 d.innerHTML=`<header><b id="auto-perimeter-title">${header}</b><button type="button" id="ap-close" aria-label="${close}">×</button></header><div class="ap-body"></div>`;
 const body=d.querySelector('.ap-body');if(guide){const p=document.createElement('p');p.id='ap-training-guide';p.textContent=guide;body.append(p);}d.querySelector('#ap-close').onclick=()=>d.close();
 let selected=model?.initial,bounds=selected?.bounds,tower='',working=false,shrunk=0;
 // A suggested layout that fails verification must not be a dead end: try smaller rings (and existing towers only) before refusing.
 if(model&&selected&&!selected.ok&&!(practice&&model.full&&selected.reason==='entrances-not-verified')){
  const fit=fallbackLayout(model,bounds,tower);
  if(fit){selected=fit.plan;bounds=fit.bounds;tower=fit.tower;shrunk=fit.step;}
 }
 function shrinkBounds(b,step){
  if(!b)return null;const o={left:b.left+step,right:b.right-step,top:b.top+step,bottom:b.bottom-step};
  return o.right-o.left>=8&&o.bottom-o.top>=8?o:null;
 }
 function fallbackLayout(m,b0,t0){
  if(!b0)return null;
  for(let step=1;step<=16;step++){
   const b=shrinkBounds(b0,step);if(!b)break;
   const plan=m.replan(b,t0);if(plan?.ok&&plan.ops?.length)return {plan,bounds:b,tower:t0,step};
  }
  if(!m.full&&t0!==''){
   for(let step=0;step<=16;step++){
    const b=shrinkBounds(b0,step);if(!b)break;
    const plan=m.replan(b,'');if(plan?.ok&&plan.ops?.length)return {plan,bounds:b,tower:'',step};
   }
  }
  return null;
 }
 const state=document.createElement('output');state.id='ap-status';state.setAttribute('aria-live','polite');
 if(model){
  const c=document.createElement('canvas');c.id='ap-canvas';c.setAttribute('aria-label',t('خريطة معاينة السور والبوابة','Perimeter and gate preview map'));
  const v=model.viewport,w=v.right-v.left+1,h=v.bottom-v.top+1; c.width=w*5;c.height=h*5;body.append(c);
  const ctx=c.getContext('2d'),put=([x,z],fill)=>{if(x<v.left||x>v.right||z<v.top||z>v.bottom)return;ctx.fillStyle=fill;ctx.fillRect((x-v.left)*5,(z-v.top)*5,4.6,4.6);};
  const keys=document.createElement('p');keys.className='ap-key';keys.textContent=model.full?L('pFullLegend'):t('فاتح: سور • أزرق: بوابة • ذهبي: برج','Cream: wall • Cyan: gate • Gold: tower');body.append(keys,state);
  const controls=document.createElement('div');controls.className='ap-edits';body.append(controls);
  const composition=document.createElement('p');
  if(model.full){composition.textContent=L('pFullComposition');composition.id='ap-composition';body.append(composition);}
  else {
  const towerRow=document.createElement('label');towerRow.className='ap-tower';towerRow.append(t('البرج الدفاعي','Defensive tower'));
  const chooser=document.createElement('select');chooser.id='ap-tower-type';
  for(const [value,ar,en] of [['','الأبراج الموجودة بس','Existing towers only'],['mangtower','برج يرمي حجارة','Stone-throwing tower'],['volleytower','برج السهام التقيلة','Heavy-arrow tower']]){
   const o=document.createElement('option');o.value=value;o.textContent=t(ar,en);chooser.append(o);
  }
  towerRow.append(chooser);body.append(towerRow);
  chooser.onchange=()=>{tower=chooser.value;selected=tower?model.replan(bounds,tower):model.replan(bounds);paint();};
  }
  const actions=document.createElement('div');actions.className='ap-actions';d.append(actions);   // a footer under the scrolling body: the build button never leaves the screen
  const button=(key,label,click,target=controls)=>{const b=document.createElement('button');b.type='button';b.dataset.ap=key;b.textContent=label;b.onclick=click;target.append(b);return b;};
  for(const [k,ar,en] of [['left','يسار','Left'],['right','يمين','Right'],['top','فوق','Top'],['bottom','تحت','Bottom']])for(const n of [-1,1])button(k+':'+n,`${t(ar,en)} ${n===1?'+':'−'}`,()=>{
   if(!bounds||working)return;const b=editable(bounds,k,n);if(b.right-b.left<8||b.bottom-b.top<8)return;run(t('بنحدّث المعاينة…','Updating preview…'),()=>{bounds=b;selected=model.replan(b,tower);paint();});
  });
  if(onAdvice){button('defense-types',t('أنواع الدفاع','Defense types'),()=>onAdvice('defense-types'));button('gate-bridge',t('البوابة والجسر','Gate and bridge'),()=>onAdvice('gate-bridge'));}
  button('reset',t('إرجاع الاقتراح','Reset preview'),()=>{if(working)return;bounds=model.initial.bounds;selected=tower?model.replan(bounds,tower):model.initial;paint();},actions);
  const go=button('start',model.full?L('pFullStart'):t('ابدأ بناء السور','Start building'),()=>{if(demo||working)return;run(t('بنبدأ بناء السور…','Starting construction…'),()=>{const outcome=confirm(selected);if(outcome===true)d.close();else{state.textContent=outcome;go.disabled=false;}});},actions);
  function run(label,work){
   if(!practice){work();return;}
   working=true;go.disabled=true;d.setAttribute('aria-busy','true');state.textContent=label;
   // Let the first accepted tap paint its acknowledgment before the planner/validation runs.
   requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(!d.open)return;
    try{work();}finally{working=false;d.removeAttribute('aria-busy');}
   }));
  }
  function paint(){
   ctx.fillStyle='#28392d';ctx.fillRect(0,0,c.width,c.height);
   for(let z=v.top;z<=v.bottom;z++)for(let x=v.left;x<=v.right;x++)put([x,z],colors[model.nameAt([x,z])]||colors.blocked);
   if(selected?.ok){for(const prop of (selected.protectedPlots||[]))for(const p of prop.cells)put(p,'#8ed7aa');for(const p of selected.edge)put(p,'#fff0b5');for(const g of selected.gates)for(const p of g.cells)put(p,'#68e7f3');for(const g of selected.towers)for(const p of g.cells)put(p,g.kind==='volleytower'?'#be9aef':g.kind==='tower'?'#f1a9b7':g.kept?'#d9b556':'#ffb248');}
   if(selected?.ok){
    const n=selected.usable,{bricks:b=0,wood:w=0,iron:i=0}=selected.cost,g=selected.gates.length,k=selected.towers.filter(t=>t.kept).length;
    const towerCount=selected.towers.length? t(` • أبراج: ${selected.towers.length} (${k} موجود)`,` • Towers: ${selected.towers.length} (${k} existing)`):'';
    const extra=(w?t(` • ${w} خشب`,` • ${w} wood`):'')+(i?t(` • ${i} حديد`,` • ${i} iron`):'');
    state.textContent=t(`${n} مربع جوّه السور • ${b} طوبة • ${g} بوابة`,`${n} usable tiles • ${b} bricks • ${g} gates`)+towerCount+extra;
    if(selected.protectedPlots?.length)state.textContent+=t(` • ${selected.protectedPlots.length} مكان مقترح جوّه السور`,` • ${selected.protectedPlots.length} proposed plots inside`);
    if(selected.missingShore)state.textContent+=' · '+t('مفيش موقع ترسانة آمن جوّه السور في المعاينة دي.','No safe shipyard plot inside this layout.');
    if(free)state.textContent+=' · '+t('أول سور مجاني: هيتبني على طول من غير موارد','First wall is free: built at once, no materials needed');
    else if(available&&!practice){const wallet=available(),miss=Object.entries(selected.cost).filter(([k,v])=>(wallet[k]||0)<v);if(miss.length)state.textContent+=' · '+L('pFullWaiting');}
    if(shrunk)state.textContent+=' · '+t('صغّرنا حدود السور شوية عشان يبقى فيه مكان آمن','Shrank the perimeter a little to a verified layout');
    if(model.reduced)state.textContent+=' · '+t('خطة أبسط: بوابة واحدة، لأن مفيش مكان آمن لبابين','Simpler plan: one gate, because no safe pair of gates was found');
   }else if(practice&&model.full&&selected?.reason==='entrances-not-verified')state.textContent=t('مش كل مداخل المباني ليها طريق مفتوح، فتغيير حدود السور مش هيحلّ المشكلة. مفيش حاجة اتبنت. اضغط × وبعدها «تخطّي السور بس» لو عايز تكمّل الدرس من غير السور التلقائي.','Not all building entrances have a clear path, so changing the wall outline will not fix this. Nothing was built. Close this and choose Skip just the wall to continue without the automatic wall.');
   else state.textContent=model.full?L('pFullNoLayout'):selected?.reason==='no-safe-tower'?t('مفيش مكان آمن للبرج هنا. غيّر الحدود أو اختار من غير برج جديد.','No safe tower plot here. Adjust the edges or keep existing towers only.'):t('مفيش مسار آمن للمقاس ده. جرّب تغير الحدود.','No verified safe route at this size. Try adjusting the edges.');
   go.hidden=demo;go.disabled=demo||!selected?.ok||!selected.ops.length; c.dataset.route=selected?.ok?'valid':'blocked';
  }
  paint();
 }else{
  state.textContent=progress;body.append(state);if(practice)d.dataset.wallProgress='1';
  if(stop){const b=document.createElement('button');b.type='button';b.dataset.ap='stop';b.textContent=t('وقف البناء وخلي اللي اتبنى','Stop and keep completed work');b.onclick=()=>{const v=stop();if(v===true)d.close();else state.textContent=v;};body.append(b);}
 }
 document.body.append(d);d.showModal();d.addEventListener('close',()=>d.remove(),{once:true});return d;
}
