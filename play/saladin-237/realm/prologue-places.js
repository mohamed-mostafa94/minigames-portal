import * as T from '../three.module.js?v=b11dec-a';
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';
// Stylized establishing views, not surveyed reconstructions of Cairo or Damascus.
export function makeProloguePlaces(W,scene){
 const marks={egypt:{x:-43,z:W.riverZ(-43)+17,d:23},syria:{x:125,z:-128,d:21}};
 const mats={sand:new T.MeshStandardMaterial({color:'#d8b582',roughness:.9}),ivory:new T.MeshStandardMaterial({color:'#e2d1aa',roughness:.88}),roof:new T.MeshStandardMaterial({color:'#926a47',roughness:.92}),wood:new T.MeshStandardMaterial({color:'#5e412e',roughness:.9}),dark:new T.MeshStandardMaterial({color:'#473b28',roughness:.91}),green:new T.MeshStandardMaterial({color:'#667243',roughness:.95}),paving:new T.MeshStandardMaterial({color:'#af9971',roughness:.98,side:T.DoubleSide})};
 let seed=1122;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 for(const [id,c] of Object.entries(marks)){
  const g=new T.Group(),buffers=new Map();g.name='prologue-view-'+id;scene.add(g);c.group=g;
  const add=(geo,mat,x,y,z)=>{
    const q=geo.index?geo.toNonIndexed():geo;if(q!==geo)geo.dispose();q.translate(x,y,z);
    if(!buffers.has(mat))buffers.set(mat,[]);buffers.get(mat).push(q);
  };
  const box=(x,z,w,h,d,mat,y=W.groundHeight(x,z))=>add(new T.BoxGeometry(w,h,d),mats[mat],x,y+h/2,z);
  const paved=(x1,z1,x2,z2,w)=>{
    const d=Math.hypot(x2-x1,z2-z1),n=Math.ceil(d/1.2),nx=(z1-z2)/d*w*.5,nz=(x2-x1)/d*w*.5;const pts=[],uv=[];
    for(let i=0;i<n;i++){
      const a=i/n,b=(i+1)/n,x=x1+(x2-x1)*a,z=z1+(z2-z1)*a,ex=x1+(x2-x1)*b,ez=z1+(z2-z1)*b;
      for(const [px,pz] of [[x+nx,z+nz],[x-nx,z-nz],[ex+nx,ez+nz],[x-nx,z-nz],[ex-nx,ez-nz],[ex+nx,ez+nz]]){pts.push(px,W.groundHeight(px,pz)+.09,pz);uv.push(px*.2,pz*.2);}
    }
    const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();add(geo,mats.paving,0,0,0);
  };
  const far=id==='egypt'?12:15;
  paved(c.x-far,c.z,c.x+far,c.z,1.8);paved(c.x,c.z-11,c.x,c.z+17,2.15);
  for(let j=-2;j<=2;j++)for(let i=-3;i<=3;i++){
    if(!j||!i)continue;
    const x=c.x+i*(id==='egypt'?3.8:4.3),z=c.z+j*4.5;
    if(W.isWater(x,z)||W.isWater(x+1,z+1))continue;
    const h=1.55+rand()*2.7,w=1.75+rand(),d=1.7+rand(),y=W.groundHeight(x,z),tone=(i+j+12)%3;
    box(x,z,w,h,d,tone===1?'ivory':'sand',y-.3);box(x,z,w+.09,.17,d+.09,tone===0?'roof':'ivory',y+h-.28);
    box(x+.16,z+d*.5+.045,.36,.79,.09,'dark',y-.1);
    if(tone===2){box(x,z-d*.48,w,.29,.11,'sand',y+h-.2);box(x-w*.48,z,.1,.29,d,'sand',y+h-.2);}
  }
  const pz=id==='egypt'?c.z+8:c.z-7;
  for(let i=-1;i<=1;i++){
    const x=c.x+6+i*2.7,z=pz;
    if(!W.isWater(x,z)){const y=W.groundHeight(x,z);box(x,z,2.25,.19,1.75,'roof',y+1.74);for(const a of [-1,1])for(const b of [-1,1])box(x+a,z+b*.75,.11,1.78,.11,'wood',y);}
  }
  // Courtyard/well buildings, without named or invented historic landmarks.
  const x=c.x+6.4,z=c.z+(id==='egypt'?-8:10),y=W.groundHeight(x,z);
  if(!W.isWater(x,z)){
    for(const a of [-1,1]){box(x+a*3,z,.38,1.4,5.4,'sand',y-.2);box(x,z+a*2.7,6.3,1.4,.36,'sand',y-.2);}
    add(new T.CylinderGeometry(.59,.72,.55,12),id==='egypt'?mats.ivory:mats.sand,x,y+.25,z);
    add(new T.CylinderGeometry(.45,.45,.012,12),mats.dark,x,y+.532,z);
  }
  for(const [m,geos] of buffers){const joined=mergeGeometries(geos,false);for(const x of geos)x.dispose();const f=new T.Mesh(joined,m);f.castShadow=m!==mats.paving;f.receiveShadow=true;g.add(f);}
 }
 return marks;
}
