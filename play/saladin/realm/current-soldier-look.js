// Clothing review built directly on the two shipped Test 143 skinned soldiers.
// Only this gated prototype alters the source meshes, and never edits an original GLB.
import * as T from '../three.module.js?v=b11dec-a';
import {GLTFLoader} from '../lib/GLTFLoader.js';
import {walkReference} from './hattin-walk-reference.js';
import {clone} from '../lib/SkeletonUtils.js';
const gltf=new GLTFLoader(),files={ay:'ayyubid-review',cr:'crusader-review'},load={};
const art={
 ay:{spear:['#d1bfa3','#b2a288','armored',.58],archer:['#536c81','#b9a88b','wrap',.72],sword:['#994e3a','#69645e','armored',.49],slinger:['#c7b28c','#bcaa8c','wrap',.68],naft:['#925640','#405975','wrap',.61],lord:['#586d55','#b9a88a','armored',.48,'#4b604a','#a8976d']},
 cr:{spear:['#805844','#63534a','armored',.61],archer:['#7a7755','#766850','cap',.76],sword:['#dbc9a6','#55595a','armored',.56],slinger:['#8b7a58','#c5b79c','cap',.72],naft:['#805941','#776046','cap',.57],lord:['#dfd0ad','#6b6b69','armored',.50,'#d4c3a0','#687780']}
};
// Art direction for the private palette trial. Existing materials/shaders; no added mesh or texture.
const costumeDyes={
 ay:{spear:['#e3c697','#bd9a68'],archer:['#5283a7','#ccb48d'],sword:['#a95640','#746e60'],slinger:['#d4b17b','#c6a36f'],naft:['#ab603e','#5079a0'],lord:['#658360','#d2b688']},
 cr:{spear:['#996940','#805d45'],archer:['#8b894c','#92794f'],sword:['#e5ca9e','#686b6c'],slinger:['#a07e4f','#d2b481'],naft:['#a26d47','#906b4b'],lord:['#efd7a5','#737572']}
};
// Slightly less hurried visual cadence with the accepted upright posture. Movement speed is unchanged.
export const FOOT_STRIDE=1.40;
export const types=['spear','archer','sword','slinger','naft','lord'];
const steel='#858e87',wood='#76553a',dark='#58402e',liner='#968069',yAxis=new T.Vector3(0,1,0);
const colors=new Map();
function material(color,kind='cloth'){
 const k=kind+color;if(colors.has(k))return colors.get(k);
 const m=new T.MeshStandardMaterial({color,roughness:kind==='metal'?.51:kind==='leather'?.78:.92,metalness:kind==='metal'?.24:0,side:kind==='cape'?T.DoubleSide:T.FrontSide});
 m.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vFiber;').replace('#include <begin_vertex>','#include <begin_vertex>\nvFiber = position;');
  sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vFiber;').replace('#include <color_fragment>',`#include <color_fragment>
   float variegate=sin(vFiber.x*13.0+vFiber.y*18.0+vFiber.z*10.0)*sin(vFiber.z*22.0-vFiber.y*11.0+vFiber.x*7.0);
   float threads=sin(vFiber.y*410.0+vFiber.z*95.0)*sin(vFiber.x*360.0-vFiber.z*74.0);
   float crisp=1.-smoothstep(.070,.20,length(fwidth(vFiber))*70.0);
   ${kind==='quilt'?'float seam = max(pow(.5+.5*cos(55.0*vFiber.x+10.*vFiber.y),14.0),pow(.5+.5*cos(59.0*vFiber.y),14.0)); diffuseColor.rgb *= 1.-seam*.26;':''}
   diffuseColor.rgb *= .94+.09*variegate+${kind==='metal'?'.018':'.043'}*threads*crisp;`);
 };m.customProgramCacheKey=()=>`sal-current-2027-${kind}`;colors.set(k,m);return m;
}
let mailMap,mailHeight;
function mailTextures(){
 if(mailMap)return;
 const art=document.createElement('canvas'),height=document.createElement('canvas');art.width=height.width=256;art.height=height.height=256;
 const ctx=art.getContext('2d'),b=height.getContext('2d');ctx.fillStyle='#393a37';ctx.fillRect(0,0,256,256);b.fillStyle='#242424';b.fillRect(0,0,256,256);
 function ring(c,x,y,slant,line,width){c.beginPath();c.ellipse(x,y,12.0,9.2,slant,0,2*Math.PI);c.strokeStyle=line;c.lineWidth=width;c.stroke();}
 for(let j=-1;j<=16;j++)for(let i=-1;i<=8;i++){
  const x=i*32+(j%2)*16,y=j*16,sl=(j%2?-.52:.52);
  ring(ctx,x+1,y+1,sl,'#242621',7);ring(ctx,x,y,sl,'#797974',4.4);ring(ctx,x-1,y-1,sl,'#bebdb3',1.8);
  ring(b,x,y,sl,'#bcbcbc',5.7);ring(b,x-1,y-1,sl,'#ededed',1.5);
 }
 mailMap=new T.CanvasTexture(art);mailMap.colorSpace=T.SRGBColorSpace;mailHeight=new T.CanvasTexture(height);
 for(const m of [mailMap,mailHeight]){m.wrapS=m.wrapT=T.RepeatWrapping;m.anisotropy=4;}
}
function mailSleeves(o){
 mailTextures();
 const g=o.geometry=o.geometry.clone(),a=g.attributes.position,u=[];const sign=a.getX(0)<0?-1:1;
 for(let i=0;i<a.count;i++){
  const x=sign*a.getX(i),y=a.getY(i),z=a.getZ(i),vertical=(y-1.30)*.845-(x-.245)*.535,side=(x-.245)*.845+(y-1.30)*.535;
  u.push(Math.atan2(z-.015,side)*.415,vertical*3.2);
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(u,2));
 const m=o.material=new T.MeshStandardMaterial({color:'#c4bdb0',map:mailMap,bumpMap:mailHeight,bumpScale:.0032,metalness:.19,roughness:.65});
 m.userData.reviewMail=true;
}
function mesh(g,c,group,x=0,y=0,z=0,kind='cloth'){
 const o=new T.Mesh(g,material(c,kind));o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;group.add(o);return o;
}
function band(parent,from,to,r1,r2,c,n=7,kind='leather'){
 const a=new T.Vector3(...from),b=new T.Vector3(...to),dir=b.clone().sub(a),g=new T.CylinderGeometry(r2,r1,dir.length(),n,1,false),o=mesh(g,c,parent,...a.lerp(b,.5).toArray(),kind);
 o.quaternion.setFromUnitVectors(yAxis,dir.normalize());return o;
}
function sphere(out,c,x,y,z,sx,sy,sz,kind){const o=mesh(new T.SphereGeometry(1,9,6),c,out,x,y,z,kind);o.scale.set(sx,sy,sz);return o;}
function shell(group,c,stops,{span=2*Math.PI,start=0,segments=16,kind='cloth',waves=.012}={}){
 const pos=[],uv=[],ids=[];
 stops.forEach(([y,xr,zr,cz=0],i)=>{for(let j=0;j<=segments;j++){
  const th=start+span*j/segments,l=waves*(.7*Math.cos(5*th+i*.42)+.3*Math.sin(11*th-i*.58));
  pos.push((xr+l)*Math.sin(th),y+l*.34,cz+(zr+l)*Math.cos(th));uv.push(j/segments,i/(stops.length-1));
 }});
 for(let i=0;i<stops.length-1;i++)for(let j=0;j<segments;j++){
  const a=(segments+1)*i+j,b=a+segments+1;
  if(stops[i+1][0]>stops[i][0])ids.push(a,a+1,b,a+1,b+1,b);else ids.push(a,b,a+1,a+1,b,b+1);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ids);g.computeVertexNormals();return mesh(g,c,group,0,0,0,kind);
}
function source(side,field){const key=side+field;const path=field?`modern/${files[side].replace('-review','')}-field-test` : files[side];return load[key]??=gltf.loadAsync(new URL(`../models/${path}.glb`,import.meta.url).href).then(g=>g.scene);}
export async function makeCurrentSoldier(side,role,{revised=true,field=false,reviewSword=false,combat=false,mailReview=false,helmReview=false,paletteReview=false}={}){
 const root=clone(await source(side,field)), west=side==='cr', spec=art[side][role], b={}, p={};
 root.updateMatrixWorld(true);root.traverse(o=>{if(o.isBone)b[o.name.replace(/^mixamorig:?/,'')]=o;else if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;}});
 for(const k of ['LeftArm','RightArm','LeftForeArm','RightForeArm','LeftUpLeg','RightUpLeg','LeftLeg','RightLeg','Spine1','Head']){
  const node=b[k];if(!node)continue;const P=node.parent.getWorldQuaternion(new T.Quaternion());p[k]={node,P,Pi:P.clone().invert(),rot:node.quaternion.clone()};
 }
 const [coat,lining,style,hem,cape,edge]=paletteReview?[...costumeDyes[side][role],...spec.slice(2)]:spec, lightweight=style!=='armored', spearmanCard=reviewSword&&west&&role==='spear', aySwordCard=reviewSword&&!west&&role==='sword';
 const sheathed=new T.Group(),sheathSocket=new T.Object3D();
 const stepRig=reviewSword?makeStepRig(b):null;
 function mount(bone,add){if(!bone)return;const g=new T.Group();root.add(g);add(g);root.updateMatrixWorld(true);bone.attach(g);return g;}
 if(revised){
  const currentTunic=root.getObjectByName('Humandrednicolson_asymmetric_tunic_and_sash');
  if(currentTunic){
   currentTunic.material=material(coat,spearmanCard?'quilt':'cloth');
   const g=currentTunic.geometry=currentTunic.geometry.clone(), attr=g.attributes.position;
   for(let i=0;i<attr.count;i++){
    const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i),w=Math.max(0,Math.min(1,(1.02-y)/.21));
    attr.setXYZ(i,x*(1+.24*w),y-(.81-hem+(spearmanCard?.07:aySwordCard?.11:0))*w,z*(1+.22*w));
   }
   g.computeVertexNormals();g.computeBoundingSphere();
  }
  root.traverse(o=>{if(!o.isMesh)return;const n=o.name;
   if(/Surcoat_badge_|Cube00[12]|Cube\.00[12]/.test(n))o.visible=false;
   if(/mail_sleeve|mail sleeve|mailsleeve/i.test(n)){if(mailReview&&!lightweight)mailSleeves(o);else if(lightweight||role==='spear')o.material=material(role==='spear'?coat:lining,spearmanCard?'quilt':'cloth');}
   if(stepRig&&/shoes03/i.test(n)){
    const shape=o.geometry=o.geometry.clone(),v=shape.attributes.position;
    for(let i=0;i<v.count;i++){
     const x=v.getX(i),y=v.getY(i),z=v.getZ(i),sign=x<0?-1:1, toe=T.MathUtils.smoothstep(z,.070,.213);
     const sole=1-T.MathUtils.smoothstep(y,-.018,.037),width=1-.10*toe-.10*sole;
     v.setXYZ(i,sign*.153+(x-sign*.153)*width,y+.017*toe*sole,.04+(z-.04)*(1-.08*toe));
    }
    shape.computeVertexNormals();shape.computeBoundingSphere();
    const tone=west?(lightweight?'#644b38':'#4e443a'):(lightweight?'#70533b':'#634539');
    o.material=material(tone,'leather');
   }
   if(/harem_pants/.test(n)&&(lightweight||role==='spear'))o.material=material(west?'#857255':'#9d8a70');
   if(/Layered[_ ]linen/i.test(n))o.material=material(role==='naft'?(paletteReview?'#476d90':'#394f6c'):role==='slinger'?'#a78f70':'#cbb89a');
   if(lightweight&&/helmet|conical|nasal_bar|hammered/.test(n.toLowerCase()))o.visible=false;
   // Keep the Ayyubid wrap but seat its metal cap into the linen, rather than a tall isolated spike.
   if(paletteReview&&!west&&!lightweight&&/Pointed[ _]helmet[ _]core/i.test(n)){
    const g=o.geometry=o.geometry.clone(),v=g.attributes.position;
    for(let i=0;i<v.count;i++){const x=v.getX(i),y=v.getY(i),z=v.getZ(i),top=T.MathUtils.smoothstep(y,1.724,1.857);v.setXYZ(i,x*(1-.042*top),y-.042*top,z+.004*top);}
    g.computeVertexNormals();g.computeBoundingSphere();
   }
   if(helmReview&&west&&!lightweight&&/Nasal[ _]bar|Helmet[ _]brow[ _]band/i.test(n))o.visible=false;
   if(helmReview&&west&&!lightweight&&/Open[ _]conical[ _]nasal[ _]helm/i.test(n)){
    const g=o.geometry=o.geometry.clone(),v=g.attributes.position;
    for(let i=0;i<v.count;i++){
     const x=v.getX(i),y=v.getY(i),z=v.getZ(i),f=T.MathUtils.smoothstep(z,.015,.109),t=1-T.MathUtils.smoothstep(y,1.62,1.75);
     v.setXYZ(i,x*(1+.025*f*t),y+.019*f*t,z+.013*f*t);
    }
    g.computeVertexNormals();g.computeBoundingSphere();
   }
  });
  mount(b.Hips||b.Spine,g=>{
   shell(g,role==='archer'&&!west?'#865740':dark,[[1.055,.178,.132,-.006],[1.016,.179,.134,-.005],[.987,.181,.136,-.004]],{segments:15,waves:.008,kind:'leather'});
   mesh(new T.BoxGeometry(.048,.033,.020),role==='lord'?'#aa8f55':'#a78d68',g,.058,1.013,.137,'metal');
   if(role==='naft'||role==='archer'){
    const fall=mesh(new T.BoxGeometry(.051,.173,.026),role==='archer'&&!west?'#84573d':dark,g,-.012,.937,.143,'cloth');fall.rotation.z=-.15;
   }
   if(aySwordCard){
    const sling=new T.Group();sling.position.z=.101;g.add(sling);
    const a=[.114,1.037,.139],b=[.326,.403,.111];
    band(sling,a,b,.031,.023,'#543e31',7);band(sling,[.117,1.025,.139],[.131,.979,.137],.037,.037,'#a68c60',7,'metal');band(sling,[.308,.454,.112],[.326,.403,.111],.028,.024,'#ab9164',7,'metal');
    sling.add(sheathed);sheathed.add(sheathSocket);sheathSocket.position.set(.101,1.087,.143);sheathSocket.quaternion.setFromUnitVectors(yAxis,new T.Vector3(.044,-.145,-.006).normalize());band(sheathed,[.120,1.017,.140],[.076,1.162,.146],.016,.018,'#73543c',8);sphere(sheathed,'#a89167',.072,1.169,.147,.028,.027,.016,'metal');
    const cross=mesh(new T.BoxGeometry(.117,.022,.030),'#ae9868',sheathed,.111,1.023,.140,'metal');cross.rotation.z=-.23;
    band(g,[-.105,1.393,.110],[.144,1.022,.147],.017,.017,'#816141',6);
   }else if(role==='sword'||role==='lord')band(g,[.162,.997,-.012],[.254,.433,-.093],.033,.038,dark,6);
  });
  if(helmReview&&west&&!lightweight)mount(b.Head,g=>{
   // Continuous metal brow with a small eye clearance. Rest-space coordinates are shared by both rigs.
   shell(g,'#656a67',[[1.646,.111,.153,.012],[1.655,.115,.156,.012],[1.671,.115,.151,.012],[1.701,.103,.132,.010],[1.721,.091,.111,.005]],{start:-1.33,span:2.66,segments:22,kind:'metal',waves:0});
   shell(g,'#77807b',[[1.645,.113,.155,.012],[1.652,.115,.158,.012]],{start:-1.33,span:2.66,segments:22,kind:'metal',waves:0});
   const nose=new T.Shape();nose.moveTo(-.014,.087);nose.lineTo(.014,.087);nose.lineTo(.009,-.014);nose.quadraticCurveTo(0,-.020,-.009,-.014);nose.closePath();
   const nasal=mesh(new T.ExtrudeGeometry(nose,{depth:.008,bevelEnabled:true,bevelSize:.003,bevelThickness:.002,bevelSegments:1,curveSegments:3}),'#676f69',g,0,1.600,.191,'metal');nasal.rotation.x=.44;
   sphere(g,'#92958a',0,1.641,.184,.006,.005,.003,'metal');
  });
  if(helmReview&&!west&&(!lightweight||role==='archer'))mount(b.Head,g=>{
   // Follow the original face's measured centerline in rest space, then move with the head bone.
   // Two top rows tuck into the linen; the tip ends on the upper nose above its widest point.
   // The front consists of short strips, so the metal follows the bridge rather than floating over it.
   const rows=[[1.566,.163,.004],[1.572,.158,.008],[1.585,.151,.009],[1.604,.152,.010],[1.627,.153,.011],[1.650,.145,.013],[1.670,.134,.013],[1.682,.126,.013],[1.695,.121,.011]];
   const positions=[],indices=[];
   for(const [y,z,w] of rows)positions.push(-w,y,z+.006,w,y,z+.006,-w,y,z,w,y,z);
   for(let i=0;i<rows.length-1;i++){const a=4*i,b=a+4;indices.push(a,a+1,b,a+1,b+1,b,a+2,b+2,a+3,a+3,b+2,b+3,a,b,a+2,a+2,b,b+2,a+1,a+3,b+1,a+3,b+3,b+1);}
   const k=positions.length/3-4;indices.push(0,2,1,1,2,3,k,k+1,k+2,k+1,k+3,k+2);
   const gear=new T.BufferGeometry();gear.setAttribute('position',new T.Float32BufferAttribute(positions,3));gear.setIndex(indices);gear.computeVertexNormals();
   const guard=mesh(gear,'#737c73',g,0,0,0,'metal');guard.name='Ayyubid central nasal guard';
   const rivet=sphere(g,'#877c61',0,1.677,.136,.006,.005,.003,'metal');rivet.name='Nasal guard rivet';
  });
  if(!west||role==='naft'||role==='lord'||spearmanCard)mount(b.Head,g=>{
   // Thin brow, jaw and moustache layers sit over the existing face, without substituting a different head.
   sphere(g,'#463626',0,1.489,.104,.056,.052,.044,'cloth');
   sphere(g,'#533f2e',0,1.520,.134,.046,.017,.018,'cloth');
  });
  if(!west&&role!=='sword')mount(b.Head,g=>{
   const c=role==='naft'?(paletteReview?'#476d90':'#3c5068'):role==='slinger'?'#aa9070':'#c9b593';
   shell(g,c,[[1.643,.102,.111,-.018],[1.568,.108,.102,-.022],[1.491,.113,.093,-.018],[1.428,.150,.118,-.006]],{start:.83,span:Math.PI*2-1.66,kind:'cape',waves:.014});
   shell(g,c,[[1.517,.110,.114],[1.479,.133,.132],[1.436,.137,.144]],{segments:14,kind:'cape',waves:.012});
  });
  if(west&&style==='armored'&&(role==='sword'||role==='lord'))mount(b.Head,g=>{
   shell(g,'#575c60',[[1.68,.103,.11],[1.59,.109,.112],[1.52,.11,.104],[1.457,.140,.130]],{start:.60,span:Math.PI*2-1.20,kind:'cape',waves:.008});
  });
  if(west&&lightweight){mount(b.Head,g=>{
   const base=role==='slinger'?'#c4b497':role==='naft'?'#69503e':'#82725a';
   shell(g,base,[[1.608,.109,.111,.014],[1.657,.113,.116,.012],[1.705,.102,.108,.011],[1.748,.072,.081,.012],[1.767,.006,.006,.014]],{segments:14,waves:.009});
   if(role==='slinger')shell(g,'#d6c5a3',[[1.643,.115,.115,.012],[1.617,.115,.114,.015]],{segments:14,waves:.010});
   if(role==='naft')shell(g,base,[[1.62,.104,.093],[1.56,.103,.091],[1.43,.141,.098]],{start:.67,span:Math.PI*2-1.34,kind:'cape',waves:.017});
  });}
  if(!west&&lightweight)mount(b.Head,g=>{
   const cap=role==='naft'?'#384c65':role==='slinger'?'#a18465':'#c6b598';
   shell(g,cap,paletteReview?[[1.705,.108,.104,-.003],[1.741,.105,.106,-.004],[1.757,.087,.091,-.004],[1.771,.046,.059,-.003],[1.776,.004,.006,-.002]]:[[1.718,.109,.105],[1.752,.093,.098],[1.781,.058,.068],[1.792,.005,.004]],{segments:14,waves:.007});
  });
  if(aySwordCard)for(const k of ['Left','Right']){
   const fore=b[k+'ForeArm'],hand=b[k+'Hand'];if(!fore||!hand)continue;
   const p=fore.getWorldPosition(new T.Vector3()), w=hand.getWorldPosition(new T.Vector3());
   mount(fore,g=>{band(g,p.toArray(),w.clone().lerp(p,.19).toArray(),.065,.048,'#686764',8,'metal');});
  }
  if(!west&&role==='sword')mount(b.Head,g=>{
   shell(g,'#555b5d',[[1.68,.099,.107],[1.60,.111,.114],[1.52,.123,.115],[1.455,.141,.122]],{start:.58,span:Math.PI*2-1.16,kind:'cape',waves:.010});
  });
  if(cape)mount(b.Spine1||b.Spine,g=>{
   shell(g,cape,[[1.468,.106,.089,-.025],[1.405,.224,.134,-.033],[1.25,.245,.163,-.048],[.93,.278,.180,-.069],[.68,.318,.208,-.093],[.43,.349,.235,-.106]],{start:.38,span:Math.PI*2-.76,segments:20,kind:'cape',waves:.026});
   shell(g,edge,[[.43,.351,.236,-.105],[.48,.345,.232,-.10]],{start:.38,span:Math.PI*2-.76,segments:20,kind:'cape',waves:.025});
   sphere(g,'#a4895e',-.093,1.362,.094,.027,.026,.016,'metal');
  });
  if(role==='archer')mount(b.Spine1||b.Spine,g=>{
   band(g,[-.092,.94,-.174],[-.251,1.52,-.162],.061,.073,dark,8);
   band(g,[-.23,1.456,-.163],[-.253,1.537,-.167],.078,.081,liner,8);
   for(let i=0;i<5;i++){
    const x=-.208-i*.021,z=-.159-(i%2)*.025,h=1.63+i*.028;
    band(g,[x+.047,1.42,z],[x,h,z],.005,.004,wood,5);mesh(new T.BoxGeometry(.022,.047,.013),'#d3c7ad',g,x,h-.020,z);
   }
  });
  if(role==='slinger'||role==='naft')mount(b.Hips||b.Spine,g=>{sphere(g,dark,-.165,.982,.116,.071,.088,.053,'leather');sphere(g,liner,-.172,1.023,.118,.058,.022,.054,'leather');});
 }
 root.updateMatrixWorld(true);
 // Put the prop at the existing skeleton's palm, preserving the original arm and finger mesh.
 const held=new T.Group();root.add(held);
 const palm=reviewSword&&role!=='naft'?createPalm(b):null;
 const support=reviewSword&&['archer','slinger'].includes(role)?createPalm(b,'Left'):null;
 const carryPalms=reviewSword&&role==='naft'?[createPalm(b,'Right'),createPalm(b,'Left')].filter(Boolean):null;
 if(revised){
  if(role==='spear'){
   band(held,[0,-.99,0],[0,1.42,0],.019,.014,wood,6);
   if(spearmanCard){const s=new T.Shape();s.moveTo(0,1.365);s.lineTo(-.046,1.453);s.lineTo(0,1.637);s.lineTo(.046,1.453);s.closePath();mesh(new T.ExtrudeGeometry(s,{depth:.010,bevelEnabled:false,curveSegments:2}),steel,held,0,0,-.004,'metal');}
   else{const tip=mesh(new T.ConeGeometry(.052,.213,4),steel,held,0,1.49,0,'metal');tip.scale.z=.31;}
  }else if(role==='sword'&&west&&reviewSword){
   // High contrast prop read from 52 camera units; review pose only.
   const grip=mesh(new T.CylinderGeometry(.019,.021,.148,8),dark,held,0,-.031,0,'leather');
   for(let i=0;i<4;i++)mesh(new T.TorusGeometry(.020,.0025,4,8).rotateX(Math.PI/2),'#846844',held,0,-.073+i*.023,0,'leather');
   const pom=sphere(held,'#969b98',0,-.112,0,.031,.028,.018,'metal');
   const guard=mesh(new T.BoxGeometry(.203,.025,.034),'#a4a7a0',held,0,.047,0,'metal');
   for(const x of [-.097,.097])sphere(held,'#a4a7a0',x,.045,0,.015,.015,.017,'metal');
   // The broad shoulder, progressive taper, ridge and point are visible as one blade.
   const pos=[],idx=[];const rings=[[.061,.034,.012],[.118,.040,.013],[.445,.034,.012],[.677,.023,.010],[.785,0,.002]];
   for(const [h,wide,deep] of rings)pos.push(-wide,h,0,0,h,deep,wide,h,0,0,h,-deep);
   for(let i=0;i<rings.length-1;i++)for(let j=0;j<4;j++){const a=i*4+j,b=i*4+(j+1)%4;idx.push(a,b,a+4,b,b+4,a+4);}
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);geo.computeVertexNormals();
   const blade=mesh(geo,'#c0c8c7',held,0,0,0,'metal');blade.material=blade.material.clone();blade.material.side=T.DoubleSide;
   const line=new T.Shape();line.moveTo(-.006,.128);line.lineTo(.006,.128);line.lineTo(.004,.530);line.lineTo(0,.596);line.lineTo(-.004,.530);line.closePath();
   const inset=mesh(new T.ShapeGeometry(line),'#707b7c',held,0,0,.0105,'metal');inset.material=inset.material.clone();inset.material.side=T.DoubleSide;
  }else if(aySwordCard&&!combat){held.visible=false;}else if(role==='sword'||role==='lord'){
   band(held,[0,-.14,0],[0,.064,0],.020,.019,dark,7);
   mesh(new T.BoxGeometry(.168,.030,.022),steel,held,0,.085,0,'metal');
   const blade=mesh(new T.BoxGeometry(.051,.632,.010),'#aeb1a9',held,0,.409,0,'metal');
   const tip=mesh(new T.ConeGeometry(.036,.13,4),'#aeb1a9',held,0,.786,0,'metal');tip.scale.z=.18;
  }else if(role==='archer'){
   const pts=[[-.117,-.46,0],[.012,-.34,0],[.095,-.21,0],[.119,0,0],[.092,.19,0],[.016,.36,0],[-.114,.46,0]];
   const bow=reviewSword?pts.map(([x,y,z])=>[x-.119,y,z]):pts;
   for(let i=1;i<bow.length;i++)band(held,bow[i-1],bow[i],.011,.010,wood,6);band(held,bow[0],bow.at(-1),.004,.004,'#ccc0ab',4);
   if(reviewSword)band(held,[-.005,-.055,0],[-.005,.055,0],.019,.019,dark,7);
  }else if(role==='slinger'){
   if(reviewSword)band(held,[0,-.044,0],[0,.045,0],.015,.015,dark,7);
   band(held,[-.013,0,0],[-.046,-.48,.105],.006,.006,liner,6);band(held,[.019,0,0],[.018,-.49,.106],.006,.006,liner,6);sphere(held,wood,-.014,-.491,.11,.039,.034,.022,'leather');
  }else shell(held,'#9c6745',[[-.148,.015,.013],[-.13,.078,.074],[-.06,.122,.108],[.034,.118,.108],[.093,.066,.064],[.13,.066,.064]],{segments:13,waves:.004});
  if(['spear','sword','lord'].includes(role)){
   const guard=new T.Group();root.add(guard);
   if(spearmanCard){const s=new T.Shape();s.absellipse(0,-.05,.212,.506,0,Math.PI*2,false,0);mesh(new T.ExtrudeGeometry(s,{depth:.042,bevelEnabled:false,curveSegments:24}),'#c0ae8a',guard,0,0,0,'leather');const rim=mesh(new T.TorusGeometry(.212,.013,5,24),'#786044',guard,0,-.05,.045,'leather');rim.scale.y=2.38;sphere(guard,steel,0,.017,.052,.055,.053,.028,'metal');}
   else if(west){const s=new T.Shape();s.moveTo(-.21,.235);s.quadraticCurveTo(0,.33,.21,.235);s.quadraticCurveTo(.181,-.12,0,-.57);s.quadraticCurveTo(-.181,-.12,-.21,.235);mesh(new T.ExtrudeGeometry(s,{depth:.036,bevelEnabled:false,curveSegments:7}),role==='lord'?'#ada98c':'#9a8461',guard,0,0,0,'leather');sphere(guard,steel,0,.03,.055,.055,.054,.023,'metal');}
   else{const g=new T.CylinderGeometry(.245,.246,.044,17);g.rotateX(Math.PI/2);mesh(g,'#634934',guard,0,0,0,'leather');const r=new T.TorusGeometry(.232,.011,4,17);mesh(r,'#9a8260',guard,0,0,.028,'metal');sphere(guard,steel,0,0,.046,.062,.061,.026,'metal');}
   guard.userData.side='guard';
  }
 }
 if(palm){
  if(role==='sword'||role==='lord')for(const part of held.children)part.position.y+=.019;
  palm.hand.add(held);held.position.copy(palm.grip);held.quaternion.copy(palm.frame);
 }
 return {root,b,p,held,sheathed,sheathSocket,palm,support,carryPalms,stepRig,role,side,revised,reviewSword,field,combat};
}
const axeX=new T.Vector3(1,0,0),axeZ=new T.Vector3(0,0,1),q=new T.Quaternion(),r=new T.Quaternion(),arm=new T.Quaternion();
const V=new T.Vector3(),wrist=new T.Vector3(), axisA=new T.Vector3(), axisB=new T.Vector3(), mid=new T.Vector3(),goal=new T.Vector3(),origin=new T.Vector3();
function redirect(bone,end,target){
 bone.getWorldPosition(origin);end.getWorldPosition(axisA).sub(origin).normalize();axisB.copy(target).sub(origin).normalize();
 const delta=q.setFromUnitVectors(axisA,axisB), Qw=bone.getWorldQuaternion(arm), parent=bone.parent.getWorldQuaternion(r);
 Qw.premultiply(delta);bone.quaternion.copy(parent.invert().multiply(Qw));bone.updateWorldMatrix(true,true);
}
function carryHand(a,side,x,y,z){
 const upper=a.b[side+'Arm'],fore=a.b[side+'ForeArm'], hand=a.b[side+'Hand'];if(!upper||!fore||!hand)return;
 // A short bend plus a palm target keeps the pot between the hands in this cosmetic review pose.
 goal.set(x,y,z);mid.set(x*(side==='Right'?1.85:1.82),y-.128,z-.118);
 redirect(upper,fore,mid);redirect(fore,hand,goal);
}
function turnKey(a,key,x=0,z=0){const p=a.p[key];if(!p)return;q.setFromAxisAngle(axeX,x).multiply(r.setFromAxisAngle(axeZ,z));p.node.quaternion.copy(p.Pi).multiply(q).multiply(p.P).multiply(p.rot);}
const fingers=['Index','Middle','Ring','Pinky'];
function createPalm(b,side='Right'){
 const key=side+'Hand',hand=b[key];if(!hand||!fingers.every(f=>b[key+f+1]))return null;
 const toLocal=n=>hand.worldToLocal(b[key+n].getWorldPosition(new T.Vector3()));
 const index=toLocal('Index1'),pinky=toLocal('Pinky1'),middle=toLocal('Middle1'),ring=toLocal('Ring1');
 const center=middle.clone().lerp(ring,.46),along=center.clone().normalize(),across=index.clone().sub(pinky);
 across.addScaledVector(along,-across.dot(along)).normalize();
 const inside=new T.Vector3().crossVectors(across,along).normalize().multiplyScalar(side==='Right'?1:-1);
 const basis=new T.Matrix4().makeBasis(along,across,new T.Vector3().crossVectors(along,across));
 const frame=new T.Quaternion().setFromRotationMatrix(basis);
 const grip=center.clone().addScaledVector(along,-.009).addScaledVector(inside,.028);
 const chain={};for(const digit of [...fingers,'Thumb'])for(const i of [1,2,3]){
  const bone=b[key+digit+i];if(bone)chain[digit+i]={bone,rest:bone.quaternion.clone()};
 }
 return {hand,frame,grip,center,across,inside,along,chain,side,rest:hand.quaternion.clone()};
}
const S=new T.Vector3(),E=new T.Vector3(),H=new T.Vector3(),direction=new T.Vector3(),bendPlane=new T.Vector3(),targetWrist=new T.Vector3(),axisGoal=new T.Vector3(),pitchAxis=new T.Vector3();
const gripBasis=new T.Matrix4(),alongGoal=new T.Vector3(),axisSide=new T.Vector3(),foreDirection=new T.Vector3();
const gripEuler=new T.Euler(),gripWorld=new T.Quaternion(),gripKeep=new T.Quaternion(),desiredWrist=new T.Quaternion(),conversion=new T.Quaternion(),jointWorld=new T.Quaternion(),hinge=new T.Vector3();
function solveRightWrist(a,target,side='Right'){
 const arm=a.b[side+'Arm'],fore=a.b[side+'ForeArm'],hand=a.b[side+'Hand'];if(!arm||!fore||!hand)return;
 arm.getWorldPosition(S);fore.getWorldPosition(E);hand.getWorldPosition(H);
 const upper=E.distanceTo(S),lower=H.distanceTo(E),dist0=direction.copy(target).sub(S).length();if(!dist0||!upper||!lower)return;
 direction.divideScalar(dist0);const dist=Math.max(Math.abs(upper-lower)+.004,Math.min(upper+lower-.004,dist0));
 const lead=(upper*upper-lower*lower+dist*dist)/(2*dist),height=Math.sqrt(Math.max(0,upper*upper-lead*lead));
 bendPlane.set(side==='Right'?-.90:.90,-.64,.88);bendPlane.addScaledVector(direction,-bendPlane.dot(direction)).normalize();
 E.copy(S).addScaledVector(direction,lead).addScaledVector(bendPlane,height);H.copy(S).addScaledVector(direction,dist);
 redirect(arm,fore,E);redirect(fore,hand,H);
}
function gripRight(a,load,drive,stowed){
 const palm=a.palm,hand=palm.hand;
 hand.quaternion.copy(palm.rest);for(const x of Object.values(palm.chain))x.bone.quaternion.copy(x.rest);
 hand.updateWorldMatrix(true,true);
 const ay=a.side==='ay'&&a.role==='sword';
 if(ay&&a.combat){a.held.scale.setScalar(stowed?0:1);a.sheathed.scale.setScalar(stowed?1:0);a.sheathed.updateWorldMatrix(true,true);}
 // Aim the wrist so the actual palm and fingers, rather than an independently aimed prop, drive the grip.
 if(a.role==='spear')gripEuler.set(-.045+1.32*drive,.30*drive,.085+.08*load,'YXZ');
 else if(a.role==='archer')gripEuler.set(.02+.14*drive,0,-.24+.21*drive,'YXZ');
 else if(a.role==='slinger')gripEuler.set(.055-1.7*drive,0,-.1+.9*drive,'YXZ');
 else gripEuler.set(-.52+1.64*drive-.48*load,-.06+.74*drive,1.92-1.87*load-.84*drive,'YXZ');
 gripWorld.setFromEuler(gripEuler);axisGoal.set(0,1,0).applyQuaternion(gripWorld);
 // Minimum swing from the resting wrist: preserve the outward roll instead of twisting the forearm to a guessed blade angle.
 if(stowed){a.sheathSocket.getWorldQuaternion(gripWorld);axisGoal.set(0,1,0).applyQuaternion(gripWorld);}
 const aimWrist=()=>{
  hand.getWorldQuaternion(gripKeep);
  foreDirection.copy(hand.getWorldPosition(H)).sub(a.b.RightForeArm.getWorldPosition(E)).normalize();
  const slope=foreDirection.dot(axisGoal);
  if(!stowed&&Math.abs(slope)>.79){
   axisSide.copy(axisGoal).addScaledVector(foreDirection,-slope).normalize();
   if(axisSide.lengthSq()>.25)axisGoal.copy(axisSide).multiplyScalar(Math.sqrt(1-.79*.79)).addScaledVector(foreDirection,Math.sign(slope)*.79);
  }
  alongGoal.copy(foreDirection).addScaledVector(axisGoal,-foreDirection.dot(axisGoal));
  if(alongGoal.lengthSq()<.032){pitchAxis.copy(palm.along).applyQuaternion(gripKeep);alongGoal.copy(pitchAxis).addScaledVector(axisGoal,-pitchAxis.dot(axisGoal));}
  alongGoal.normalize();axisSide.crossVectors(alongGoal,axisGoal).normalize();
  gripBasis.makeBasis(alongGoal,axisGoal,axisSide);desiredWrist.setFromRotationMatrix(gripBasis).multiply(conversion.copy(palm.frame).invert());
 };
 aimWrist();
 if(stowed){
  for(let i=0;i<3;i++){
   a.sheathSocket.getWorldPosition(targetWrist);V.copy(palm.grip).applyQuaternion(desiredWrist);targetWrist.sub(V);solveRightWrist(a,targetWrist);
   if(i<2)aimWrist();
  }
 }
 const parent=hand.parent.getWorldQuaternion(conversion);hand.quaternion.copy(parent.invert().multiply(desiredWrist));hand.updateWorldMatrix(true,true);
 for(const digit of fingers){
  for(const i of [1,2,3]){
   const k=palm.chain[digit+i];if(!k)continue;
   k.bone.getWorldQuaternion(jointWorld);hinge.copy(palm.across).applyQuaternion(desiredWrist).applyQuaternion(jointWorld.invert()).normalize();
   const amounts=a.role==='spear'?[.69,1.07,.57]:[.73,1.07,.58];
   k.bone.quaternion.copy(k.rest).multiply(conversion.setFromAxisAngle(hinge,amounts[i-1]));k.bone.updateWorldMatrix(true,true);
  }
 }
 const tip=palm.chain.Thumb3?.bone,thumbMid=palm.chain.Thumb2?.bone;
 if(thumbMid&&tip){
  hand.localToWorld(V.copy(palm.grip).addScaledVector(palm.across,.034).addScaledVector(palm.inside,.011));
  redirect(thumbMid,tip,V);
 }
 a.held.position.copy(palm.grip);a.held.quaternion.copy(palm.frame);
}
function makeStepRig(b){
 if(!b.Hips)return null;
 const legs=[];
 for(const side of ['Right','Left']){
  const upper=b[side+'UpLeg'],knee=b[side+'Leg'],foot=b[side+'Foot'];if(!upper||!knee||!foot)return null;
  const a=upper.getWorldPosition(new T.Vector3()),k=knee.getWorldPosition(new T.Vector3()),f=foot.getWorldPosition(new T.Vector3());
  const offset=(bone,from,to)=>{const dir=to.clone().sub(from).normalize(),side=new T.Vector3(1,0,0);side.addScaledVector(dir,-dir.x).normalize();const axis=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(side,dir,new T.Vector3().crossVectors(side,dir)));return axis.invert().multiply(bone.getWorldQuaternion(new T.Quaternion()));};
  legs.push({upper,knee,foot,a,k,f,upperAxis:offset(upper,a,k),lowerAxis:offset(knee,k,f),target:new T.Vector3(),roll:0,upperRest:upper.quaternion.clone(),kneeRest:knee.quaternion.clone(),footWorld:foot.getWorldQuaternion(new T.Quaternion()),L:a.distanceTo(k),R:k.distanceTo(f),side:side==='Right'?-1:1});
 }
 return {hip:b.Hips,rest:b.Hips.position.clone(),legs};
}
const stepHip=new T.Vector3(),stepA=new T.Vector3(),stepKnee=new T.Vector3(),stepFoot=new T.Vector3(),stepDirection=new T.Vector3(),stepForward=new T.Vector3(),stepSole=new T.Vector3(),stepQ=new T.Quaternion(),stepParent=new T.Quaternion();
const stepBoneDir=new T.Vector3(),stepLateral=new T.Vector3(),stepBoneZ=new T.Vector3(),stepBasis=new T.Matrix4();
function aimLegBone(bone,from,to,bind){
 stepBoneDir.copy(to).sub(from).normalize();stepLateral.set(1,0,0).addScaledVector(stepBoneDir,-stepBoneDir.x).normalize();
 stepBasis.makeBasis(stepLateral,stepBoneDir,stepBoneZ.crossVectors(stepLateral,stepBoneDir));
 stepQ.setFromRotationMatrix(stepBasis).multiply(bind);
 bone.quaternion.copy(bone.parent.getWorldQuaternion(stepParent).invert().multiply(stepQ));bone.updateWorldMatrix(true,true);
}
function plantedStep(g,cycle,walk){
 const lean=.018*Math.sin((cycle+.055)*Math.PI*2)*walk,fore=.006*Math.sin(cycle*Math.PI*4)*walk;
 let rise=(-.008+.008*Math.cos((cycle-.19)*Math.PI*4))*walk;
 for(const l of g.legs){
  const u=(cycle+(l.side===1?.5:0))%1,plant=.58,range=FOOT_STRIDE*plant;
  let z=0,up=0,r=0;
  if(u<plant){
   z=range*.50-FOOT_STRIDE*u;
   r=-.185*(1-T.MathUtils.smoothstep(u,0,.14))+.28*T.MathUtils.smoothstep(u,.41,plant);
  }else{
   const t=(u-plant)/(1-plant),e=t*t*(3-2*t);
   z=-range*.50+range*e+FOOT_STRIDE*(1-plant)*t*(1-t)*(2*t-1);
   up=.090*Math.sin(Math.PI*t)**1.75;
   r=.28+(-.185-.28)*e;
  }
  // Let the pelvis travel high through the support leg. Lower it only enough
  // to keep the front heel and rear toe in reach, rather than crouching the whole cycle.
  r*=walk;const soleDY=(l.f.y+.014)*(1-Math.cos(r))+(r<0?-.042-l.f.z:.202-l.f.z)*-Math.sin(r);
  l.target.copy(l.f);l.target.x+=l.side*.012*walk;l.target.y+=.029+up*walk-soleDY;l.target.z+=z*walk;
  l.roll=r;
  const dx=l.target.x-(l.a.x+lean),dz=l.target.z-(l.a.z+fore),reach=l.L+l.R-.013;
  const limit=l.target.y+Math.sqrt(Math.max(.01,reach*reach-dx*dx-dz*dz))-l.a.y;
  const soft=Math.max(0,.016-Math.abs(rise-limit))/.016;
  rise=Math.min(rise,limit)-soft*soft*.004;
 }
 g.hip.position.copy(g.rest).add(stepHip.set(lean,rise,fore));
 for(const l of g.legs){l.upper.quaternion.copy(l.upperRest);l.knee.quaternion.copy(l.kneeRest);}
 g.hip.updateWorldMatrix(true,true);
 for(const l of g.legs){
  l.upper.getWorldPosition(stepA);stepDirection.copy(l.target).sub(stepA);
  const d0=stepDirection.length(),d=Math.min(l.L+l.R-.003,Math.max(.10,d0));stepDirection.divideScalar(d0);
  const h=(l.L*l.L-l.R*l.R+d*d)/(2*d),out=Math.sqrt(Math.max(0,l.L*l.L-h*h));
  stepForward.set(0,0,1).addScaledVector(stepDirection,-stepForward.dot(stepDirection)).normalize();
  stepKnee.copy(stepA).addScaledVector(stepDirection,h).addScaledVector(stepForward,out);
  stepFoot.copy(stepA).addScaledVector(stepDirection,d);
  aimLegBone(l.upper,stepA,stepKnee,l.upperAxis);aimLegBone(l.knee,stepKnee,stepFoot,l.lowerAxis);
  stepQ.setFromAxisAngle(axeX,l.roll).multiply(l.footWorld);
  l.foot.quaternion.copy(l.foot.parent.getWorldQuaternion(stepParent).invert().multiply(stepQ));l.foot.updateWorldMatrix(true,true);
 }
}
const potCenter=new T.Vector3(),potTouch=new T.Vector3(),potNormal=new T.Vector3(),potAlong=new T.Vector3(),potAcross=new T.Vector3(),potWrist=new T.Vector3(),potDir=new T.Vector3();
function gripPot(a,load,drive){
 const pitch=-.045+.26*drive-.12*load;
 a.held.rotation.set(pitch,0,0);
 potCenter.set(0,1.122+.120*load+.118*drive,.315+.113*drive-.035*load);
 a.held.position.copy(potCenter);
 for(const p of a.carryPalms){
  const side=p.side==='Right'?-1:1;
  p.hand.quaternion.copy(p.rest);for(const x of Object.values(p.chain))x.bone.quaternion.copy(x.rest);
  p.hand.updateWorldMatrix(true,true);
  potNormal.set(side*.93,0,-.368).normalize();
  potAlong.set(-side*.17,.876,.45).addScaledVector(potNormal,-potAlong.dot(potNormal)).normalize();
  potAcross.crossVectors(potNormal,potAlong).multiplyScalar(side).normalize();
  gripBasis.makeBasis(potAlong,potAcross,potDir.crossVectors(potAlong,potAcross));
  desiredWrist.setFromRotationMatrix(gripBasis).multiply(conversion.copy(p.frame).invert());
  potTouch.set(side*.108,-.025,-.042).applyAxisAngle(axeX,pitch).add(potCenter);
  potWrist.copy(potTouch).addScaledVector(potNormal,.009).sub(V.copy(p.center).applyQuaternion(desiredWrist));
  solveRightWrist(a,potWrist,p.side);
  p.hand.quaternion.copy(p.hand.parent.getWorldQuaternion(conversion).invert().multiply(desiredWrist));
  p.hand.updateWorldMatrix(true,true);
  for(const digit of fingers)for(const [i,amount] of [[1,.31],[2,.32],[3,.19]]){
   const k=p.chain[digit+i];if(!k)continue;
   hinge.crossVectors(potAlong,potNormal).negate().applyQuaternion(k.bone.getWorldQuaternion(jointWorld).invert()).normalize();
   k.bone.quaternion.copy(k.rest).multiply(conversion.setFromAxisAngle(hinge,amount));k.bone.updateWorldMatrix(true,true);
  }
 }
}
const freeAlong=new T.Vector3(),freeAcross=new T.Vector3(),freeDir=new T.Vector3(),freeReach=new T.Vector3();
function compactSupport(a,load,drive,walkSignal){
 const p=a.support,arch=a.role==='archer',reach=arch?Math.max(load,.68*drive):0;
 p.hand.quaternion.copy(p.rest);for(const x of Object.values(p.chain))x.bone.quaternion.copy(x.rest);p.hand.updateWorldMatrix(true,true);
 // At rest the free hand hangs down by the hip. In the draw it stays compact and close to the body.
 freeReach.set(.245-.18*reach,.803+.395*reach,.060+.182*reach+.047*walkSignal);
 solveRightWrist(a,freeReach,'Left');
 freeAlong.set(-.16-.62*reach,-.95+.92*reach,.17+.26*reach).normalize();
 freeAcross.set(-.86,-.17,.49).addScaledVector(freeAlong,-freeAcross.dot(freeAlong)).normalize();
 gripBasis.makeBasis(freeAlong,freeAcross,freeDir.crossVectors(freeAlong,freeAcross));
 desiredWrist.setFromRotationMatrix(gripBasis).multiply(conversion.copy(p.frame).invert());
 p.hand.quaternion.copy(p.hand.parent.getWorldQuaternion(conversion).invert().multiply(desiredWrist));p.hand.updateWorldMatrix(true,true);
 for(const digit of fingers)for(let i=1;i<=3;i++){
  const k=p.chain[digit+i];if(!k)continue;
  hinge.copy(p.across).applyQuaternion(desiredWrist).negate().applyQuaternion(k.bone.getWorldQuaternion(jointWorld).invert()).normalize();
  const curled=(reach>.12&&['Index','Middle'].includes(digit))?[.49,.62,.39]:[.44,.73,.39];
  k.bone.quaternion.copy(k.rest).multiply(conversion.setFromAxisAngle(hinge,curled[i-1]));k.bone.updateWorldMatrix(true,true);
 }
}
export function poseCurrentSoldier(a,{phase=0,walk=0,yaw=.72,action=null}={}){
 const cycle=((phase/(Math.PI*2))%1+1)%1, role=a.role;
 const sample=(sheet,p,j)=>{const x=p*32,i=Math.floor(x),mix=x-i;return sheet[i][j]*(1-mix)+(sheet[i+1]||sheet[i])[j]*mix;};
 const swing=sample(walkReference.hips,cycle,4), twist=sample(walkReference.hips,cycle,3),w=swing*2.48*walk,u=Math.cos(phase)*walk;
 const k1=sample(walkReference.feet,cycle,0),k2=sample(walkReference.feet,(cycle+.5)%1,0);
 // Apply at the existing Test 143 skeleton, never writing to combat state.
 a.root.position.set(0,0,0);a.root.rotation.set(0,0,0);
 const holdsHigh=role==='spear';
 const swings=action!==null&&action>0&&action<1&&(holdsHigh||role==='sword'||role==='lord'||role==='archer'||role==='slinger'||role==='naft');
 const env=swings?Math.sin(action*Math.PI):0;
 const drive=swings?Math.max(0,1-Math.abs(action-.57)/.35):0;
 const load=swings?Math.max(0,1-Math.abs(action-.32)/.31):0;
 const aySword=a.reviewSword&&a.side==='ay'&&role==='sword';
 const stowed=aySword&&a.combat&&drive<.18;
 turnKey(a,'RightArm',holdsHigh?-.41:role==='naft'?-1.12:-.14+.22*w,.50);
 turnKey(a,'LeftArm',role==='naft'?-1.12:.05-.29*w,-.53);
 turnKey(a,'RightForeArm',holdsHigh?-.68:role==='naft'?-.34:-.12,.023);
 turnKey(a,'LeftForeArm',role==='naft'?-.34:-.12,-.052);
 if(a.stepRig)plantedStep(a.stepRig,cycle,walk);
 else{turnKey(a,'RightUpLeg',-.026+.38*w,.032);turnKey(a,'LeftUpLeg',.034-.38*w,-.029);
 turnKey(a,'RightLeg',.07+k1*walk*2.36,0);turnKey(a,'LeftLeg',.07+k2*walk*2.36,0);}
 turnKey(a,'Spine1',.03+Math.abs(w)*.06+.19*drive,-.031*w+.08*env);turnKey(a,'Head',-.026+.062*u,.021);
 a.root.updateMatrixWorld(true);
 if(a.carryPalms?.length===2)gripPot(a,load,drive);
 else if(role==='naft'){
  const raise=a.reviewSword?(.26*load+.21*drive):0,reach=a.reviewSword?(.28*drive):0;
  carryHand(a,'Right',-.154,1.12+raise,.30+reach);carryHand(a,'Left',.154,1.12+raise,.30+reach);
 }
 if(a.palm&&role==='archer'){
  carryHand(a,'Right',-.29-.16*drive,1.11+.28*drive,.29+.32*drive);
  if(!a.support&&swings)carryHand(a,'Left',.17,1.08+.17*drive,.16+.08*drive);
 }
 if(a.palm&&role==='slinger')carryHand(a,'Right',-.31-.16*load,1.02+.51*load+.38*drive,.21-.29*load+.54*drive);
 if(holdsHigh&&swings)carryHand(a,'Right',-.43-.11*load,1.02+.17*drive,.16-.29*load+.55*drive);
 if((role==='sword'||role==='lord')&&a.palm&&!stowed&&(!aySword||a.combat)){
  carryHand(a,'Right',-.355-.13*load+.17*drive,1.14+.45*load+.03*drive,.23-.23*load+.36*drive);
 }
 if(a.palm&&(!aySword||a.combat))gripRight(a,load,drive,stowed);
 if(a.support)compactSupport(a,load,drive,w);
 const hand=a.b.RightHand, other=a.b.LeftHand;
 if(hand&&a.revised&&!a.palm&&a.carryPalms?.length!==2){hand.getWorldPosition(V);a.root.worldToLocal(V);a.held.position.copy(V);
  if(role==='naft'&&other){other.getWorldPosition(wrist);a.root.worldToLocal(wrist);a.held.position.lerp(wrist,.5);a.held.position.z+=a.reviewSword?.064:.035;a.held.position.y+=a.reviewSword?.034:.051;}
  else if(role==='sword'&&a.reviewSword){a.held.position.add(wrist.set(-.034,-.027,.018));a.held.rotation.set(-.52+1.64*drive-.48*load,-.06+.74*drive,1.92-1.87*load-.84*drive,'YXZ');}
  else if(holdsHigh&&swings){a.held.position.z+=.043;a.held.rotation.set(-.045+1.34*drive,0,.085+.08*load);}
  else{a.held.position.z+=.043;a.held.rotation.set(role==='spear'?-.045:role==='archer'?.04:role==='slinger'?0:.70,0,role==='spear'?.085:role==='archer'?-.29:role==='slinger'?-.045:.31);}
 }
 const guard=a.root.children.find(c=>c.userData.side==='guard');
 if(guard&&other){other.getWorldPosition(V);a.root.worldToLocal(V);guard.position.copy(V).add(wrist.set(.018,.099,.067));guard.rotation.set(-.20,.38,.05);}
 if(a.stepRig){a.root.rotation.y=yaw;a.root.updateMatrixWorld(true);return;}
 a.root.position.x=sample(walkReference.hips,cycle,1)*walk; a.root.position.y=sample(walkReference.hips,cycle,0)*walk*.65;a.root.rotation.y=yaw+.20*twist*walk;a.root.updateMatrixWorld(true);
}
