// Private reserve battle. Queued entries have no scene object or simulation entity.
export function makeReserve(cap) {
    if (![100, 110, 150, 160].includes(cap)) throw new Error('Unsupported field limit');
    return { cap, queues: [[], []], deployed: [0, 0], phase: 'forming', deployIn: 0, regroupIn: 0 };
}
export function enlist(state, side, type) {
    state.queues[side].push(type);
}
export function deployNext(state, side, active, spawn, eligible=()=>true) {
    const q = state.queues[side];
    if (!q.length || active >= state.cap) return false;
    // A blocked siege slot must not starve soldiers waiting later in the same queue.
    const i=q.findIndex(eligible);
    if (i<0 || !spawn(q[i])) return false;
    q.splice(i,1); state.deployed[side]++;
    return true;
}
export function elimination(state, active) {
    const out = active.map((n, i) => n === 0 && state.queues[i].length === 0);
    return out.every(Boolean) ? 'draw' : out[0] ? 'loss' : out[1] ? 'win' : null;
}
