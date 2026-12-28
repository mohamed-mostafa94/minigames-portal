export const alexandriaProfile=safe=>safe?{own:34,foes:20,deck:10}:{own:40,foes:24,deck:12};
export function alexandriaCamera(k,arrival,land,portrait){
 const ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
 // The harbor shot is settled before the last groups reach their dry posts.
 // Nothing in this camera depends on actors, banking ships or their animation.
 const [x,z,d,p,y]=land,blend=ease((k-.735)/.153),lead=(1-arrival)*(39+2.2);
 const sailDistance=(47+3*arrival)*(portrait?1.48:1);
 return [x-20-lead+(20+lead)*blend,z-1.8+1.8*blend,sailDistance+(d-sailDistance)*blend,.60+(p-.60)*blend,-.68+(y+.68)*blend];
}
// Alexandria preview for the historical story game. This scene does not create combat units,
// change orders, write campaign progress or pick a narration track.
export function createEgyptHarborIntro({THREE,W,scene,crowd,shipModel,cam,port=[-125,10],harborDecor=[],deckCount=12}) {
  const ease=x=>{const t=Math.max(0,Math.min(1,x));return t*t*(3-2*t);};
  const crews=[],ships=[],deck=new THREE.Vector3(),local=new THREE.Vector3();
  const size=1.58,oldCam={tx:cam.tx,tz:cam.tz,dist:cam.dist,pitch:cam.pitch,yaw:cam.yaw,ty:cam.ty};
  let gone=false,transferred=false,endCam=[port[0],port[1]+1,61,.65,.15];
  const crossTraffic=harborDecor.filter(o=>o.position.x<port[0]&&Math.abs(o.position.z-port[1])<26).map(o=>[o,o.visible]);
  for(const [o] of crossTraffic)o.visible=false;
  const restoreTraffic=()=>{for(const [o,visible] of crossTraffic)o.visible=visible;};
  for(const [index,dz] of [-5,9].entries()){
    const z=port[1]+dz,shore=W.seaX(z),ship=shipModel(index?'#4f6c74':'#a96a30');
    ship.scale.setScalar(size);ship.rotation.y=Math.PI/2;scene.add(ship);
    const ramp=new THREE.Mesh(new THREE.BoxGeometry(1,0.10,0.9),new THREE.MeshStandardMaterial({color:'#a57b4b',roughness:.9}));
    ramp.castShadow=true;scene.add(ramp);
    let edge=shore+3.6;while(edge<shore+12&&W.isWater(edge,z))edge+=.5;
    ships.push({ship,z,shore,ramp,edge:edge+.45});
    for(let i=0;i<deckCount;i++){
      const row=Math.floor(i/2),along=-3.35+row*(6.65/(deckCount/2-1));
      const left=i%2===0,side=left?.92:-.77,above=along<-2.65?1.49:.76+.24*Math.pow(Math.abs(along/4.8),2.4);
      const type=deckCount===10?(i<4?(index?'archer':'spear'):i<7?(index?'spear':'archer'):'sword'):(i<5?(index?'archer':'spear'):i<9?(index?'spear':'archer'):'sword'),actor=crowd.add('ay-'+type,shore-18,W.WATER_Y,z);
      actor.scale=1.13;actor.rot=Math.PI*.5;actor.pose='guard';
      crews.push({index,i,type,actor,along,side,above});
    }
  }
  // Bind the look-alike deck extras to actual friendly units at their unchanged, prevalidated
  // scenario posts. Render handoff only: no actor is added to gameplay or selected for the player.
  function bindRoster(own,defenseCam){
    if(defenseCam)endCam=defenseCam;
    const candidates=own.filter(p=>p?.fig&&!p.dead&&p.side===0&&Number.isFinite(p.x)&&Number.isFinite(p.z));
    for(const c of crews){
      const from=ships[c.index],tx=from.shore+8+c.i%4, tz=from.z;
      const match=candidates.filter(p=>p.troop===c.type).sort((a,b)=>Math.hypot(a.x-tx,a.z-tz)-Math.hypot(b.x-tx,b.z-tz))[0];
      if(!match)continue;
      candidates.splice(candidates.indexOf(match),1);c.playable=match;c.wasVisible=match.fig.visible;match.fig.visible=false;
    }
    return crews.filter(c=>c.playable).length;
  }
  function takeProps(){
    if(gone||transferred)return null;
    transferred=true;return {props:ships.flatMap(({ship,ramp})=>[ship,ramp]),onExit:restoreTraffic};
  }
  function tick(progress){
    if(gone)return;
    const k=Math.max(0,Math.min(1,progress)),arrival=ease((k-.12)/.77),berth=ease((k-.72)/.18);
    for(const [i,v] of ships.entries()){
      const x=v.shore-8.7-(1-arrival)*(39+i*4),t=k*90;
      v.ship.position.set(x,W.WATER_Y-.34+Math.sin(t*.8+i)*.10*(1-berth),v.z);
      v.ship.rotation.z=.025*Math.sin(t*.7+i)*(1-berth);v.ship.rotation.x=.019*Math.sin(t*.5+i)*(1-berth);
      v.ship.userData.setSail(.64-.52*berth);v.ship.userData.row(t,berth<.79);
      v.ship.userData.wake?.(.033,berth<.8,t);
      v.ship.updateMatrixWorld(true);
      local.set(0,.82,4.32);v.ship.localToWorld(local);
      const edge=v.edge,y=W.groundHeight(edge,v.z)+.10;
      const dx=edge-local.x,dy=y-local.y;
      v.ramp.position.set((edge+local.x)/2,(y+local.y)/2,v.z);
      v.ramp.rotation.z=Math.atan2(dy,dx);v.ramp.scale.x=Math.hypot(dx,dy);v.ramp.visible=k>=.84;
    }
    for(const {index,i,actor,along,side,above,playable,wasVisible} of crews){
      const v=ships[index];deck.set(side,above,along);v.ship.localToWorld(deck);
      // Most of the narration is on deck. During its final beat, the leading crew steps onto dry land.
      const depart=ease((k-.840-i*.00155-index*.002)/.083),z=v.z+(i%2-.5)*1.25;
      const edge=v.edge,landX=edge+4+(i%4)*1.1,walkX=deck.x+(landX-deck.x)*depart;
      const settle=playable?ease((k-.917-i*.00085-index*.0015)/.037):0;
      const oldX=walkX,oldZ=deck.z+(z-deck.z)*depart;
      actor.x=oldX+((playable?.x??oldX)-oldX)*settle;actor.z=oldZ+((playable?.z??oldZ)-oldZ)*settle;
      const ground=W.groundHeight(actor.x,actor.z);
      actor.y=depart===0?deck.y:depart===1?ground:Math.max(deck.y+(W.groundHeight(landX,z)-deck.y)*depart,ground);
      const moving=depart>0&&depart<1||settle>0&&settle<1;
      actor.walk=moving?.95:0;actor.phase=i*.67+k*162;actor.pose=moving?'stand':'guard';
      if(playable){actor.rot=Math.PI*.5+(playable.rot-Math.PI*.5)*settle;actor.scale=1.13-.13*settle;actor.visible=settle<1;playable.fig.visible=settle===1&&wasVisible!==false;}
      else actor.visible=k<.99;
    }
    const [tx,tz,dist,pitch,yaw]=alexandriaCamera(k,arrival,endCam,innerWidth<innerHeight);
    // placeCamera owns height smoothing over shoreline cells; resetting ty here made it snap every frame.
    Object.assign(cam,{tx,tz,dist,pitch,yaw,vx:0,vz:0,goal:null});
  }
  function destroy({restoreCamera=true,transferShips=false}={}){
    if(gone)return null;const out=transferShips?takeProps():null;gone=true;
    for(const v of crews){if(v.playable)v.playable.fig.visible=v.wasVisible!==false;crowd.remove(v.actor);}
    if(!transferred)for(const {ship,ramp} of ships)for(const o of [ship,ramp]){
      scene.remove(o);const mats=new Set();o.traverse(n=>{n.geometry?.dispose();if(n.material)for(const m of [].concat(n.material))mats.add(m);});for(const m of mats)m.dispose();
    }
    if(restoreCamera)Object.assign(cam,oldCam,{goal:null});
    if(!transferred)restoreTraffic();return out;
  }
  tick(0);
  return {tick,destroy,takeProps,bindRoster,ships,crews};
}
