// Jaffa only: a film reconstruction, never added to the combat roster.
export function coastalOpening({THREE,W,scene,crowd,shipModel,cam}){
 const ships=[],actors=[];const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
 const z0=16;let disposed=false;
 for(let j=0;j<2;j++){
  const z=z0+j*13,shore=W.seaX(z),ship=shipModel('#984e36');ship.scale.setScalar(1.2);ship.rotation.y=Math.PI*.5;scene.add(ship);
  const plank=new THREE.Mesh(new THREE.BoxGeometry(5.35,.13,1.23),new THREE.MeshStandardMaterial({color:'#a67d4a',roughness:.92}));scene.add(plank);
  ships.push({ship,plank,z,shore});
  for(let i=0;i<9;i++){
   const f=crowd.add(i%3===0?'cr-sword':i%3===1?'cr-spear':'cr-archer',shore-4,W.WATER_Y,z);f.rot=Math.PI*.5;f.scale=1.22;
   actors.push({i,j,f});
  }
 }
 function tick(k){
  if(disposed)return;
  const approach=smooth(k/.15),wide=smooth((k-.54)/.46);
  for(const [j,b] of ships.entries()){
   const x=b.shore-8-(1-approach)*(8+j*3);b.ship.position.set(x,W.WATER_Y-.22,b.z);
   b.ship.userData.setSail(.65*(1-approach)+.04);b.plank.position.set(x+6.2,W.WATER_Y+.16,b.z);b.plank.rotation.z=-.29;b.plank.visible=k>=.11;
  }
  for(const {i,j,f} of actors){
   const b=ships[j],x=b.ship.position.x,lag=.118+i*.022+j*.019,u=Math.max(0,Math.min(1,(k-lag)/.34));
   const start=x-2.8+i*.67,end=b.shore+17,dx=Math.max(.2,end-start);
   f.x=start+dx*u;const deck=x+3.65,down=x+8.65,water=Math.max(W.groundHeight(f.x,b.z),W.WATER_Y-.53);
   f.z=b.z+(i%2-.5)*.73+smooth((u-.35)/.6)*(i%3-1)*2.9;
   f.y=f.x<deck?W.WATER_Y+.65:f.x<down?W.WATER_Y+.65-(f.x-deck)*.19:Math.max(water,W.groundHeight(f.x,f.z));
   f.walk=u>0&&u<1?(f.y<W.WATER_Y?.70:.95):0;f.phase=i*.6+k*158;f.pose=u===1?'guard':'stand';
  }
  const target=ships[0].shore,foot=smooth((k-.10)/.22);
  Object.assign(cam,{tx:target-7+9*foot+10*wide,tz:z0+2+3*foot,dist:32+10*(1-approach)+14*wide,pitch:.55+.07*foot+.12*wide,yaw:.20+.62*foot-.46*wide,goal:null,ty:undefined});
 }
 function destroy(){if(disposed)return;disposed=true;for(const {f} of actors)crowd.remove(f);for(const {ship,plank} of ships)for(const o of [ship,plank]){scene.remove(o);const mat=new Set();o.traverse(n=>{n.geometry?.dispose();if(n.material)for(const m of [].concat(n.material))mat.add(m);});for(const m of mat)m.dispose();}}
 tick(0);return {tick,destroy,actors,ships};
}
