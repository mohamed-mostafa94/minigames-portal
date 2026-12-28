// Optional visual-only preview. The same stain mask follows the uniform through the two infantry render paths.
import {Matrix4} from '../three.module.js?v=b11dec-a';
const mask=`
varying vec3 stainBody;
varying float stainAmount;
float clothStain(vec3 p){
 vec2 f=vec2(p.x+.018,p.y-1.14);
 if(p.z<.012||abs(f.x)>.21||abs(f.y)>.30)return 0.;
 float ripple=.082*sin(f.x*145.+f.y*91.)+.049*cos(f.x*213.-f.y*74.);
 float center=1.-smoothstep(.72,1.03,length(f/vec2(.123,.178))+ripple);
 float side=1.-smoothstep(.66,1.02,length((f-vec2(.103,-.091))/vec2(.059,.091))+ripple*.7);
 float fleck=1.-smoothstep(.51,1.02,length((f-vec2(-.097,.172))/vec2(.019,.032)));
 return max(max(center,side*.77),fleck*.71);
}`;
function shaderPieces(shader,vertexDecl,vertexWork){
 shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>\nvarying vec3 stainBody; varying float stainAmount;\n${vertexDecl}`).replace('#include <project_vertex>',`${vertexWork}\n#include <project_vertex>`);
 shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>\n${mask}`).replace('#include <map_fragment>',`#include <map_fragment>
  if(stainAmount>.002){float stain=clothStain(stainBody)*stainAmount;vec3 tint=vec3(.26,.019,.012); diffuseColor.rgb=mix(diffuseColor.rgb,tint*(.57+.70*diffuseColor.rgb),stain*.91);}`);
}
export function addFieldStain(shader){shaderPieces(shader,'attribute float fallenStain;', 'stainBody=position; stainAmount=fallenStain;');}
export function attachNearStain(root){
 const level={value:0},bodyInverse={value:new Matrix4()},byOriginal=new Map();
 root.traverse(o=>{
  if(!o.isMesh||!o.material?.isMeshStandardMaterial)return;
  const original=o.material;if(!byOriginal.has(original)){
   const material=original.clone();material.onBeforeCompile=(s,renderer)=>{
    original.onBeforeCompile(s,renderer);s.uniforms.stainLevel=level;s.uniforms.stainToBody=bodyInverse;
    shaderPieces(s,'uniform float stainLevel; uniform mat4 stainToBody;', 'stainBody=(stainToBody*modelMatrix*vec4(transformed,1.)).xyz; stainAmount=stainLevel;');
   };material.customProgramCacheKey=()=>original.customProgramCacheKey()+'-fallen-stain-near';byOriginal.set(original,material);
  }o.material=byOriginal.get(original);
 });
 return value=>{level.value=value;if(value>0)bodyInverse.value.copy(root.matrixWorld).invert();};
}
export function stainStrength(p){
 if(!p.dead||!p.visualCombatDeath||p.gone)return 0;
 const t=p.deadT||0;
 return Math.min(1,t/.23)*Math.max(0,Math.min(1,(11.8-t)/1.25));
}
