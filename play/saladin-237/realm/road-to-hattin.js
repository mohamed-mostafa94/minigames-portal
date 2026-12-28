// These short episodes are all within the existing optional prologue, not new save slots.
const entry=(id,date,title,note,battle=null)=>Object.freeze({id,date,title,note,battle});
export const ROAD_TO_HATTIN=Object.freeze([
 entry('alexandria',['١١٦٧','1167'],['حصار الإسكندرية','Siege of Alexandria'],['دافع صلاح الدين عن الإسكندرية، وانتهى الحصار باتفاق.','Saladin defended Alexandria. The siege ended in an agreement.'],'egypt'),
 entry('vizier',['١١٦٩','1169'],['الوزارة في القاهرة','Vizier in Cairo'],['بعد وفاة شيركوه، تولّى صلاح الدين الوزارة في مصر.','After Shirkuh died, Saladin became vizier in Egypt.']),
 entry('fatimid',['١١٧١','1171'],['نهاية الخلافة الفاطمية','The Fatimid caliphate ends'],['عادت الخطبة في مصر باسم الخليفة العباسي. ده حدث سياسي، مش معركة.','Friday prayers in Egypt again named the Abbasid caliph. This is a political event, not a battle.']),
 entry('damascus',['١١٧٤','1174'],['دخول دمشق','Saladin enters Damascus'],['توجّه صلاح الدين للشام بعد وفاة نور الدين محمود.','Saladin turned to Syria after Nur al-Din died.']),
 entry('hama',['١١٧٥','1175'],['قرون حماة','Horns of Hama'],['اثبت لحد المدد، وبعدها قد الهجوم المضاد. القلاع في الخلفية مش هدف المعركة.','Hold for relief, then lead the counterattack. The castles behind the lines are not objectives.'],'syria'),
 entry('marj-ayyun',['يونيو ١١٧٩','June 1179'],['مرج عيون','Marj Ayyun'],['اتفرّقت مقدّمة جيش صلاح الدين في أول الاشتباك. رجّع الفرقة للعلامة وبعدها اقلب المعركة بوصول القوة الرئيسية.','Saladin’s advance troops scattered at first. Regroup at the marker, then turn the battle around with the main force.'],'marj-ayyun'),
 entry('jacobs-ford',['أغسطس ١١٧٩','August 1179'],['حصار معبر يعقوب','Siege of Jacob’s Ford'],['الحصن عند معبر نهر الأردن لسه ما اكتملش. اتقدّم عند الحصن، وبعدها افتح ثغرة في السور.','The unfinished fortress guarded a Jordan River crossing. Secure the approach, then breach the wall.'],'jacobs-ford'),
 entry('aleppo',['١١٨٣','1183'],['حلب تحت حكمه','Aleppo comes under his rule'],['انضمت حلب إلى حكمه بعد سنوات من التنافس.','Aleppo came under his rule after years of rivalry.']),
 entry('mosul',['١١٨٦','1186'],['اتفاق مع الموصل','Agreement with Mosul'],['سبق الاتفاق مع الموصل حملة حطّين بعام.','An agreement with Mosul came a year before the Hattin campaign.'])
]);
export const EPISODES_1179=Object.freeze({
 'marj-ayyun':Object.freeze({next:'jacobs-ford',brief:['اتجمّع عند العلامة مع فرقة المقدّمة. بعدها هتقود القوة الرئيسية بنفسك.','Regroup the advance unit at the marker. Then take command of the main force.'],result:['بعد ما اتفرّقت المقدّمة، القوة الرئيسية رجّحت كفة صلاح الدين في مرج عيون. تفاصيل تحرك الفرق في اللعبة متخيّلة.','After his advance troops scattered, Saladin’s main force won at Marj Ayyun. The player’s precise movements are dramatized.']}),
 'jacobs-ford':Object.freeze({next:null,brief:['خد خط الاقتراب للحصن عند المعبر. بعد كده افتح ثغرة في السور جوه المعركة.','Clear the approach to the fort at the crossing. Then breach its wall in the battle.'],result:['سقط حصن المعبر غير المكتمل في أغسطس ١١٧٩ وهُدم. شكل الحصن والاشتباك في اللعبة إعادة تمثيل.','The unfinished fort fell and was destroyed in August 1179. The fort’s appearance and the fight are a dramatization.']})
});
