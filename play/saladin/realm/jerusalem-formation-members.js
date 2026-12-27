import * as T from '../three.module.js?v=b11dec-a';

// Visual members follow real command groups. They have no pathfinding, hitboxes, HP, orders or counters.
export function formationMembers(scene,world){
 const geometry=new T.BufferGeometry(), positions=[],colors=[];
 const tri=(a,b,c,col)=>{for(const v of [a,b,c]){positions.push(...v);colors.push(...col);}};
 function shape(x,y,z,r,h,col){
  const top=[x,y+h/2,z],bottom=[x,y-h/2,z], ring=[[x-r,y,z],[x,y,z+r],[x+r,y,z],[x,y,z-r]];
  for(let i=0;i<4;i++){tri(top,ring[i],ring[(i+1)%4],col);tri(bottom,ring[(i+1)%4],ring[i],col);}
 }
 shape(0,.95,0,.29,.82,[.81,.81,.74]);shape(0,1.53,0,.19,.38,[1,1,.95]);
 shape(-.125,.36,0,.093,.8,[.37,.33,.26]);shape(.125,.36,0,.093,.8,[.37,.33,.26]);
 shape(.32,.92,.12,.215,.54,[.66,.66,.59]);shape(-.31,1.25,.13,.072,1.76,[.85,.77,.52]);
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geometry.computeVertexNormals();
 const mats=[new T.MeshLambertMaterial({color:0xa4b37c,vertexColors:true}),new T.MeshLambertMaterial({color:0xd9c9ac,vertexColors:true})];
 const meshes=mats.map(mat=>{const a=new T.InstancedMesh(geometry,mat,760);a.count=0;a.frustumCulled=false;a.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(a);return a;});
 const obj=new T.Object3D();let clock=0,elapsed=0,shown=0;
 function tick(dt,armies){
  elapsed+=dt;if(elapsed<.054&&shown)return;clock+=elapsed;elapsed=0;shown=0;
  for(let side=0;side<2;side++){
   const mesh=meshes[side];let n=0;
   for(const p of armies[side]){
    if(p.dead||p.down||p.boarded)continue;
    const rot=p.rot||0,c=Math.cos(rot),s=Math.sin(rot),walk=p.fig?.walk||0;
    const cap=p.troop==='cav'||p.machine?1:2+(p.id%3!==0?1:0);
    for(let k=0;k<cap&&n<760;k++){
     const dx=(k===0?-1:1)*(k===2?.78:.92),dz=k===2?-1.6:k===1?-.55:-1.07;
     const stride=walk*Math.sin(clock*8+p.id*1.72+k*2.23)*.14;
     const x=p.x+dx*c+(dz+stride)*s,z=p.z+(dz+stride)*c-dx*s;
     if(world.isWater(x,z))continue;
     obj.position.set(x,world.groundHeight(x,z)+Math.abs(stride)*.39,z);
     obj.rotation.set(0,rot,stride*.65);obj.scale.setScalar(.90+(p.id+k)%6*.025);obj.updateMatrix();mesh.setMatrixAt(n++,obj.matrix);
    }
   }
   mesh.count=n;mesh.instanceMatrix.needsUpdate=true;shown+=n;
  }
 }
 return {tick,get shown(){return shown;},dispose(){for(const mesh of meshes){scene.remove(mesh);mesh.dispose();}for(const mat of mats)mat.dispose();geometry.dispose();}};
}
