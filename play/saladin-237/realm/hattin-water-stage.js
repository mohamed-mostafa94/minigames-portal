// A playable reconstruction of pressure around access to water, not an exact historical route.
export const WATER_FEATURE=Object.freeze({radius:12, required:6, hold:7, window:85});
export function makeWaterStage(points){
  return {stage:'approach',elapsed:0,control:points.map(([x,z])=>({x,z,own:0,foe:0,held:0})),taken:-1};
}
export function stepWaterStage(state,dt,groups){
  if(state.stage!=='approach')return false;
  state.elapsed+=dt;
  const {radius,required,hold,window}=WATER_FEATURE;
  for(const [i,a] of state.control.entries()){
    a.own=0;a.foe=0;
    for(const p of groups){
      if(Math.hypot(p.x-a.x,p.z-a.z)>radius)continue;
      if(p.side===0)a.own++;else if(p.side===1)a.foe++;
    }
    a.held=a.own>=required&&a.own>a.foe ? Math.min(hold,a.held+dt) : Math.max(0,a.held-dt*1.5);
    if(a.held>=hold){state.taken=i;state.stage='cut';return true;}
  }
  if(state.elapsed>=window){state.stage='contested';return true;}
  return false;
}
