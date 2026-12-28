import * as T from '../three.module.js?v=b11dec-a';
import {GLTFLoader} from '../lib/GLTFLoader.js';
import {clone} from '../lib/SkeletonUtils.js';
import {mergeGeometries} from '../lib/BufferGeometryUtils.js';
import {makeCurrentSoldier} from './current-soldier-look.js';
const loader=new GLTFLoader(), cache=new Map(), looks=new Map(), e=new T.Euler(), q=new T.Quaternion(), r=new T.Quaternion(), p=new T.Vector3(), xAxis=new T.Vector3(1,0,0), yAxis=new T.Vector3(0,1,0);
const assets={near:'cavalry-near.glb',field:'cavalry-field.glb',distance:'cavalry-distance.glb',army:'cavalry-army.glb'};
const palettes={ay:{coat:'#55412f',hair:'#281b15',cloth:'#3e5d49',pants:'#42403a',skin:'#b88a70',trim:'#91734b',pad:'#45352a'},cr:{coat:'#a69a84',hair:'#645346',cloth:'#e1d8bf',pants:'#454949',skin:'#b8886d',trim:'#71382d',pad:'#4b3a2e'}};
function mat(color,rough=.82,metal=0){return new T.MeshStandardMaterial({color,roughness:rough,metalness:metal});}
function looksFor(side){
 if(looks.has(side))return looks.get(side);
 const c=palettes[side]||palettes.ay,m={};
 m.horse=mat(c.coat,.93);m.hair=mat(c.hair,.93);m.eyes=mat('#1a130f',.38);m.cloth=mat(c.cloth,.78);m.trim=mat(c.trim,.75);m.pad=mat(c.pad,.92);m.pants=mat(c.pants,.9);m.skin=mat(c.skin,.85);m.metal=mat('#a0a6a0',.54,.26);m.strap=mat('#3a261b',.94);m.tip=mat('#d0c9b5',.44,.45);
 looks.set(side,m);return m;
}
export function precacheCavalry(tiers=['near','distance']){
 return Promise.all(tiers.map(tier=>{if(!assets[tier])throw Error('tier '+tier);if(!cache.has(tier))cache.set(tier,loader.loadAsync(new URL('../models/modern/'+assets[tier],import.meta.url).href));return cache.get(tier);}));
}
function prop(m){const g=new T.Group(),shaft=new T.Mesh(new T.CylinderGeometry(.019,.024,3.05,8),m.strap);shaft.rotation.x=Math.PI/2;shaft.position.z=.51;g.add(shaft);
 const blade=new T.Mesh(new T.ConeGeometry(.046,.31,7),m.tip);blade.rotation.x=Math.PI/2;blade.position.z=2.15;g.add(blade);for(const o of g.children)o.castShadow=true;return g;}
function poseRef(g,clip){const m=new T.AnimationMixer(g);m.clipAction(clip).play();m.setTime(.001);g.updateMatrixWorld(true);return m;}
function materials(side,g){
 const m=looksFor(side);
 g.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;const c=o.material?.name||'',n=o.name;
  if(c.startsWith('Horse coat'))o.material=m.horse;
  else if(c.startsWith('Horse hair')&&n.includes('Sphere'))o.material=m.eyes;
  else if(c.startsWith('Horse hair'))o.material=m.hair;
  else if(c.includes('Wine')||c.includes('Tunic')||n.includes('sash'))o.material=m.cloth;
  else if(c.includes('Dull iron'))o.material=m.metal;
  else if(c.includes('Charcoal'))o.material=m.pants;
  else if(c.includes('Pale')){o.material=side==='cr'?m.metal:m.trim;if(side==='cr')o.visible=false;}
  else if(n==='Cube')o.material=m.pad;
  else if(c==='Skin')o.material=m.skin;
 });
 return m;
}
const legs=[['Bone_L','Bone_L001','Bone_L002',.02,1],['Bone_R','Bone_R001','Bone_R002',.52,1],['Bone_L003','Bone_L004','Bone_L005',.77,-1],['Bone_R003','Bone_R004','Bone_R005',.27,-1]];
function changeAround(a,name,axis,angle){const item=a.joints[name];if(!item)return;r.setFromAxisAngle(axis,angle);item.b.quaternion.copy(item.inv).multiply(r).multiply(item.parentRef).multiply(item.base);}
function belt(a,m,side){
 const g=new T.Group(),gg=[];
 const b=(x,y,z,w,h,d,rx=0,rz=0)=>{const t=new T.BoxGeometry(w,h,d);t.rotateX(rx);t.rotateZ(rz);t.translate(x,y,z);gg.push(t);};
 for(const s of [-1,1]){b(s*.39,1.77,-.435,.12,.052,.69,0,s*.18);b(s*.416,1.48,-.42,.044,.51,.43,-.11,s*.18);}
 const cloth=new T.Mesh(mergeGeometries(gg,false),m.cloth);gg.forEach(g=>g.dispose());cloth.castShadow=true;g.add(cloth);
 // Both costumes use period visual cues. The horse's outline and body proportions are unchanged.
 const shield=side==='cr'?new T.CylinderGeometry(.275,.39,.061,5):new T.CylinderGeometry(.317,.317,.054,18);
 shield.rotateZ(Math.PI/2);const disk=new T.Mesh(shield,m.trim);disk.rotation.x=-.42;disk.position.set(.43,2.03,-.20);disk.castShadow=true;g.add(disk);
 const boss=new T.Mesh(new T.SphereGeometry(.074,9,5),m.metal);boss.position.set(.47,2.03,-.20);g.add(boss);
 if(side==='cr'){
  const top=new T.Mesh(new T.CylinderGeometry(.09,.139,.26,12,1,false),m.metal);top.position.set(0,2.60,-.463);top.castShadow=true;g.add(top);
  const brow=new T.Mesh(new T.BoxGeometry(.037,.19,.038),m.metal);brow.position.set(0,2.51,-.316);g.add(brow);
 }
 return g;
}
// Field equipment is built on the restored horse rather than changing the horse outline.
function activeTack(a,m,side,period=false,review=false){
 const lite=a.tier==='army', clothX=lite?5:12, clothY=lite?3:6, rails=clothX+1;
 const g=new T.Group(),head=new T.Group(),cloth=new T.MeshStandardMaterial({color:side==='cr'?(period?'#7d5a47':'#823d31'):(period?'#46626b':'#475839'),roughness:.96,side:T.DoubleSide}), edge=mat(side==='cr'?'#ca9e77':'#b69b61'), leather=m.strap;
 const brass=mat('#91754e',.54,.35), mail=mat('#727f79',.75,.17), slate=mat('#565e51',.88), rope=mat('#302822',.9);
 const box=(p,k,w,h,d,x,y,z,rx=0,rz=0)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),k);o.position.set(x,y,z);o.rotation.set(rx,0,rz);p.add(o);return o;};
 const link=(p,k,from,to,r)=>{const u=new T.Vector3(...from),v=new T.Vector3(...to),w=v.clone().sub(u),o=new T.Mesh(new T.CylinderGeometry(r,r,w.length(),lite?3:5),k);o.position.copy(u.lerp(v,.5));o.quaternion.setFromUnitVectors(yAxis,w.normalize());p.add(o);return o;};
 function clothPanel(sign){
  const geo=new T.PlaneGeometry(1,1,clothX,clothY),pos=geo.attributes.position,uv=geo.attributes.uv;
  const lower=[];
  for(let i=0;i<pos.count;i++){
   const u=uv.getX(i),v=1-uv.getY(i),z=period?-.74+u*1.13:-.96+u*1.71,outer=Math.sin(Math.PI*u)**.5;
   const hem=period?1.49-.135*outer+.053*(1-u):1.15-.18*outer+.06*(1-u),top=1.68+.105*Math.sin(Math.PI*u);
   const x=sign*(.29+(period?.133:.22)*Math.sin(v*Math.PI*.83)+(period?.028:.057)*outer+.022*Math.sin(u*36+v*2.5)*v);
   const y=top+(hem-top)*v;pos.setXYZ(i,x,y,z);if(v>.99)lower.push([x,y+.028,z]);
  }
  geo.computeVertexNormals();const panel=new T.Mesh(geo,cloth);g.add(panel);const trimGeo=new T.PlaneGeometry(1,1,clothX,1),tp=trimGeo.attributes.position;
  for(let i=0;i<tp.count;i++){const pt=lower[i%rails];tp.setXYZ(i,pt[0]+sign*.006,pt[1]+(i<rails?.017:-.025),pt[2]);}trimGeo.computeVertexNormals();const e=new T.Mesh(trimGeo,edge.clone());e.material.side=T.DoubleSide;g.add(e);
  if(!period){const sigil=box(g,edge,.013,.16,.16,sign*.538,1.24,.45,Math.PI*.25,0);if(side==='cr')sigil.rotation.x=0;}
 }
 for(const sideX of [-1,1]){
  clothPanel(sideX);
  // breast band, girth, stirrup leathers and an open stirrup.
  for(const [x,y,z,xx,yy,zz,r] of [[.28,1.78,-.15,.43,1.20,-.10,.027],[.43,1.20,-.10,.17,1.09,-.10,.022],[.26,1.70,.09,.39,1.52,.43,.026],[.39,1.52,.43,.25,1.46,.78,.027]])link(g,leather,[sideX*x,y,z],[sideX*xx,yy,zz],r);
  if(!review){const st=box(g,brass,.15,.023,.10,sideX*.429,1.307,.013);st.rotation.y=.12*sideX;
   for(const z of [-.039,.066])link(g,brass,[sideX*.429,1.307,z],[sideX*.434,1.42,.012],.013);
   box(g,brass,.028,.069,.08,sideX*.45,1.53,-.105,0,.1);}
 }
 link(g,leather,[-.25,1.46,.78],[.25,1.46,.78],.034);
 // Rounded raised cantle and pommel, but keep the seat low between them.
 const saddle=new T.Mesh(new T.SphereGeometry(1,lite?6:12,lite?4:7),m.pad);saddle.scale.set(.333,.095,.338);saddle.position.set(0,1.834,-.16);g.add(saddle);
 for(const [y,z,h] of [[1.9,-.449,.091],[1.87,.136,.062]]){const edge=new T.Mesh(new T.SphereGeometry(1,lite?6:12,lite?3:5),leather);edge.position.set(0,y,z);edge.scale.set(.27,h,.075);g.add(edge);}
 // Leather bridle is rigid to the horse's head bone, reins sit between bit and rider hand.
 for(const sign of [-1,1]){
  const a1=[sign*.105,1.961,1.302],a2=[sign*.125,1.861,1.476],a3=[sign*.097,1.751,1.568];
  link(head,leather,a1,a2,.015);link(head,leather,a2,a3,.010);
  const bit=new T.Mesh(new T.TorusGeometry(.023,.0055,lite?3:4,lite?5:8),brass);bit.rotation.y=Math.PI/2;bit.position.set(...a3);head.add(bit);
 }
 link(head,leather,[-.098,1.959,1.352],[.098,1.959,1.352],.013);
 link(head,leather,[-.086,1.766,1.594],[.086,1.766,1.594],.012);
 const noseBone=a.joints.Bone002?.b;
 if(noseBone){a.root.add(head);a.root.updateMatrixWorld(true);noseBone.attach(head);}else g.add(head);
 const reins=[-1,1].map(()=>{if(review)return Array.from({length:6},()=>{const o=new T.Mesh(new T.CylinderGeometry(.007,.007,1,5,1,true),leather);o.castShadow=true;g.add(o);return o;});const corners=new Float32Array(18);const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(corners,3));const line=new T.Line(geo,new T.LineBasicMaterial({color:'#33271d'}));line.frustumCulled=false;g.add(line);return line;});
 // Armour is on shoulder/torso bones so it stays in place on a moving rider.
 const body=a.joints.mixamorigSpine2?.b, helmet=a.joints.mixamorigHead?.b;
 if(body){
  const armor=new T.Group();a.root.add(armor);a.root.updateMatrixWorld(true);
  const h=a.joints.mixamorigSpine2.b.getWorldPosition(new T.Vector3());const cx=h.x,cy=h.y,cz=h.z;
  if(side==='ay'&&!period)for(const sign of [-1,1]){
   const S=new T.Mesh(new T.SphereGeometry(1,10,6),mail);S.position.set(cx+sign*.164,cy+.024,cz+.039);S.scale.set(.113,.06,.144);armor.add(S);
   for(let i=0;i<3;i++)box(armor,slate,.080,.035,.027,cx+sign*.11,cy-.038-i*.052,cz+.126);
   box(armor,m.trim,.020,.31,.030,cx+sign*.078,cy-.11,cz+.147,0,-sign*.34);
  }else if(!period){
   box(armor,m.cloth,.268,.266,.025,cx,cy-.03,cz+.133);
   box(armor,m.trim,.038,.184,.017,cx,cy-.025,cz+.156);box(armor,m.trim,.136,.037,.017,cx,cy+.012,cz+.158);
  }
  armor.traverse(o=>{if(o.isMesh)o.castShadow=true;});body.attach(armor);
 }
 if(helmet&&side==='ay'&&!period){
  const h=helmet.getWorldPosition(new T.Vector3()),o=new T.Mesh(new T.CylinderGeometry(.021,.116,.17,13),m.metal);o.position.set(h.x,h.y+.127,h.z-.013);o.castShadow=true;a.root.add(o);a.root.updateMatrixWorld(true);helmet.attach(o);
 }
 g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});head.traverse(o=>{if(o.isMesh)o.castShadow=true;});return {g,head,reins};
}
const reinEnd=new T.Vector3(),reinStart=new T.Vector3(),railA=new T.Vector3(),railB=new T.Vector3();
function updateReins(a){
 if(!a.tack)return;
 const {head,reins}=a.tack,hand=a.joints.mixamorigLeftHand?.b;if(!hand)return;
 if(a.reinGrip)hand.localToWorld(reinStart.copy(a.reinGrip));else hand.getWorldPosition(reinStart);a.root.worldToLocal(reinStart);
 for(const [i,line] of reins.entries()){
  head.localToWorld(reinEnd.set((i?1:-1)*.097,1.751,1.568));a.root.worldToLocal(reinEnd);
  const at=(out,t)=>out.copy(reinEnd).lerp(reinStart,t).addScaledVector(yAxis,-.097*Math.sin(t*Math.PI));
  if(Array.isArray(line)){
   at(railA,0);for(let j=0;j<line.length;j++){at(railB,(j+1)/line.length);const o=line[j];o.position.copy(railA).lerp(railB,.5);o.scale.y=railA.distanceTo(railB)*1.02;o.quaternion.setFromUnitVectors(yAxis,railA.sub(railB).normalize());railA.copy(railB);}
  }else{const pos=line.geometry.attributes.position;for(let j=0;j<6;j++){at(railA,j/5);pos.setXYZ(j,railA.x,railA.y,railA.z);}pos.needsUpdate=true;}
 }
}

function westernHarness(a,m,accent,review=false){
 const lite=a.tier==='army';
 const helm=a.joints.mixamorigHead?.b, spine=a.joints.mixamorigSpine2?.b, hips=a.joints.mixamorigHips?.b, hand=a.joints.mixamorigLeftHand?.b;
 const mail=mat('#666763',.69,.31), iron=mat('#acac9c',.46,.33), red=mat('#833a2d',.88), linen=mat('#c7b890',.91), dark=mat('#4b3d32',.87), wood=mat('#785031',.86);
 const tex=document.createElement('canvas');tex.width=64;tex.height=64;const d=tex.getContext('2d');d.fillStyle='#777266';d.fillRect(0,0,64,64);for(let j=0;j<8;j++)for(let i=-1;i<9;i++){const x=i*8+(j%2)*4,y=j*8;d.beginPath();d.ellipse(x+3,y+4,3.6,2.55,j%2?.48:-.48,0,Math.PI*2);d.lineWidth=2;d.strokeStyle='#3f413e';d.stroke();d.lineWidth=1;d.strokeStyle='#b7ad99';d.stroke();}
 const weave=new T.CanvasTexture(tex);weave.colorSpace=T.SRGBColorSpace;weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(2.5,2.5);mail.map=weave;
 const temp=new T.Vector3();
 const mk=(group,geo,m,x,y,z)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;group.add(o);return o;};
 const shape=(w,h)=>new T.BoxGeometry(w,h,.030);
 const hold=(node,add)=>{if(!node)return;const g=new T.Group();a.root.add(g);node.getWorldPosition(temp);g.position.copy(temp);add(g);a.root.updateMatrixWorld(true);node.attach(g);};
 hold(helm,g=>{
  // The brim sits at the brow; the shell follows the head, not a fixed point in space.
  const profile=[[.131,.115],[.139,.157],[.135,.201],[.113,.254],[.072,.302],[.019,.335],[0,.339]].map(x=>new T.Vector2(...x));
  const shell=mk(g,new T.LatheGeometry(profile,lite?8:18),iron,0,0,.02);shell.scale.z=.9;
  const brim=mk(g,new T.CylinderGeometry(.140,.140, .025,lite?8:18),mail,0,.125,.024);brim.scale.z=.91;
  mk(g,new T.BoxGeometry(.036,.111,.022),iron,0,.083,.147);mk(g,new T.BoxGeometry(.021,.075,.016),iron,0,.046,.151);
  const coif=mk(g,new T.SphereGeometry(1,lite?7:13,lite?4:8,Math.PI*.10,Math.PI*1.80,Math.PI*.34,Math.PI*.66),mail,0,.05,-.033);coif.scale.set(.124,.161,.144);coif.rotation.y=Math.PI*.86;
  for(const x of [-.105,.105]){const cheek=mk(g,new T.SphereGeometry(1,lite?5:8,lite?3:5),mail,x,.008,.025);cheek.scale.set(.035,.102,.074);}
 });
 hold(spine,g=>{
  const body=mk(g,new T.CylinderGeometry(.194,.203, .36,lite?7:12,lite?1:2,true),linen,0,-.105,.021);body.scale.set(1,.91,.81);
  const panel=mk(g,shape(.237,.29),linen,0,-.066,.174);panel.rotation.x=.059;
  if(accent){const v=mk(g,shape(.041,.153),red,0,-.049,.197);v.rotation.x=.059;const h=mk(g,shape(.126,.038),red,0,-.022,.199);h.rotation.x=.059;}
  const belt=mk(g,new T.CylinderGeometry(.197,.198, .041,lite?7:13,1,true),dark,0,-.214,.031);belt.scale.z=.81;
  for(const i of [-1,1]){
   if(!review){const p=mk(g,new T.SphereGeometry(1,lite?6:12,lite?4:7),mail,i*.176,.057,.015);p.scale.set(.115,.082,.135);}
   const f=mk(g,shape(.162,.206),linen,i*.12,-.318,.125);f.rotation.z=i*.24;
  }
 });
 for(const k of ['mixamorigLeftArm','mixamorigRightArm'])hold(a.joints[k]?.b,g=>{const s=mk(g,new T.SphereGeometry(1,lite?6:10,lite?4:7),mail,0,-.039,.012);s.scale.set(.085,.114,.085);});
 hold(hips,g=>{for(const i of [-1,1]){const p=mk(g,new T.BoxGeometry(.15,.29,.043),linen,i*.144,-.092,.124);p.rotation.set(-.34,0,i*.39);}});
 if(hand&&!review){
  const g=new T.Group();a.root.add(g);g.position.set(.49,1.975,.385);g.rotation.set(-.24,.29,-.26);const q=new T.Shape();q.moveTo(-.284,.25);q.bezierCurveTo(-.17,.33,.16,.33,.284,.25);q.bezierCurveTo(.26,-.08,.12,-.36,0,-.59);q.bezierCurveTo(-.10,-.39,-.25,-.07,-.284,.25);
  const plate=new T.ExtrudeGeometry(q,{steps:1,depth:.048,bevelEnabled:false,curveSegments:lite?3:8});plate.rotateY(Math.PI/2);
  mk(g,plate,wood,0,0,0);const face=mk(g,plate,linen,.046,.004,0);face.scale.set(1,.93,.90);
  if(accent){mk(g,new T.BoxGeometry(.019,.43,.066),red,.102,-.032,0);mk(g,new T.BoxGeometry(.020,.063,.33),red,.103,.084,0);}
  const boss=mk(g,new T.SphereGeometry( .056,lite?5:8,lite?3:5),iron,.121,.046,0);boss.scale.x=.65;
  a.root.updateMatrixWorld(true);(a.joints.mixamorigLeftForeArm?.b||hand).attach(g);
 }
}
function levantHarness(a,m,leader,review=false){
 const lite=a.tier==='army';
 const iron=mat('#717b79',.58,.28), trim=mat('#97835f',.62,.23), blue=mat(leader?'#3e5e64':'#535947',.9), dark=mat('#443d37',.92), linen=mat('#afa694',.94),wood=mat('#53443a',.86);
 const add=(g,m,geo,x,y,z)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o;};
 const h=new T.Vector3();
 function anchored(k,draw){const node=a.joints[k]?.b;if(!node)return;const g=new T.Group();a.root.add(g);node.getWorldPosition(h);g.position.copy(h);draw(g);a.root.updateMatrixWorld(true);node.attach(g);}
 anchored('mixamorigHead',g=>{
  const p=(review?[[.122,.131],[.132,.153],[.123,.203],[.099,.254],[.064,.291],[.023,.326],[0,.349]]:[[.137,.110],[.139,.156],[.120,.235],[.082,.308],[.023,.366],[0,.378]]).map(x=>new T.Vector2(...x));
  if(!review){const o=add(g,iron,new T.LatheGeometry(p,lite?8:16),0,0,.022);o.scale.z=.92;
   const brim=add(g,trim,new T.CylinderGeometry(.14,.139,.027,lite?8:16),0,.119,.022);brim.scale.z=.91;
  }
  if(review){
   // Rows of hanging mail flank the cheeks and follow the back of the neck. Front stays open.
   const meshMail=mat('#777a70',.68,.20);meshMail.side=T.DoubleSide;
   const rings=[[.157,.128,.116,.019,1.02],[.113,.126,.123,.017,1.02],[.062,.125,.126,.014,1.06],[.013,.126,.127,.008,1.10],[-.036,.128,.130,-.001,1.07],[-.081,.137,.142,-.008,1.00],[-.127,.16,.152,-.012,.92],[-.173,.182,.172,-.018,.81]];
   const v=[],uv=[],idx=[],n=34;
   for(const [i,[y,rx,rz,z,gap]] of rings.entries())for(let j=0;j<=n;j++){
    const u=j/n,th=gap+(Math.PI*2-gap*2)*u,front=Math.max(0,Math.cos(th)),gaps=(1-Math.sin(Math.PI*u))**3;
    const r=(i>3?.009:.005)*Math.sin(th*8+i*.51);
    v.push((rx+r)*Math.sin(th),y+gaps*.012*Math.sin(i*.82)+(i>4?.008:0)*front,z+(rz+r)*Math.cos(th));uv.push(u*.75,(y+.181)*3.1);
   }
   for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){
    const a=i*(n+1)+j,b=a+n+1;idx.push(a,b,a+1,a+1,b,b+1);
   }
   const uvGeo=new T.BufferGeometry();uvGeo.setAttribute('position',new T.Float32BufferAttribute(v,3));uvGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));uvGeo.setIndex(idx);uvGeo.computeVertexNormals();
   const coif=add(g,meshMail,uvGeo,0,0,0);coif.userData.wear=2;coif.name='Helmet-hung side and rear Ayyubid mail';
   const edge=new T.TorusGeometry(.009,.0025,4,8),last=new T.Color('#929184'),low=new T.Color('#6c6d63');
   for(const sign of [-1,1])for(const [i,[y,rx,rz,z,gap]] of rings.entries()){
    if(i===0)continue;
    const yy=i<rings.length-1?rings[i+1][0]:y-.012,half=(y-yy)*.5;
    for(let k=0;k<2;k++){
     const ring=add(g,mat((i+k)%3===0?last:low,.67,.19),edge,sign*(rx*Math.sin(gap)+.001),y-k*half,z+rz*Math.cos(gap)+.002);
     ring.scale.y=Math.max(.77,half*65);ring.rotation.y=sign*(k?.77:1.16);ring.rotation.z=sign*.15;
    }
   }
  }else{
   const hood=add(g,dark,new T.SphereGeometry(1,lite?6:12,lite?4:7,0,Math.PI*1.34),0,.021,-.033);hood.scale.set(.119,.133,.129);hood.rotation.y=1.31;
   const tail=add(g,dark,new T.CylinderGeometry(.03,.024,.30,7),.040,-.136,-.107);tail.rotation.set(-.36,0,-.18);
  }
 });
 anchored('mixamorigSpine2',g=>{
  if(review){
   // Replace hard tabs with one open-front wool coat, cut around the knees with folds and a bound hem.
   const edge=mat('#877658',.86),leather=mat('#4a392d',.88);
   function panel(rows,material,n=24){const xyz=[],uv=[],idx=[];for(const [i,[y,rx,rz,z,gap,fold]] of rows.entries())for(let j=0;j<=n;j++){
    const u=j/n,th=gap+(Math.PI*2-2*gap)*u,l=fold*(.65*Math.cos(8*th+.35*i)+.35*Math.sin(13*th-.45*i));
    xyz.push((rx+l)*Math.sin(th),y+l*.48,z+(rz+l)*Math.cos(th));uv.push(u,y*1.25);
   }for(let i=0;i<rows.length-1;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+n+1;idx.push(a,b,a+1,a+1,b,b+1);}
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
   const o=add(g,material,geo,0,0,0);o.material.side=T.DoubleSide;o.userData.wear=1;return o;}
   a.model.traverse(o=>{if(/asymmetric_tunic/.test(o.name)){o.material=mat('#658360',.93);o.userData.wear=1;}if(/harem_pants/.test(o.name)){o.material=mat('#536048',.91);o.userData.wear=1;}});
   // The commander's green cloak is shortened at the saddle, with the same light binding at its hem.
   panel([[.066,.123,.102,-.044,1.20,.002],[.008,.201,.133,-.056,1.26,.010],[-.106,.229,.162,-.086,1.28,.018],[-.243,.261,.224,-.145,1.31,.028],[-.342,.285,.272,-.174,1.39,.021]],mat('#536b4e',.94));
   panel([[-.326,.281,.265,-.171,1.39,.022],[-.342,.287,.276,-.174,1.39,.021]],mat('#ad9e72',.89));
   panel([[-.185,.214,.188,.029,0,.004],[-.217,.218,.190,.029,0,.004]],leather);
   panel([[-.207,.219,.192,.029,0,.004],[-.215,.219,.193,.029,0,.004]],edge);
   const buckle=add(g,trim,new T.BoxGeometry(.044,.036,.012),.047,-.201,.202);buckle.rotation.z=-.09;
  }else{
   const suit=add(g,blue,new T.CylinderGeometry(.199,.207,.355,lite?8:14,1,true),0,-.075,.022);suit.scale.z=.82;
   for(const sign of [-1,1]){const sh=add(g,iron,new T.SphereGeometry(1,lite?6:9,lite?3:5),sign*.173,.049,.008);sh.scale.set(.098,.090,.133);
    for(let i=0;i<4;i++){const row=add(g,i%2?linen:dark,new T.BoxGeometry(.082,.028,.016),sign*.079,-.008-i*.056,.19);row.rotation.z=sign*.07;}
    const flap=add(g,blue,new T.BoxGeometry(.152,.254,.032),sign*.145,-.282,.126);flap.rotation.set(-.23,0,sign*.40);
   }const sash=add(g,trim,new T.CylinderGeometry(.200,.200,.045,lite?8:14,1,true),0,-.228,.022);sash.scale.z=.87;
  }
 });
 if(!review)anchored('mixamorigLeftForeArm',g=>{
  // The circular profile is a design choice for scene readability; the Raqqa bowl also shows forms shared across factions.
  const n=a.joints.mixamorigLeftForeArm.b, w=h.clone();g.position.set(.45,2.0,.35);g.rotation.set(.03,0,-.20);
  const disc=new T.CylinderGeometry(.286,.286, .038,lite?10:18);disc.rotateZ(Math.PI/2);
  add(g,wood,disc,0,0,0);const ring=add(g,trim,new T.TorusGeometry(.269, .011,lite?3:4,lite?10:18),.029,0,0);ring.rotation.y=Math.PI/2;
  const boss=add(g,iron,new T.SphereGeometry( .064,lite?6:10,lite?3:5),.041,0,0);boss.scale.x=.62;
 });
}
// Reuse the infantry commander's original face, beard and exact wrapped helm geometry.
async function commanderIdentity(a){
 const source=await makeCurrentSoldier('ay','lord',{reviewSword:true,combat:true,paletteReview:true});
 const head=a.joints.mixamorigHead?.b;if(!head||!source.b.Head)return;
 a.root.updateMatrixWorld(true);source.root.updateMatrixWorld(true);
 const origin=source.b.Head.getWorldPosition(new T.Vector3()),target=head.getWorldPosition(new T.Vector3()), pivot=new T.Group();
 a.root.add(pivot);pivot.position.copy(target);const tmp=new T.Vector3(),matSkin=mat('#b88a70',.87);
 a.model.traverse(o=>{
  if(!o.isMesh)return;
  if(/^Human(?:[._])?(eyebrow|low.poly)/i.test(o.name)){o.visible=false;return;}
  if(o.name!=='Human')return;
  const geo=o.geometry.clone(),list=[],pos=geo.attributes.position;
  const pick=i=>geo.index?geo.index.getX(i):i;
  for(let k=0;k<(geo.index?.count||pos.count);k+=3){const ids=[pick(k),pick(k+1),pick(k+2)];
   if(!ids.every(i=>pos.getY(i)>2.468&&Math.abs(pos.getX(i))<.143))list.push(...ids);
  }geo.setIndex(list);o.geometry=geo;
 });
 const wrapShade=new T.Color('#cbb89a');
 source.root.traverse(o=>{
  if(!o.isMesh||!o.visible)return;
  const n=o.name,col=o.material?.color?.getHexString(),isFace=n==='Human',woven=/Layered_linen/.test(n),shell=/Pointed_helmet/.test(n),beard=col==='463626'||col==='533f2e',eye=/^Human(eyebrow|low-poly)/i.test(n);
  if(!isFace&&!woven&&!shell&&!beard&&!eye)return;
  const g=o.geometry,v=g.attributes.position,tex=g.attributes.uv,ids=[],verts=[],uv=[],unique=new Map();
  const fetch=i=>{o.getVertexPosition(i,tmp).applyMatrix4(o.matrixWorld);return tmp.clone();};
  const point=Array.from({length:v.count},(_,i)=>fetch(i));
  const pick=i=>g.index?g.index.getX(i):i;
  for(let j=0;j<(g.index?.count||v.count);j+=3){const tri=[pick(j),pick(j+1),pick(j+2)];
   if(isFace&&!tri.every(i=>point[i].y>1.478&&Math.abs(point[i].x)<.128))continue;
   for(const i of tri){if(!unique.has(i)){const p=point[i].clone().sub(origin).multiplyScalar(.94);if(woven||shell)p.y+=.015;unique.set(i,verts.length/3);verts.push(p.x,p.y,p.z);uv.push(tex?tex.getX(i):0,tex?tex.getY(i):0);}ids.push(unique.get(i));}
  }
  if(!ids.length)return;
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ids);geo.computeVertexNormals();
  const material=isFace?(o.material.map?o.material:matSkin):shell?mat('#656c6f',.53,.25):woven?mat(wrapShade,.92):o.material;
  const piece=new T.Mesh(geo,material);piece.name='Commander identity: '+(n||'beard');piece.castShadow=true;piece.receiveShadow=true;piece.userData.identityMap=!!material.map;if(woven)piece.userData.wear=1;pivot.add(piece);
 });
 a.root.updateMatrixWorld(true);head.attach(pivot);
}

// The carried board and its reverse grip sit on the same wrist frame as the fingers.
function carriedShieldReview(a){
 const arm=a.joints.mixamorigLeftForeArm?.b,hand=a.joints.mixamorigLeftHand?.b;if(!arm||!hand)return;
 const f=n=>a.joints['mixamorigLeftHand'+n]?.b;
 const index=f('Index1'),pinky=f('Pinky1'),middle=f('Middle1'),ring=f('Ring1');if(!index||!pinky||!middle||!ring)return;
 const W=o=>o.getWorldPosition(new T.Vector3());
 const across=W(index).sub(W(pinky)).normalize(), along=W(middle).lerp(W(ring),.5).sub(W(hand)).normalize();
 const center=W(middle).lerp(W(ring),.5).addScaledVector(along,-.011);
 let inward=new T.Vector3().crossVectors(along,across).normalize();
 if(inward.z<0)inward.negate();
 center.addScaledVector(inward,.027);
 a.reinGrip=hand.worldToLocal(center.clone().addScaledVector(along,.013).addScaledVector(across,-.026));
 const out=new T.Vector3(.56,.055,.83).normalize(),top=new T.Vector3(0,1,0).addScaledVector(out,-out.y).normalize();
 const width=new T.Vector3().crossVectors(top,out).normalize();
 const g=new T.Group();a.root.add(g);g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(width,top,out));
 g.position.copy(center).addScaledVector(out,.080).addScaledVector(width,.042).addScaledVector(top,-.020);
 const west=a.side==='cr',face=mat(west?'#b9ae95':'#675849',.84),back=mat(west?'#644e3d':'#554132',.91),iron=mat('#949b94',.51,.24),wood=mat('#3c2d25',.91),accent=mat('#853a2d',.83),loop=mat('#786043',.86);
 const part=(geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);o.castShadow=true;o.receiveShadow=true;return o;};
 const shape=new T.Shape();if(west){shape.moveTo(-.226,.20);shape.quadraticCurveTo(0,.30,.226,.20);shape.quadraticCurveTo(.193,-.10,0,-.403);shape.quadraticCurveTo(-.193,-.10,-.226,.20);}
 else shape.absellipse(0,0,.245,.245,0,Math.PI*2,false,0);
 const panel=new T.ExtrudeGeometry(shape,{depth:.028,bevelEnabled:false,curveSegments:west?6:10});part(panel,back,0,0,0);part(new T.ShapeGeometry(shape,west?6:10),face,0,0,.029);
 const boss=part(new T.SphereGeometry(.053,9,5),iron,0,west?.015:0,.033);boss.scale.z=.58;
 if(west){part(new T.BoxGeometry(.026,.281,.011),accent,0,.018,.043);part(new T.BoxGeometry(.189,.030,.012),accent,0,.087,.044);}
 else{
  const front=g.children[1];front.userData.wear=3;
  part(new T.TorusGeometry(.232,.012,5,22),wood,0,0,.033);
  part(new T.TorusGeometry(.215,.0045,4,22),iron,0,0,.034);
  for(let i=0;i<12;i++){const th=i*Math.PI/6;part(new T.SphereGeometry(.007,5,4),iron,Math.cos(th)*.224,Math.sin(th)*.224,.042);}
 }
 const grip=part(new T.CylinderGeometry(.016,.017,.108,8),wood,-.042,.020,-.080);
 grip.quaternion.setFromUnitVectors(yAxis,new T.Vector3(across.dot(width),across.dot(top),across.dot(out)).normalize());
 for(const sy of [-1,1])part(new T.BoxGeometry(.045,.022,.080),loop,-.042,.020+sy*.039,-.042);
 const strap=part(new T.TorusGeometry(.060,.013,4,12,Math.PI*1.32),loop,.113,.027,-.027);strap.rotation.set(Math.PI/2,0,Math.PI*.74);strap.scale.y=.78;
 a.root.updateMatrixWorld(true);arm.attach(g);
 for(const digit of ['Index','Middle','Ring','Pinky'])for(let n=1;n<=3;n++){
  const b=f(digit+n),following=f(digit+(n+1));if(!b)continue;
  const dir=following?W(following).sub(W(b)).normalize():along;
  const hinge=new T.Vector3().crossVectors(dir,inward).normalize().applyQuaternion(b.getWorldQuaternion(new T.Quaternion()).invert());
  if(hinge.lengthSq()>.01)b.quaternion.multiply(new T.Quaternion().setFromAxisAngle(hinge,[.57,.75,.35][n-1]));b.updateWorldMatrix(true,true);
 }
}
// Solve two leg hinges in horse space and fit the irons to the resulting boot soles.
function fitSeatedFeet(a,m){
 const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),W=o=>o.getWorldPosition(V()),Q=o=>o.getWorldQuaternion(new T.Quaternion());
 const set=(node,v)=>{node.quaternion.copy(Q(node.parent).invert().multiply(v));node.updateWorldMatrix(true,true);};
 const aim=(node,child,to)=>set(node,new T.Quaternion().setFromUnitVectors(W(child).sub(W(node)).normalize(),to.clone().sub(W(node)).normalize()).multiply(Q(node)));
 const metal=mat('#8c8067',.53,.38),g=new T.Group();a.tack.g.add(g);const supports=[];
 const tube=(start,end,r,material,flat=false)=>{const axis=end.clone().sub(start),geo=flat?new T.BoxGeometry(.018,axis.length(),r):new T.CylinderGeometry(r,r,axis.length(),5);
  const o=new T.Mesh(geo,material);g.add(o);o.castShadow=true;o.receiveShadow=true;o.position.copy(start).lerp(end,.5);o.quaternion.setFromUnitVectors(yAxis,axis.normalize());};
 for(const [side,sgn] of [['Left',1],['Right',-1]]){
  const [upper,knee,foot,toe]=['UpLeg','Leg','Foot','ToeBase'].map(n=>a.joints['mixamorig'+side+n]?.b);if(!upper||!knee||!foot||!toe)continue;
  const root=W(upper),prior=W(knee),initial=W(foot),footRotation=Q(foot),target=initial.clone().add(V(sgn*.012,.076,.028));
  const u=prior.distanceTo(root),l=initial.distanceTo(prior),axis=target.clone().sub(root),d=axis.length();axis.normalize();
  const bend=prior.clone().sub(root);bend.addScaledVector(axis,-bend.dot(axis)).normalize();
  const t=(u*u-l*l+d*d)/(2*d),pivot=root.clone().addScaledVector(axis,t).addScaledVector(bend,Math.sqrt(Math.max(0,u*u-t*t)));
  aim(upper,knee,pivot);aim(knee,foot,target);set(foot,new T.Quaternion().setFromAxisAngle(xAxis,-.43).multiply(footRotation));
  const shoe=W(foot).lerp(W(toe),.72).add(V(0,-.028,0)),left=shoe.clone().add(V(-.071,0,0)),right=shoe.clone().add(V(.071,0,0));
  const crown=shoe.clone().add(V(0,.143,-.025)),end=V(sgn*.27,1.818,-.20);
  const o=new T.Mesh(new T.BoxGeometry(.145,.020,.079),metal);o.position.copy(shoe);g.add(o);o.castShadow=true;o.receiveShadow=true;
  for(const side of [left,right]){const mid=side.clone().add(V(0,.085,-.006));tube(side,mid,.012,metal);tube(mid,crown,.012,metal);}
  tube(end,crown,.047,m.strap,true);supports.push({side,ankleResidual:W(foot).distanceTo(target),shoe:shoe.toArray(),toe:W(toe).toArray()});
 }
 a.stirrups=supports;
}
export const LANCE_CARRY=-.94,LANCE_FORWARD=-.035;
// Private pose keys: level guard → dipped strike → draw back → level guard.
export const LANCE_SWING_KEYS=[[0,LANCE_FORWARD,1],[.067,.365,1.09],[.145,.39,1.08],[.255,.16,.48],[.385,-.24,.29],[.505,-.145,.74],[.625,LANCE_FORWARD,1]];
function fitLancePalm(a){
 const key='mixamorigRightHand',hand=a.joints[key]?.b;if(!hand)return;
 const B=n=>a.joints[key+n]?.b,W=o=>o.getWorldPosition(new T.Vector3());
 const mid=B('Middle1'),ring=B('Ring1'),index=B('Index1'),pinky=B('Pinky1');if(!mid||!ring||!index||!pinky)return;
 const across=W(index).sub(W(pinky)).normalize(),forward=W(mid).lerp(W(ring),.5).sub(W(hand)).normalize();
 const inward=new T.Vector3().crossVectors(forward,across).normalize();
 if(inward.x<0)inward.negate();
 // Right hand is outside the shaft in camera space; seat the shaft against its actual palm side.
 const center=W(mid).lerp(W(ring),.5).addScaledVector(forward,-.006).addScaledVector(inward,.026);
 a.grip=hand.worldToLocal(center);
 {
  const inv=hand.getWorldQuaternion(new T.Quaternion()).invert(),row=across.clone().addScaledVector(forward,-across.dot(forward)).normalize();
  a.gripAxis=row.clone().applyQuaternion(inv);
  a.gripBasis=new T.Matrix4().makeBasis(forward,row,new T.Vector3().crossVectors(forward,row)).invert();
  a.gripBasis.multiply(new T.Matrix4().makeRotationFromQuaternion(hand.getWorldQuaternion(new T.Quaternion())));
  a.gripPalmSign=Math.sign(new T.Vector3().crossVectors(forward,row).dot(inward));
 }
 for(const finger of ['Index','Middle','Ring','Pinky'])for(let i=1;i<=3;i++){
  const b=B(finger+i),next=B(finger+(i+1));if(!b)continue;
  const dir=next?W(next).sub(W(b)).normalize():forward;
  const hinge=new T.Vector3().crossVectors(dir,inward).normalize().applyQuaternion(b.getWorldQuaternion(new T.Quaternion()).invert());
  if(hinge.lengthSq()>.01)b.quaternion.multiply(new T.Quaternion().setFromAxisAngle(hinge,[.84,1.06,.48][i-1]));b.updateWorldMatrix(true,true);
 }
 if(a.gripAxis)for(let i=1;i<=2;i++){
  const b=B('Thumb'+i),tip=B('Thumb'+(i+1));if(!b||!tip)continue;
  const from=W(tip).sub(W(b)).normalize(),to=hand.localToWorld(a.grip.clone()).sub(W(b)).normalize();
  const turn=new T.Quaternion().setFromUnitVectors(from,to),part=new T.Quaternion().identity().slerp(turn,i===1?.38:.56),world=b.getWorldQuaternion(new T.Quaternion());
  b.quaternion.copy(b.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(part.multiply(world)));b.updateWorldMatrix(true,true);
 }
}
// Draw the shaft along the torso side of the arm. Share the pose across shoulder,
// elbow and wrist rather than turning only the hand down onto the prop.
function poseLanceArm(a,yaw,pitch,ready,walking){
 const joint=n=>a.joints['mixamorigRight'+n].b, arm=joint('Arm'),elbow=joint('ForeArm'),hand=joint('Hand');
 const rotate=v=>v.applyAxisAngle(yAxis,yaw), V=(x,y,z)=>new T.Vector3(x,y,z), W=o=>o.getWorldPosition(V(0,0,0)), Q=o=>o.getWorldQuaternion(new T.Quaternion());
 const aim=(b,c,dir)=>{const delta=new T.Quaternion().setFromUnitVectors(W(c).sub(W(b)).normalize(),dir.normalize());b.quaternion.copy(Q(b.parent).invert().multiply(delta.multiply(Q(b))));b.updateWorldMatrix(true,true);};
 aim(arm,elbow,rotate(V(-.224+.060*ready,-.174+.098*ready,.062+.135*ready+walking)));
 aim(elbow,hand,rotate(V(.049-.054*ready,.026-.047*ready,.233+.030*ready)));
 const shaft=V(0,-Math.sin(pitch),Math.cos(pitch)).applyAxisAngle(yAxis,yaw+.045);
 const fingers=rotate(V(.96,.25+.11*ready,.27));fingers.addScaledVector(shaft,-fingers.dot(shaft)).normalize();
 const sweep=shaft.clone();if(new T.Vector3().crossVectors(fingers,sweep).y*a.gripPalmSign>0)sweep.negate();
 const basis=new T.Matrix4().makeBasis(fingers,sweep,new T.Vector3().crossVectors(fingers,sweep));
 const world=new T.Quaternion().setFromRotationMatrix(basis.multiply(a.gripBasis));
 hand.quaternion.copy(Q(hand.parent).invert().multiply(world));hand.updateWorldMatrix(true,true);
}
// Private style trial: independently gated from the foot-mail and helmet review.
function riderArmorReview(a){
 const attach=(key,fn)=>{const joint=a.joints[key]?.b;if(!joint)return;const g=new T.Group();a.root.add(g);joint.getWorldPosition(g.position);fn(g);a.root.updateMatrixWorld(true);joint.attach(g);};
 const part=(g,geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);g.add(o);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;return o;};
 const iron=mat('#919a98',.48,.28),edge=mat('#626966',.53,.28),high=mat('#b7b8af',.58,.17),cloth=mat('#4e5049',.86),ring=mat('#85857c',.58,.18),dark=mat('#59594f',.7,.18);
 if(a.side==='cr'){
  attach('mixamorigSpine2',g=>{
   const profile=[[-.232,.203,.193],[-.18,.211,.217],[-.035,.211,.224],[.064,.199,.200],[.113,.146,.155]];
   function curveShell(rings,n=18){const xyz=[],inds=[];for(const [y,x,z] of rings)for(let i=0;i<=n;i++){const p=(i/n-.5)*Math.PI;xyz.push(Math.sin(p)*x,y,.014+Math.cos(p)*z);}
    for(let y=0;y<rings.length-1;y++)for(let j=0;j<n;j++){const k=y*(n+1)+j;inds.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1);}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));geo.setIndex(inds);geo.computeVertexNormals();return geo;}
   part(g,curveShell(profile),iron);part(g,curveShell(profile.slice(0,2).map(([y,x,z],i)=>[y-.004-i*.028,x+.005,z+.004])),edge);
   part(g,curveShell([[.089,.177,.179],[.113,.148,.158]]),edge);
   const rec=mat('#864133',.73);const stem=part(g,new T.BoxGeometry(.026,.118,.013),rec,0,-.05,.238);stem.rotation.x=.045;
   part(g,new T.BoxGeometry(.083,.025,.014),rec,0,-.022,.245);
   for(const x of [-.133,.133])for(const y of [-.171,.064])part(g,new T.SphereGeometry(.012,5,4),high,x,y,.188);
  });
  for(const [key,sign] of [['mixamorigLeftArm',1],['mixamorigRightArm',-1]])attach(key,g=>{const pal=part(g,new T.SphereGeometry(1,12,6,0,Math.PI*2,0,1.82),iron,sign*.006,.011,.013);pal.scale.set(.087,.061,.112);pal.rotation.z=-sign*.34;
   const rim=part(g,new T.TorusGeometry(.074,.005,4,13),edge,sign*.006,-.009,.015);rim.rotation.set(Math.PI/2,sign*.34,0);rim.scale.y=1.32;
   for(let i=0;i<2;i++){const l=part(g,new T.SphereGeometry(1,10,5,0,Math.PI*2,0,1.68),iron,sign*(.019+i*.014),-.009-i*.021,.009);l.scale.set(.074-i*.007,.036,.100-i*.005);l.rotation.z=-sign*.40;}});
 }else{
  // One connected mail mantle from shoulder to cuff; staggered links are drawn in the atlas material.
  const steel=mat('#74766a',.71,.15),hem=mat('#55554d',.8),linen=mat('#88765b',.92);
  attach('mixamorigSpine2',g=>{
   const rows=[[.123,.114,.123,.011],[.101,.161,.155,.014],[.067,.212,.184,.023],[.023,.216,.185,.024],[-.060,.211,.181,.032],[-.132,.210,.184,.034],[-.166,.209,.183,.032]];
   const v=[],uv=[],indices=[],n=32;
   for(const [i,[y,rx,rz,cz]] of rows.entries())for(let j=0;j<=n;j++){
    const u=j/n,th=u*Math.PI*2,front=Math.cos(th),wav=.004*Math.sin(11*th+.63*i);
    v.push(Math.sin(th)*(rx+wav),y-(i<3?Math.max(0,front)*.020*(1-i/4):0)+wav*.55,cz+(rz+wav)*front);uv.push(u,(y+.172)*3.14);
   }
   for(let i=0;i<rows.length-1;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+n+1;indices.push(a,b,a+1,a+1,b,b+1);}
   const coat=new T.BufferGeometry();coat.setAttribute('position',new T.Float32BufferAttribute(v,3));coat.setAttribute('uv',new T.Float32BufferAttribute(uv,2));coat.setIndex(indices);
   coat.computeVertexNormals();const mail=part(g,coat,steel);mail.material.side=T.DoubleSide;mail.userData.wear=2;
  });
  a.model.traverse(o=>{if(/^(Left|Right)[ _]mail[ _]sleeve/i.test(o.name))o.visible=false;});
  for(const key of ['mixamorigLeftArm','mixamorigRightArm']){
   const arm=a.joints[key]?.b,fore=a.joints[key.replace('Arm','ForeArm')]?.b;if(!arm||!fore)continue;
   const d=fore.getWorldPosition(new T.Vector3()).sub(arm.getWorldPosition(new T.Vector3()));
   attach(key,g=>{const c=new T.Group();g.add(c);c.position.copy(d).multiplyScalar(.40);c.quaternion.setFromUnitVectors(yAxis,d.clone().normalize());
    const length=d.length()*1.03,jacket=part(c,new T.CylinderGeometry(.071,.098,length,17,5,true),steel);jacket.material.side=T.DoubleSide;jacket.userData.wear=2;
    const ring=part(c,new T.TorusGeometry(.072,.009,5,16),hem,0,length*.48);ring.rotation.x=Math.PI/2;
    const cuff=part(c,new T.CylinderGeometry(.070,.072,.031,15,1,true),linen,0,length*.49+.011);cuff.userData.wear=1;
    const shoulder=part(c,new T.SphereGeometry(.091,15,10,0,Math.PI*2,0,1.91),steel,0,-length*.37);shoulder.rotation.x=Math.PI;shoulder.scale.set(1.02,.88,1.12);shoulder.userData.wear=2;
   });
   const hand=a.joints[key.replace('Arm','Hand')]?.b;if(!hand)continue;
   const below=hand.getWorldPosition(new T.Vector3()).sub(fore.getWorldPosition(new T.Vector3()));
   attach(key.replace('Arm','ForeArm'),g=>{const foreMail=new T.Group();g.add(foreMail);foreMail.position.copy(below).multiplyScalar(.40);foreMail.quaternion.setFromUnitVectors(yAxis,below.clone().normalize());
    const len=below.length()*.91,mesh=part(foreMail,new T.CylinderGeometry(.040,.067,len,16,5,true),steel);mesh.userData.wear=2;
    const bound=part(foreMail,new T.TorusGeometry(.040,.006,4,13),hem,0,len*.49);bound.rotation.x=Math.PI/2;
   });
  }
  for(const sign of [-1,1]){
   const key=sign>0?'mixamorigLeftUpLeg':'mixamorigRightUpLeg',leg=a.joints[key]?.b,knee=a.joints[key.replace('UpLeg','Leg')]?.b;if(!leg||!knee)continue;
   const d=knee.getWorldPosition(new T.Vector3()).sub(leg.getWorldPosition(new T.Vector3()));
   attach(key,g=>{const n=16,drape=new T.Group();g.add(drape);drape.position.copy(d).multiplyScalar(.42).add(new T.Vector3(sign*.016,.006,.005));drape.quaternion.setFromUnitVectors(yAxis,d.clone().normalize());
    const geo=new T.CylinderGeometry(.124,.157,d.length()*.98,n,7,true);
    const v=geo.attributes.position,uv=geo.attributes.uv;
    for(let i=0;i<v.count;i++){const u=uv.getX(i),t=uv.getY(i),curl=Math.sin(u*19.+t*.72)*.009*(1-t);
     v.setXYZ(i,v.getX(i)*(1+.044*Math.sin(u*15)),v.getY(i)+curl,v.getZ(i)+curl);}
    geo.computeVertexNormals();const o=part(drape,geo,steel);o.userData.wear=2;
   });
  }
 }
}
// Repose the two authored ears above the mane. Keep their skin weights and seam
// vertices so both ears travel with the head and retain the existing coat.
function liftHorseEars(a){
 const mesh=a.model.getObjectByName('Plane');if(!mesh?.isSkinnedMesh)return;
 a.root.updateMatrixWorld(true);
 const geo=mesh.geometry.clone(),pos=geo.attributes.position,V=()=>new T.Vector3();
 const local=V(),rest=V(),base=V(),wx=V(),wy=V(),wz=V(),delta=V(),sample=V(),basis=new T.Matrix4();
 const skin=(i,v,out)=>mesh.applyBoneTransform(i,out.copy(v)).applyMatrix4(mesh.matrixWorld);
 for(let i=0;i<pos.count;i++){
  local.fromBufferAttribute(pos,i);skin(i,local,base);rest.copy(base);
  const x=Math.abs(rest.x);
  if(x<.115||rest.y<2.009||rest.z<1.469||rest.z>1.624)continue;
  const weight=T.MathUtils.smoothstep(rest.y,2.013,2.071)*T.MathUtils.smoothstep(x,.114,.183)*T.MathUtils.smoothstep(rest.z,1.468,1.53);
  if(weight<.0001)continue;
  skin(i,sample.copy(local).add(xAxis),wx).sub(base);skin(i,sample.copy(local).add(yAxis),wy).sub(base);
  skin(i,sample.copy(local).add(new T.Vector3(0,0,1)),wz).sub(base);
  delta.set(Math.sign(rest.x)*.008*weight,.113*weight,-.024*weight).applyMatrix4(basis.makeBasis(wx,wy,wz).invert());
  local.add(delta);pos.setXYZ(i,local.x,local.y,local.z);
 }
 pos.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingSphere();mesh.geometry=geo;
}
export async function makeMountedVisual(tier='near',side='ay',{dressed=false,western=false,period=false,leader=false,armorReview=false,horseReview=false}={}){
 const [data]=await precacheCavalry([horseReview?'near':tier]), a={root:new T.Group(),model:clone(data.scene),side,tier,joints:{}};
 a.root.add(a.model);a.mixer=poseRef(a.model,data.animations[0]);if(horseReview)liftHorseEars(a);
 if(dressed){const seat=a.model.getObjectByName('WorkerRig');seat.position.z+=.255;seat.position.y-=.082;seat.rotation.x=.046;const block=a.model.getObjectByName('Cube');if(block)block.visible=false;if(period)a.model.traverse(o=>{if(o.isMesh&&/^(Wrap|Draped)/.test(o.name))o.visible=false;});a.root.updateMatrixWorld(true);}
 const m=materials(side,a.model);a.costume=belt(a,m,side);if(!dressed)a.root.add(a.costume);
 if(dressed&&side==='cr'&&!western&&!period){const h=a.model.getObjectByName('mixamorigHead');for(const o of a.costume.children.slice(-2)){o.position.z+=.341;o.position.y-=.077;a.root.add(o);a.root.updateMatrixWorld(true);h?.attach(o);}}
 a.prop=prop(m);a.root.add(a.prop);
 a.model.traverse(o=>{if(o.isBone){const parentRef=o.parent.getWorldQuaternion(new T.Quaternion());a.joints[o.name]={b:o,base:o.quaternion.clone(),parentRef,inv:parentRef.clone().invert()};}});
 if(dressed){a.tack=activeTack(a,m,side,period,armorReview);a.root.add(a.tack.g);
  if(period){if(side==='cr')westernHarness(a,m,leader,armorReview);else levantHarness(a,m,leader,armorReview);}else if(western&&side==='cr'){westernHarness(a,m,leader);}else{const shield=a.costume.children[1],boss=a.costume.children[2];for(const o of [shield,boss]){o.position.z+=.21;o.position.y-=.085;a.root.add(o);}}
 }
 if(dressed&&armorReview){
  if(side==='ay')await commanderIdentity(a);
  riderArmorReview(a);
  const rig=a.model.getObjectByName('WorkerRig'), hips=a.joints.mixamorigHips?.b;
  // Scale about the seated hips, not the model origin. Rim of the saddle stays on the horse.
  if(rig&&hips){const before=hips.getWorldPosition(new T.Vector3());rig.scale.multiplyScalar(1.16);rig.updateWorldMatrix(true,true);
   const shift=before.clone().add(new T.Vector3(0,-.038,.090));const now=hips.getWorldPosition(new T.Vector3());
   rig.position.add(rig.parent.worldToLocal(shift).sub(rig.parent.worldToLocal(now)));a.root.updateMatrixWorld(true);
  }
  fitSeatedFeet(a,m);
  carriedShieldReview(a);
  fitLancePalm(a);
 }
 let tris=0,meshes=0;a.root.traverse(o=>{if(o.isMesh&&o.visible){tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;meshes++;}});
 a.root.userData={tier,side,dressed,tris,meshes,stirrups:a.stirrups};if(dressed)setupHooves(a);return a;
}
// Modeled movement is for the fictional scene. Review uses a restrained walk, not a stock glide.
export const GALLOP_STRIDE=1.91;
const GALLOP_OFFSETS=[.03,.14,.37,.26];
export function poseMounted(a,x,z,yaw,t,ground,{moving=1,ready=0,pace=1.30,contact=false,phaseShift=0,lanceStrike=null,gallop=false}={}){
 const f=t*pace/(gallop?GALLOP_STRIDE:1.48),tau=2*Math.PI,w=Math.max(0,Math.min(1,moving)),rise=(gallop?.045*Math.cos((f-.60)*tau)+.020:Math.sin(f*tau*2)*.026)*w;
 a.root.position.set(x,ground(x,z)-.007+rise-(contact?.046*w:0),z);a.root.rotation.set(0,yaw,0);
 for(const [i,[hip,knee,hock,off,dir]] of legs.entries()){const u=((f+(gallop?GALLOP_OFFSETS[i]:off))%1+1)%1, stance=gallop?.53:.64, reach=gallop?.32:.24;
  const sweep=u<stance?reach-2*reach*u/stance:-reach+reach*(1-Math.cos(Math.PI*(u-stance)/(1-stance)));
  const swing=u>stance?Math.sin(Math.PI*(u-stance)/(1-stance)):0;
  changeAround(a,hip,xAxis,(sweep-dir*.13*swing)*w);
  changeAround(a,knee,xAxis,(-(gallop?.52:.42)*swing*dir-.09*sweep)*w);
  changeAround(a,hock,xAxis,((gallop?.30:.24)*swing*dir-.28*sweep)*w);
 }
 if(contact&&a.hooves)solveHooves(a,x,z,yaw,t,pace,phaseShift,ground,w,gallop);
 changeAround(a,'Bone001',xAxis,Math.sin(f*tau+.4)*(gallop?.077:.047)*w);
 changeAround(a,'Bone002',xAxis,Math.sin(f*tau-.12)*.045*w);
 changeAround(a,'Bone003',yAxis,Math.sin(f*tau+.1)*.11*w);
 changeAround(a,'mixamorigSpine1',xAxis,.045*ready+(gallop?.088:0)*w+Math.sin(f*tau*(gallop?1:2)-.3)*(gallop?.039:.030)*w);
 changeAround(a,'mixamorigHead',yAxis,Math.sin(f*tau*(gallop?1:.7))*(gallop?.046:.075)*w);
 if(a.gripAxis){changeAround(a,'mixamorigRightArm',xAxis,0);changeAround(a,'mixamorigRightForeArm',xAxis,0);}
 a.root.updateMatrixWorld(true);
 const hand=a.joints.mixamorigRightHand?.b;
 if(hand){
  const pitch=a.gripAxis?(lanceStrike?.[1]??T.MathUtils.lerp(LANCE_CARRY,LANCE_FORWARD,ready)):-.95+.82*ready;
  if(a.gripAxis)poseLanceArm(a,yaw,pitch,lanceStrike?.[2]??ready,.014*w*Math.sin(f*tau));
  if(a.grip)hand.localToWorld(p.copy(a.grip));else hand.getWorldPosition(p);a.root.worldToLocal(p);
  a.prop.position.copy(p);if(!a.grip){a.prop.position.y+=.014;a.prop.position.z+=.079;}a.prop.rotation.set(pitch,.045,0,'YXZ');
 }
 updateReins(a);
 if(a.reinGrip)a.tack.g.updateMatrixWorld(true); // Pose atlas reads these transforms before a renderer does.
}

const ikQ=new T.Quaternion(),ikD=new T.Quaternion(),ikA=new T.Vector3(),ikB=new T.Vector3(),ikH=new T.Vector3(),ikP=new T.Vector3(),ikTarget=new T.Vector3();
function setupHooves(a){
 const seen=[];a.root.updateMatrixWorld(true);
 // The rig stops above each hoof. A marker at the actual hoof end makes the IK reach the ground.
 const mesh=a.model.getObjectByName('Plane');
 a.hooves=legs.map(([hip,knee,hock,phase],index)=>{
  const upper=a.joints[hip]?.b, lower=a.joints[knee]?.b, end=a.joints[hock]?.b;
  if(!upper||!lower||!end)return null;
  const old=end.getWorldPosition(new T.Vector3()),rest=new T.Vector3(old.x,.038,old.z+(phase===.02||phase===.52?-.005:.17));
  // Locate the hoof tip on the actual skinned model, keeping independent front/rear and left/right anchors.
  if(mesh?.isMesh){const attr=mesh.geometry.attributes.position,v=new T.Vector3(), candidates=[];
   for(let i=0;i<attr.count;i++){mesh.getVertexPosition(i,v);mesh.localToWorld(v);if(v.y<.135&&Math.abs(v.x-old.x)<.24&&Math.abs(v.z-old.z)<.51)candidates.push(v.clone());}
   if(candidates.length>=4){const lo=Math.min(...candidates.map(v=>v.y)),ring=candidates.filter(v=>v.y<lo+.052);rest.set(0,lo+.027,0);for(const v of ring){rest.x+=v.x/ring.length;rest.z+=v.z/ring.length;}}
  }
  const marker=end.worldToLocal(rest.clone());seen.push(rest.toArray());return {joint:[end,lower,upper],end,rest,marker,phase,index};
 }).filter(Boolean);a.root.userData.hooves=seen;
}
function solveHooves(a,x,z,yaw,t,speed,shift,ground,moving,gallop=false){
 const stride=gallop?GALLOP_STRIDE:1.44,stance=gallop?.53:.68,sx=Math.sin(yaw),cz=Math.cos(yaw),f=(t*speed+shift)/stride;
 // Footprints are evaluated analytically from path distance. During stance the forward shift cancels actor travel.
 a.root.updateMatrixWorld(true);a.contacts=[];
 for(const h of a.hooves){
  const phase=((f+(gallop?GALLOP_OFFSETS[h.index]:h.phase))%1+1)%1,swing=Math.max(0,(phase-stance)/(1-stance)),hold=phase<=stance;
  const span=stride*stance/2;
  const dz=hold?span-stride*phase:-span+span*2*(swing*swing*(3-2*swing));
  const wx=x+cz*h.rest.x+sx*(h.rest.z+dz*moving),wz=z-sx*h.rest.x+cz*(h.rest.z+dz*moving);
  const y=ground(wx,wz)+h.rest.y+(hold?0:(gallop?.245:.157)*Math.sin(swing*Math.PI)**1.35*moving);
  ikTarget.set(wx,y,wz);
  // Limit the hock correction, then let the knee and shoulder share the remaining travel.
  for(let pass=0;pass<13;pass++)for(const [i,b] of h.joint.entries()){
   h.end.localToWorld(ikH.copy(h.marker));if(ikH.distanceToSquared(ikTarget)<.00002)break;
   b.getWorldPosition(ikP);ikA.subVectors(ikH,ikP).normalize();ikB.subVectors(ikTarget,ikP).normalize();
   ikD.setFromUnitVectors(ikA,ikB);b.parent.getWorldQuaternion(ikQ);
   const delta=ikQ.clone().invert().multiply(ikD).multiply(ikQ);const correction=.69+i*.145;
   ikQ.identity().slerp(delta,correction);b.quaternion.premultiply(ikQ);b.updateMatrixWorld(true);
  }
  h.end.localToWorld(ikH.copy(h.marker));a.contacts.push({hold,target:ikTarget.toArray(),actual:ikH.toArray(),residual:ikH.distanceTo(ikTarget)});
 }
}
