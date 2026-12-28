// Playable staging objectives, not claims about a historical formation or an exact site.
function open(ar,en,actionAr,actionEn,kind,points,crew=['spear','sword','archer']){
 return {title:{ar,en},action:{ar:actionAr,en:actionEn},kind,points,crew};
}
const openings={
 egypt:[open('حراسة رصيف الإمداد','Guard the supply quay','ابعث حرس المينا','Send the harbor guard','hold',[[-8,8]],['spear','archer'])],
 syria:[open('تجميع النجدة عند الراية','Rally the relief force','جمّع طلائع النجدة','Rally the relief guard','rally',[[8,8]],['cav','spear']),open('استطلاع طريق الردّ','Scout the counterattack route','استطلع الطريق','Send the scouts','route',[[-8,5],[4,2]],['cav','sword'])],
 tiberias:[open('استطلاع مدخل المدينة السفلى','Scout the lower-town approach','ابعث الكشّافة للمدخل','Send scouts to the approach','route',[[-8,7],[-7,1]],['sword','spear']),open('تأمين الطريق للحامية','Secure the garrison road','ثبّت الحرس على الطريق','Post the road guard','hold',[[8,7]],['spear','archer'])],
 ascalon:[open('تجميع الطليعة على خط الحصار','Form the siege line','جمّع الطليعة للخط','Form the forward line','rally',[[-8,5]],['spear','sword']),open('حراسة طريق المؤن','Protect the supply road','ابعث حرس المؤن','Post the supply guard','hold',[[7,11]],['archer','spear'])],
 jerusalem:[open('تمهيد المدخل الغربي','Prepare the western approach','ابعث طلائع الحصار','Move up the siege vanguard','route',[[-8,7],[-7,1]],['spear','archer']),open('تجهيز قوة الثغرة','Form the breach party','جمّع قوة الثغرة','Form the breach party','rally',[[8,5]],['sword','spear'])],
 acre:[open('تأمين نقطة وصول النجدة','Secure the relief landing','ثبّت حرس النجدة','Post the relief guard','hold',[[-7,8]],['archer','spear']),null,open('الوصول إلى الخط الخارجي','Reach the outer line','ابعث طليعة النجدة','Send the relief vanguard','route',[[8,8],[7,2]],['sword','spear'])],
 arsuf:[open('حماية جناح القوة أثناء المسيرة','Screen the moving column','ابعث حرس الجناح','Send the flank screen','route',[[-8,9],[-8,3]],['cav','archer']),open('تجهيز ساتر الانسحاب','Form the rearguard','ثبّت قوة التغطية','Post the rearguard','hold',[[7,9]],['archer','spear'])]
};
export const storyOpening=(id,phase)=>openings[id]?.[phase]||null;
