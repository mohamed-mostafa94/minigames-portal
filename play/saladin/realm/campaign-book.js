import { VOICES, INTERLUDES, PROLOGUE_VOICES } from './story-copy.js';
import { MORE_COPY } from './extra-copy.js';
export const BOOK_SVG='<svg viewBox="0 0 36 36" fill="none" aria-hidden="true"><path d="M18 9c-4-4-9-4-14-3v21c5-1 10-1 14 2 4-3 9-3 14-2V6c-5-1-10-1-14 3Zm0 0v20M8 12c2.5 0 4.5.4 7 1.6M8 16c2.5 0 4.5.4 7 1.6M21 13.6c2.5-1.2 4.5-1.6 7-1.6M21 17.6c2.5-1.2 4.5-1.6 7-1.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M25 6v13l-2-1.8-2 1.8V7" fill="#9e4f2b" stroke="currentColor" stroke-width="1.2"/></svg>';
const PRAWER=['Joshua Prawer · CNRS Éditions','https://books.openedition.org/editionscnrs/644?lang=en'];
const ERNOUL=['Ernoul · Fordham Medieval Sourcebook','https://sourcebooks.fordham.edu/source/1187ernoul.asp'];
const JER=['Arabic and Latin accounts · Fordham','https://sourcebooks.fordham.edu/med/salahdin.asp'];
const ACRE=['Peter W. Edbury · The Siege of Acre','https://www.taylorfrancis.com/chapters/mono/10.4324/9781315240565-18/siege-acre-1189-91-peter-edbury'];
const THIRD=['Stephen Spencer · History Compass','https://compass.onlinelibrary.wiley.com/doi/10.1111/hic3.12662'];
const TYERMAN=['Christopher Tyerman · God’s War','https://erenow.org/postclassical/godswaranewhistoryofthecrusades/17.php'];
const TRUCE=['Treaty excerpts · Fordham','https://sourcebooks.fordham.edu/source/1192peace.asp'];
const HATTIN=['Four translated accounts · De Re Militari','https://deremilitari.org/2014/01/the-battle-of-hattin-1187-four-accounts/'];
const NAVAL=['Paul Dingman · International Journal of Naval History','https://ijnh.seahistory.org/wp-content/uploads/sites/2/2012/01/dingman.pdf'];
const ALEX=['Rickard · Siege of Alexandria, 1167','https://www.historyofwar.org/articles/siege_alexandria_1167.html'];
const HAMA=['Rickard · Saladin’s conquest of Syria','https://www.historyofwar.org/articles/wars_saladin_syria.html'];
const BREACH=['Mark Cartwright · The Siege of Jerusalem','https://www.worldhistory.org/article/1553/saladins-conquest-of-jerusalem-1187-ce/'];
const ROAD1179=['John France · The Campaign of Jacob’s Ford, 1178–79','https://deremilitari.org/2013/12/frontier-warfare-in-the-latin-kingdom-of-jerusalem-the-campaign-of-jacobs-ford-1178-79/'];
const FORD_ARCH=['Israel Exploration Society · Excavation of Jacob’s Ford','https://www.israelexplorationsociety.com/product-page/the-excavation-of-the-templar-fortress-at-jacob-s-ford'];
const BEGIN=[['R. Stephen Humphreys · Encyclopaedia Iranica','https://www.iranicaonline.org/articles/ayyubids/'],['The Metropolitan Museum of Art · Ayyubid period','https://www.metmuseum.org/essays/the-art-of-the-ayyubid-period-ca-1171-1260'],['Paul E. Walker · Britannica','https://kids.britannica.com/scholars/article/Saladin/65015']];
export const BOOK=Object.freeze({
 prologue:{title:['البداية: مصر والشام','Prologue: Egypt and Syria'],date:['١١٦٧ إلى ١١٨٦','1167 to 1186'],sources:[...BEGIN,ALEX,HAMA]},
 egypt:{title:['القاهرة وبداية الحكم الأيوبي','Cairo and the rise of Ayyubid rule'],date:['١١٦٩ إلى ١١٧١','1169 to 1171'],sources:BEGIN},
 syria:{title:['دمشق وحلب والطريق إلى حطّين','Damascus, Aleppo and the road to Hattin'],date:['١١٧٤ إلى ١١٨٦','1174 to 1186'],sources:BEGIN},
 'marj-ayyun':{title:['مرج عيون','Marj Ayyun'],date:['يونيو ١١٧٩','June 1179'],sources:[ROAD1179]},
 'jacobs-ford':{title:['حصار معبر يعقوب','Siege of Jacob’s Ford'],date:['أغسطس ١١٧٩','August 1179'],sources:[ROAD1179,FORD_ARCH]},
 hattin:{title:['حطّين','Hattin'],date:['٤ يوليو ١١٨٧','4 July 1187'],sources:[PRAWER,ERNOUL,HATTIN],losses:['أصيب أسقف عكّا إصابة قاتلة في القتال. أُسر الملك غي. وأُسر أرناط (رينالد دي شاتيون) ثم قُتل بعد المعركة، لا في ساحتها. لا نعطي أسماءً أو أعدادًا غير مؤكدة لخسائر الأيوبيين.','The bishop of Acre was killed or mortally wounded in the fighting. King Guy was captured. Raynald of Châtillon was captured and killed afterward, not on the battlefield. This account does not give unverified names or figures for Ayyubid losses.']},
 tiberias:{title:['من طبريّة إلى عكّا','From Tiberias to Acre'],date:['يوليو ١١٨٧','July 1187'],sources:[PRAWER,ERNOUL],mission:[['ابدأ الاشتباك','Engage'],['استرجع الهجوم على المدينة السفلى قبل حطّين. سقوط عكّا سنة ١١٨٧ غير حصارها اللاحق.','Revisit the attack on Tiberias before Hattin. Acre’s 1187 surrender was separate from its later siege.'],['قاد القوة','Command the force'],['أكمل الاشتباك','Complete the engagement'],['سقطت قلعة طبريّة، وسُلّمت عكّا في يوليو. بقيت صور خارج حكم صلاح الدين.','Tiberias’s citadel fell and Acre surrendered that July. Tyre remained outside Saladin’s control.']]},
 ascalon:{title:['عسقلان','Ascalon'],date:['أوائل سبتمبر ١١٨٧','Early September 1187'],sources:[PRAWER,JER],mission:[['ابدأ مهمة الاستطلاع','Begin the scouting mission'],['اصطحب الفرقة إلى نقاط الاستطلاع أمام عسقلان. الطريق في اللعبة متخيّل.','Guide the party to the outlooks outside Ascalon. The route is a reconstruction.'],['حرّك الفرقة','Move the party'],['سجّل وصول الفرقة','Record the party’s arrival'],['سُلّمت عسقلان بعد الحصار. اتجهت الحملة بعدها إلى القدس؛ صور لم تسقط.','Ascalon surrendered after the siege. The campaign then turned to Jerusalem; Tyre had not fallen.']]},
 jerusalem:{title:['القدس والأقصى','Jerusalem and Al-Aqsa'],date:['٢ و٩ أكتوبر ١١٨٧','2 and 9 October 1187'],sources:[JER,PRAWER,BREACH],losses:['تذكر الروايات خسائر من الطرفين، ومنها مقتل القائد الأيوبي عزّ الدين عيسى بن مالك أثناء الحصار. لا تسمّي المصادر هنا قائدًا فرنجيًا قُتل بتوثيق مماثل؛ باليان نجا وقاد المفاوضات.','Accounts report losses on both sides, including the Ayyubid commander Izz al-Din Isa ibn Malik during the siege. The sources used here do not verify a comparable named Frankish commander’s death. Balian survived and led the negotiations.']},
 acre:{title:['حصار عكّا','The Siege of Acre'],date:['١١٨٩ إلى ١٢ يوليو ١١٩١','1189 to 12 July 1191'],sources:[ACRE,THIRD,TYERMAN,NAVAL],losses:['مات جيرار دي ريدفور إثر اشتباك ٤ أكتوبر ١١٨٩، الذي خلّف خسائر كبيرة على الجانبين. وتوفي فيليب كونت فلاندرز أثناء الحصار. وأُعدم أسرى مسلمون بعد التسليم؛ وهذه ليست خسائر ساحة المعركة.','Gerard of Ridefort died in connection with the 4 October 1189 fighting, which caused heavy losses on both sides. Philip, Count of Flanders, died during the siege. Muslim prisoners were executed after the surrender; they were not battlefield deaths.']},
 arsuf:{title:['أرسوف','Arsuf'],date:['٧ سبتمبر ١١٩١','7 September 1191'],sources:[TYERMAN,THIRD,TRUCE],losses:['قُتل جيمس دي أفين على الجانب الصليبي. وتختلف تقديرات خسائر الأيوبيين؛ لا نسمّي قائدًا بعينه من دون توثيق كافٍ.','James of Avesnes was killed on the Crusader side. Estimates of Ayyubid losses vary; this chapter does not name a commander without sufficient evidence.']},
 jaffa:{title:['معركة يافا والصلح','The Battle and Treaty of Jaffa'],date:['صيف ١١٩٢؛ الصلح في ٢ سبتمبر','Summer 1192; truce on 2 September'],sources:[TRUCE,TYERMAN,THIRD,NAVAL],mission:[['ابدأ مهمة الرسل','Begin the messenger mission'],['أوصل الرسل بعد القتال. مهمتهم إعادة تمثيل؛ بنود الصلح تأتي بعدها.','Escort the messengers after the fighting. This route is a dramatization. The documented terms follow.'],['حرّك الرسل','Move the messengers'],['راجع شروط الصلح','Review the truce terms'],['بقيت يافا بيد الصليبيين، ثم توقّف القتال بهدنة أبقت القدس تحت حكم صلاح الدين.','Jaffa remained in Crusader hands. The truce that followed left Jerusalem under Saladin’s rule.']],losses:['تصف الروايات قتالًا وخسائر، لكنها لا تعطي سجلًا متفقًا عليه لأسماء القادة القتلى. صلاح الدين وريتشارد نجوا ودخلا في الصلح.','The chronicles describe fighting and casualties, but do not agree on a roster of commanders killed. Saladin and Richard survived and entered the truce.']}
});
// titles and dates also in French, Chinese, Japanese and Indonesian (extra-copy.js); longer story text stays English
const local=(p,lang)=>lang==='ar'?p?.[0]:lang==='en'?p?.[1]:(MORE_COPY[p?.[1]]?.[lang]||p?.[1]);
export function bookCopy(id,lang){
 const b=BOOK[id];if(!b)return null;
 return {id,title:local(b.title,lang),date:local(b.date,lang),voice:(VOICES[id]||PROLOGUE_VOICES[id])?.[lang==='ar'?'ar':'en'],mission:b.mission?.map(x=>local(x,lang)),sources:b.sources,losses:local(b.losses,lang)};
}
export function voiceTrack(id,language,available,extra=false){
 const prefer=language==='ar'?'ar':'en',other=prefer==='ar'?'en':'ar';
 const spoken=available.includes(prefer)?prefer:available.includes(other)?other:prefer;
 // Test 230: the captions were the OTHER language (English voice, Arabic captions), so English, French and Asian
 // players read Arabic. The captions now follow the player's language: Arabic for Arabic, English for the rest.
 const sub=prefer;
 return {spoken,subtitle:sub,file:available.includes(spoken)?`sfx/campaign-${extra?'extra-':''}${id}-${spoken}.ogg`:null,text:(extra?INTERLUDES[id]:(VOICES[id]||PROLOGUE_VOICES[id]))?.[sub]||''};
}
export function splitCaptions(text){
 const sentences=(text.match(/[^.!?؟]+[.!?؟]*/g)||[text]).map(s=>s.trim()).filter(Boolean);
 const parts=sentences.flatMap(line=>{
   const w=line.split(/\s+/),out=[];let phrase=[];
   for(const word of w){const next=phrase.concat(word);if(phrase.length>=5&&next.join(' ').length>60&&w.length>=10){out.push(phrase.join(' '));phrase=[word];}else phrase=next;}
   if(phrase.length){if(out.length&&phrase.length<3)out[out.length-1]+=' '+phrase.join(' ');else out.push(phrase.join(' '));}return out;
 }),counts=parts.map(t=>t.split(/\s+/).length);
 const total=counts.reduce((a,b)=>a+b,0);let at=0;
 return parts.map((line,i)=>{const start=at;at+=counts[i]/total;return {start,line};});
}
