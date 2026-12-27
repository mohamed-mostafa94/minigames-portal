// The historical battle count is unchanged. Replace some rows with chapter-appropriate roles.
export const storyFoot=Object.freeze(['spear','archer','sword','spear','cav','slinger','archer','spear','naft','assassin','sword','archer']);
export const storyEngines=Object.freeze(['mangonel','springald','ballista','ladder','siegetower','ram','mangonel','ladder','springald']);
export function storyFormation(n,side,kind,chapter){
 if(!Number.isInteger(n)||n<1||kind==='sea')return [];
 const breach=kind==='breach', arty=breach?storyEngines.slice(0,6):storyEngines.slice(0,3);
 const special=['lord'];
 const front=breach&&side===0&&n>special.length?['ram']:[];
 const tail=front.length?arty.filter(k=>k!=='ram'):arty;
 const count=Math.max(0,n-special.length-front.length);
 // Even the smallest force gets at least seven foot groups before any optional engine slot.
 const guns=tail.slice(0,Math.max(0,count-7));
 const foot=n-special.length-front.length-guns.length;
 const footMix=chapter==='arsuf'?['spear','archer','sword','cav','cav','slinger','archer','spear','naft','assassin','sword','cav']:storyFoot;
 return [...special,...front,...Array.from({length:foot},(_,i)=>footMix[i%footMix.length]),...guns];
}
