// Private stage: reduce each dressed mounted troop to one instanced material
// while keeping the same actor IDs and leaving damage, selection and sound alone.
import * as T from '../three.module.js?v=b11dec-a';
import {addFieldStain} from './fallen-stain.js';
import {makeMountedVisual,poseMounted,LANCE_CARRY,LANCE_FORWARD,LANCE_SWING_KEYS,GALLOP_STRIDE} from './cavalry-visual.js';
const COUNT=16,RUN_COUNT=16,TURN=COUNT+1,W=1024;
const ZERO=()=>0;
const point=new T.Vector3(), normal=new T.Vector3(), norm=new T.Matrix3(), m4=new T.Matrix4(), tint=new T.Color();
const cpy=(a,b,n,x,y,z)=>{const k=(b+a)*4;n[k]=T.DataUtils.toHalfFloat(x);n[k+1]=T.DataUtils.toHalfFloat(y);n[k+2]=T.DataUtils.toHalfFloat(z);};
function hidden(o){for(let a=o;a;a=a.parent)if(!a.visible)return true;return false;}
export async function bakeMountedAtlas(side,tier='army',armorReview=false,horseReview=false,lanceAction=false){
 const a=await makeMountedVisual(tier,side,{dressed:true,period:true,leader:true,armorReview,horseReview});a.prop.visible=false;
 const parts=[];let size=0,tri=0;
 a.root.traverse(o=>{if(!o.isMesh||hidden(o))return;parts.push({o,start:size});size+=o.geometry.attributes.position.count;tri+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;});
 if(size>(horseReview?27000:17500))throw Error('mount vertex budget '+size);
 const keys=lanceAction&&a.gripAxis?LANCE_SWING_KEYS:null, firstAction=COUNT+2, firstRun=firstAction+(keys?.length||0), poseCount=firstRun+RUN_COUNT;
 const vStride=W*Math.ceil(size*2/W), h=vStride/W, pixels=new Uint16Array(vStride*poseCount*4), pos=new Float32Array(size*3),color=new Float32Array(size*3),wear=new Float32Array(size*3),topology=[];
 const gp=new T.BufferGeometry();let hasWear=false;const painted=new Map(),scratchColor=new T.Color(),uvPoint=new T.Vector2();
 function imagePixels(map){if(!map?.image||!map.image.width)return null;if(!painted.has(map)){const c=document.createElement('canvas');c.width=map.image.width;c.height=map.image.height;const cx=c.getContext('2d',{willReadFrequently:true});cx.drawImage(map.image,0,0);painted.set(map,cx.getImageData(0,0,c.width,c.height));}return painted.get(map);}

 for(const {o,start} of parts){const g=o.geometry,idx=g.index?.array;
  for(let i=0,n=idx?.length||g.attributes.position.count;i<n;i++)topology.push(start+(idx?idx[i]:i));
  const col=g.attributes.color,uv=g.attributes.uv,mode=o.userData.wear||0, mc=o.material.color||tint.set('#8e7665');
  if(mode)hasWear=true;const map=o.userData.identityMap?o.material.map:null,paint=map?imagePixels(map):null;
  for(let i=0;i<g.attributes.position.count;i++){const p=(start+i)*3,src=col?i:-1; color[p]=mc.r*(src<0?1:col.getX(src));color[p+1]=mc.g*(src<0?1:col.getY(src));color[p+2]=mc.b*(src<0?1:col.getZ(src));
   if(paint&&uv){uvPoint.fromBufferAttribute(uv,i);map.transformUv(uvPoint);const x=Math.min(paint.width-1,Math.max(0,Math.floor(uvPoint.x*paint.width))),y=Math.min(paint.height-1,Math.max(0,Math.floor(uvPoint.y*paint.height))),k=(y*paint.width+x)*4;scratchColor.setRGB(paint.data[k]/255,paint.data[k+1]/255,paint.data[k+2]/255,T.SRGBColorSpace);color[p]*=scratchColor.r;color[p+1]*=scratchColor.g;color[p+2]*=scratchColor.b;}
   wear[p]=uv?uv.getX(i):mode===3?g.attributes.position.getX(i)*2:0;wear[p+1]=uv?uv.getY(i):mode===3?g.attributes.position.getY(i)*2:0;wear[p+2]=mode;
  }
 }
 gp.setIndex(topology);
 const prop=[];
 const poseData=new Float32Array(size*3);
 for(let at=0;at<poseCount;at++){
  const motion=at>0&&at<=COUNT,gallop=at>=firstRun,clock=gallop?(at-firstRun)*GALLOP_STRIDE/RUN_COUNT:motion?(at-1)*1.44/COUNT:0;
  const strike=at>=firstAction&&at<firstRun?keys[at-firstAction]:null,ready=at===TURN||strike?1:gallop?.72:a.gripAxis?0:.05;
  poseMounted(a,0,0,0,clock,ZERO,{pace:1,moving:motion||gallop?1:0,ready,contact:motion||gallop,lanceStrike:strike,gallop});
  const rootInv=m4.copy(a.root.matrixWorld).invert();
  for(const {o,start} of parts){
   const g=o.geometry,p=g.attributes.position;
   for(let i=0;i<p.count;i++){
    o.getVertexPosition(i,point);point.applyMatrix4(o.matrixWorld).applyMatrix4(rootInv);if(gallop)point.y+=a.root.position.y+.007;poseData.set([point.x,point.y,point.z],(start+i)*3);
    cpy((start+i)*2,at*vStride,pixels,point.x,point.y,point.z);
   }
  }
  gp.setAttribute('position',new T.BufferAttribute(poseData,3));gp.computeVertexNormals();const ns=gp.attributes.normal;
  for(let i=0;i<size;i++)cpy(i*2+1,at*vStride,pixels,ns.getX(i),ns.getY(i),ns.getZ(i));
  if(at===0)pos.set(poseData);
  const grip=a.prop.position.toArray();if(gallop)grip[1]+=a.root.position.y+.007;prop.push(grip);
 }
 gp.setAttribute('position',new T.BufferAttribute(pos,3));gp.computeVertexNormals();gp.setAttribute('color',new T.BufferAttribute(color,3));
 if(hasWear)gp.setAttribute('mountWear',new T.BufferAttribute(wear,3));gp.computeBoundingBox();gp.computeBoundingSphere();
 const tex=new T.DataTexture(pixels,W,h*poseCount,T.RGBAFormat,T.HalfFloatType);tex.minFilter=tex.magFilter=T.NearestFilter;tex.generateMipmaps=false;tex.needsUpdate=true;
 return {geometry:gp,tex,rows:h,size,tri,bytes:pixels.byteLength,prop,gripReviewed:!!a.gripAxis,lanceKeys:keys,firstRun};
}
function shaderFor(mat,atlas){
 mat.onBeforeCompile=s=>{
  s.uniforms.mountAtlas={value:atlas.tex};
  if(atlas.stainPreview&&mat.isMeshStandardMaterial)addFieldStain(s);
  if(atlas.geometry.hasAttribute('mountWear')&&mat.isMeshStandardMaterial){
   s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 mountWear; varying vec3 vMountWear;').replace('#include <color_vertex>','#include <color_vertex>\nvMountWear=mountWear;');
   s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vMountWear;').replace('#include <color_fragment>',`#include <color_fragment>
   vec2 uvW=vMountWear.xy;
   if(vMountWear.z>.5&&vMountWear.z<1.5){float wa=sin(uvW.x*720.)*sin(uvW.y*640.);float crisp=1.-smoothstep(.25,.86,max(length(fwidth(uvW)*85.),.002));
    float cloth=sin(uvW.x*140.+sin(uvW.y*49.)*.70)*sin(uvW.y*132.);diffuseColor.rgb*=.94+.05*cloth+.075*wa*crisp;
   }else if(vMountWear.z>1.5&&vMountWear.z<2.5){
    vec2 c=uvW*vec2(39.,15.);c.x+=.5*mod(floor(c.y),2.);vec2 q=fract(c)-.5;q.y+=q.x*(mod(floor(c.y),2.)-.5)*.51;
    float d=length(q*vec2(.94,1.36));float aa=clamp(length(fwidth(c))*.40,.018,.23);
    float ring=smoothstep(.35-aa,.35+aa,d)*(1.-smoothstep(.462-aa,.462+aa,d));float vis=1.-smoothstep(.46,.94,length(fwidth(c)));
    float light=clamp(.70+(-q.y+q.x*.3)*1.28,.33,1.28);diffuseColor.rgb*=mix(.91,.59+ring*(.39+light*.31),vis);
   }else if(vMountWear.z>2.5){
    float grain=sin(uvW.x*205.+sin(uvW.y*13.)*.6)*sin(uvW.y*29.);diffuseColor.rgb*=.95+.06*grain;
   }`);
  }
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>
   attribute vec4 mountPose;
   uniform sampler2D mountAtlas;
   vec3 mountRead(int id,int k,int n){int p=id*2+n; return texelFetch(mountAtlas,ivec2(p % ${W}, k * ${atlas.rows} + p / ${W}),0).xyz;}
   vec3 mountSample(int id,int n){vec3 q=mix(mountRead(id,int(mountPose.x),n),mountRead(id,int(mountPose.y),n),mountPose.z);return mix(mix(q,mountRead(id,0,n),mountBlend),mountRead(id,${TURN},n),mountPose.w);}
  `.replace('attribute vec4 mountPose;','attribute vec4 mountPose;\nattribute float mountBlend;'));
  s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=normalize(mountSample(gl_VertexID,1));').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed=mountSample(gl_VertexID,0);');
 };
 mat.customProgramCacheKey=()=>`cavalry-atlas-${atlas.rows}-${mat.type}-${atlas.geometry.hasAttribute('mountWear')}-${!!atlas.stainPreview}`;
}
const rankA=new T.Color('#f9e4b3'),rankB=new T.Color('#f0d5a5');
export function instanceMountedAtlas(scene,atlas,capacity=160){
 const {geometry}=atlas, material=new T.MeshStandardMaterial({vertexColors:true,roughness:.86});shaderFor(material,atlas);
 const mesh=new T.InstancedMesh(geometry,material,capacity);mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.count=0;scene.add(mesh);
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.setColorAt(capacity-1,new T.Color('#ffffff'));mesh.instanceColor.setUsage(T.DynamicDrawUsage);
 const skin=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage),blend=new T.InstancedBufferAttribute(new Float32Array(capacity),1).setUsage(T.DynamicDrawUsage);
 const stain=atlas.stainPreview?new T.InstancedBufferAttribute(new Float32Array(capacity),1).setUsage(T.DynamicDrawUsage):null;if(stain)geometry.setAttribute('fallenStain',stain);
 geometry.setAttribute('mountPose',skin);geometry.setAttribute('mountBlend',blend);
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking});shaderFor(depth,atlas);mesh.customDepthMaterial=depth;
 const obj=new T.Object3D(), hand=new T.Vector3(),p0=new T.Vector3(),p1=new T.Vector3();
 const handle={mesh,max:capacity,used:0,atlas,set(index,{x,y,z,yaw=0,walk=0,phase=0,ready=0,scale=1,rank=1,fall=0,actionPhase=null,stainAmount=0,lanceSample=null,running=false}){
  if(index<0||index>=capacity)throw Error('Mount capacity');
  const frames=running?RUN_COUNT:COUNT,start=running?atlas.firstRun:1,u=((phase%1)+1)%1*frames;
  const i=(u|0)+start,j=start+((u|0)+1)%frames,f=u-(u|0),w=Math.max(0,Math.min(1,walk)),r=Math.max(0,Math.min(1,ready));
  // A stationary ready pose must never wipe out a moving horse's stride.
  const readiness=r*r*(3-2*r), stop=1-w,poseReady=readiness*stop*(atlas.gripReviewed?1:.80);
  if(lanceSample){skin.setXYZW(index,COUNT+2+lanceSample[0],COUNT+3+lanceSample[0],lanceSample[1],0);blend.setX(index,0);}
  else if(actionPhase!==null&&atlas.actionCount){const u=Math.max(0,Math.min(1,actionPhase))*(atlas.actionCount-1),a=u|0,b=Math.min(a+1,atlas.actionCount-1);skin.setXYZW(index,COUNT+1+a,COUNT+1+b,u-a,0);blend.setX(index,0);}
  else{skin.setXYZW(index,i,j,f,poseReady);blend.setX(index,stop);}
  obj.position.set(x,y+Math.min(.22,Math.max(0,fall)*.19)*scale,z);obj.rotation.set(-fall*Math.PI/2,yaw,0,'YXZ');obj.scale.setScalar(scale);obj.updateMatrix();mesh.setMatrixAt(index,obj.matrix);
  if(stain)stain.setX(index,stainAmount);
  mesh.setColorAt(index,rank>=5?rankA:rank>=3?rankB:tint.set('#ffffff'));
  if(lanceSample){hand.fromArray(atlas.prop[COUNT+2+lanceSample[0]]).lerp(p0.fromArray(atlas.prop[COUNT+3+lanceSample[0]]),lanceSample[1]).applyMatrix4(obj.matrix);}
  else hand.fromArray(atlas.prop[i]).lerp(p0.fromArray(atlas.prop[j]),f).lerp(p1.fromArray(atlas.prop[0]),stop).lerp(p0.fromArray(atlas.prop[TURN]),poseReady).applyMatrix4(obj.matrix);
  handle.used=Math.max(handle.used,index+1);return hand;
 },finish(){mesh.count=handle.used;mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;skin.needsUpdate=true;blend.needsUpdate=true;if(stain)stain.needsUpdate=true;handle.used=0;}};
 return handle;
}

export async function makeLiveMounts(scene,renderer,armorReview=false,horseReview=false,lanceAction=false){
 if(!renderer.capabilities.isWebGL2)return {status:'WebGL2 unavailable',sync(){},information(){return {};}};
 const data=await Promise.all(['ay','cr'].map(async side=>[side,await bakeMountedAtlas(side,'army',armorReview,horseReview,lanceAction)]));
 const packs=Object.fromEntries(data.map(([side,a])=>[side,instanceMountedAtlas(scene,a,144)]));
 let lastRunning=0;
 const empty=new T.Matrix4().makeScale(0,0,0), pose=new T.Matrix4(), counters={ay:0,cr:0}, swings=new WeakMap(),tilt=new T.Euler(),tiltQ=new T.Quaternion(),propScale=new T.Vector3();
 function sync(people,sides,camera,dist,active=true,figures=[],simTime=0){
  counters.ay=counters.cr=0;
  const transitioned=new Set(),remaining=new Set(); let runningCount=0;
  if(active&&dist<=98){
   for(const p of people){
    if(p.troop!=='cav'||p.dead||p.boarded||p.down||p.gone)continue;
    const f=p.fig;if(!f||f.fallen||!f.visible||f.lod||f.culled||!f.k.lance)continue;
    const side=sides[p.side]?.style, pack=packs[side];if(!pack||counters[side]>=pack.max)continue;
    const reviewed=pack.atlas.gripReviewed;let ready=f.lanceReady||0;
    if(reviewed){const combat=p.order==='attack'||f.pose==='strike',wish=combat?Math.max(ready,1):ready,previous=swings.get(f)||0;
     const blended=f.pose==='strike'?1:T.MathUtils.lerp(previous,wish,.19);swings.set(f,blended);ready=blended;
    }
    const keys=pack.atlas.lanceKeys,age=simTime-(p.visualLanceStrikeAt??-10);let sample=null,pitch=null;
    if(keys&&dist<38&&age>=0&&age<keys.at(-1)[0]&&f.pose==='strike'){
     let a=0;while(a+1<keys.length-1&&age>=keys[a+1][0])a++;
     const u=(age-keys[a][0])/(keys[a+1][0]-keys[a][0]);sample=[a,u];pitch=T.MathUtils.lerp(keys[a][1],keys[a+1][1],u);
    }
    const running=!!(f.walk&&f.mountRun&&!sample);if(running)runningCount++;
    transitioned.add(f);const unitScale=f.scale*f.size||1,hand=pack.set(counters[side]++,{x:p.x,y:p.y,z:p.z,yaw:p.rot,walk:f.walk,phase:f.phase*1.90/(Math.PI*2*(running?GALLOP_STRIDE:1.44)),ready,running,scale:unitScale,rank:f.name.endsWith('++')?5:f.name.endsWith('+')?3:1,lanceSample:sample});
    // Presentation only. The same actor, target and simulation strike still run beneath the preview.
    if(reviewed){const readyVisual=f.walk?(running?.72:0):ready*ready*(3-2*ready);const orient=pitch??T.MathUtils.lerp(LANCE_CARRY,LANCE_FORWARD,readyVisual);
     tiltQ.setFromEuler(tilt.set(orient,p.rot+.045,0,'YXZ'));pose.compose(hand,tiltQ,propScale.setScalar(unitScale*.97));
    }else{f.k.lance.getMatrixAt(f.slot,pose);pose.setPosition(hand);}
    f.k.lance.setMatrixAt(f.slot,pose);f.k.lance.instanceMatrix.needsUpdate=true;
    for(const k of f.k.parts){if(k==='lance')continue; f.k[k].setMatrixAt(f.slot,empty);}
   }
  }
  // Skip the old mesh draw entirely if no visible legacy instance still needs it.
  // Matrix slots still get cleared for mixed groups and restored by crowd.update.
  if(transitioned.size){
   const replaced=new Set(Array.from(transitioned,f=>f.k));
   for(const f of figures)if(replaced.has(f.k)&&f.visible&&!f.lod&&!f.culled&&!transitioned.has(f))remaining.add(f.k);
   for(const k of replaced)if(!remaining.has(k))for(const part of k.parts)if(part!=='lance')k[part].count=0;
  }
  lastRunning=runningCount;
  for(const pack of Object.values(packs)){pack.mesh.castShadow=dist<36&&counters.ay+counters.cr<=16;pack.finish();}
 }
 return {status:'ready',sync,running:()=>lastRunning,information(){return Object.fromEntries(Object.entries(packs).map(([side,p])=>[side,{count:p.mesh.count,triangles:p.atlas.tri,vertices:p.atlas.size,atlasBytes:p.atlas.bytes}]));}};
}
