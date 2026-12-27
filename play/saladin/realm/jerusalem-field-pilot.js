export const JERUSALEM_PILOT=Object.freeze({
    army:[176,144], waves:Object.freeze([{at:37,n:40},{at:83,n:48}]), minHold:26, limit:240,
    base:[-69,-122], goals:[[-84,-122],[-54,-122]], radius:10,
    corps:['lord','spear','archer','sword','cav','slinger','ram'],
});
export function selectedJerusalemUnits(m){return m.own.filter(p=>!p.dead&&!p.down&&m.command.ids.has(p.id));}
export function eligibleJerusalemUnit(p){return p&&!p.dead&&!p.down;}
