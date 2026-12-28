// Clients look from their own half of the same 180-degree-symmetric field.
// Keep the local castle's exact coordinates; turn the other snapshot as a whole.
export const ARENA='arena';
export const HOME_SEAT=Object.freeze([-84,96]);
export const ARENA_FORDS=Object.freeze([-140,-72,72,140].map(x=>({x})));
export const ARENA_LAKES=Object.freeze([{x:14,z:-63,r:18},{x:-14,z:63,r:18}]);
export function mirrorArenaSnapshot(d,defs,mirrorTree){
    if(!Number.isInteger(d?.n)||!Array.isArray(d.buildings)||!Array.isArray(d.people))return null;
    const n=d.n, turn=(i,j,w,h)=>[n-i-w,n-j-h],xy=p=>Array.isArray(p)&&p.length===2?[-p[0],-p[1]]:null;
    const buildings=[];
    for(const r of d.buildings){
        const [side,kind,i,j]=r,def=defs[kind];if(side!==0||!def)return null;
        const next=r.slice(),[a,b]=turn(i,j,def.w,def.d);next[2]=a;next[3]=b;
        // Bridge part order reverses with the endpoints. Keep rival bridge groups separate from local groups.
        if(def.bridge&&Array.isArray(r[10])){next[10]=r[10].slice();next[10][0]=`rival:${r[10][0]}`;next[10][1]=r[10][2]-1-r[10][1];}
        buildings.push(next);
    }
    const people=d.people.map(r=>[r[0],r[1],r[2],-r[3],-r[4],r[5],xy(r[6])]);
    const preparedHarbors=(d.preparedHarbors||[]).map(([id,i,j,mx,mz,ex,ez])=>[id,n-1-i,n-1-j,-mx,-mz,-ex,-ez]);
    const felled=(d.felled||[]).map(mirrorTree).filter(i=>Number.isInteger(i)&&i>=0);
    return {...d,buildings,people,preparedHarbors,felled};
}
export function closestPublished(items,power) {
    if(!items.length)return null;
    const live=items.filter(x=>x.online),pool=live.length?live:items;
    const known=pool.filter(x=>Number.isInteger(x.power)&&x.power>0);
    return power>0&&known.length?known.reduce((a,b)=>Math.abs(Math.log(b.power/power))<Math.abs(Math.log(a.power/power))?b:a):pool[0];
}
