// /api/sig — the store behind the game page signals (stars, like, dislike).
//
// One table, one row per vote: game, visitor, kind, value, timestamp. The primary key is
// (game, visitor, kind), so a visitor has at most one star and one reaction per game and every write is
// an atomic upsert. A like is value 1, a dislike is -1, a star is 1..5, and value 0 removes that vote.
//
// GET  /api/sig?g=<slug>   aggregate counts, cached at the edge for 60s (no per-visitor data in it)
// POST /api/sig            {g, kind, value}; sets the visitor cookie if absent; never cached
//
// Cost shape: reads are one D1 query per game per edge-minute; writes are one statement per vote.
// The rate limit is per isolate and in memory, which stops scripted stuffing but is not a global quota.

const SLUG = /^[a-z0-9][a-z0-9-]{0,79}$/;
const RL_MAX = 8;                 // writes
const RL_WIN = 10 * 60 * 1000;    // per 10 minutes, per IP, per isolate
const hits = new Map();

function json(obj, status, headers) {
  return new Response(JSON.stringify(obj), {
    status: status || 200,
    headers: Object.assign({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }, headers || {})
  });
}

function visitorOf(request) {
  const c = request.headers.get('cookie') || '';
  const m = c.match(/(?:^|;\s*)bgv=([0-9a-f-]{36})/);
  return m ? m[1] : null;
}

async function counts(env, g) {
  const r = await env.DB.prepare(
    'SELECT kind, value, COUNT(*) AS n FROM vote WHERE game = ?1 GROUP BY kind, value'
  ).bind(g).all();
  const out = { stars: { avg: 0, count: 0, dist: [0, 0, 0, 0, 0] }, react: { like: 0, dislike: 0 } };
  let sum = 0, n = 0;
  for (const row of (r.results || [])) {
    const v = Number(row.value) || 0, c = Number(row.n) || 0;
    if (row.kind === 'star') {
      if (v >= 1 && v <= 5) { out.stars.dist[v - 1] += c; sum += v * c; n += c; }
    } else if (row.kind === 'react') {
      if (v > 0) out.react.like += c; else if (v < 0) out.react.dislike += c;
    }
  }
  out.stars.count = n;
  out.stars.avg = n ? Math.round((sum / n) * 100) / 100 : 0;
  return out;
}

export const onRequestGet = async ({ request, env }) => {
  const url = new URL(request.url);
  const g = url.searchParams.get('g') || '';
  if (!SLUG.test(g)) return json({ error: 'bad game' }, 400);
  if (!env.DB) return json({ error: 'no store' }, 503);
  const cache = caches.default;
  const key = new Request(url.origin + '/api/sig?g=' + encodeURIComponent(g), { method: 'GET' });
  const hit = await cache.match(key);
  if (hit) return hit;
  const body = Object.assign({ g }, await counts(env, g));
  const res = new Response(JSON.stringify(body), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=60, s-maxage=60' }
  });
  await cache.put(key, res.clone());
  return res;
};

export const onRequestPost = async ({ request, env }) => {
  if (!env.DB) return json({ error: 'no store' }, 503);
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  const now = Date.now();
  const rec = hits.get(ip);
  if (rec && now - rec.t < RL_WIN) {
    if (rec.n >= RL_MAX) return json({ error: 'slow down' }, 429);
    rec.n++;
  } else {
    if (hits.size > 5000) hits.clear();
    hits.set(ip, { n: 1, t: now });
  }
  let body;
  try { body = await request.json(); } catch (e) { return json({ error: 'bad body' }, 400); }
  const g = String(body.g || '');
  const kind = String(body.kind || '');
  const value = Number(body.value);
  if (!SLUG.test(g)) return json({ error: 'bad game' }, 400);
  if (kind !== 'star' && kind !== 'react') return json({ error: 'bad kind' }, 400);
  if (kind === 'star' && !(value === 0 || (value >= 1 && value <= 5))) return json({ error: 'bad value' }, 400);
  if (kind === 'react' && !(value === 0 || value === 1 || value === -1)) return json({ error: 'bad value' }, 400);

  let visitor = visitorOf(request);
  let setCookie = null;
  if (!visitor) {
    visitor = crypto.randomUUID();
    setCookie = 'bgv=' + visitor + '; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax';
  }
  if (value === 0) {
    await env.DB.prepare('DELETE FROM vote WHERE game = ?1 AND visitor = ?2 AND kind = ?3')
      .bind(g, visitor, kind).run();
  } else {
    await env.DB.prepare(
      'INSERT INTO vote (game, visitor, kind, value, ts) VALUES (?1, ?2, ?3, ?4, ?5) ' +
      'ON CONFLICT(game, visitor, kind) DO UPDATE SET value = excluded.value, ts = excluded.ts'
    ).bind(g, visitor, kind, value, now).run();
  }
  const out = Object.assign({ g }, await counts(env, g));
  const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' };
  if (setCookie) headers['set-cookie'] = setCookie;
  return new Response(JSON.stringify(out), { headers });
};
