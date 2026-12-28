// Demand-limited equal field shares. A type lacking enough troops never holds empty spots.
export function fieldShares(cap, demand, order) {
    const result = Object.create(null);
    const active = order.filter(t => (demand[t] || 0) > 0);
    while (cap > 0 && active.length) {
        for (let i=0; i<active.length && cap>0;) {
            const t=active[i]; result[t]=(result[t]||0)+1; cap--;
            if(result[t]>=demand[t])active.splice(i,1);else i++;
        }
    }
    return result;
}
