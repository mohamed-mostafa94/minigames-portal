import * as T from '../three.module.js?v=b11dec-a';
const hues=['#656a67','#406a8a','#a6513b','#286e51','#d0a44d'];
const tierMats=[];
export function tierFinish(rank){
 const i=Math.min(4,Math.max(0,(rank|0)-1));
 return tierMats[i]??=new T.MeshStandardMaterial({color:hues[i],roughness:i===4?.53:.88,metalness:i===4?.25:0});
}
export const tierFinishMaterials=()=>tierMats.filter(Boolean);
