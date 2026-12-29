/* Box Games service worker: makes the site installable. It keeps nothing, so a page is never served stale.
   It does one more thing, only for the files of the site's own games: on some lines one connection to the site crawls (10-40 KB a second) while the
   next one is fast. The site answers on several doors (ports) and each is a connection of its own. As long as the usual way is quick everything goes
   that way, untouched; when it crawls or stops, the files are taken through the other doors. Every byte handed on is checked to be of the same file.
   Pages, ads, analytics and other companies' games are never touched. */
const DOORS = ['', '8443', '2053', '2083', '2096', '2087'].map((p, i) => ({ i, p, act: new Set(), got: 0, v: 0, rest: 0, fails: 0 }));
const HOME = self.location, LIVE = HOME.hostname === 'boxgames.online' && HOME.protocol === 'https:' && !HOME.port;
const MINE = /^\/(?:from-box-games\/(?!scrap-kings\/)[^/]+\/build[^/]*|play|arena|shared)\/.+\.(?:js|mjs|wasm|pck|bin|data|br|gz|glb|gltf|json|jpe?g|png|webp|avif|mp3|ogg|wav|m4a|woff2?|ttf|css)$/i;
const RAW = /\.(?:pck|bin|data|jpe?g|png|webp|avif|mp3|ogg|wav|m4a|woff2)$/i; // these are never packed on the way, so their length is the real one
const CRAWL = 250e3, BLK = 16384, now = () => Date.now(), JOBS = new Set();
let slow = 0, timer = 0;

self.addEventListener('install', () => { self.skipWaiting(); });
self.addEventListener('activate', (e) => { e.waitUntil(self.clients.claim()); });
self.addEventListener('fetch', (e) => {
  const r = e.request; let u;
  if (!LIVE || r.method !== 'GET' || r.mode === 'navigate' || r.cache === 'only-if-cached' || r.destination === 'video' || r.destination === 'audio' || r.headers.has('range')) return;
  try { u = new URL(r.url); } catch (x) { return; }
  if (u.origin !== HOME.origin || !MINE.test(u.pathname) || typeof ReadableStream !== 'function') return;
  const j = job(r, u); e.respondWith(j.head); e.waitUntil(j.end);
});

function job(r, u) {
  const j = { r, u, t: now(), sent: 0, lead: null, srcs: new Set(), used: new Set(), tries: 0, begun: now(), len: 0, done: false, open: false };
  j.head = new Promise((ok, no) => { j.ok = ok; j.no = no; }); j.end = new Promise((ok) => { j.over = ok; });
  JOBS.add(j); if (!timer) timer = setInterval(tick, 500);
  start(j, pick(j)); return j;
}
function hash(s) { let h = 7; for (let i = 0; i < s.length; i++) h = Math.imul(h, 31) + s.charCodeAt(i) | 0; return h >>> 0; }
function pick(j) { // the usual way; when that crawls a file always gets the same door, so that the browser's own store finds it there the next time
  const t = now(), free = (d) => d.rest < t && !j.used.has(d.i); if (slow < t && !j.used.has(0)) return DOORS[0];
  const own = DOORS[hash(j.u.pathname) % DOORS.length], top = Math.max(...DOORS.map((d) => d.v)); least = Math.min(...DOORS.map((d) => free(d) ? d.act.size : 99)); if (free(own) && own.act.size <= least && !(own.v && own.v < top / 6)) return own;
  const L = DOORS.filter(free).sort((a, b) => (a.act.size + 1) / (a.v + top / 3 + 5e4) - (b.act.size + 1) / (b.v + top / 3 + 5e4)); return L[0] || DOORS[0];
}
async function start(j, d) {
  if (j.done) return; const c = new AbortController(), s = { d, c, n: 0, h: 2166136261, marks: [], t: now(), seen: now(), off: false }; j.srcs.add(s); j.used.add(d.i); j.tries++; j.begun = now(); d.act.add(s);
  try {
    let url = j.u.href; if (d.p) { const q = new URL(url); q.port = d.p; url = q.href; }
    const r = await fetch(url, Object.assign({ signal: c.signal, cache: j.r.cache === 'navigate' ? 'default' : j.r.cache }, d.p ? { mode: 'cors', credentials: 'omit' } : { mode: 'same-origin', credentials: 'same-origin' }));
    if (j.done || s.off) { c.abort(); return; } s.seen = now();
    const type = r.headers.get('content-type') || ''; if (!r.ok || /text\/html/.test(type)) { if ((!d.p || r.status === 404) && !j.open) { j.open = true; j.ok(r); close(j, s); return; } throw new Error('status ' + r.status); }
    const len = +r.headers.get('content-length') || 0; if (j.len && len && len !== j.len) throw new Error('another file'); if (len) j.len = len;
    if (!j.open) {
      j.open = true; const h = new Headers(); for (const k of ['content-type', 'cache-control', 'etag', 'last-modified', 'content-language']) { const x = r.headers.get(k); if (x) h.set(k, x); }
      const enc = r.headers.get('content-encoding') || (d.p && /^\/(?:shared|play|arena)\/index\.(?:wasm|pck)\.br$/.test(j.u.pathname) ? 'br' : ''); if (enc) h.set('content-encoding', enc); // some loaders look at it; the bytes handed on are unpacked, as always
      if (len && (RAW.test(j.u.pathname) || !d.p && !r.headers.get('content-encoding'))) h.set('content-length', len);
      j.ok(new Response(new ReadableStream({ start: (q) => { j.q = q; }, cancel: () => { close(j); } }), { status: 200, headers: h }));
    }
    const rd = r.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; if (!feed(j, s, value)) return; }
    if (!j.done && !s.off) { if (s.n !== j.sent) throw new Error('short'); try { j.q.close(); } catch (x) {} d.fails = 0; close(j, s); }
  } catch (x) { if (!s.off) drop(j, s, true); }
  finally { d.act.delete(s); }
}
function feed(j, s, b) {
  const at = s.n; let h = s.h; for (let i = 0, k = BLK - (at % BLK); i < b.length; i++) { h = Math.imul(h ^ b[i], 16777619); if (--k === 0) { s.marks.push(h); k = BLK; } } s.h = h; s.n += b.length; s.d.got += b.length; s.seen = now();
  if (j.done || s.off) { s.c.abort(); return false; } if (s.n <= j.sent) return true;
  const k = Math.floor(j.sent / BLK); if (k && j.lead && j.lead !== s && j.lead.marks[k - 1] !== s.marks[k - 1]) { drop(j, s, true); return false; } // a newer or older version of the file: not that one
  try { j.q.enqueue(at < j.sent ? b.subarray(j.sent - at) : b); } catch (x) { close(j); return false; } j.sent = s.n; j.lead = s; return true;
}
function drop(j, s, bad) { // this way did not work out
  s.off = true; j.srcs.delete(s); s.d.act.delete(s); try { s.c.abort(); } catch (x) {} if (bad && !j.done) { s.d.fails++; s.d.rest = now() + Math.min(1500 * Math.pow(2, s.d.fails), 60000); }
  if (j.done || j.srcs.size) return; if (j.tries < 9) { if (j.used.size >= DOORS.length) j.used.clear(); slow = Math.max(slow, now() + 60000); setTimeout(() => start(j, pick(j)), j.tries < 3 ? 0 : 500 * j.tries); return; }
  if (!j.open) { j.open = true; fetch(j.r).then(j.ok, j.no); } else try { j.q.error(new TypeError('network')); } catch (x) {} close(j);
}
function close(j, but) { if (j.done) return; j.done = true; for (const s of j.srcs) { s.off = true; if (s !== but) { s.d.act.delete(s); try { s.c.abort(); } catch (x) {} } } j.srcs.clear(); JOBS.delete(j); j.over(); }
function tick() {
  const t = now(); for (const d of DOORS) { if (d.act.size || d.got) d.v = d.v * .6 + d.got * 2 * .4; d.got = 0; } if (!JOBS.size) { clearInterval(timer); timer = 0; return; }
  const home = DOORS[0]; if (slow < t && home.v < CRAWL) for (const s of home.act) if (t - s.t > 1200) { slow = t + 600000; break; } // the usual way crawls: for ten minutes the files are spread over all doors
  const want = []; for (const j of JOBS) {
    if (j.done) continue; const n = j.srcs.size, age = t - j.t; if (slow > t && n < 3) {
      const s = j.lead || [...j.srcs][0]; if (!s) continue; const v = s.n / Math.max(t - s.t, 1) * 1000, still = t - s.seen > 2500, left = j.len > j.sent ? (j.len - j.sent) / Math.max(v, 1) : 0;
      if (n === 1 && age > 700 && !s.n && !s.d.p) { start(j, pick(j)).catch(() => {}); drop(j, s, false); } // nothing has come yet: move it over
      else if (n === 1 && !j.lead && t - s.t > 5000 && still) drop(j, s, true); // nobody answers there
      else if (t - j.begun > 1500 && still) { const d = pick(j); if (!j.used.has(d.i)) start(j, d); }
      else if (t - j.begun > 1000 && t - s.t > 1000 && (left > 2 || !j.sent || !j.len)) want.push([left || 9, j]);
    }
    if (j.srcs.size > 1) for (const s of [...j.srcs]) if (s !== j.lead && j.lead && (t - s.seen > 6000 || t - s.t > 4000 && s.n < j.sent * .3)) drop(j, s, !s.n); else if (s === j.lead && t - s.seen > 8000) drop(j, s, true);
  }
  // doors with nothing to do help the files that would still take longest, if they can be faster than what is left; whoever brings the next byte first is used
  want.sort((a, b) => b[0] - a[0]); const top = Math.max(...DOORS.map((d) => d.v)); for (const [left, j] of want) {
    const L = DOORS.filter((d) => !d.act.size && d.rest < t && !j.used.has(d.i)).sort((a, b) => b.v - a.v); if (!L.length) { if (j.used.size >= DOORS.length && j.srcs.size < 2) { j.used.clear(); for (const s of j.srcs) j.used.add(s.d.i); } continue; }
    const guess = Math.max(L[0].v, top / 2, CRAWL); if (!j.len || j.len / guess < left * .8 || !j.sent) start(j, L[0]);
  }
}
self.addEventListener('message', (e) => { if (e.data === 'roads' && e.ports[0]) e.ports[0].postMessage({ slow: slow > now(), doors: DOORS.map((d) => [d.p, Math.round(d.v / 1000), d.act.size, d.fails]), files: [...JOBS].map((j) => [j.u.pathname.split('/').pop(), j.sent, j.len, j.tries, [...j.srcs].map((s) => [s.d.p, s.n])]) }); }); // for looking in while testing
