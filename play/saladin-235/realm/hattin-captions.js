// Short translated cards. Times are on each narrator's own audio clock.
const EN=[
 'In the summer','of 1187,','the Crusader army','set out','for Tiberias.',
 'Under fierce sun,','water ran low','and thirst grew.',
 'Near Hattin’s hills,','Saladin and','his army waited.',
 'Here, the battle','begins.','The army is','under your command.'
];
const AR=[
 'في صيف','سنة ١١٨٧،','جيش الصليبيين','خرج في طريقه','لطبرية.',
 'ومع الحر،','المية قلّت،','والعطش زاد.',
 'قرب تل حطّين،','كان صلاح الدين','وجيشه في انتظارهم.',
 'ومن هنا','بتبدأ المعركة.','دلوقتي قيادة الجيش','في إيدك.'
];
export function captionAt(locale,t,track){
 // Test 230: captions in the player's language (they were the other language: Arabic under the English voice)
 const lines=locale==='ar'?AR:EN;
 if(t<.12)return '';
 const starts=[.12,...track.cues.slice(1),track.handoff,track.duration];
 const ranges=[[0,5],[5,8],[8,11],[11,13],[13,15]];
 let beat=0;while(beat<4&&starts[beat+1]<=t)beat++;
 const [a,b]=ranges[beat],k=Math.max(0,Math.min(.999,(t-starts[beat])/(starts[beat+1]-starts[beat])));
 return lines[a+Math.floor(k*(b-a))];
}
