// Local test only. Bake the *same* posed costume built on Test 143 source geometry,
// keeping the original body, rig and near model. Field derivatives never replace the source assets.
import * as T from '../three.module.js?v=b11dec-a';
import {makeCurrentSoldier,poseCurrentSoldier,types,FOOT_STRIDE} from './current-soldier-look.js';
import {attachNearStain,stainStrength} from './fallen-stain.js';
import {instanceMountedAtlas} from './cavalry-atlas.js';
const N=16,W=1024,point=new T.Vector3(),uv=new T.Vector2(),inv=new T.Matrix4(),v=new T.Color(),white=new T.Color('#fff');
const px=new WeakMap();
function texPixels(tex){
 if(!tex?.image)return null;
 if(px.has(tex))return px.get(tex);
 const c=document.createElement('canvas'),im=tex.image;
 c.width=Math.min(256,im.width);c.height=Math.min(256,im.height);
 const ctx=c.getContext('2d',{willReadFrequently:true});
 if(!c.width||!c.height)return null;
 ctx.drawImage(im,0,0,c.width,c.height);const out=ctx.getImageData(0,0,c.width,c.height);px.set(tex,out);return out;
}
function meshVisible(m){for(let a=m;a;a=a.parent)if(!a.visible)return false;return true;}
const rel=(m)=>m.isSkinnedMesh?'body':'cloth';
export async function bakeSoldier(side,type,{mailReview=false,helmReview=false,paletteReview=false}={}){
 const refined=true,actionCount=9;
 const a=await makeCurrentSoldier(side,type,{field:true,reviewSword:refined,combat:refined,mailReview,helmReview,paletteReview}),parts=[], baked=new T.BufferGeometry();
 let size=0,tri=0;
 poseCurrentSoldier(a,{yaw:0});
 a.root.traverse(m=>{if(m.isMesh&&meshVisible(m)){const p=m.geometry.attributes.position;parts.push({m,p,start:size,category:rel(m)});size+=p.count;tri+=(m.geometry.index?.count||p.count)/3;}});
 if(size>9400)throw Error(`Field ${side} ${type} exceeds 9.4K vertices`);
 const rows=Math.ceil(size*2/W),stride=W*rows,atlas=new Uint16Array(stride*(N+1+actionCount)*4),base=new Float32Array(size*3),pose=new Float32Array(size*3),rgb=new Float32Array(size*3),inds=[];
 for(const {m,p,start} of parts){
  const data=texPixels(m.material.map),map=m.material.map,uvA=m.geometry.attributes.uv,orig=m.material.color||white;
  if(map?.matrixAutoUpdate)map.updateMatrix();
  for(let i=0;i<p.count;i++){
   const k=(start+i)*3;
   v.copy(orig);
   if(data&&uvA){uv.fromBufferAttribute(uvA,i);map.transformUv(uv);const x=Math.max(0,Math.min(data.width-1,Math.floor(uv.x*data.width))),y=Math.max(0,Math.min(data.height-1,Math.floor(uv.y*data.height))),idx=(y*data.width+x)*4;v.setRGB(data.data[idx]/255,data.data[idx+1]/255,data.data[idx+2]/255,T.SRGBColorSpace).multiply(orig);}
   rgb[k]=v.r;rgb[k+1]=v.g;rgb[k+2]=v.b;
  }
  const index=m.geometry.index;for(let i=0;i<(index?.count||p.count);i++)inds.push(start+(index?index.getX(i):i));
 }
 baked.setIndex(inds);baked.setAttribute('position',new T.BufferAttribute(pose,3));
 for(let at=0;at<N+1+actionCount;at++){
  const walk=at>0&&at<=N;
  poseCurrentSoldier(a,{phase:walk?(at-1)*Math.PI*2/N:0,walk:walk?1:0,yaw:0,action:refined&&at>N?(at-N-1)/(actionCount-1):null});
  inv.copy(a.root.matrixWorld).invert();
  for(const {m,p,start} of parts){for(let i=0;i<p.count;i++){
    const n=start+i,k=n*3,j=(at*stride+n*2)*4;
    m.getVertexPosition(i,point);point.applyMatrix4(m.matrixWorld).applyMatrix4(inv);
    pose[k]=point.x;pose[k+1]=point.y;pose[k+2]=point.z;atlas[j]=T.DataUtils.toHalfFloat(point.x);atlas[j+1]=T.DataUtils.toHalfFloat(point.y);atlas[j+2]=T.DataUtils.toHalfFloat(point.z);
  }}
  baked.computeVertexNormals();const normal=baked.attributes.normal;
  for(let i=0;i<size;i++){const k=(at*stride+i*2+1)*4;atlas[k]=T.DataUtils.toHalfFloat(normal.getX(i));atlas[k+1]=T.DataUtils.toHalfFloat(normal.getY(i));atlas[k+2]=T.DataUtils.toHalfFloat(normal.getZ(i));}
  if(at===0)base.set(pose);
 }
 baked.setAttribute('position',new T.BufferAttribute(base,3));baked.setAttribute('color',new T.BufferAttribute(rgb,3));baked.computeVertexNormals();baked.computeBoundingSphere();
 const tex=new T.DataTexture(atlas,W,rows*(N+1+actionCount),T.RGBAFormat,T.HalfFloatType);tex.minFilter=tex.magFilter=T.NearestFilter;tex.needsUpdate=true;
 return {geometry:baked,tex,rows,size,tri,bytes:atlas.byteLength,actionCount:refined?actionCount:0,prop:Array.from({length:N+1+actionCount},()=>[0,0,0])};
}
export async function makeFieldLooks(scene,renderer,mailReview=false,helmReview=false,paletteReview=false,range=93,stainPreview=false){
 if(!renderer.capabilities.isWebGL2)return {status:'No GL2',sync(){},information(){return {}}};
 const byKey=new Map(),items=[];
 for(const side of ['ay','cr'])for(const type of types)items.push([side,type]);
 for(const [side,type] of items){const atlas=await bakeSoldier(side,type,{mailReview,helmReview,paletteReview});atlas.stainPreview=stainPreview;const pack=instanceMountedAtlas(scene,atlas,128);pack.mesh.name=`qa-field-${side}-${type}`;byKey.set(side+':'+type,pack);await new Promise(r=>setTimeout(r,0));}
 const needed=['ay:sword','cr:sword','cr:spear'];const nearKeys=items.map(([s,t])=>s+':'+t);const pools=new Map(),nearPeople=new Map(),covered=new Set();
 await Promise.all(nearKeys.map(async k=>{
  const [side,type]=k.split(':'),refined=true;
  const slots=await Promise.all((needed.includes(k)?[0,1]:[0]).map(()=>makeCurrentSoldier(side,type,{reviewSword:refined,combat:refined,mailReview,helmReview,paletteReview})));
  for(const [i,a] of slots.entries()){a.root.name=`qa-near-${side}-${type}-${i}`;a.root.visible=false;if(stainPreview)a.fallenStain=attachNearStain(a.root);scene.add(a.root);}pools.set(k,slots);
 }));
 function prepareNear(people,sides,cam,active){
  nearPeople.clear();covered.clear();for(const a of pools.values())for(const slot of a)slot.root.visible=false;
  if(!active||cam.dist>=35)return;
  const candidates=new Map(nearKeys.map(k=>[k,[]])),eligible=new Map(nearKeys.map(k=>[k,[]]));
  for(const p of people){const f=p.fig;if(!f||p.boarded||p.gone||!f.visible||f.culled)continue;
   const key=sides[p.side]?.style+':'+(p.role==='lord'?'lord':p.troop),occupants=candidates.get(key);if(!occupants)continue;
   eligible.get(key).push(f);
   const d=Math.abs(p.x-cam.tx)+Math.abs(p.z-cam.tz);
   if(d<=20)occupants.push([p,d]);
  }
  // A dense formation uses the same atlas costumes for the capacity tail.
  // Rank across roles so only the fighters nearest the camera keep the costlier close meshes.
  const visibleN=[...eligible.values()].reduce((n,a)=>n+a.length,0);
  const budget=visibleN>66?5:visibleN>35?8:Infinity;
  const shortlist=[...candidates].flatMap(([k,list])=>list.map(([p,d])=>({k,p,d}))).sort((a,b)=>a.d-b.d||a.p.id-b.p.id);
  const chosen=new Map();let n=0;
  for(const {k,p} of shortlist){if(n>=budget)break;const row=chosen.get(k)||[];if(row.length>=pools.get(k).length)continue;row.push(p);chosen.set(k,row);n++;}
  for(const [k,slots] of pools){const list=chosen.get(k)||[];
   for(const p of list){const a=slots.find(s=>s.last===p)||slots.find(s=>!list.includes(s.last));a.last=p;nearPeople.set(p.fig,a);}
  }
  // Close copies share the current look, except the capacity tail which keeps the original safe fallback.
  for(const [k,list] of eligible){let free=byKey.get(k).max;for(const f of list)if(nearPeople.has(f)||free-->0)covered.add(f);}
 }
 const primary=(p,f)=>!p.dead&&!p.down&&f.pose==='strike'&&f.swingT>=0&&f.swingT<.7?f.swingT/.7:null;
 const zero=new T.Matrix4().makeScale(0,0,0), moved=new Set(), seen=new Set(), represented=new Set(),rank=(n)=>n.endsWith('++')?5:n.endsWith('+')?3:1;
 function sync(people,sides,dist,active,figures){
  moved.clear();seen.clear();represented.clear();
  if(active&&dist<=range){
   for(const p of people){
    const f=p.fig;if(!f||p.boarded||p.gone||!f.visible||f.culled||f.lod)continue;
    const side=sides[p.side]?.style,type=p.role==='lord'?'lord':p.troop;
    const pack=byKey.get(side+':'+type),a=nearPeople.get(f);if(!pack||!a&&pack.used>=pack.max)continue;
    const actionPhase=primary(p,f),walk=p.dead?0:f.walk,scale=f.scale*f.size,fall=f.fallen||0,phase=f.phase*1.90/(FOOT_STRIDE*scale);
    if(a){a.root.scale.setScalar(1);poseCurrentSoldier(a,{yaw:0,phase,walk,action:actionPhase});
     const locals=a.root.position;locals.set(p.x+Math.cos(p.rot)*locals.x*scale,p.y+(locals.y+.19*fall)*scale,p.z-Math.sin(p.rot)*locals.x*scale);
     a.root.rotation.set(-fall*Math.PI/2,p.rot+a.root.rotation.y,0,'YXZ');a.root.scale.setScalar(scale);a.root.visible=true;a.root.updateMatrixWorld(true);if(stainPreview)a.fallenStain(stainStrength(p));
    }else pack.set(pack.used,{x:p.x,y:p.y,z:p.z,yaw:p.rot,walk,phase:phase/TAU,ready:0,scale,rank:rank(f.name),fall,actionPhase,stainAmount:stainPreview?stainStrength(p):0});
    moved.add(f);seen.add(f.k);for(const part of f.k.parts){const im=f.k[part];im.setMatrixAt(f.slot,zero);im.instanceMatrix.needsUpdate=true;}

   }
   for(const f of figures)if(f.visible&&!f.culled&&!f.lod&&!moved.has(f)&&seen.has(f.k))represented.add(f.k);
   for(const k of seen)if(!represented.has(k))for(const part of k.parts)k[part].count=0;
  }
  const castSmall=active&&dist<36&&[...byKey.values()].reduce((n,p)=>n+p.used,0)<=24;
  for(const pack of byKey.values()){pack.mesh.castShadow=castSmall&&pack.used>0;pack.finish();}
 }
 return {status:'ready',sync,prepareNear,skipHero:f=>covered.has(f),nearInfo:()=>Array.from(nearPeople,([f,a])=>({slot:f.slot,kind:a.side+':'+a.role,visible:a.root.visible,position:a.root.position.toArray()})),information(){return Object.fromEntries(Array.from(byKey,([k,p])=>[k,{tri:p.atlas.tri,vertices:p.atlas.size,bytes:p.atlas.bytes,active:p.mesh.count}]))}};
}
const TAU=Math.PI*2;
