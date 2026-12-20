// Private campaign balance trial. Time is simulation time, and launch still needs actual troops.
const OPEN = [
    { floor: 4, scale: 0.36, ceiling: 10, commit: 0.45 },
    { floor: 5, scale: 0.45, ceiling: 14, commit: 0.50 },
    { floor: 6, scale: 0.54, ceiling: 18, commit: 0.55 }
];
export function campaignWaveDue(sent, fastFirst = false) { return !sent && fastFirst ? 60 : 600; }

export function campaignWaveSize(sent, defenders, attackers, committed, fieldCap, size) {
    sent = Math.max(0, Math.floor(sent || 0));
    const steps = Math.max(0, sent - 2);
    const stage = OPEN[sent] || {
        floor: Math.min(28, 6 + 2 * steps), scale: Math.min(1.5, 0.54 + 0.10 * steps),
        ceiling: 18 + 6 * steps, commit: Math.min(0.9, 0.55 + 0.035 * steps)
    };
    const fresh = Math.max(0, attackers - committed), available = Math.max(0, fresh - 3);
    const most = Math.min(fieldCap - 10, 140);
    const desired = Math.round(Math.max(stage.floor, defenders * size * stage.scale));
    const modeCeiling = Math.round(stage.ceiling * (size < 0.6 ? 0.80 : size > 0.85 ? 1.20 : 1));
    const ready = Math.max(0, Math.min(desired, modeCeiling, Math.round(available * stage.commit), most - committed));
    return attackers >= 6 ? ready : 0;
}
