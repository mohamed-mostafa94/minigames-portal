import {tierFinish} from './tier-finish.js';
import * as T from '../three.module.js?v=b11dec-a';
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';

export const UTILITY_TRACK=Object.freeze({campfire:'keep',woodcutter:'keep',claypit:'keep',mine:'keep',farm:'keep',garden:'keep',hunter:'keep',fisher:'keep',dock:'keep',sheepfold:'keep',shipyard:'keep',moat:'walls',bridge:'walls',mangonel:'siege',ballista:'siege'});

export function utilityTier(kind,rank,style,M){
 if(!Object.hasOwn(UTILITY_TRACK,kind)||rank<2)return null;
 const accent=tierFinish(rank),growth=(rank-2)*.08;
 const ay=style==='ay', S=ay?M.sand:M.lime, C=ay?M.thatch:M.tile, W=M.wood, D=M.dark, I=M.iron;
 const g=new T.Group(),groups=new Map();
 function add(m,geo,x,y,z,rx=0,rz=0){if(rx)geo.rotateX(rx);if(rz)geo.rotateZ(rz);geo.translate(x,y,z);if(!groups.has(m))groups.set(m,[]);groups.get(m).push(geo);}
 const box=(m,x,y,z,w,h,d,rx=0,rz=0)=>add(m,new T.BoxGeometry(w,h,d),x,y,z,rx,rz);
 const post=(x,z,h,m=W)=>box(m,x,h/2,z,.13,h,.13);
 const cylinder=(m,x,y,z,r,h)=>add(m,new T.CylinderGeometry(r,r,h,10),x,y,z);
 function rail(x,z,w,h,m=W){box(accent,x,h+growth,z,w,.105,.11);for(const a of [-.42,.42])post(x+a*w,z,h+.08+growth,m);}
 function roof(x,z,w,d,h,m=C){h+=growth;for(const u of [-1,1])for(const v of [-1,1])post(x+u*(w/2-.10),z+v*(d/2-.10),h);box(m,x,h+.05,z,w,.12,d,-.09);box(accent,x,h+.03,z+d*.47,w,.12,.12);}
 const bench=(x,z,w,y=.46)=>{box(accent,x,y,z,w,.10,.38); for(const u of [-1,1])box(D,x+u*w*.37,y/2,z,.10,y,.24);};
 const bins=(x,y,z,n,m=W)=>{for(let j=0;j<n;j++)box(m,x+j*.31,y,z,.25,.28,.35);};
 const stage=(r,f)=>{if(rank>=r)f();};
 switch(kind){
 case 'campfire':
  for(const x of [-1.22,1.22])box(accent,x,.14+growth,0,.19,.28+growth*2,1.65);
  stage(3,()=>bench(0,-1.51,1.66,.29));stage(4,()=>roof(-1.33,-.99,.84,1.62,1.72));
  stage(5,()=>{bench(0,1.49,1.65,.32);bins(1.23,.20,-1.30,2);});break;
 case 'woodcutter':
  bench(1.08,1.17,1.07);stage(3,()=>rail(1.28,-1.53,1.18,.71));
  stage(4,()=>roof(1.29,-.99,1.24,1.57,1.85));stage(5,()=>{bins(.85,.27,-1.31,3);box(S,1.28,.14,-.78,1.25,.28,1.61);});break;
 case 'claypit':
  for(const x of [-1.70,1.70])box(accent,x,.14+growth,.28,.17,.28+growth*2,2.54);
  stage(3,()=>{box(S,-1.32,.13,-1.39,1.14,.26,.78);bins(-1.68,.37,-1.38,3,M.clay);});
  stage(4,()=>rail(0,-1.69,3.38,.77));stage(5,()=>roof(1.21,.78,1.25,1.67,2.29));break;
 case 'mine':
  for(const x of [-.39,.39])box(accent,x,.075,1.33,.067,.10,.96);
  stage(3,()=>{for(const x of [-.9,.9])post(x,.69,2.30,D);box(W,0,2.25,.69,1.92,.21,.25);});
  stage(4,()=>{for(const z of [.92,1.22,1.52,1.82])box(D,0,.04,z,1,.055,.10);});
  stage(5,()=>roof(1.37,-.48,.96,2.50,2.60));break;
 case 'farm':
  rail(0,3.71,7.41,.59);stage(3,()=>bench(2.85,-3.17,1.70));
  stage(4,()=>roof(3.02,-2.42,1.42,2.5,1.99));stage(5,()=>{bins(2.62,.34,-2.85,3);box(S,2.93,.09,-2.48,1.46,.18,2.70);});break;
 case 'garden':
  rail(0,-2.70,5.42,.63);stage(3,()=>bench(1.78,2.44,1.83));
  stage(4,()=>roof(-2.09,-1.35,1.35,2.43,1.88));stage(5,()=>{for(const x of [-2.61,2.61])box(S,x,.09,0,.31,.18,5.52);bins(1.41,.30,2.16,4);});break;
 case 'hunter':
  bench(-.43,1.57,1.74);stage(3,()=>rail(-.95,-1.55,1.57,.88));
  stage(4,()=>roof(1.35,.58,1.09,2.40,1.95));stage(5,()=>{for(const z of [-.2,.2,.6])box(W,1.37,.83,z,.90,.08,.13);box(S,1.37,.12,.54,1.11,.24,2.42);});break;
 case 'fisher':
  bench(.05,1.36,2.34);stage(3,()=>{rail(.42,-1.55,2.45,.81);bins(.48,.64,1.36,3);});
  stage(4,()=>roof(-1.42,.77,.93,2.03,1.82));stage(5,()=>{for(const x of [-1.62,1.62])cylinder(S,x,.28,1.50,.24,.55);box(W,.21,.14,1.7,2.14,.15,.38);});break;
 case 'dock':
  for(const x of [-1.52,1.52])post(x,.67,.91+growth,accent);stage(3,()=>rail(0,1.66,2.94,.99));
  stage(4,()=>roof(-1.28,.34,.88,2.76,2.17));stage(5,()=>{bench(1.07,.83,1.18);for(const x of [-1.62,1.62])cylinder(S,x,.28,1.39,.19,.54);});break;
 case 'sheepfold':
  for(const x of [-3.53,3.53])box(accent,x,.73+growth,0,.26,.23,6.98);
  stage(3,()=>{bench(-2.48,-2.92,1.74);rail(0,-3.52,6.7,.94);});
  stage(4,()=>roof(-2.57,-2.07,2.26,2.92,1.99));stage(5,()=>{for(const z of [-3.38,-.65])box(S,-2.61,.41,z,2.15,.81,.23);bins(-2.9,.29,-3.07,3);});break;
 case 'shipyard':
  for(const x of [-2.60,2.60])box(accent,x,.16+growth,0,.42,.33+growth*2,5.55);
  stage(3,()=>{for(const x of [-2.52,2.52]){const z=x>0?1.79:-1.79;box(W,x,1.52,z,.13,2.12,.24,.40);}});
  stage(4,()=>roof(-1.95,-1.55,1.60,2.15,2.74));stage(5,()=>{bench(1.73,2.07,1.58,.7);bins(1.1,.87,2.07,4);box(I,1.41,3.10,-2.19,.13,.53,.13);});break;
 case 'moat':
  for(const x of [-.935,.935])box(accent,x,.093+growth*.38,0,.115,.18,1.99);
  stage(3,()=>{for(const x of [-.917,.917])box(W,x,.192,0,.14,.07,1.98);});
  stage(4,()=>{for(const x of [-.91,.91])for(const z of [-.71,0,.71])post(x,z,.29,D);});
  stage(5,()=>{for(const x of [-.92,.92])box(S,x,.33,0,.15,.16,1.96);});break;
 case 'bridge':
  for(const x of [-1.05,1.05])box(accent,x,.28,0,.34,.17,2.05);
  stage(3,()=>{for(const x of [-1.24,1.24])box(W,x,.60,0,.095,.12,2.04);});
  stage(4,()=>{for(const x of [-1.26,1.26])box(I,x,.68,.02,.083,.47,.085);});
  stage(5,()=>{for(const x of [-1.27,1.27]){box(W,x,.79,0,.16,.16,2.04);for(const z of [-.71,.71])box(I,x,1.08,z,.21,.13,.22);}});break;
 case 'mangonel':
  for(const x of [-1.55,1.55])box(accent,x,.29,0,.35,.28,3.29);
  stage(3,()=>{for(const x of [-1.37,1.37])box(W,x,.75,-.81,.22,1.45,.23,.50);});
  stage(4,()=>{for(const x of [-.83,.83])box(I,x,2.16,0,.26,.29,.34);});
  stage(5,()=>{for(const x of [-1.57,1.57]){bench(x,-1.34,.63,.62);box(I,x,.57,-1.31,.36,.20,.19);}});break;
 case 'ballista':
  for(const x of [-1.39,1.39])box(accent,x,.23,0,.38,.25,3.02);
  stage(3,()=>{for(const x of [-.85,.85])box(W,x,.39,-.82,.89,.19,.21,0,x<0?.3:-.3);});
  stage(4,()=>{box(I,0,.84,0,.66,.38,.66);});
  stage(5,()=>{bench(-1.29,-1.32,.69,.64);bench(1.29,-1.32,.69,.64);bins(-1.63,.81,-1.32,3,I);});break;
 }
 for(const [mat,src] of groups){const geo=mergeGeometries(src,false);for(const x of src)x.dispose();const m=new T.Mesh(geo,mat);m.castShadow=true;m.receiveShadow=true;g.add(m);}
 g.name='district-utility-tier-'+kind+'-'+rank;g.userData.tier=rank;return g;
}
