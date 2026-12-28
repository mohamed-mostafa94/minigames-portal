// Syria prologue art and movement. These are film actors, never live soldiers or save data.
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const mix=(a,b,t)=>a+(b-a)*t;
export function makeSyriaFort({W,scene,makeBuilding,mergeStatic},mark){
 const dry=(x,z)=>{const [i,j]=W.cellOf(x,z);return W.inGrid(i,j)&&!(W.flags[W.idx(i,j)]&(W.F_WATER|W.F_EDGE|W.F_FORD))&&!W.isWater(x,z);};
 // Prefer a dry, gently graded foreground with a clear gate line.
 let best=null;
 for(const dx of [0,-8,8,-16,16,-24,24])for(const dz of [0,7,-7,14,-14,21]){
  const x=mark.x+dx,z=mark.z+dz,h=W.groundHeight(x,z);let score=(Math.abs(dx)+Math.abs(dz))*.14,ok=true;
  for(let d=-9;d<=47&&ok;d+=2)for(const a of d<10?[-12,-7,0,7,12]:[-7,-4,0,4,7]){
   const ground=W.groundHeight(x+a,z+d);
   if(!dry(x+a,z+d)||ground<-1){ok=false;break;}
   if(d<11){if(Math.abs(ground-h)>3.1){ok=false;break;}score+=Math.abs(ground-h)*.1;}
   const [i,j]=W.cellOf(x+a,z+d);if(W.flags[W.idx(i,j)]&W.F_TREE)score+=.75;
  }
  if(ok&&(!best||score<best.score))best={x,z,h,d:22,score};
 }
 if(!best)return null;
 const {x,z,h}=best,parts=[];
 const piece=(kind,dx,dz,scale,rot=0,style='ay',at=null)=>{
   const o=makeBuilding(kind,style,true,4,true);o.name=`syria-fort-${kind}`;
   o.position.set(x+dx,at??W.groundHeight(x+dx,z+dz)-.18,z+dz);o.rotation.y=rot;o.scale.set(...scale);
   if(kind!=='gate')try{mergeStatic(o);}catch{}
   scene.add(o);parts.push(o);return o;
 };
 piece('keep',0,-3,[1.53,1.38,1.48],0,'ay',h-.2);
 for(const a of [-1,1]){
   piece('tower',a*10.6,7.5,[1.48,1.39,1.44],0,'ay');
   piece('tower',a*10.6,-8,[1.27,1.23,1.27],0,'ay');
   piece('wall',a*6.7,7.5,[2.65,1.16,1.25],0,'ay');
   piece('wall',a*10.6,0,[6.15,1.11,1.2],Math.PI*.5,'ay');
 }
 for(const a of [-1,1])piece('wall',a*5.08,-8,[3.9,1.11,1.2],0,'ay');
 const gate=piece('gate',0,7.5,[1.72,1.19,1.36],0,'ay');
 const setGate=k=>{
   if(gate.userData.port)gate.userData.port.position.y=k*3.55;
   if(gate.userData.doors)gate.userData.doors.position.x=k*1.28;
 };
 setGate(0);
 return {...best,gateZ:z+7.5,parts,setGate};
}
export function stageSyriaMarch({W,crowd,cam},fort,{larger=false,reduced=false}={}){
 const figures=[],{x,gateZ}=fort;let closed=false;
 const big=larger&&!reduced,columns=big?10:7;
 const types=['spear','archer','sword','spear','spear','archer','cav'];
 for(let i=0;i<(big?60:28);i++){
   const cavalry=i===0||i===(big?columns-1:25)||big&&i===columns*4;const f=crowd.add('ay-'+(cavalry?'cav':types[1+i%5]),x,0,gateZ+30);
   f.scale=cavalry?1.16:1.08;figures.push({f,i,foe:false});
 }
 for(let i=0;i<(big?24:12);i++){
   const f=crowd.add('cr-'+types[i%6],x,0,gateZ-4);f.scale=1.1;figures.push({f,i,foe:true});
 }
 const shots=[
   [0,x-2.5,gateZ+38,45,.54,.45], [.30,x-1.6,gateZ+27,49,.55,.39],
   [.65,x+.4,gateZ+12,52,.57,.32], [.84,x+.25,gateZ+7,51,.54,.31], [1,x,gateZ+6.0,47,.52,.27]
 ];
 function tick(k){
   if(closed)return;k=clamp(k);fort.setGate(smooth((k-.83)/.068));
   for(const {i,f,foe} of figures){
      const row=Math.floor(i/(foe?3:columns)),lane=i%(foe?3:columns)-(foe?1:(columns-1)*.5);
      let px,pz,go,rotation;
      if(foe){
        const lead=big?.855:.873,step=big?.010:.012,travel=big?.086:.092;
        const t=clamp((k-lead-row*step)/travel),s=smooth(t),fan=smooth((s-.44)/.56);
        px=x+lane*(.63+fan*2.4);pz=gateZ-4.1-row*.6+((12.1+row*.46)*s);
        go=k>lead+row*step&&t<1;rotation=0;
      }else{
        const u=clamp((k-.018-row*.008)/.77),s=smooth(u);
        px=x+lane*1.55+Math.sin(u*Math.PI)*1.8;pz=gateZ+mix(34,11.6,s)+row*1.75;
        go=u>0&&u<1;rotation=Math.PI+.07*Math.cos(Math.PI*u);
      }
      f.x=px;f.z=pz;f.y=W.groundHeight(px,pz);f.rot=rotation;f.pose=go?'stand':'guard';f.walk=go?.94:0;f.phase=k*(foe?590:275)+i*.71;f.visible=!foe||k>=(big?.855:.873)+row*(big?.010:.012);
   }
   let i=0;while(i<shots.length-2&&k>shots[i+1][0])i++;
   const a=shots[i],b=shots[i+1],t=smooth((k-a[0])/(b[0]-a[0])),s=a.map((v,j)=>mix(v,b[j],t));
   Object.assign(cam,{tx:s[1],tz:s[2],dist:s[3]+(big?5:0),pitch:s[4],yaw:s[5],goal:null,ty:undefined});
 }
 const destroy=()=>{if(closed)return;closed=true;for(const {f} of figures)crowd.remove(f);fort.setGate(0);};
 tick(0);return {tick,destroy,figures};
}
