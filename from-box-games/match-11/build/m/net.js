// أونلاين: اتنين يلعبوا ضد بعض. جهاز صاحب الماتش بيشغّل المباراة، والجهاز التاني بيعرضها ويبعت أزراره
import * as THREE from 'three';
import { Match, FORMS, HL, HW } from './match.js';
import { Actor } from './anim.js';
import { R, GX } from './ball.js';
import { TRICK, trickPose } from './tricks.js';
import { cradle } from './limbs.js';
import { power, MOVES } from './teams.js';
import { rooms } from './rooms.js?v=20261229';
const cl = THREE.MathUtils.clamp, V3 = THREE.Vector3, PI = Math.PI, wrap = a => ((a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI, VER = 6, sec = () => performance.now() / 1000;
const PH = ['play', 'dead', 'ready', 'goal', 'end'], DT = ['kick', 'throw', 'corner', 'free', 'pen', 'goalkick'], SK = ['', 'step', 'elas', 'spin', 'nut', 'rain'], NONE = 255;

/* ---------- لقطة المباراة: حوالي نص كيلو، 30 مرة في الثانية ---------- */
const HEAD = 44, MAN = 22, SIZE = HEAD + MAN * 22; const buf = new DataView(new ArrayBuffer(SIZE)), seqs = new WeakMap();
const b64 = v => { let s = ''; const u = new Uint8Array(v.buffer); for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); };
export function pack(M, go, tp, keys) {
  const v = buf, A = M.all, ix = m => { const i = m ? A.indexOf(m) : -1; return i < 0 ? NONE : i; }, D = M.dead || {}, b = M.ball, i16 = (o, x, k) => v.setInt16(o, cl(Math.round(x * k), -32767, 32767)), i8 = (o, x, k) => v.setInt8(o, cl(Math.round(x * k), -127, 127)), u8 = (o, x) => v.setUint8(o, cl(Math.round(x), 0, 255)), u16 = (o, x) => v.setUint16(o, cl(Math.round(x), 0, 65535));
  const O = M.owner, held = !b.held ? 0 : O && !O.i ? O.one ? 2 : O.foot && O.kick ? 0 : 1 : 1;
  v.setUint32(0, Math.round(sec() * 1000)); u8(4, go & 255); u8(5, tp & 255); u8(6, Math.max(0, PH.indexOf(M.phase))); u16(7, M.pt * 100); u16(9, M.clock * 100); u8(11, M.part); u8(12, M.score[0]); u8(13, M.score[1]); u8(14, ix(O)); u8(15, ix(M.H[0]?.active)); u8(16, ix(M.H[1]?.active)); u8(17, ix(M.H[1]?.recv)); u8(18, ix(M.taker)); u8(19, ix(M.scorer)); u8(20, held); i16(21, b.p.x, 200); i16(23, b.p.y, 200); i16(25, b.p.z, 200); u8(27, Math.max(0, DT.indexOf(D.type))); u8(28, D.t || 0); i16(29, D.x || 0, 100); i16(31, D.z || 0, 100);
  A.forEach((m, i) => {
    let o = HEAD + i * MAN; let q = seqs.get(m); if (!q) seqs.set(m, q = { a: null, n: 0 }); if (m.act !== q.a) { q.a = m.act; if (m.act) q.n = (q.n + 1) & 255; } const a = m.act;
    i16(o, m.x, 100); i16(o + 2, m.z, 100); i16(o + 4, wrap(m.yaw), 10000); u8(o + 6, m.speed * 28); i8(o + 7, m.rel || 0, 40); i8(o + 8, m.lean || 0, 200); i8(o + 9, m.pitch || 0, 200); i8(o + 10, m.side || 0, 30);
    u8(o + 11, (m.withBall ? 1 : 0) | (m.keeper ? 2 : 0) | (m.off ? 4 : 0) | (m.down > 0 ? 8 : 0)); const kx = a ? keys.indexOf(a.key) + 1 : 0; u8(o + 12, kx & 255); u8(o + 21, kx >> 8); u8(o + 13, q.n); u8(o + 14, a ? a.t * 40 : 0); u8(o + 15, a ? a.rate * 100 : 0); u8(o + 16, a?.lift ? a.lift * 200 : 0); u8(o + 17, a?.lf ? a.lf * 100 : 0); u8(o + 18, m.info.energy * 255); u8(o + 19, m.sk ? SK.indexOf(m.sk.id) * 2 + (m.sk.side > 0 ? 1 : 0) : 0); u8(o + 20, m.sk ? m.sk.t * 60 : 0);
  });
  return b64(v);
}
// اللقطة بتتقلب عشان كل لاعب يشوف نفسه بيهاجم ناحية اليمين
export function unpack(s) {
  if (typeof s !== 'string' || s.length > 1200) return null; let r; try { r = atob(s); } catch { return null; } if (r.length !== SIZE) return null; const u = new Uint8Array(SIZE); for (let i = 0; i < SIZE; i++) u[i] = r.charCodeAt(i); const v = new DataView(u.buffer), id = o => { const x = u[o]; return x > 21 ? -1 : (x + 11) % 22; };
  const S = { w: v.getUint32(0) / 1000, go: u[4], tp: u[5], phase: PH[u[6]] || 'play', pt: v.getUint16(7) / 100, clock: v.getUint16(9) / 100, part: cl(u[11], 1, 5), score: [u[13], u[12]], owner: id(14), foe: id(15), act: id(16), recv: id(17), taker: id(18), scorer: id(19), held: u[20], bx: -v.getInt16(21) / 200, by: Math.max(0, v.getInt16(23) / 200), bz: -v.getInt16(25) / 200, dead: { type: DT[u[27]] || 'kick', t: 1 - (u[28] & 1), x: -v.getInt16(29) / 100, z: -v.getInt16(31) / 100 }, m: [] };
  for (let i = 0; i < 22; i++) { const o = HEAD + i * MAN, gk = i % 11 === 0, f = gk ? 1 : -1, g = u[o + 11]; S.m[(i + 11) % 22] = { x: v.getInt16(o) / 100 * f, z: v.getInt16(o + 2) / 100 * f, yaw: v.getInt16(o + 4) / 10000 + (gk ? 0 : PI), speed: u[o + 6] / 28, rel: v.getInt8(o + 7) / 40, lean: v.getInt8(o + 8) / 200, pitch: v.getInt8(o + 9) / 200, side: v.getInt8(o + 10) / 30, ball: !!(g & 1), keeper: !!(g & 2), off: !!(g & 4), down: !!(g & 8), act: u[o + 12] | u[o + 21] << 8, seq: u[o + 13], at: u[o + 14] / 40, rate: u[o + 15] / 100, lift: u[o + 16] / 200, lf: u[o + 17] / 100, en: u[o + 18] / 255, sk: u[o + 19], skt: u[o + 20] / 60 }; }
  return S;
}

/* ---------- الأحداث: صافرة، شوطة، جول... بترتيبها ووقتها ---------- */
const KEEP = ['m', 'q', 'D', 'g', 'o', 'sh', 'assist', 'lob', 'id', 'ok', 'beat', 'p', 'dist', 'head', 'hold', 't', 'own', 'high', 'min', 'pen', 'card', 'type', 'x', 'z', 'post', 'on', 'sc', 'st', 'a', 'b'], BIG = new Set(['goal', 'half', 'full', 'ready', 'foul', 'wipe', 'swap', 'skill', 'shot', 'save']);
const enc = (v, A, d = 0) => v === null || v === undefined ? null : v instanceof Actor ? '@' + A.indexOf(v) : typeof v === 'number' ? Math.round(v * 100) / 100 : Array.isArray(v) ? v : typeof v === 'object' ? d > 1 ? null : Object.fromEntries(KEEP.filter(k => v[k] !== undefined && v[k] !== null && !(d && k === 't')).map(k => [k, enc(v[k], A, d + 1)])) : v;
const dec = (v, A, k = '', d = 0) => typeof v === 'string' && v[0] === '@' ? A[((+v.slice(1) || 0) + 11) % 22] : typeof v === 'number' ? k === 't' ? 1 - (v & 1) : k === 'x' || k === 'z' ? -v : v : Array.isArray(v) ? v.slice(0, 4) : v && typeof v === 'object' && d < 3 ? Object.fromEntries(Object.entries(v).filter(([q]) => KEEP.includes(q)).map(([q, x]) => [q, dec(x, A, q, d + 1)])) : v;

/* ---------- المباراة عند الضيف: عرض بس ---------- */
export class Ghost extends Match {
  constructor(o) {
    super({ ...o, ghost: true, human: true, duo: false, level: .5 }); this.keys = Object.keys(o.lib.clips); this.q = []; this.ev = []; this.ck = null; this.off = null; this.jit = .02; this.ghosty = true; this.phase = 'ready'; this.dead = { type: 'kick', t: 0, x: 0, z: 0 }; this.seen = 0;
    for (const m of this.all) if (m.i) { const e = m.d, [X, Z] = this.F(m.t)[m.i - 1]; m.x = Math.min(X * HL * .72 - 3, -1.2) * e; m.z = Z * HW * .78 * e; m.yaw = e > 0 ? PI / 2 : -PI / 2; m.apply(); } this.ball.p.set(0, R, 0); this.ball.v.set(0, 0, 0);
  }
  // استلام لقطة: بنقدّر فرق الساعة بين الجهازين ونسيب مهلة على قد تذبذب النت
  take(S) { const L = sec(), o = S.w - L, last = this.q.at(-1); if (last && S.w <= last.w) return; if (this.off === null || Math.abs(o - this.off) > 2) { this.off = o; this.jit = .02; } else if (o > this.off) this.off += (o - this.off) * .5; else this.off += (o - this.off) * .02; this.jit = Math.max(this.jit * .992, Math.min(.2, this.off - o)); this.q.push(S); if (this.q.length > 60) this.q.shift(); }
  update(dt) {
    this.now += dt; const q = this.q, b = this.ball; if (!q.length) { for (const m of this.all) { const p = [m.x, m.z, m.yaw]; m.update(dt); [m.x, m.z, m.yaw] = p; m.apply(); } return; }
    const tgt = sec() + this.off - cl(.05 + this.jit * 1.15, .065, .26); if (this.ck === null || Math.abs(tgt - this.ck) > .45) this.ck = tgt; else { this.ck += dt; this.ck += (tgt - this.ck) * Math.min(1, dt * 2.2); } const ck = this.ck; while (q.length > 2 && q[1].w <= ck) q.shift();
    const A = q[0], B = q[1] || A, gap = B.w - A.w, jump = A.tp !== B.tp; let u = gap > 0 ? cl((ck - A.w) / gap, 0, 1 + .13 / gap) : 1; if (jump) u = ck >= B.w ? 1 : 0; const S = ck >= B.w ? B : A, L = this.all, at = i => i < 0 ? null : L[i], k = Math.min(1, u);
    this.tp = S.tp; this.phase = S.phase; this.part = S.part; this.clock = S.clock; this.score = [...S.score]; this.owner = at(S.owner); this.taker = S.phase === 'ready' ? at(S.taker) : null; this.scorer = at(S.scorer); this.dead = S.dead; this.pt = A.phase === B.phase && B.pt >= A.pt ? A.pt + (B.pt - A.pt) * k : S.pt; const h = this.H[0]; h.active = at(S.act); h.recv = at(S.recv);
    for (let i = 0; i < 22; i++) {
      const m = L[i], a = A.m[i], c = B.m[i], s = S.m[i], l = (x, y) => x + (y - x) * u; m.off = s.off; m.down = s.down ? 1 : 0; m.info.energy = Math.max(.02, s.en); if (s.off) { m.info.red = true; m.root.visible = false; } m.withBall = s.ball; m.keeper = !m.i && s.keeper; m.speed = Math.max(0, a.speed + (c.speed - a.speed) * k); m.rel = s.rel; m.side = a.side + (c.side - a.side) * k; m.lean = a.lean + (c.lean - a.lean) * k; m.pitch = a.pitch + (c.pitch - a.pitch) * k;
      const x = l(a.x, c.x), z = l(a.z, c.z), y = a.yaw + wrap(c.yaw - a.yaw) * u; m.mv = m.yaw = y; m.x = x; m.z = z; const id = s.act ? s.act * 256 + s.seq : 0;
      if (id !== (m.nk || 0)) { m.nk = id; const key = this.keys[s.act - 1]; if (key) { m.play(key, { start: s.at, rate: s.rate || 1, sx: 0, sz: 0, fade: .1, hold: true }); const mv = m.act.c.mv; if (mv) Object.assign(m.act, { mv, still: true, tk: mv.k ? mv.k[0] : 9 }); if (s.lift) { m.act.lift = s.lift; m.act.lf = s.lf; } } else m.stop(.22); }
      if (m.act && s.act) { const t = a.act === c.act && a.seq === c.seq ? a.at + (c.at - a.at) * u : s.at; m.act.rate = s.rate; m.act.t += (t - m.act.t) * .25; }
      m.update(dt); m.x = x; m.z = z; m.yaw = y; m.apply(); if (s.sk) trickPose(m, SK[s.sk >> 1] || 'step', s.skt, s.sk & 1 ? 1 : -1);
    }
    const px = A.bx + (B.bx - A.bx) * u, py = Math.max(R, A.by + (B.by - A.by) * u), pz = A.bz + (B.bz - A.bz) * u; if (gap > 0 && !jump) b.v.set((B.bx - A.bx) / gap, (B.by - A.by) / gap, (B.bz - A.bz) / gap); else b.v.set(0, 0, 0); b.held = null;
    const hd = S.held ? this.owner || this.taker : null; this.heldBy = hd; for (const g of [this.men[0][0], this.men[1][0]]) g.holds = hd === g; if (hd) { hd.one = S.held === 2; if (hd.i) { hd.root.updateMatrixWorld(true); b.p.copy(hd.bone('RightHand', new V3()).add(hd.bone('LeftHand', new V3())).multiplyScalar(.5)); } else b.p.copy(cradle(hd, this.now)); b.v.set(0, 0, 0); } else b.p.set(px, py, pz); if (py < .4) b.w.set(b.v.z / R, 0, -b.v.x / R);
    while (this.ev.length && this.ev[0][1] <= ck) { const e = this.ev.shift(); try { this.fire1(e[2], e[3]); } catch (x) { console.warn('net event', e[2], x.message); } }
  }
  fire1(k, raw) {
    const d = k === 'corner' ? 1 - (raw & 1) : dec(raw, this.all); if (k === 'skill' && !TRICK[d.id]) return; if (k === 'swap') return this.foeSwap(d.a | 0, d.b | 0); if (k === 'goal') { if (d.sc) this.score = [d.sc[1] | 0, d.sc[0] | 0]; this.scorer = d.m; this.pt = 0; if (d.m) d.m.won = false; } if ((k === 'half' || k === 'full') && d?.st) this.setStats(d.st);
    if (k === 'net') { const p = this.ball.p, s = p.x > 0 ? 1 : -1, v = this.ball.v; this.ball.goals[s > 0 ? 0 : 1].hit(new V3(Math.max(.2, Math.abs(p.x) - GX), p.y, p.z * s), new V3(Math.max(4, Math.abs(v.x)), v.y * .4, v.z * s * .5)); }
    this.on(k, d); if (k === 'goal' && !d.own && d.m) d.m.info.goals = (d.m.info.goals || 0) + 1;
  }
  setStats(a) { if (!Array.isArray(a) || a.length !== 2) return; const K = ['shots', 'on', 'pass', 'good', 'poss', 'fouls', 'corners', 'saves']; this.stats = [a[1], a[0]].map(r => Object.fromEntries(K.map((k, i) => [k, Math.max(0, +r?.[i] || 0)]))); }
  pass(v = 0) { this.tx('p', v); } fire(v) { this.tx('f', v); } thru(v = 0) { this.tx('t', v); } call(v) { this.tx('c', v ? 1 : 0); } skill(id) { this.tx('s', id || ''); return true; } kickoff() { } second() { }
}
const statRow = M => M.stats.map(s => ['shots', 'on', 'pass', 'good', 'poss', 'fouls', 'corners', 'saves'].map(k => Math.round(s[k])));

/* ---------- الفريق رايح للجهاز التاني (من غير صور) ---------- */
const POS = ['حارس', 'دفاع', 'وسط', 'هجوم'], CEL = ['win', 'plane', 'slide', 'arms', 'sajda'], hex = c => typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c) ? c : '#ffffff', txt = (s, n) => String(s ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2060-\u206f]/g, '').trim().slice(0, n), num = (x, a, b, d) => Number.isFinite(+x) ? cl(+x, a, b) : d;
export const tactic = G => [G.form, G.ment, [G.tac.press, G.tac.width, G.tac.pass], [G.takers.pen, G.takers.free, G.takers.corner], G.form === 'custom' && G.pts ? G.pts.map(p => p.map(x => Math.round(x * 100) / 100)) : 0];
export function readTactic(t) { const o = { form: '4-3-3', pts: null, ment: 0, tac: { press: 1, width: 1, pass: 1 }, takers: { pen: -1, free: -1, corner: -1 } }; if (!Array.isArray(t)) return o; const it = (x, a, b, d) => Math.round(num(x, a, b, d)); if (t[0] === 'custom' && Array.isArray(t[4]) && t[4].length === 10) { o.form = 'custom'; o.pts = t[4].map(p => [num(p?.[0], -.95, .8, 0), num(p?.[1], -.95, .95, 0)]); } else if (Object.hasOwn(FORMS, t[0])) o.form = t[0]; o.ment = it(t[1], -1, 1, 0); const c = t[2] || [], k = t[3] || []; o.tac = { press: it(c[0], 0, 2, 1), width: it(c[1], 0, 2, 1), pass: it(c[2], 0, 2, 1) }; o.takers = { pen: it(k[0], -1, 10, -1), free: it(k[1], -1, 10, -1), corner: it(k[2], -1, 10, -1) }; return o; }
export const sendTeam = G => ({ n: txt(G.me.name, 20), c: [G.me.a, G.me.b, G.me.sh, G.me.so], p: G.me.pat, f: G.me.club ? G.me.icon || 'star' : G.me.flag, q: G.sq.map(m => [txt(m.name, 14), m.no, POS.indexOf(m.pos), ...['speed', 'power', 'aim', 'def'].map(k => Math.round(m[k] * 100)), Math.round(m.h * 1000), m.skill, MOVES.indexOf(m.move), CEL.indexOf(m.cel), m.look.skin, m.look.hair, m.look.style === 8 ? (m.look.hd?.l ? 9 : 0) : m.look.style, m.look.beard || (m.look.bd ? m.look.bd[0] > .55 ? 2 : 1 : 0)]), t: tactic(G) });
export function readTeam(r) {
  if (!r || typeof r !== 'object' || !Array.isArray(r.q) || r.q.length !== 18) return null; const c = Array.isArray(r.c) ? r.c : [], club = typeof r.f === 'string', it = (x, a, b, d = a) => Math.round(num(x, a, b, d)); const team = { id: 'net', net: true, reg: 'ar', name: txt(r.n, 20) || 'صاحبك', a: hex(c[0]), b: hex(c[1]), sh: hex(c[2]), so: hex(c[3]), pat: ['plain', 'stripes', 'hoops', 'band', 'half', 'sash', 'checks'].includes(r.p) ? r.p : 'plain', club, ...(club ? { icon: ['star', 'bolt', 'tower', 'sun', 'wave', 'tree', 'moon'].includes(r.f) ? r.f : 'star' } : { flag: it(r.f, 0, 63) }) };
  const sq = r.q.map((a, i) => { a = Array.isArray(a) ? a : []; const pos = i === 0 || i === 11 ? 0 : cl(it(a[2], 1, 3, 2), 1, 3); return { id: i, name: txt(a[0], 14) || 'لاعب', no: it(a[1], 1, 99, i + 1), pos: POS[pos], speed: num(a[3], 40, 98, 75) / 100, power: num(a[4], 40, 98, 75) / 100, aim: num(a[5], 40, 98, 75) / 100, def: num(a[6], 40, 98, 75) / 100, h: num(a[7], 880, 1100, 1000) / 1000, skill: it(a[8], 1, 5, 2), move: MOVES[it(a[9], 0, 4)] || 'step', cel: CEL[it(a[10], 0, 4)] || 'win', energy: 1, look: { skin: it(a[11], 0, 5), hair: it(a[12], 0, 5), style: [0, 1, 2, 9].includes(a[13]) ? a[13] : 0, beard: it(a[14], 0, 2) } }; }); return { team, sq, tac: readTactic(r.t) };
}
// الفريقين بنفس القوة، والفرق جوه كل فريق بيفضل زي ما هو
export function level(sq) { const d = (84 - power(sq)) / 100; for (const m of sq) for (const k of ['speed', 'power', 'aim', 'def']) m[k] = cl(m[k] + d, .4, .98); }

/* ---------- الغرفة ---------- */
export function setupNet(X) {
  const { $, el, G, S } = X; let main = null, room = null, host = false, code = '', gp = '', mine = '', foe = null, foeRaw = null, rd = false, frd = false, live = false, gn = 0, len = 0, note = '', off = [], busy = false, gt = 0;
  let ev = [], en = 0, tp = 0, acts = [], an = 0, seenA = 0, seenE = 0, ctl = 0, seenC = 0, beat = 0, tb = 0, ts = 0, tst = 0, rx = 0, fk = -1, frx = 0, loaded = 0, half = false, fhalf = false, ai = null, li = '', keys = null, warn = 0;
  const P = p => p && typeof p === 'object' ? p : {}, say = t => { note = t; draw(); }, put = o => { try { room?.presence(o)?.catch?.(() => { }); } catch { } }, lob = o => { try { main?.presence(o)?.catch?.(() => { }); } catch { } };
  const LEN = [[90, '3 دقايق'], [150, '5 دقايق'], [240, '8 دقايق']];
  function draw() {
    if (live) return; const in_ = !!room, full = in_ && !!foe; $('ntc').textContent = in_ && host && !foe ? code : ''; $('nth').hidden = in_; $('nvs').hidden = !in_; { const r0 = $('ntr0'); if (r0) r0.hidden = !(in_ && host && !!code); } $('ntr1').hidden = in_ || busy || !main; $('ntr2').hidden = !in_; $('ntl').hidden = in_ || busy; $('nrd').disabled = !full; $('nrd').textContent = rd ? 'مستني صاحبك…' : 'جاهز'; $('nlen').textContent = 'المدة: ' + (LEN.find(l => l[0] === len) || LEN[1])[1]; $('nlen').disabled = !host;
    if (in_) { $('nva').replaceChildren(X.badge(G.me)); $('nvan').textContent = G.me.name; $('nra').textContent = rd ? 'جاهز' : ''; $('nvb').replaceChildren(...(foe ? [X.badge(foe.team)] : [])); $('nvbn').textContent = foe ? foe.team.name : 'لسه مدخلش'; $('nrb').textContent = frd ? 'جاهز' : ''; }
    $('ntm').textContent = note || (busy ? 'بنوصّل…' : !main ? 'الأونلاين مش متاح دلوقتي. اتأكد إن النت شغال، وافتح الصفحة تاني وجرّب.' : !in_ ? 'اعمل ماتش وابعت الكود لصاحبك، أو ادخل بالكود اللي بعتهولك.' : !foe ? host ? 'ابعت الكود ده لصاحبك. يفتح اللعبة عنده، يختار فريقه، ويدخل بيه.' : 'بندوّر على الماتش…' : 'الفريقين بيتساووا في القوة، والفرق في لعبك وخطتك.'); list();
  }
  function list() { if (room || !main) return $('ntl').replaceChildren(); const L = []; try { for (const p of main.peers()) { const q = P(p.presence); if (!p.sameTab && /^\d{4}$/.test(q.g)) L.push([q.g, txt(q.n, 20)]); } } catch { } $('ntl').replaceChildren(...L.slice(0, 6).map(([c, n]) => { const b = el('button', 'chip', 'العب ضد ' + (n || c)); b.onclick = () => enter(c); return b; })); }
  async function connect() { if (main) return main; busy = true; draw(); let t; try { main = await Promise.race([Promise.resolve(rooms()), new Promise(r => t = setTimeout(() => r(null), 8000))]); } catch { main = null; } clearTimeout(t); busy = false; if (main) { try { main.onPeers(() => { if (!live) list(); }, () => { main = null; if (!live) say('الاتصال بالأونلاين اتقفل. افتح اللعبة من جديد وجرّب.'); }); } catch { } } draw(); return main; }
  async function open() { note = ''; len = len || G.half; X.only('net'); draw(); await connect(); const q = (location.search.match(/[?&]room=(\d{4})/) || [])[1]; if (q && !room) enter(q); }
  const listen = r => { off.push(r.onPeers(c => peers(c), () => lost('الاتصال فصل.'))); };
  async function make() {
    if (busy || room) return; busy = true; note = ''; draw(); try { for (let i = 0; i < 5; i++) { const c = String(1000 + Math.random() * 9000 | 0), r = await main.join('koora-' + c); await new Promise(z => setTimeout(z, 350)); if (r.peers().some(p => !p.sameTab)) { r.leave(); continue; } room = r; code = c; break; } } catch { room = null; } busy = false; if (!room) return say('معرفناش نفتح ماتش دلوقتي. جرّب تاني بعد شوية.');
    host = true; gp = ''; foe = foeRaw = null; rd = frd = false; put({ v: VER, h: 1, tm: sendTeam(G), len, rd: 0, gp: '' }); lob({ g: code, n: txt(G.me.name, 20) }); listen(room); draw();
  }
  async function enter(c) {
    c = String(c || '').replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, ''); if (busy || room) return; if (c.length !== 4) return say('الكود 4 أرقام.'); busy = true; note = ''; draw(); try { room = await main.join('koora-' + c); } catch { room = null; } busy = false; if (!room) return say('معرفناش ندخل. جرّب تاني.');
    host = false; code = c; foe = foeRaw = null; rd = frd = false; gp = ''; put({ v: VER, j: 1, tm: sendTeam(G), rd: 0 }); listen(room); draw(); const r = room; setTimeout(() => { if (room === r && !foe && !live) { shut(); say('مفيش ماتش مفتوح بالكود ده. راجع الأرقام مع صاحبك.'); } }, 7000);
  }
  function shut() { for (const f of off) try { f(); } catch { } off = []; const r = room; room = null; live = false; host = false; foe = foeRaw = null; gp = ''; rd = frd = false; ai = null; lob({ g: null, n: null }); try { r?.leave()?.catch?.(() => { }); } catch { } }
  // حد خرج أو النت قطع
  function lost(t) {
    if (!room) return; if (!live) { if (host && t === 'left') { gp = ''; foe = foeRaw = null; frd = rd = false; put({ gp: '', rd: 0, tm: sendTeam(G), go: null }); lob({ g: code, n: txt(G.me.name, 20) }); return say('صاحبك خرج. الكود لسه شغال لو حب يرجع.'); } shut(); return say(t === 'left' ? 'صاحب الماتش قفله.' : t); }
    const M = X.M(), was = host; shut(); const hd = S.hold; S.nt = null; if (was && M && M.phase !== 'end') { M.H[1] = null; M.duo = false; M.level = .5; S.hold = false; X.solo(); if (hd) X.go(); X.msg('صاحبك خرج، والكمبيوتر بيكمّل مكانه'); } else { X.quit(); X.only('net'); say(t === 'left' ? 'صاحبك خرج من الماتش.' : t); }
  }
  function peers(c) {
    if (!room) return; const L = c.peers, self = L.find(p => p.sameTab); if (self) mine = self.peer; const other = gp && L.find(p => p.peer === gp); if (other && gt) { clearTimeout(gt); gt = 0; } if (gp && !other && c.left.some(p => p.peer === gp) && !gt) gt = setTimeout(() => { gt = 0; try { if (room && !room.peers().some(p => p.peer === gp)) lost('left'); } catch { } }, 10000);
    if (host) {
      if (!gp && !live) { const g = L.find(p => !p.sameTab && P(p.presence).j && P(p.presence).tm); if (g) { if (P(g.presence).v !== VER) return; const t = readTeam(P(g.presence).tm); if (t) { gp = g.peer; foe = t; foeRaw = P(g.presence).tm; put({ gp }); lob({ g: null, n: null }); note = ''; frd = !!P(g.presence).rd; draw(); } } return; }
      if (other) guestSays(P(other.presence));
    } else { const h = other || L.find(p => !p.sameTab && P(p.presence).h); if (!h) return; const q = P(h.presence); if (!gp) { if (q.v !== VER) { shut(); return say('نسخة اللعبة عندكم مختلفة. اقفلوها وافتحوها تاني.'); } if (q.gp && q.gp !== mine) { shut(); return say('الماتش ده فيه اتنين خلاص.'); } gp = h.peer; } hostSays(q); }
  }
  function guestSays(q) {
    if (q.k !== fk) { fk = q.k; frx = sec(); } if (!live) { if (q.tm && JSON.stringify(q.tm) !== JSON.stringify(foeRaw)) { const t = readTeam(q.tm); if (t) { foe = t; foeRaw = q.tm; } } frd = !!q.rd; draw(); if (rd && frd && foe) start(); return; }
    if (q.ld === gn) loaded = gn; if (q.hf === gn + '.' + X.M()?.part) { fhalf = true; tryHalf(); } const M = X.M(); if (!M || q.g !== gn) return; if (Array.isArray(q.i)) { const x = num(q.i[0], -1, 1, 0), z = num(q.i[1], -1, 1, 0), l = Math.max(1, Math.hypot(x, z)), h = M.H[1] || ai; if (h) h.inp = { x: -x / l, z: -z / l, sprint: !!q.i[2] }; }
    if (Array.isArray(q.a)) for (const a of q.a.slice(-8)) { if (!Array.isArray(a) || !(a[0] > seenA)) continue; seenA = a[0]; if (a[1] === 'w') { X.foeSwap(a[2] | 0, a[3] | 0); continue; } if (X.frozen() || !M.H[1]) continue; const v = num(a[2], 0, 2, 0); if (a[1] === 'p') M.pass(v, 1); else if (a[1] === 'f') M.fire(Math.min(1, v), 1); else if (a[1] === 't') M.thru(v, 1); else if (a[1] === 'c') M.call(!!a[2], 1); else if (a[1] === 's') M.skill(SK.includes(a[2]) ? a[2] : '', 1); }
    if (q.tc) { const s = JSON.stringify(q.tc); if (s !== foe.ts) { foe.ts = s; Object.assign(M.teams[1], readTactic(q.tc)); } }
  }
  function hostSays(q) {
    rx = sec(); if (!live) { if (q.tm && JSON.stringify(q.tm) !== JSON.stringify(foeRaw)) { const t = readTeam(q.tm); if (t) { foe = t; foeRaw = q.tm; note = ''; } } frd = !!q.rd; if (LEN.some(l => l[0] === q.len)) len = q.len; draw(); const g = P(q.go); if (foe && g.n > gn && q.gp === mine) { gn = g.n; begin({ ven: String(g.ven || 'nile'), len: LEN.some(l => l[0] === g.len) ? g.len : 150, first: 1 - (g.first & 1), rep: !!g.rep, entry: !!g.entry }); } return; }
    if (q.g !== gn) return; const M = X.M(); if (Array.isArray(q.c) && q.c[0] > seenC) { seenC = q.c[0]; const k = q.c[1]; if (k === 'skip') X.skip(); else if (k === 'second') { half = false; X.second(); } } if (!M?.ghost) return;
    if (q.s && q.s !== li) { li = q.s; const s = unpack(q.s); if (s && s.go === (gn & 255)) M.take(s); } if (Array.isArray(q.e)) for (const e of q.e.slice(-24)) { if (!Array.isArray(e) || !(e[0] > seenE)) continue; seenE = e[0]; M.ev.push([e[0], (+e[1] || 0) / 1000, String(e[2]), e[3]]); } if (q.st && q.st !== M.stR) { M.stR = q.st; M.setStats(q.st); }
  }
  const reset = () => { ev = []; en = 0; tp = 0; acts = []; an = 0; seenA = seenE = seenC = ctl = 0; loaded = 0; half = fhalf = false; li = ''; ai = null; frx = rx = sec(); };
  function start() { gn++; const cfg = { n: gn, ven: X.venue(), len, first: Math.random() < .5 ? 0 : 1, rep: X.rep(), entry: X.entry() }; rd = frd = false; put({ go: cfg, rd: 0, tm: null, s: null, e: null, c: null, st: null, g: gn }); begin(cfg); }
  function begin(cfg) { live = true; rd = frd = false; reset(); if (!host) put({ rd: 0, tm: null, a: null, tc: null, g: gn }); note = ''; X.begin({ host, cfg, foe: { team: foe.team, sq: foe.sq.map(m => ({ ...m, look: { ...m.look } })), tac: foe.tac } }); }
  function lobby() { live = false; S.nt = null; X.quit(); rd = frd = false; note = ''; put({ rd: 0, tm: sendTeam(G), s: null, e: null, a: null, tc: null, st: null, go: null, c: null }); X.only('net'); draw(); }
  function tryHalf() { if (host && half && fhalf) { half = fhalf = false; order('second'); X.second(); } }
  const order = k => put({ c: [++ctl, k] });
  // كل فريم
  function tick() {
    if (!room) return; const t = sec(), M = X.M(); if (t - tb > .4) { tb = t; put({ k: ++beat }); } if (!live) return;
    if (host) {
      if (!M) return; if (t - ts > 1 / 31 && !S.hold && S.show !== 'entry' && !(X.frozen() && t - ts < .4)) { ts = t; keys ??= Object.keys(M.lib.clips); while (ev.length > 6 && JSON.stringify(ev).length > 2600) { const i = ev.findIndex(e => !BIG.has(e[2])); ev.splice(i < 0 ? 0 : i, 1); } const o = { s: pack(M, gn, tp, keys), e: ev.slice() }; if (t - tst > 2.5) { tst = t; o.st = statRow(M); } put(o); }
      const quiet = t - frx; if (quiet > 1.3 && M.H[1]) M.H[1].inp = { x: 0, z: 0, sprint: false }; if (quiet > 5 && M.H[1]) { ai = M.H[1]; M.H[1] = null; X.msg('نت صاحبك بيقطع، والكمبيوتر ماسك مكانه'); } else if (quiet < 1 && ai) { M.H[1] = ai; ai = null; X.msg('صاحبك رجع'); } if (quiet > 60) lost('left');
      if (S.hold && loaded === gn) { S.hold = false; X.go(); }
    } else {
      if (M && t - ts > 1 / 31) { ts = t; const i = X.inp, r = v => Math.round(v * 100) / 100, o = X.quiet() ? [0, 0, 0] : [r(i.x), r(i.z), i.sprint ? 1 : 0], s = o.join(); if (s !== X.li) { X.li = s; put({ i: o }); } }
      if (t - rx > 2.5 && t - warn > 2.2 && M && !X.paused()) { warn = t; X.msg('مستني نت صاحبك يرجع…'); } if (t - rx > 45) lost('left');
    }
  }
  $('nmk').onclick = make; $('njn').onclick = async () => { const v = await X.ask('كود الماتش', '', { num: true, note: 'الأربع أرقام اللي بعتهملك صاحبك' }); if (v) enter(v); };
  $('nrd').onclick = () => { if (!foe) return; rd = !rd; put({ rd: rd ? 1 : 0 }); draw(); if (host && rd && frd) start(); }; $('nlen').onclick = () => { if (!host) return; len = LEN[(LEN.findIndex(l => l[0] === len) + 1) % 3][0]; rd = false; put({ len, rd: 0 }); draw(); }; $('ntac').onclick = () => X.tactics();
  const copyT = async t => { try { await navigator.clipboard.writeText(t); return true; } catch { try { const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } catch { return false; } } };
  const shareLink = () => location.origin + location.pathname + '?room=' + code;
  $('ncp').onclick = async () => { if (!code) return; say((await copyT(code)) ? 'اتنسخ الكود. ابعته لصاحبك.' : 'الكود: ' + code); };
  $('nsh').onclick = async () => { if (!code) return; say((await copyT(shareLink())) ? 'اتنسخ اللينك. صاحبك يفتحه ويلعب على طول.' : 'اللينك: ' + shareLink()); };
  $('nbk').onclick = () => { if (room) { shut(); note = ''; draw(); } else X.back(); };
  addEventListener('pagehide', () => { try { room?.leave(); } catch { } });
  return {
    open, tick, draw, get live() { return live; }, get host() { return host; }, get room() { return !!room; },
    push(M, k, d) { if (!live || !host) return; if (k === 'ready' || k === 'wipe' && !d) tp++; let v = k === 'corner' ? d : enc(d, M.all); if (k === 'goal') v.sc = [...M.score]; if (k === 'half' || k === 'full') v = { st: statRow(M) }; ev.push([++en, Math.round(sec() * 1000), k, v]); if (ev.length > 22) { const i = ev.findIndex(e => !BIG.has(e[2])); ev.splice(i < 0 ? 0 : i, 1); } },
    act(k, a, b) { if (!live || host) return; acts.push([++an, k, typeof a === 'number' ? Math.round(a * 100) / 100 : a, ...(b === undefined ? [] : [b])]); if (acts.length > 8) acts.shift(); put({ a: acts.slice() }); },
    loaded() { if (!host) put({ ld: gn }); }, ready: () => loaded === gn, swap(a, b) { if (!live) return; if (host) this.push(X.M(), 'swap', { a, b }); else this.act('w', a, b); }, tactic() { if (live && !host) put({ tc: tactic(G) }); else if (room && !live) put({ tm: sendTeam(G) }); },
    half() { half = true; if (host) tryHalf(); else put({ hf: gn + '.' + X.M()?.part }); }, skip() { if (host) { order('skip'); return true; } return false; }, again() { lobby(); }, leave() { shut(); S.nt = null; }
  };
}
