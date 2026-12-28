import {tierFinish} from './tier-finish.js';
import * as T from '../three.module.js?v=b11dec-a';
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';

export const FORTIFICATIONS=new Set(['wall','gate','tower','mangtower']);
// Local-space skins. Never replace the root or animated engine, gate and flag objects.
// Added stone stays below the walkable deck or along its existing parapet line.
export function fortificationTier(kind,rank,style,M){
 if(!FORTIFICATIONS.has(kind)||rank<2)return null;
 const ay=style==='ay', stone=ay?M.sand:M.lime, course=ay?M.lime:M.sand, dark=ay?M.brick:M.iron;
 const accent=tierFinish(rank),rise=rank-2;
 const g=new T.Group(),parts=new Map();
 const add=(mat,geo,x,y,z)=>{geo.translate(x,y,z);if(!parts.has(mat))parts.set(mat,[]);parts.get(mat).push(geo);};
 const box=(m,x,y,z,w,h,d)=>add(m,new T.BoxGeometry(w,h,d),x,y,z);
 const ring=(m,y,r,h)=>add(m,new T.CylinderGeometry(r,r,h,16),0,y,0);
 if(kind==='wall'){
  // 2: limestone plinth; 3: ashlar course; 4: paired recessed arrow-slit surrounds;
  // 5: dressed capstones on the two parapet edges (central walkway stays open).
  box(course,0,.38,0,2.02,.76,2.13);
  // Raise the outer crenels and deepen the face, not WALL_TOP or the guard route down the center.
  for(const z of [-.82,.82]){
   box(accent,0,4.48+rise*.12,z,2.00,.18,.41);
   box(stone,-.50,5.12+rise*.09,z,.44,.98+rise*.055,.47);
   box(accent,-.50,5.63+rise*.117,z,.49,.13,.47);
   if(rank>=3)for(const x of [-.58,.58])box(stone,x,.88+rise*.24,z*1.18,.27,1.76+rise*.48,.11);
  }
  if(rank>=3)for(const z of [-1.034,1.034])box(stone,0,2.04,z,2.00,.17,.11);
  if(rank>=4)for(const z of [-1.033,1.033]){
   box(course,0,3.36,z,2.00,.16,.13);box(dark,0,2.93,z*1.006,.13,.61,.040);
   for(const x of [-.14,.14])box(stone,x,2.93,z,.14,.63,.13);
  }
  if(rank>=5)for(const z of [-.80,.80]){
   box(course,0,4.58,z,2.03,.28,.56);box(stone,-.47,5.18,z,.80,.18,.52);
  }
 }else if(kind==='gate'){
  for(const sign of [-1,1]){
   const x=sign*1.35;
   for(const z of [-2.06,2.06])box(accent,x,4.48+rise*.14,z,1.22,.14,.078);
   box(course,x,.40,0,1.34,.80,4.08);
   if(rank>=3)for(const z of [-2.018,2.018])box(stone,x,3.05,z,1.27,.22,.14);
   if(rank>=4)for(const z of [-2.025,2.025]){
    box(course,x,2.41,z,.34,1.21,.18);box(dark,x,2.41,z*1.042,.089,.81,.029);
   }
   if(rank>=5){box(course,x,6.33,0,1.35,.25,4.08);for(const z of [-1.65,1.65])box(stone,x,6.96,z,.65,.42,.44);}
  }
  if(rank>=5)for(const z of [-2.05,2.05])box(course,0,5.63,z,1.42,.24,.21);
 }else if(kind==='tower'){
  if(ay){
   ring(course,.48,1.98,.96);
   ring(accent,6.78+rise*.16,2.13,.135);
   if(rank>=3)ring(stone,2.66,2.03,.19);
   if(rank>=4){ring(course,5.25,2.14,.25);for(const x of [-.24,.24])box(stone,x,6.06,2.06,.17,1.15,.18);}
   if(rank>=5){ring(course,7.82,2.19,.25);for(const [x,z] of [[0,1.85],[1.85,0],[0,-1.85],[-1.85,0]])box(stone,x,8.53,z,.46,.34,.46);}
  }else{
   box(course,0,.48,0,4.07,.96,4.07);
   for(const z of [-2.055,2.055])box(accent,0,7.10+rise*.16,z,4.12,.145,.095);
   if(rank>=3)box(stone,0,2.66,0,4.12,.19,4.12);
   if(rank>=4){box(course,0,5.25,0,4.20,.25,4.20);for(const x of [-.24,.24])box(stone,x,6.06,2.02,.17,1.15,.18);}
   if(rank>=5){box(course,0,8.21,0,4.20,.25,4.20);for(const x of [-1.67,1.67])for(const z of [-1.67,1.67])box(stone,x,8.85,z,.62,.41,.62);}
  }
 }else{
  box(course,0,.43,0,5.83,.84,5.83);
  for(const z of [-2.95,2.95])box(accent,0,3.70+rise*.22,z,5.78,.16,.075);
  if(rank>=3)box(stone,0,2.50,0,5.86,.22,5.86);
  if(rank>=4)for(const x of [-2.51,2.51])for(const z of [-2.51,2.51])box(course,x,2.60,z,.72,3.70,.72);
  if(rank>=5){box(course,0,4.95,0,5.9,.26,5.9);for(const x of [-2.51,2.51])for(const z of [-2.51,2.51])box(stone,x,5.65,z,.52,.54,.52);}
 }
 for(const [mat,geoms] of parts){const geo=mergeGeometries(geoms,false);for(const x of geoms)x.dispose();const m=new T.Mesh(geo,mat);m.castShadow=true;m.receiveShadow=true;g.add(m);}
 g.name='district-fortification-tier-'+rank;g.userData.tier=rank;return g;
}
