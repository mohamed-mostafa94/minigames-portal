import {ageSurface} from './stage-surface-art.js';
import {tierFinish} from './tier-finish.js';
import * as T from '../three.module.js?v=b11dec-a';
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';

// Original geometry and procedural materials for the isolated granary review.
const rand=(s)=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
function texture(kind,n){
 const c=document.createElement('canvas');c.width=c.height=n;
 const g=c.getContext('2d'),r=rand(2203+kind.length*117),clamp=x=>Math.round(x);
 if(kind==='stone'){
  g.fillStyle='#8d7155';g.fillRect(0,0,n,n);
  for(let row=0;row<8;row++){
   let z=row*n/8;const heights=n/8;
   for(let j=-1;j<5;j++){
    const idx=(j+4)%4;const rr=rand(541+row*371+idx*101);const w=n/4,bx=j*w+(row%2?w*.47:0);const v=(rr()-.5)*25;
    const edges=[clamp(196+v),clamp(168+v),clamp(129+v)];
    const color=o=>`rgb(${edges.map(a=>a+o).join(',')})`;
    g.fillStyle=color(-15);g.fillRect(bx+1,z+1,w-2,heights-2);
    const a=g.createLinearGradient(0,z,0,z+heights);a.addColorStop(0,color(16));a.addColorStop(.16,color(6));a.addColorStop(.85,color(0));a.addColorStop(1,color(-18));
    g.fillStyle=a;g.fillRect(bx+2,z+2,w-4,heights-4);
    for(let k=0;k<22;k++){g.fillStyle=rr()>.5?'#fff0cf28':'#67483026';const x=bx+2+rr()*(w-7),y=z+3+rr()*(heights-8);g.fillRect(x,y,1+rr()*3,.7);}
   }
  }
 } else if(kind==='timber'){
  g.fillStyle='#775435';g.fillRect(0,0,n,n);
  for(let j=0;j<4;j++){const z=j*n/4;g.fillStyle=j%2?'#896343':'#735033';g.fillRect(0,z+1,n,n/4-2);g.fillStyle='#a98251';g.fillRect(0,z+1,n,1);}
  for(let i=0;i<220;i++){const y=r()*n;g.strokeStyle=r()<.38?'#d4a66a45':'#32231855';g.beginPath();g.moveTo(0,y);for(let x=8;x<=n;x+=8)g.lineTo(x,y+Math.sin((x/n)*Math.PI*2+i)*1.7);g.stroke();}
 } else if(kind==='cloth'){
  g.fillStyle='#3b6149';g.fillRect(0,0,n,n);
  for(let j=0;j<4;j++){const p=j*n/4;const v=g.createLinearGradient(p,0,p+n/4,0);v.addColorStop(0,'#294836');v.addColorStop(.13,'#4e7051');v.addColorStop(.82,'#42644b');v.addColorStop(1,'#345641');g.fillStyle=v;g.fillRect(p,0,n/4,n);}
  for(let x=0;x<n;x+=3){g.fillStyle=x%2?'#c2c09a1c':'#162d211c';g.fillRect(x,0,1,n);}
  for(let y=0;y<n;y+=3){g.fillStyle=y%2?'#d9dbb318':'#222d221d';g.fillRect(0,y,n,1);}
 } else {
  g.fillStyle='#a68b61';g.fillRect(0,0,n,n);for(let j=0;j<4;j++)for(let i=0;i<4;i++){
   const w=n/4,v=Math.round((r()-.5)*25);g.fillStyle=`rgb(${189+v},${161+v},${117+v})`;g.fillRect(i*w+1,j*w+1,w-2,w-2);g.fillStyle='#e9d2a45c';g.fillRect(i*w+2,j*w+2,w-4,2);
  }
 }
 const pix=g.getImageData(0,0,n,n);for(let i=0;i<pix.data.length;i+=4){const d=(r()-.5)*(kind==='stone'?16:12);for(let j=0;j<3;j++)pix.data[i+j]+=d;}g.putImageData(pix,0,0);
 if(kind!=='cloth')ageSurface(g,n,n,kind==='timber'?'timber':'stone');
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;t.colorSpace=T.SRGBColorSpace;return t;
}
let M;
function materials(){
 if(M)return M;
 const mat=(color,map,extra={})=>new T.MeshStandardMaterial({color,map:map??null,roughness:.91,...extra});
 const masonry=texture('stone',256),pave=texture('paving',128),t=texture('timber',128),c=texture('cloth',128);
 return M={wall:mat('#f4ebd6',masonry),ashlar:mat('#e5d3b2',masonry),roof:mat('#decab1',pave),beam:mat('#e7d2b4',t),cloth:mat('#bfcbb0',c,{side:T.DoubleSide}),gold:mat('#eac364',null,{metalness:.16,roughness:.65,emissive:'#8f621d',emissiveIntensity:.20}),shadow:mat('#34271e'),pot:mat('#a76846'),sack:mat('#c4a977')};
}
export function makeGranary(level){
 if(!Number.isInteger(level)||level<1||level>5)throw Error('invalid granary rank');
 const a={...materials(),trim:tierFinish(level)},g=new T.Group(),q=new Map(),full=level>=3;
 const extension=(level-3)/2;
 function part(k,geo,x,y,z,{rx=0,ry=0,rz=0,uv=null}={}){
  if(uv){const u=geo.attributes.uv;for(let n=0;n<u.count;n++)u.setXY(n,u.getX(n)*uv[0]+(uv[2]||0),u.getY(n)*uv[1]+(uv[3]||0));}
  geo.rotateX(rx);geo.rotateY(ry);geo.rotateZ(rz);geo.translate(x,y,z);
  if(!q.has(k))q.set(k,[]);q.get(k).push(geo);
 }
 function b(k,x,y,z,w,h,d,rz=0){let geo=new T.BoxGeometry(w,h,d);const p=geo.attributes.position,n=geo.attributes.normal,u=geo.attributes.uv;
   if(['wall','ashlar','roof','beam'].includes(k))for(let i=0;i<p.count;i++){
      const horizontal=Math.abs(n.getY(i))>.5,isX=Math.abs(n.getX(i))>.5;
      if(k==='beam')u.setXY(i,(horizontal||!isX?p.getX(i)+x:p.getZ(i)+z)*.66,(horizontal?p.getZ(i)+z:p.getY(i)+y)*.66);
      else u.setXY(i,(isX?p.getZ(i)+z:p.getX(i)+x)/(horizontal?3.0:2.7),(horizontal?p.getZ(i)+z:p.getY(i)+y)/(horizontal?3.0:2.95));
   }
   part(k,geo,x,y,z,{rz});
 }
 function pole(k,x1,y1,z1,x2,y2,z2,r){
  const v=new T.Vector3(x2-x1,y2-y1,z2-z1),geo=new T.CylinderGeometry(r*.89,r,v.length(),5),m=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));geo.applyMatrix4(m);part(k,geo,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2,{uv:[.8,1.2]});
 }
 function jar(x,y,z,r){const pp=[[.51,0],[.84,.16],[1,.66],[.86,1.24],[.52,1.4],[.49,1.58],[.59,1.64],[.42,1.71],[.34,1.59],[.37,1.47]].map(([a,b])=>new T.Vector2(a*r,b*r));part('pot',new T.LatheGeometry(pp,6),x,y,z);part('shadow',new T.CircleGeometry(.44*r,8),x,y+1.45*r,z,{rx:-Math.PI/2});}
 function sack(x,y,z,r,i){const a=new T.SphereGeometry(r,7,4);a.scale(1.32,.60,.86);part('sack',a,x,y+r*.52,z,{ry:i*.57});b('beam',x+r*.90,y+r*.49,z,.11*r,.22*r,.27*r,.4);}
 function crate(x,y,z,s){b('beam',x,y+s*.32,z,s,s*.64,s*.72);for(const dx of [-.43,.43])b('beam',x+dx*s,y+s*.34,z+s*.377,.08*s,.62*s,.048);}
 const plinth=full?.28:.17;
 function chamber(cx,cz,w,d,h,doorx,dw,arch=false){
  const left=cx-w/2,right=cx+w/2,front=cz+d/2,back=cz-d/2,th=.19,dh=arch?1.34:1.31,r=dw/2;
  b('wall',cx,plinth+h/2,back+.09,w,h,.19);
  for(const x of [left+.09,right-.09])b('wall',x,plinth+h/2,cz,.19,h,d);
  for(const [l,e] of [[left,doorx-r],[doorx+r,right]])if(e-l>.05)b('wall',(l+e)/2,plinth+h/2,front-.095,e-l,h,.19);
  const spring=plinth+dh;
  if(arch){
   b('wall',doorx,plinth+(dh+r+h)/2,front-.095,dw,h-(dh+r),.19);
   const slices=9;
   for(let k=0;k<slices;k++){
    const t=k*Math.PI/slices+.009,e=(k+1)*Math.PI/slices-.009,hw=dw/2+.12;
    // Small chamfered ashlar blocks make the opening legible without a heavy modeled arch skin.
    const a0=(t+e)/2,bw=2*hw*Math.sin((e-t)*.51)+.01;
    b('ashlar',doorx+(r+.058)*Math.cos(a0),spring+(r+.058)*Math.sin(a0),front+.015,bw,.14,.125,a0-Math.PI/2);
   }
   for(let i=0;i<8;i++){const x=(i+.5)/8*2*r-r,top=Math.sqrt(Math.max(0,r*r-x*x));if(r-top>.02)b('wall',doorx+x,spring+(top+r)/2,front-.097,2*r/8+.006,r-top,.19);}
  }else b('wall',doorx,plinth+(dh+h)/2,front-.095,dw,h-dh,.19);
  for(const x of [doorx-r-.058,doorx+r+.058])b('ashlar',x,plinth+dh*.5,front+.015,.15,dh,.16);
  if(!arch)b('beam',doorx,spring+.015,front+.02,dw+.28,.18,.21);
  // Actual shallow recess: the backing timber is behind the wall plane.
  b('shadow',doorx,plinth+.71,front-.40,dw+.03,1.43,.08);if(arch)part('shadow',new T.CircleGeometry(r,12,0,Math.PI),doorx,spring,front-.40);
  if(!arch||w>2.5){b('beam',doorx-r*.63,plinth+.61,front-.13,r*.46,1.22,.075,.035);b('beam',doorx+r*.63,plinth+.61,front-.14,r*.46,1.22,.075,-.035);}
  b('ashlar',doorx,plinth+.012,front+.075,dw+.22,.12,.43);
  b('roof',cx,plinth+h+.035,cz,w+.10,.13,d+.10);
  b('ashlar',cx,plinth+h+.23,back,w+.12,.32,.15);
  for(const x of [left,right])b('ashlar',x,plinth+h+.23,cz,.15,.32,d+.10);
  const p=full?.24:.17;b('ashlar',cx,plinth+h+.13,front,w+.15,p,.15);
  if(arch&&full){for(const x of [left+.18,right-.18])b('ashlar',x,plinth+h+.29,front,.30,.33,.24);}
 }
 function cover(cx,span,z0,z1,y0,y1,bottom,withGold){
  const n=10,m=3,geo=new T.PlaneGeometry(1,1,n,m),pos=geo.attributes.position;
  for(let k=0;k<pos.count;k++){
   const u=(k%(n+1))/n,v=Math.floor(k/(n+1))/m;
   pos.setXYZ(k,cx+(u-.5)*span,y0+(y1-y0)*v-Math.sin(Math.PI*v)*(.095+.032*Math.cos(u*Math.PI*6))-.035*Math.sin(u*Math.PI*12)*v,z0+v*(z1-z0));
  }
  // Coordinates above invert the default normal; keep the top normal oriented toward the sky.
  geo.computeVertexNormals();part('cloth',geo,0,0,0,{uv:[1,1]});
  const postX=[cx-span/2+.13,cx+span/2-.13];
  pole('beam',cx-span/2,y1-.045,z1-.035,cx+span/2,y1-.045,z1-.035,.069);
  for(const x of postX){b('ashlar',x,bottom+.08,z1-.04,.23,.16,.22);pole('beam',x,bottom+.16,z1-.04,x,y1,z1-.04,.069);pole('beam',x,y1-.57,z1-.04,x+(x<cx?.39:-.39),y1-.03,z1-.04,.043);pole('beam',x,y0-.06,z0,x,y1-.07,z1,.052);}
  for(let i=0;i<7;i++){const u=(i+.5)/7; b('trim',cx+(u-.5)*span,y1-.028,z1+.025,span/7-.022,.126,.06);}
 }
 if(!full){
  b('roof',0,.081,.06,4.78+(level-1)*.28,.164,5.46);chamber(0,-.91,4.49+(level-1)*.27,3.17,2.41+(level-1)*.21,.52,1.12,false);
  cover(-.20,3.74,.71,2.44,1.98,1.65,plinth,false);
  b('beam',-1.24,.36,1.69,1.21,.16,.77);crate(-1.54,.44,1.65,.41);sack(-.98,.44,1.63,.26,1);jar(-1.9,.18,2.04,.20);
  b('beam',.20,.22,2.62,1.23,.08,.45);b('ashlar',1.46,.23,2.39,.26,.14,.41);
  for(const x of [-1.30,1.33]){b('shadow',x,2.25,.676,.26,.12,.05);b('ashlar',x,2.16,.702,.34,.062,.11);}
 }else{
  b('roof',0,.134,0,5.81,.27,5.84);b('ashlar',0,.201,2.83,5.78,.14,.17);
  // One taller rectangular store and a structurally separate covered wing projecting forward.
  chamber(-.64,-1.12,4.43,3.18,2.9+.26*extension,-.57,1.32,true);
  chamber(1.94,.21,1.86,3.5+.69*extension,2.28+.41*extension,1.93,.82,true);
  for(const z of [-2.13,-.63,.77]){b('shadow',2.881,2.2,z,.058,.24,.17);b('ashlar',2.905,2.05,z,.13,.065,.27);}
  for(const x of [-2.28,.69]){b('shadow',x,2.66+.26*extension,.485,.22,.23,.05);b('ashlar',x,2.5+.26*extension,.53,.34,.075,.14);}
  cover(-1.09,3.13,.52,2.21,2.28+.11*extension,1.87+.11*extension,plinth,false);
  if(level===5){b('ashlar',1.95,2.965,2.301,1.76,.22,.105);b('ashlar',2.90,2.953,.24,.115,.195,3.92);}
  for(const z of [-2.64,-2.25])b('ashlar',-1.64,3.46+.20*extension,z,.65,.20,.23);
  b('beam',-1.71,.44,1.53,1.17,.18,.87);crate(-2.01,.53,1.49,.44);crate(-1.57,.53,1.40,.37);jar(-2.35,.28,2.12,.22);jar(-2.06,.28,2.38,.16);
  sack(-1.44,.54,1.78,.25,1);sack(-1.09,.53,1.66,.22,2);sack(-2.19,.28,2.60,.22,3);
  b('ashlar',-.48,.092,2.885,1.6,.18,.22);b('beam',.36,.275,2.64,1.02,.12,.46);
  b('ashlar',-2.77,.43,2.13,.21,.35,1.34);
 }
 let tris=0,verts=0;for(const [k,geos] of q){
  // Every material is an opaque merged mesh except the two-sided canvas. No per-block draw calls.
  const prepared=geos.map(x=>x.index?x.toNonIndexed():x),merged=mergeGeometries(prepared,false);
  if(!merged)throw Error('merge failed '+k);
  const mesh=new T.Mesh(merged,a[k].clone());mesh.castShadow=k!=='shadow';mesh.receiveShadow=true;g.add(mesh);
  tris+=merged.attributes.position.count/3;verts+=merged.attributes.position.count;
  for(const x of new Set([...geos,...prepared]))x.dispose();
 }
 const bounds=new T.Box3().setFromObject(g).getSize(new T.Vector3());
 g.userData.pilot={level,triangles:tris,vertices:verts,unitBounds:bounds.toArray(),meshes:g.children.length,textureSizes:[256,128,128,128]};return g;
}
