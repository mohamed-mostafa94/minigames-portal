import {tierFinish} from './tier-finish.js';
import * as T from '../three.module.js?v=b11dec-a';
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';

export const WORKSHOPS=new Set(['stockpile','armory','worship','khan','kiln','mill','bakery','bowyer','spearmaker','smith','stable','potter','keep','house','granary','barracks']);
// Changes to the structure itself inside each existing footprint. The stock, doors, work and sails live on the original root.
export function workshopWing(kind,level,M,style='ay'){
 if(level<2||!WORKSHOPS.has(kind))return null;
 const high=level>=5,accent=tierFinish(level),growth=(level-2)*.095,q=new Map(),g=new T.Group();
 function add(mat,geo,x,y,z,{rx=0,rz=0}={}){
  if(rx)geo.rotateX(rx);if(rz)geo.rotateZ(rz);geo.translate(x,y,z);
  if(!q.has(mat))q.set(mat,[]);q.get(mat).push(geo);
 }
 const box=(m,x,y,z,w,h,d,o)=>add(m,new T.BoxGeometry(w,h,d),x,y,z,o);
 const cyl=(m,x,y,z,a,b,h)=>add(m,new T.CylinderGeometry(a,b,h,12),x,y,z);
 const ay=style==='ay',S=ay?M.sand:M.lime,P=ay?M.plasterA:M.plasterC,B=M.brick,W=M.wood,C=ay?M.thatch:M.tile,D=M.dark;
 const wall=(x,z,w,d,h,m=S)=>box(m,x,(h+growth)/2,z,w,h+growth,d);
 const beam=(x,y,z,w,h,d)=>box(W,x,y,z,w,h,d);
 const posts=(x,z,w,d,h)=>{for(const u of [-1,1])for(const v of [-1,1])beam(x+u*w/2,h/2,z+v*d/2,.13,h,.13);};
 const shed=(x,z,w,d,h,m=C)=>{posts(x,z,w-.16,d-.13,h);box(m,x,h+.07,z,w,.14,d,{rx:-.11});beam(x,h-.07,z+d*.42,w,.13,.16);};
 const vent=(x,z,w,h,y0=0)=>{box(B,x,y0+h/2,z,w,h,w);box(M.lime,x,y0+h+.045,z,w*1.15,.09,w*1.15);box(D,x,y0+h+.093,z,w*.68,.012,w*.68);};
 const porch=(x,z,w,d,h,m)=>{const h2=h-.19;
  for(const i of [-.5,0,.5]){const cx=x+i*w;wall(cx,z+d*.42,.22,.30,h2,m);}
  box(m,x,h,z,w+.24,.38,d);box(accent,x,h+.235,z,w+.28,.11,d+.10);
 };
 const entries={stockpile:[3.2,3.40,1.45,.36],armory:[1.61,2.60,1.66,.40],worship:[2.46,2.50,.52,.52],khan:[1.82,2.48,1.38,.38],kiln:[1.52,1.43,.70,.52],mill:[1.46,1.52,.81,.40],bakery:[1.49,1.52,.72,.49],bowyer:[1.40,1.52,.89,.55],spearmaker:[1.38,1.41,.82,.67],smith:[1.38,1.37,.99,.46],stable:[2.31,1.52,.87,.71],potter:[1.43,1.55,.86,.49],keep:[3.85,4.83,2.3,.89],house:[1.40,1.55,.86,.43],granary:[1.38,2.58,1.71,.41],barracks:[2.4,2.47,1.62,.61]};
 const [ex,ez,ew,ed]=entries[kind];
 // Tier two lays a usable work bay. Tier four gives the upgraded bay a dedicated rack, worktop or seat.
 if(kind!=='keep'){
   box(S,ex,.105+growth*.55,ez,ew,.21+growth*1.10,ed);
   box(accent,ex,.218+growth*.69,ez+ed*.47,ew*.97,.095,.096);
   if(level>=4){beam(ex,.82,ez,ew,.11,ed);for(const x of [ex-ew*.34,ex+ew*.34])beam(x,.42,ez,.12,.79,ed*.55);}
 }
 if(level>=3||kind==='keep')switch(kind){
 case 'keep': {
  for(const x of [-4.18,4.18]){box(S,x,.38,3.35,1.13,.76,3.99);box(accent,x,.84+growth,5.38,1.11,.15,.13);}
  if(level>=3)for(const x of [-4.18,4.18]){wall(x,2.97,.70,2.73,1.78,S);box(P,x,1.81,2.97,.77,.12,2.86);}
  if(level>=4)for(const x of [-4.18,4.18]){box(P,x,1.25,4.33,.72,.36,.34);box(D,x,1.25,4.51,.16,.48,.054);}
  if(high)for(const x of [-4.18,4.18]){wall(x,4.37,1.08,.91,2.58,S);box(P,x,2.61,4.37,1.18,.22,1.09);}
  break;}
 case 'house':
  porch(-.66,1.43,1.64,.64,1.65,S);if(high)shed(1.31,-1.53,1.08,.73,3.48,C);break;
 case 'granary':
  shed(-1.4,-1.76,1.76,1.72,2.54,M.tile);if(high)porch(1.31,2.29,1.84,.69,2.05,S);break;
 case 'barracks':
  porch(2.36,1.32,1.76,1.10,2.35,S);if(high)porch(-2.36,1.32,1.76,1.1,2.93,S);break;
 case 'stockpile':
  for(const x of [-3.36,3.36])wall(x,-.80,.27,5.5,high?2.15:1.56);
  shed(-2.70,1.44,1.60,2.58,high?2.65:2.13,M.tile);
  if(high)shed(2.68,1.44,1.60,2.58,2.65,M.tile);
  break;
 case 'armory':
  wall(-1.18,-1.18,2.14,2.49,high?4.57:4.05);box(P,-1.18,high?4.59:4.06,-1.18,2.28,.18,2.66);
  if(high)porch(1.12,1.62,2.63,1.42,2.50,S);
  for(const x of [-1.63,-.8])box(D,x,high?3.91:3.69,.08,.16,.35,.04);
  break;
 case 'worship':
  porch(-.14,2.36,4.55,1.06,high?2.68:2.32,P);
  if(high){wall(-2.48,-.98,.69,2.72,3.54,P);box(M.lime,-2.48,3.56,-.98,.82,.14,2.84);}
  break;
 case 'khan':
  porch(0,-1.98,4.9,1.53,high?2.96:2.37,S);
  if(high){wall(-2.10,-.73,1.48,2.66,3.72);box(M.lime,-2.10,3.77,-.73,1.62,.15,2.76);box(D,-2.10,2.95,.61,.29,.44,.04);}
  break;
 case 'kiln':
  wall(1.08,-.71,1.29,1.82,high?1.42:1.06,B);vent(1.21,-1.10,.56,high?2.09:1.45,.74);
  if(high)vent(.59,-1.10,.41,1.44,.58);
  break;
 case 'mill':
  wall(.98,-.78,1.63,1.92,high?2.36:1.59);box(M.tile,1.0,high?2.39:1.62,-.78,1.73,.17,2.04,{rx:.14});
  if(high){wall(-.98,-1.16,1.34,1.24,1.71);box(M.lime,-.98,1.79,-1.16,1.45,.14,1.37);}
  break;
 case 'bakery':
  wall(1.09,-.85,1.40,1.78,high?2.90:2.49,B);vent(1.06,-1.08,.46,1.27,high?2.83:2.33);
  if(high){wall(-.97,-.95,1.48,1.75,2.10,B);box(M.lime,-.97,2.12,-.95,1.54,.17,1.82);}
  break;
 case 'bowyer':
  shed(0,1.40,high?3.78:2.80,.84,high?2.28:1.95,ay?M.clothGreen:M.clothRed);
  for(const x of [-1.17,-.78,-.39,0,.39,.78,1.17])beam(x,high?1.94:1.65,1.73,.08,.45,.10);
  if(high)wall(-1.61,-.67,.33,1.77,2.33);
  break;
 case 'spearmaker':
  shed(1.36,-.13,.89,high?3.58:2.93,high?2.68:2.10,M.tile);
  for(const z of [-.7,-.35,0,.35,.7])beam(1.63,.77,z,.07,1.54,.07);
  if(high)beam(1.63,1.59,0,.12,.10,2.84);
  break;
 case 'smith':
  wall(-1.07,-1.04,1.54,1.55,high?2.92:2.29,B);vent(-1.05,-1.00,.59,high?1.34:1.05,high?2.87:2.24);
  shed(-.84,1.43,high?1.86:1.53,.81,2.05,M.tile);
  if(high)wall(1.61,-.18,.50,1.85,1.09,B);
  break;
 case 'stable':
  for(const x of [-2.67,2.67])wall(x,-.37,.29,2.87,high?2.56:1.28);
  if(high)shed(0,1.47,5.34,.83,2.66,M.tile);
  break;
 case 'potter':
  cyl(B,1.01,.54,-1.12,.60,.69,1.08);cyl(M.clay,1.01,1.21,-1.12,.25,.59,.38);
  if(high){vent(1.01,-1.12,.30,.66,1.36);shed(-.87,1.39,1.72,.82,2.03,C);}
  break;
 }
 for(const [mat,parts] of q){
  const geo=parts.length===1?parts[0]:mergeGeometries(parts,false);
  if(geo){const mesh=new T.Mesh(geo,mat);mesh.castShadow=true;mesh.receiveShadow=true;g.add(mesh);}
  if(parts.length!==1)for(const part of parts)part.dispose();
 }
 g.name='district-structure-'+kind;g.userData.rank=level;
 return g;
}
