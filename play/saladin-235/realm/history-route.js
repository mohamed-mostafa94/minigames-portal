export const STORY_KEY='saladin-historical-story-v1';
export const CAMPAIGN_KEY='saladin-historical-campaign-v2';
export const MAIN=Object.freeze(['prologue','hattin','tiberias','ascalon','jerusalem']);
export const BONUS=Object.freeze(['acre','arsuf','jaffa']);
export const CHAPTERS=Object.freeze([...MAIN,...BONUS]);
const LEGACY=['hattin','jerusalem','acre','arsuf','jaffa'];
function simpleJson(raw){try{return JSON.parse(raw);}catch{return null;}}
export function campaignProgress(stores){
 const sources=()=>typeof stores==='function'?stores():stores;
 const done=new Set(),unlocked=new Set(['prologue','hattin']);
 function read(){
  for(const store of sources())try{
   const old=simpleJson(store.getItem(STORY_KEY)),x=simpleJson(store.getItem(CAMPAIGN_KEY));
   if(old?.v===1&&Array.isArray(old.done))for(const [i,id] of LEGACY.entries()){
    if(old.done[i]!==id)break;
    done.add(id);unlocked.add(id);if(LEGACY[i+1])unlocked.add(LEGACY[i+1]);
   }
   if(x?.v===2&&Array.isArray(x.done)&&Array.isArray(x.unlocked)){
    for(const id of x.done)if(CHAPTERS.includes(id))done.add(id);
    for(const id of x.unlocked)if(CHAPTERS.includes(id))unlocked.add(id);
   }
  }catch{}
  for(const id of done){const ix=CHAPTERS.indexOf(id);unlocked.add(id);if(CHAPTERS[ix+1])unlocked.add(CHAPTERS[ix+1]);}
  if(unlocked.has('jerusalem')){unlocked.add('tiberias');unlocked.add('ascalon');}
  return {v:2,done:CHAPTERS.filter(id=>done.has(id)),unlocked:CHAPTERS.filter(id=>unlocked.has(id))};
 }
 function canOpen(id){return CHAPTERS.includes(id)&&read().unlocked.includes(id);}
 function next(start='hattin'){
  const s=read(),i=CHAPTERS.indexOf(start),open=id=>s.unlocked.includes(id)&&!s.done.includes(id);
  return CHAPTERS.slice(Math.max(0,i)).find(open)||CHAPTERS.find(open)||'hattin';
 }
 function complete(id){
  if(!canOpen(id))return false;
  done.add(id);const raw=JSON.stringify(read());
  let stored=false;
  for(const store of sources())try{store.setItem(CAMPAIGN_KEY,raw);if(store.getItem(CAMPAIGN_KEY)===raw)stored=true;}catch{}
  return stored;
 }
 return {read,canOpen,complete,next};
}
export const COPY={
 ar:{route:'القصة التاريخية',ch2:'الفصل الثاني: القدس',date:'٢ أكتوبر ١١٨٧',prepDate:'القدس، خريف ١١٨٧',intro:'بعد حطّين، اتجه صلاح الدين للقدس. وبعد الحصار، تفاوض مع باليان الإبليني على تسليم المدينة. الفصل بيركّز على اللحظة دي.',play:'ابدأ مهمة الوفد',march:'حرّك الوفد',objective:'وصّل الوفد للعلامات لحد باب المدينة. المهمة دي للتفاوض، مش للهجوم.',waypoint:'علامة الطريق',meet:'قابل الوفد عند الباب',accept:'أتمّ الاتفاق',terms:'اتفق الطرفان على تسليم المدينة بشروط، منها الفدية لمن يقدر عليها. المشهد إعادة تمثيل، مش نقل حرفي للمفاوضات.',celebrate:'القدس والأقصى',after:'القدس سُلّمت لصلاح الدين يوم ٢ أكتوبر ١١٨٧. وافتُتح المسجد الأقصى للصلاة من جديد. المشهد الاحتفالي من تصور اللعبة.',epilogue:'خاتمة: من القدس إلى صلح يافا',epilogueBody:'حملة صليبية ثالثة بدأت بعد سقوط القدس. بعد عكّا وأرسوف، عقد صلاح الدين وريتشارد الأول صلحًا في سبتمبر ١١٩٢. القدس ظلّت تحت حكم صلاح الدين، وأُتيح للحجاج المسيحيين زيارتها.',seeEp:'شوف الخاتمة',finish:'العودة للفصول',next:'الفصل التالي: القدس',locked:'اكسب فصل حطّين الأول عشان تفتح القدس.',saveError:'تقدّم القصة مش بيتحفظ في الجلسة دي. افتح التخزين المحلي لإكمال الفصل التالي.',troops:'رجال الوفد',skip:'تخطّي الاحتفال',pathLabel:'الطريق إلى باب المدينة'},
 en:{route:'Historical story',ch2:'Chapter Two: Jerusalem',date:'2 October 1187',prepDate:'Jerusalem, autumn 1187',intro:'After Hattin, Saladin turned toward Jerusalem. After a siege, he negotiated the city’s surrender with Balian of Ibelin. This chapter focuses on that moment.',play:'Begin the envoy mission',march:'Move the envoy',objective:'Guide the envoy to the markers and the city gate. This is a negotiation mission, not an attack.',waypoint:'Route marker',meet:'Meet the delegation at the gate',accept:'Conclude the agreement',terms:'The city was surrendered on terms, including ransom for those who could pay. This scene is a dramatization, not a transcript of the negotiations.',celebrate:'Jerusalem and Al-Aqsa',after:'Jerusalem surrendered to Saladin on 2 October 1187. Al-Aqsa reopened for Muslim worship. The celebration is the game’s interpretation.',epilogue:'Epilogue: From Jerusalem to the Treaty of Jaffa',epilogueBody:'The Third Crusade followed the fall of Jerusalem. After Acre and Arsuf, Saladin and Richard I made peace in September 1192. Jerusalem remained under Saladin, and Christian pilgrims could visit it.',seeEp:'See the epilogue',finish:'Return to chapters',next:'Next chapter: Jerusalem',locked:'Win Hattin to unlock Jerusalem.',saveError:'Story progress cannot be saved here. Enable local storage to continue to the next chapter.',troops:'Envoy party',skip:'Skip celebration',pathLabel:'Route to the city gate'}
};
export const routeCopy=(locale,key)=>COPY[locale==='ar'?'ar':'en'][key]??key;
