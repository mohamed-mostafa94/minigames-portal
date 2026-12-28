// A small, unfinished ornamental fort. The actual breach remains the normal game wall.
export function fordStonework(THREE, ground, dry, center){
 const [x,z]=center,parts=[[],[],[],[]];
 const add=(c,a,b,w,d,h,y=0)=>parts[c].push([a,ground(a,b)+h/2+y,b,w,h,d]);
 for(const sign of [-1,1]){
  const wings=[];
  for(const [back,side] of [[1,6],[3,6],[-1,7],[5,8]]){
   for(let n=0;n<4;n++){
    const a=x+sign*(side+2.15*n),b=z+back+.23*n;
    if(!dry(a,b,1.1))break;
    wings.push([a,b]);
   }
   if(wings.length>=2)break;
   wings.length=0;
  }
  for(const [i,[a,b]] of wings.entries()){
   const h=i===wings.length-1?3.25:1.48+i*.35;
   add(0,a,b,2.1,1.85,h);
   add(1,a,b,1.96,1.71,.28,h);
   if(i===wings.length-1){
    for(const t of [-.69,.69]){add(2,a+t,b+1.02,.15,.16,h+1.1);add(2,a+t,b-1.02,.15,.16,h+1.1);}
    add(2,a,b+.94,1.85,.25,.13,h-.42);add(2,a,b-.94,1.85,.25,.13,h-.42);
    add(3,a,b,1.82,2.04,.10,h-.32);
   }else if(i%2===0){add(1,a+.45,b+1.28,.55,.48,.34);add(0,a-.49,b-1.30,.56,.60,.31);}
  }
 }
 const root=new THREE.Group(),colors=[0x9c8968,0xb5a17e,0x684628,0x93704a];
 for(const [i,list] of parts.entries()){
  if(!list.length)continue;
  const mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({color:colors[i],roughness:.98}),list.length);
  const matrix=new THREE.Matrix4();
  for(const [j,[a,y,b,w,h,d]] of list.entries()){matrix.makeScale(w,h,d);matrix.setPosition(a,y,b);mesh.setMatrixAt(j,matrix);}
  mesh.receiveShadow=true;mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();root.add(mesh);
 }
 return root.children.length?root:null;
}
