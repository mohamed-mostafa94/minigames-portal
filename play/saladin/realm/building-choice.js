import {ageSurface} from './stage-surface-art.js';
import {tierFinish} from './tier-finish.js';
import * as T from '../three.module.js?v=b11dec-a';
// Isolated building review. Real placements, visual substitution only.
let seed=222603;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const mat=(color,x={})=>new T.MeshStandardMaterial({color,roughness:.88,...x});
function texture(sand=false,floor=false){const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle=sand?'#b69771':'#8f7a61';g.fillRect(0,0,512,512);if(!sand){let ny=floor?7:9,nx=floor?7:5;let w=512/nx,h=512/ny;for(let y=0;y<ny;y++)for(let xx=-1;xx<nx+1;xx++){let x=w*(xx+(.53*(y%2))),v=(rnd()-.5)*38;let cs=k=>`rgb(${202+v+k} ${177+v+k} ${143+v+k})`,lg=g.createLinearGradient(0,y*h,0,(y+1)*h);lg.addColorStop(0,cs(14));lg.addColorStop(.26,cs(3));lg.addColorStop(.92,cs(-1));lg.addColorStop(1,cs(-12));g.fillStyle=lg;g.beginPath();g.roundRect(x+1,y*h+1,w-2,h-2,floor?3:5);g.fill();}}const img=g.getImageData(0,0,512,512);for(let i=0;i<img.data.length;i+=4){let d=(rnd()-.5)*(sand?21:18);for(let j=0;j<3;j++)img.data[i+j]+=d;}g.putImageData(img,0,0);ageSurface(g,512,512,sand?'plaster':'stone');const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=8;return tx;}
let BASE,CITADEL;
function buildingMaterials(){ const stone=texture(),tile=texture(false,true);
return {stone:mat('#f4ebda',{map:stone}),trim:mat('#fff0d3',{map:stone}),floor:mat('#e9d6b4',{map:tile}),dark:mat('#291e16'),wood:mat('#63482c'),lwood:mat('#a37344'),bronze:mat('#948051',{metalness:.37,roughness:.58}),gold:mat('#cf9a30',{metalness:.29,roughness:.35,emissive:0x735020,emissiveIntensity:.22}),olive:mat('#486548',{side:T.DoubleSide,roughness:.91}),green:mat('#285746',{side:T.DoubleSide,roughness:.92}),edge:mat('#95a570'),pot:mat('#9f5f45'),rock:mat('#a48a6b'),straw:mat('#9b8654')};
}
export function makeReviewBuilding(kind,rank=1){
const standard=BASE ??= buildingMaterials();
// Keep neutral sandstone distinct from literal late-tier gilding. Other buildings retain their own palettes.
const M=kind==='keep'?(CITADEL??={...standard,
    stone:standard.stone.clone(),trim:standard.trim.clone(),floor:standard.floor.clone(),
    dome:mat('#c6bfb5',{roughness:.9}),cap:mat('#8e8981',{roughness:.9})
  }):standard;
if(kind==='keep'){
    M.stone.color.set('#d6dce1');M.trim.color.set('#e9edf0');M.floor.color.set('#cbd4dc');
}
const group=new T.Group();
function mesh(geo,m,x,y,z,ry=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.y=ry;o.castShadow=true;o.receiveShadow=true;group.add(o);return o;}
function box(m,x,y,z,w,h,d,ry=0){const g=new T.BoxGeometry(w,h,d);if(m.map){const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<p.count;i++){const side=Math.abs(n.getX(i))>.5, top=Math.abs(n.getY(i))>.5;u.setXY(i,(side?p.getZ(i)+z:p.getX(i)+x)/2.36,(top?p.getZ(i)+z:p.getY(i)+y)/2.13);}}return mesh(g,m,x,y,z,ry);}
function cyl(m,x,y,z,r1,r2,h,steps=40){const g=new T.CylinderGeometry(r1,r2,h,steps);if(m.map){const p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<p.count;i++){if(Math.abs(n.getY(i))<.8)u.setXY(i,u.getX(i)*Math.round(2*Math.PI*r2/2.36),(p.getY(i)+y)/2.13);else u.setXY(i,(p.getX(i)+x)/2.36,(p.getZ(i)+z)/2.13);}}return mesh(g,m,x,y,z);}
function pipe(m,a,b,r){const x=new T.Vector3(...a),y=new T.Vector3(...b),v=y.clone().sub(x),u=x.addScaledVector(v,.5);const o=mesh(new T.CylinderGeometry(r,r,v.length(),7),m,u.x,u.y,u.z);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;}
function arch(x,y,z,r,h,{doors=false,angle=0,trim=.12,open=false}={}){const sh=new T.Shape();sh.moveTo(-r,0);sh.lineTo(r,0);sh.lineTo(r,h);sh.absarc(0,h,r,0,Math.PI,false);sh.lineTo(-r,0);if(!open)mesh(new T.ShapeGeometry(sh,16),M.dark,x,y,z,angle);const tr=(u,v)=>[x+u*Math.cos(angle)+v*Math.sin(angle),z-u*Math.sin(angle)+v*Math.cos(angle)];for(let i=0;i<10;i++){const a=(i+.5)*Math.PI/10, pt=tr((r+trim*.52)*Math.cos(a),.04);const o=box(M.trim,pt[0],y+h+(r+trim*.52)*Math.sin(a),pt[1],(r+trim)*.299,trim,.14,angle);o.rotateZ(a-Math.PI/2);} for(const u of [-r-trim/2,r+trim/2]){const p=tr(u,.04);box(M.trim,p[0],y+h/2,p[1],trim,h,.14,angle);}if(doors)for(let k=0;k<9;k++){const u=(k-4)*r*.19,p=tr(u,.035),dh=h+Math.sqrt(r*r-u*u)-.05;box(k%3===0?M.lwood:M.wood,p[0],y+dh/2-.02,p[1],r*.165,dh,.037,angle);}}
function toothLine(cx,z,w,top,axis=0){let count=Math.max(2,Math.floor(w/.58));for(let j=0;j<count;j++){const u=(j+.5-count/2)*w/count;let x=cx+Math.cos(axis)*u,zz=z+Math.sin(axis)*u;box(M.trim,x,top+.14,zz,.30,.31,.30);box(M.trim,x,top+.31,zz,.33,.065,.33);}}
function roof(cx,cz,w,d,h){box(M.floor,cx,h,cz,w+.13,.17,d+.14);for(const z of [cz-d/2,cz+d/2])box(M.trim,cx,h+.21,z,w+.15,.30,.15);for(const x of [cx-w/2,cx+w/2])box(M.trim,x,h+.21,cz,.16,.30,d+.13);}
function stack(cx,cz,w,d,h){box(M.stone,cx,h/2,cz,w,h,d);box(M.trim,cx,.1,cz,w+.18,.2,d+.17);roof(cx,cz,w,d,h);}
function crate(x,z,s){box(M.wood,x,s*.36,z,s,s*.72,s*.8);for(const q of [-.39,.39])box(M.lwood,x+q*s,s*.36,z+s*.415,s*.12,s*.70,s*.06);for(let k=-1;k<=1;k++)box(M.lwood,x+k*s*.28,s*.735,z,.07,s*.034,s*.83);}
function jar(x,z,r){cyl(M.pot,x,r*.7,z,r*.88,r*.65,r*1.4,12);cyl(M.pot,x,r*1.45,z,r*.62,r*.85,r*.3,12);cyl(M.dark,x,r*1.63,z,r*.45,r*.45,.04,12);}
function cover(cx,z0,w,d,y,m){const g=new T.PlaneGeometry(1,1,24,10),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=(i%25)/24,v=Math.floor(i/25)/10,fold=.065*Math.cos(u*Math.PI*8);p.setXYZ(i,cx+(u-.5)*w,y-v*.47-(.21+fold)*Math.sin(v*Math.PI)+fold*v,z0+v*d);}g.computeVertexNormals();mesh(g,m,0,0,0);for(const x of [cx-w/2+.10,cx+w/2-.10])pipe(M.wood,[x,0,z0+d-.08],[x,y-.44,z0+d-.08],.045);for(let k=0;k<24;k++){let a=k/24,b=(k+1)/24;pipe(M.edge,[cx+(a-.5)*w,y-.47+.065*Math.cos(a*Math.PI*8),z0+d],[cx+(b-.5)*w,y-.47+.065*Math.cos(b*Math.PI*8),z0+d],.015);}}
function slit(x,y,z,s,ang=0){const p=box(M.dark,x,y,z,s,s*2.6,.029,ang);return p;}
function home(large){let w=large?4.8:4.45,d=large?2.7:2.22,h=large?2.25:1.84,front=large?.18:.30;stack(0,front-d/2,w,d,h);arch(.33,.05,front+.022,.36,.73,{doors:true});for(let x of [-1.68,-.91,1.48]){slit(x,1.15,front+.023,.13);box(M.trim,x,.95,front+.057,.24,.07,.10);}if(large){stack(-.77,-1.40,2.65,1.96,3.34);slit(-.64,2.68,-.404,.17);for(let x of [-2.04,-1.65,-1.26,-.87,-.48,-.09,.3])box(M.wood,x,3.17,-.392,.12,.09,.15);stack(1.74,.79,1.43,1.28,1.68);arch(1.65,.06,1.46,.24,.59,{doors:true});for(let side of [-1,1]){const x=side*2.42;box(M.stone,x,.39,1.18,.17,.78,1.83);box(M.trim,x,.79,1.18,.25,.12,1.88);}for(const [x,l] of [[-1.91,1.12],[1.53,1.86]]){box(M.stone,x,.4,2.07,l,.8,.19);box(M.trim,x,.83,2.07,l,.11,.26);}arch(-.80,.05,2.17,.35,.62,{trim:.17,open:true});for(const side of [-1,1])box(M.stone,-.8+side*.49,.66,2.065,.30,1.32,.24);box(M.trim,-.8,1.34,2.065,1.29,.20,.35);}else{box(M.floor,0,.065,.88,4.55,.12,1.35);for(let k=0;k<4;k++)box(M.wood,-1.55+k*.14,h+.091,-.78,.085,.027,.70);for(const x of [-2.13,2.13])box(M.stone,x,.26,.95,.16,.52,1.49);}cover(large?-.52:.12,front-.035,large?2.38:2.25,large?1.44:1.1,large?1.74:1.65,large?M.green:M.olive);crate(-1.02,.84,.37);crate(-1.69,.64,.44);jar(1.16,.68,.22);jar(1.43,.55,.16);}
function ring(x,z,r,h,th=.2){let a=new T.Shape();a.absarc(0,0,r,0,Math.PI*2,false);const hole=new T.Path();hole.absarc(0,0,r-th,0,Math.PI*2,true);a.holes.push(hole);const g=new T.ExtrudeGeometry(a,{depth:.25,bevelEnabled:false,curveSegments:34});g.rotateX(-Math.PI/2);const uv=g.attributes.uv,pos=g.attributes.position,n=g.attributes.normal;for(let j=0;j<uv.count;j++){let px=pos.getX(j),pz=pos.getZ(j),py=pos.getY(j);if(Math.abs(n.getY(j))>.8)uv.setXY(j,px*.45,pz*.45);else uv.setXY(j,Math.atan2(px,pz)*r/2.36,(h+py)/2.13);}mesh(g,M.trim,x,h,z);let count=Math.round(2*Math.PI*r/.67);for(let i=0;i<count;i++){const a=i*2*Math.PI/count;oTooth(r,a,x,z,h);}}
function oTooth(r,a,x,z,h){box(M.trim,x+Math.sin(a)*(r-.10),h+.365,z+Math.cos(a)*(r-.10),.31,.26,.23,a);}
// Keep the installed round citadel silhouette and footprint. Rank changes height and finish only.
function castle(rank){
  const step=Math.min(4,Math.max(0,(rank|0)-1)),finish=tierFinish(rank);
  const r=1.67,h=3.85+step*.16,z=-.99;
  box(M.floor,0,.12,.3,7.58,.24,6.22);
  cyl(M.stone,0,h/2,z,r,r+.12,h);
  cyl(M.trim,0,.22,z,r+.11,r+.18,.35);
  for(const y of [1.16,h-.26])cyl(M.trim,0,y,z,r+.08,r+.10,.13);
  if(step)cyl(finish,0,h-.40,z,r+.087,r+.11,.085);
  ring(0,z,r+.16,h);
  for(const a of [-.87,-.31,.31,.87,1.52]){
    const x=Math.sin(a)*(r+.060),zz=z+Math.cos(a)*(r+.060);
    slit(x,2.0,zz,.19,a);slit(x,2.75+step*.10,zz,.14,a);
  }
  const cup=.77+step*.008,base=h+.06,top=base+.69+step*.047,dH=.78+step*.026,points=[];
  cyl(M.trim,0,(base+top)/2,z,cup,cup+.03,top-base,12);
  for(const a of [-1.02,0,1.02])slit(Math.sin(a)*(cup+.035),base+.23,z+Math.cos(a)*(cup+.035),.15,a);
  for(let i=0;i<=22;i++){const a=i*Math.PI/44;points.push(new T.Vector2(cup*Math.cos(a),dH*Math.sin(a)));}
  const dome=step?finish:M.dome;
  mesh(new T.LatheGeometry(points,48),dome,0,top,z);
  cyl(dome,0,top,z,cup+.047,cup+.047,.12,40);
  cyl(M.cap,0,top+dH+.10,z,.014,.053,.24,12);
  mesh(new T.SphereGeometry(.045,10,6),dome,0,top+dH+.17,z);
  const H=1.52+step*.095;
  for(const x of [-3.36,3.36]){
    box(M.stone,x,H/2,.17,.38,H,5.21);box(M.trim,x,H,.17,.51,.16,5.27);toothLine(x,.17,5.14,H+.045,Math.PI/2);
    if(step)box(finish,x+Math.sign(x)*.206,H-.20,.17,.044,.075,5.19);
  }
  box(M.stone,0,H/2,-2.50,6.95,H,.35);toothLine(0,-2.5,6.86,H+.06);
  const GZ=2.64;
  for(const x of [-1.99,1.99]){
    box(M.stone,x,H/2,GZ,2.48,H,.40);box(M.trim,x,H,GZ,2.55,.14,.53);toothLine(x,GZ,2.53,H+.06);
    if(step)box(finish,x,H-.19,GZ+.212,2.44,.078,.047);
  }
  const entry=2.16+step*.09;
  box(M.stone,0,entry/2,GZ,1.59,entry,.54);arch(0,.06,GZ+.292,.57,.87,{doors:true,trim:.14});
  box(M.trim,0,entry-.02,GZ,1.63,.14,.64);toothLine(0,GZ,1.6,entry+.04);
  for(const x of [-1.18,1.18]){
    const t=2.60+step*.14;
    cyl(M.stone,x,t/2,GZ+.16,.56,.65,t,32);ring(x,GZ+.16,.61,t-.02,.12);slit(x,1.74+step*.08,GZ+.755,.11);
    if(step)cyl(finish,x,t-.19,GZ+.16,.574,.583,.081,32);
  }
  for(const x of [-2.7,2.7]){
    stack(x,-1.43,1.10,1.50,2.04+step*.11);
    for(const k of [-.31,.31])box(M.trim,x+k,2.31+step*.11,-.65,.23,.21,.23);
  }
}
function barracks(up){
 const z=-1.2;stack(0,z,5.75,2.03,up?2.44:2.04);arch(0,.04,z+1.06,.50,.87,{doors:true});
 for(const x of [-2,-1.2,1.2,2]){slit(x,1.30,z+1.039,.16);if(up)box(M.wood,x,2.30,z+1,.10,.09,.16);}
 box(M.floor,0,.08,.65,5.70,.16,2.10);
 for(const x of [-2.69,2.69]){box(M.stone,x,.46,.70,.22,.92,2.12);box(M.trim,x,.96,.70,.30,.13,2.12);}
 if(up){
   stack(-2.08,-1.19,1.44,1.65,3.29);stack(2.08,-1.19,1.44,1.65,3.29);
   for(const x of [-2.08,2.08]){slit(x,2.7,-.34,.15);for(const X of [-.39,.39])box(M.trim,x+X,3.69,-.44,.25,.23,.25);}
   cover(1.39,-.18,2.05,1.45,1.75,M.olive);
   for(const x of [-1.88,-1.15,-.43]){const z=.82;pipe(M.wood,[x,0,z],[x,1.10,z],.055);box(M.straw,x,.88,z,.39,.44,.17);}
   for(const x of [1.25,1.68,2.11])pipe(M.lwood,[x,.13,1.25],[x+.13,1.55,1.72],.04);
   if(rank>=5){cover(-1.51,-.12,1.65,.76,1.63,M.olive);for(const x of [-1.94,-1.31,-.68])crate(x,.15,.29);}
 }else for(const x of [-1.48,1.65])crate(x,.6,.41);
}
const finish=tierFinish(rank);
const isKeep=kind==='keep',isBarracks=kind==='barracks';
if(isKeep)castle(rank);else if(isBarracks){
 barracks(rank>=3);
 box(finish,0,rank>=3?2.39:1.99,-.132,2.18+(rank-1)*.30,.135,.15);
 if(rank>=2)for(const x of [-2.26,2.26])box(M.trim,x,.19,.94,.29,.37,1.76);
 if(rank>=4)for(const x of [-2.08,2.08]){box(M.trim,x,2.53,-.32,.64,.18,.20);box(M.dark,x,2.85,-.306,.15,.36,.057);}
}else{
 home(rank>=3);
 box(finish,.04,rank>=3?2.30:1.87,rank>=3?.278:.392,3.10+(rank-1)*.26,.12,.095);
 if(rank>=2)for(const x of [-1.48,1.29])box(M.trim,x,.125,1.49,.72,.22,.55);
 if(rank>=4){for(const x of [-.15,.42,.99])box(M.lwood,x,1.1,1.49,.36,.13,.15);box(M.wood,1.11,1.22,1.51,1.34,.18,.13);}
 if(rank>=3){stack(1.31,-1.21,1.62,1.46,3.07);slit(1.32,2.64,-.458,.14);for(let k=0;k<6;k++)box(M.wood,.83+k*.22,2.54,.036,.059,.32,.11);box(M.wood,1.38,2.74,.035,1.26,.07,.12);if(rank>=5){cover(1.29,-.44,1.14,.58,2.70,M.olive);box(M.trim,-1.66,2.16,.223,.33,.07,.17);}}
}
const envelope=new T.Box3().setFromObject(group),center=envelope.getCenter(new T.Vector3());
const size=envelope.getSize(new T.Vector3()), max=isKeep?11.76:isBarracks?7.72:3.92;
const s=Math.min(max/size.x,max/size.z), sz=s, sy=isKeep?s:isBarracks?(3.67+(rank-1)*.31)/size.y:(3.68+(rank-1)*.24)/size.y;
group.scale.set(s,sy,sz);group.position.set(-center.x*s,-envelope.min.y*sy,-center.z*sz);
const root=new T.Group();root.add(group);root.userData.reviewArt=kind;if(isKeep){root.userData.keepCitadelTier=rank;root.userData.heightHint=size.y*sy;}
return root;
}
export function reviewBuildingMaterials(){return [...Object.values(BASE||{}),...Object.values(CITADEL||{})];}
