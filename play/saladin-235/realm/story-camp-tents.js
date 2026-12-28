// Story scenery only, never a buildable structure or a new supply rule.
export function storyCampTents({THREE,W,scene},spots){
 const cloth=['#bd9d70','#d2b687','#a98c63'].map(color=>new THREE.MeshStandardMaterial({color,roughness:.96,side:THREE.DoubleSide}));
 const wood=new THREE.MeshStandardMaterial({color:'#624628',roughness:1});
 const dark=new THREE.MeshStandardMaterial({color:'#6d5235',roughness:1,side:THREE.DoubleSide});
 const center=spots.reduce((a,b)=>[a[0]+b[0]/spots.length,a[1]+b[1]/spots.length],[0,0]);
 const dist=p=>Math.hypot(p[0]-center[0],p[1]-center[1]);
 const main=spots.reduce((chosen,p)=>!chosen||dist(p)<dist(chosen)?p:chosen,null);
 const standard=new THREE.MeshStandardMaterial({color:'#397052',roughness:.95,side:THREE.DoubleSide});
 return spots.map(([x,z],i)=>{
  const g=new THREE.Group(),a=2.25,b=2.65,h=2.48,roof=new THREE.BufferGeometry();
  roof.setAttribute('position',new THREE.Float32BufferAttribute([-a,.23,-b,a,.23,-b,0,h,-b, -a,.23,-b,0,h,-b,0,h,b, -a,.23,-b,0,h,b,-a,.23,b, a,.23,-b,a,.23,b,0,h,b, a,.23,-b,0,h,b,0,h,-b],3));roof.computeVertexNormals();
  const fabric=new THREE.Mesh(roof,cloth[i%cloth.length]);fabric.castShadow=fabric.receiveShadow=true;g.add(fabric);
  const flap=new THREE.BufferGeometry();flap.setAttribute('position',new THREE.Float32BufferAttribute([-a,.23,b,0,h,b,-.43,.18,b, .49,.18,b,0,h,b,a,.23,b],3));flap.computeVertexNormals();
  const f=new THREE.Mesh(flap,cloth[(i+1)%cloth.length]);f.castShadow=true;g.add(f);
  const poles=new THREE.Mesh(new THREE.CylinderGeometry(.058,.08,h+.32,6),wood);poles.position.set(0,(h+.32)/2,b);poles.castShadow=true;g.add(poles);
  for(const q of [-1,1]){
    const crate=new THREE.Mesh(new THREE.BoxGeometry(.48,.50,.63),q<0?wood:dark);crate.position.set(q*(a+.38),.25,b-.35);g.add(crate);
  }
  const command=spots[i]===main;
  if(command){const staff=new THREE.Mesh(new THREE.CylinderGeometry(.052,.075,3.45,6),wood);staff.position.set(-1.25,1.73,b+.35);
     const clothFlag=new THREE.Mesh(new THREE.PlaneGeometry(.94,.51),standard);clothFlag.position.set(-.78,3.14,b+.35);g.add(staff,clothFlag);}
  g.name='story-period-tent';g.userData.commandTent=command;g.position.set(x,W.groundHeight(x,z)-.1,z);g.rotation.y=(i%3-1)*.17;g.scale.setScalar(command?1.31:.95+i%3*.055);
  scene.add(g);return g;
 });
}
