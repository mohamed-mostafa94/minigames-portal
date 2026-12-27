// The live duel (25 Dec 2026): two players who search at the same time are paired by the saladin-live server.
// Each one attacks the other's castle snapshot at the same moment; every few seconds the game sends how much of
// the rival castle it has broken and hears how much of its own castle the rival has broken. The first keep that
// falls wins; when both armies are spent (or after ~9 minutes) the bigger damage wins.
export const LIVE_ORIGIN = 'https://saladin-live.mmaa20020000.workers.dev';
const HEX64 = /^[0-9a-f]{64}$/;

export function makeLiveDuel({ fetcher = fetch, origin = LIVE_ORIGIN } = {}) {
  async function call(path, body, { bearer = null, signal = null, timeout = 9000 } = {}) {
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), timeout);
    const stop = () => ctl.abort(); if (signal?.aborted) stop(); else signal?.addEventListener('abort', stop, { once: true });
    try {
      const r = await fetcher(origin + path, { method: 'POST', credentials: 'omit', redirect: 'error', cache: 'no-store', referrerPolicy: 'no-referrer', signal: ctl.signal,
        headers: { 'Content-Type': 'application/json', ...(bearer ? { Authorization: 'Bearer ' + bearer } : {}) }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => null);
      if (!r.ok || !j) { const e = Error(j?.error || ('HTTP ' + r.status)); e.status = r.status; throw e; }
      return j;
    } finally { clearTimeout(timer); signal?.removeEventListener('abort', stop); }
  }
  const okMatch = j => j && j.status === 'matched' && typeof j.match === 'string' && (j.side === 'a' || j.side === 'b') && j.opponent && typeof j.opponent.data === 'string';
  return {
    // who: {id, secret} (device profile) or {bearer} (Google test session); castle: publicCastle(save)
    async join(who, castle, name, signal, room = null) {
      const body = { ...castle, name };
      if (room) body.room = room;   // 'new' opens a room, a 6-letter code joins a friend's room (Test 221)
      let bearer = null;
      if (who?.bearer) { bearer = who.bearer; body.lane = 'google'; } else { body.id = who?.id; body.secret = who?.secret; }
      const j = await call('/live/join', body, { bearer, signal });
      if (!HEX64.test(j.ticket || '')) throw Error('No ticket');
      return { ticket: j.ticket, matched: okMatch(j) ? j : null, room: typeof j.room === 'string' ? j.room : null };
    },
    async poll(ticket, signal) { const j = await call('/live/poll', { ticket }, { signal }); return okMatch(j) ? j : null; },
    async leave(ticket) { try { const j = await call('/live/leave', { ticket }, { timeout: 5000 }); return okMatch(j) ? j : null; } catch { return null; } },
    state: (ticket, match, st) => call('/live/state', { ticket, match, prog: st.prog, keep: !!st.keep, men: st.men | 0, out: !!st.out }, { timeout: 7000 })
  };
}

// a search that runs beside the old one: join, then poll every 1.5 s until paired, the deadline, or a cancel.
// Resolves with the match (and the ticket) or null. Never throws: when the live server cannot be reached, the
// game simply carries on with the published castles and the stand-ins.
export function liveSearch(duel, { who, castle, name, signal, until, room = null, onRoom = null, onError = null }) {
  return (async () => {
    let ticket = null;
    try {
      const j = await duel.join(who, castle, name, signal, room);
      ticket = j.ticket;
      if (j.room && onRoom) onRoom(j.room);
      if (j.matched) return { ticket, ...j.matched };
      while (!signal?.aborted && Date.now() < until()) {
        await new Promise(r => setTimeout(r, 1500));
        if (signal?.aborted) break;
        const m = await duel.poll(ticket, signal).catch(() => null);
        if (m) return { ticket, ...m };
      }
    } catch (e) { /* offline or refused: no live duel this time */ if (onError) onError(e); }
    if (ticket) { const m = await duel.leave(ticket); if (m && !signal?.aborted) return { ticket, ...m }; }
    return null;
  })();
}
