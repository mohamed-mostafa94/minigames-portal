import {storyFoot,storyEngines} from './story-formation.js';
// Scenario-only roster and stage defenses. Not used by ordinary campaign or Quick Battle.
export const HATTIN_PROFILES=Object.freeze({compact:[72,10],mobile:[104,12],wide:[136,12],stress:[164,14]});
export const hattinAi=['spear','archer','sword','cav','slinger','assassin','archer','ram','naft','springald','ladder','siegetower','ballista','mangonel'];
export function storyGrade(q,phone){
    const p=location.hostname==='127.0.0.1'&&q.has('qa')?q.get('storyload'):'';
    return Object.hasOwn(HATTIN_PROFILES,p)?p:(phone?'mobile':'stress');
}
export function storyCounts(S,TROOPS,side){
    return S.people.reduce((n,p)=>{if(p.side===side&&!p.dead&&p.role==='soldier')n[TROOPS[p.troop].siege?1:0]++;return n;},[0,0]);
}
export function buildStoryFort({W,S,side,addBuilding,placeProblem}){
    const face=side===0?1:-1,[rx,rz]=S.sides[side].rally,[ci,cj]=W.cellOf(rx+face*27,rz);
    const make=(k,i,j)=>{
        if(placeProblem(side,k,i,j))return null;
        const b=addBuilding(side,k,i,j,true);b.storyDefense=true;
        b.maxHp=b.hp=k==='gate'?1100:k==='tower'?900:600;return b;
    };
    for(let dz=-8;dz<=8;dz++)if(dz!==-1&&dz!==0)make('wall',ci,cj+dz);
    const gate=make('gate',ci-1,cj-1);
    if(gate){gate.chainGateAxis='z';gate.mesh.rotation.y=Math.PI/2;gate.gateMode='auto';}
    make('tower',ci-1,cj-10);make('tower',ci-1,cj+9);
}
export function deployStory({W,S,side,q,TROOPS,addSoldier,addMachine,markMangonelHero}){
    const Q=S.qb,face=side===0?1:-1,[rx,rz]=S.sides[side].rally;
    const opts=Q.storyCap,probe=location.hostname==='127.0.0.1'&&q.has('qa')&&q.has('fillstory');
    const foot=probe?opts[0]-1:Math.min(Q.storyLargerTrial?(side===0?101:93):(side===0?86:79),opts[0]-1);
    const siege=probe?opts[1]:Math.min(side===0?9:8,opts[1]);
    const occupied=new Set();
    const spot=(x,z)=>{
        const [i,j]=W.cellOf(x,z);
        for(let r=0;r<=6;r++)for(let dz=-r;dz<=r;dz++)for(let dx=-r;dx<=r;dx++){
            if(r&&Math.max(Math.abs(dx),Math.abs(dz))!==r||!W.inGrid(i+dx,j+dz))continue;
            const k=W.idx(i+dx,j+dz),p=W.cellCenter(i+dx,j+dz);
            if(occupied.has(k)||W.occ[k]>=0||W.flags[k]&(W.F_WATER|W.F_EDGE|W.F_TREE)||W.isWater(...p))continue;
            occupied.add(k);return p;
        }
        throw Error('Hattin staging ground too small');
    };
    function spawn(t,x,z){
        const [px,pz]=spot(x,z),p=addSoldier(side,t,px,pz);p.rot=face*Math.PI/2;p.held=true;
        if(TROOPS[t].siege)addMachine(p);
        return p;
    }
    const commander=spawn('lord',rx+face*20,rz);commander.fig.size=1.12;commander.fig.pose='guard';commander.storyCommander=true;
    if(side===0){commander.fig.tint=1;Q.saladin=commander;}
    for(let n=0;n<foot;n++){
        const r=Math.floor(n/13),i=n%13;spawn(storyFoot[n%storyFoot.length],rx+face*(19-r*2.35),rz+(i-6)*2.65);
    }
    for(let n=0;n<siege;n++){
        const i=n%8,r=Math.floor(n/8);const p=spawn(storyEngines[n%storyEngines.length],rx+face*(8-r*3.85),rz+(i-3.5)*4.45);if(side===0&&n===0){Q.mangonelHero=p;markMangonelHero?.(p);}
    }
    Q.raised[side]=foot+siege;
}
