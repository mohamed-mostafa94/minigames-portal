// الحركة المناسبة للموقف: لفّ بالكورة، استلام، تمرير، تسديد، قطع، ولفّ من غير كورة.
// الحركات من محرك Gameplay Football المفتوح (ملكية عامة) ومتحوّلة لهيكل لاعيبتنا.
import * as THREE from 'three';
import { foresee, yawAt } from './anim.js';
import { ahead } from './limbs.js';
import { R } from './ball.js';
const cl = THREE.MathUtils.clamp, hyp = Math.hypot, rnd = Math.random, PI = Math.PI, wrap = a => ((a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI, ss = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
// فرق وضع الرجلين بين اللاعب دلوقتي وأول الحركة، عشان الدخول في الحركة يبقى ناعم
const LEG = [14, 15, 18, 19]; function legs(m, c, t) { const f = Math.round(cl(t / c.d, 0, 1) * (c.n - 1)) * 88, q = c.q, p = m.pose.q; let d = 0; for (const n of LEG) { const k = n * 4; d += 1 - Math.abs(q[f + k] * p[k] + q[f + k + 1] * p[k + 1] + q[f + k + 2] * p[k + 2] + q[f + k + 3] * p[k + 3]); } return d; }
const best = (m, L, cost, max) => { let b = max, w = null; for (const c of L) { let s = cost(c.mv, c); if (s >= b) continue; s += legs(m, c, 0) * .9; if (s < b) { b = s; w = c; } } return w && [w, b]; };
const pace = (v, v0) => v0 < 1.6 ? 1 : cl(v / v0, .7, 1.3);
// مكان لمس الكورة في الملعب لو اللاعب كمّل الحركة
const spot = (m, A, o = {}) => { const k = A.mv.k, e = foresee(A, m, k[0]), z = m.root.scale.x, h = A.c.hip, c0 = e.last, dx = (k[1] - c0[0] - h[0]) * z, dz = (k[3] - c0[1] - h[2]) * z, C = Math.cos(e.ang), S = Math.sin(e.ang); o.x = e.x + dx * C + dz * S; o.z = e.z - dx * S + dz * C; o.y = k[2]; o.yaw = e.yaw; return o; };

export const moves = {
  get mv() { return this.lib.moves; },
  /* ---------- اللفّ بالكورة ---------- */
  turnBall(m, dir, want) {
    if (!this.mv || dir === null || m.act || m.trap || m.kick || m.sk || this.phase !== 'play' || this.now < (m.mvT || 0) || want < .5) return false; const b = this.ball.p, e = wrap(dir - m.yaw), ae = Math.abs(e), v = m.speed; if (ae < (v > 5.8 ? .42 : v > 2 ? .5 : .62) || b.y > .4) return false;
    const c = Math.cos(m.yaw), s = Math.sin(m.yaw), dx = b.x - m.x, dz = b.z - m.z, bx = dx * c - dz * s, bz = dx * s + dz * c; if (hyp(bx, bz) > 1.75 || bz < -.35) return false; const bv = this.ball.v, vx = bv.x * c - bv.z * s, vz = bv.x * s + bv.z * c;
    const w = best(m, this.mv.b, (q, k) => { if (q.ld || Math.abs(q.v0 - v) > 2.6 || Math.abs(wrap(q.turn - e)) > .75) return 99; const T = q.k[0] / 1.2, z = pace(v, q.v0); return Math.abs(q.v0 - v) * .28 + Math.abs(wrap(q.turn - e)) * 1.5 + Math.abs(q.v1 - want) * .26 + k.d * .9 + hyp(q.k[1] - bx - vx * T * .8, q.k[3] * z - bz - vz * T * .8) * .42; }, 3.4); if (!w) return false;
    const q = w[0].mv, st = Math.min(.05, Math.max(0, q.k[0] - .1)), A = m.move(w[0], { start: st, fade: .09, rate: 1.22 + .1 * cl(m.info.skill - 3, -1, 2), ex: wrap(e - q.turn), s0: pace(v, q.v0), s1: q.v1 > 1.5 ? cl(Math.min(want, q.v1 + 1.2) / q.v1, .7, 1.25) : 1 }); A.free = true; A.v1 = q.v1 > 1.5 ? q.v1 * A.s1 : Math.min(want, 2.2); A.end = Math.max(q.k[0] + .1, w[0].d - .03); m.yw = dir; this.guide(m, A); return true;
  },
  // الكورة ماشية مع الحركة: توصل للقدم في لحظة اللمس، وبعدها تسبقه في الاتجاه الجديد
  guide(m, A) { m.gb = { A, hit: false }; m.ft = m.ft0 = null; m.trap = null; },
  ballStep(m, dt) {
    const g = m.gb, A = g?.A, b = this.ball; if (!g || m.act !== A || this.owner !== m || b.held) { m.gb = null; return false; }
    if (!g.hit) { const T = Math.max(dt, (A.tk - A.t) / A.rate); spot(m, A, g); const ex = g.x - b.p.x, ez = g.z - b.p.z; b.v.set(ex / T, 0, ez / T).clampLength(0, 15); b.p.y += (R - b.p.y) * Math.min(1, dt / T); if (A.t + dt * A.rate * .5 >= A.tk) this.touched(m, g); return true; }
    const e = foresee(A, m, A.end || A.c.d), T = Math.max(.001, (A.end - A.t) / A.rate), v1 = A.v1 ?? 0, f = ahead(v1) * m.root.scale.x + v1 * .05, X = e.x + Math.sin(e.yaw) * f, Z = e.z + Math.cos(e.yaw) * f, u = cl(dt / T, 0, 1), c0 = 1.75 - 1.05 * Math.min(1, Math.abs(A.mv.turn) / 2.6), k = Math.min(1, u * (c0 + (1 - c0) * g.u)); g.u = Math.min(1, (g.u || 0) + dt / g.T); if (T < .02) return true;
    b.v.set((X - b.p.x) * k / dt, 0, (Z - b.p.z) * k / dt).clampLength(0, 13); return true;
  },
  touched(m, g) { const A = g.A; g.hit = true; g.u = 0; g.T = Math.max(.05, ((A.end || A.c.d) - A.t) / A.rate); this.last = m; this.on('touch', m); this.tT = 0; this.tY = m.yaw; },
  // اللاعب جوه حركة: الاتجاه يفضل متابع العصاية، والحركة تقف لو الموقف اتغيّر
  moving(m, dt) {
    const A = m.act, q = A.mv, own = this.owner === m, h = this.H[m.t], mine = h && m === h.active, I = h?.inp, g = mine ? hyp(I.x, I.z) : 0;
    if (q.t === 'r' || q.t === 'u' || m.kick || q.t === 'l') return; if (this.phase !== 'play' && q.t !== 'm') { if (!own || this.phase !== 'ready') return; }
    if (A.free) { const d = own ? (mine ? g > .15 ? Math.atan2(I.x, I.z) : null : m.da) : mine ? g > .15 ? Math.atan2(I.x, I.z) : null : A.dir ?? null; if (d !== null) { const w = wrap(d - A.y0 - q.turn), c = q.t === 'm' ? .8 : .62, k = cl(w, -c, c); if (Math.abs(w) < 1.5) A.ex += cl(k - A.ex, -5 * dt, 5 * dt); else if (A.t > A.tk + .06 && (!m.gb || m.gb.hit)) A.end = Math.min(A.end ?? 9, A.t + .05); } }
    if (q.t === 't' && !own) this.trapping(m, A, dt); else if (q.t === 'm' && !own) { const b = this.ball, d = hyp(b.p.x - m.x, b.p.z - m.z); if (!this.owner && d < 2 && (m === this.to || m.job === 'chase') && A.t > .1) m.stop(.12); }
  },
  /* ---------- الاستلام ---------- */
  at(t) { const P = this.path, i = Math.min(P.length - 2, Math.max(0, t * 10 | 0)), a = cl(t * 10 - i, 0, 1), p = P[i], q = P[i + 1]; return [p[1] + (q[1] - p[1]) * a, p[2] + (q[2] - p[2]) * a, p[3] + (q[3] - p[3]) * a]; },
  trapMove(m, exit, want) {
    if (!this.mv || m.act || this.owner || this.phase !== 'play' || this.path.length < 4) return false; const b = this.ball, v = m.speed, sp = hyp(b.v.x, b.v.z); if (sp < 3) return false; const mv = m.rel || 0, y = m.yaw, c = Math.cos(y), s = Math.sin(y), ib = wrap(Math.atan2(b.v.x, b.v.z) - y), e = wrap(exit - y), z = m.root.scale.x, rate = 1.18, fx = Math.sin(m.mv) * v, fz = Math.cos(m.mv) * v;
    const w = best(m, this.mv.t, (q, k) => {
      if (Math.abs(q.v0 - v) > 2.4 || q.ib === undefined) return 99; const T = q.k[0] / rate, p = this.at(T), hy = Math.abs(p[1] - q.k[2]); if (hy > (q.k[2] > .5 ? .34 : .3)) return 99; const dx = p[0] - m.x, dz = p[2] - m.z, lx = dx * c - dz * s, lz = dx * s + dz * c, r = pace(v, q.v0), h = k.hip, i = Math.min(k.n - 1, Math.round(q.k[0] / k.d * (k.n - 1))) * 3, pr = wrap(mv - q.a0); if (v > 1.5 && Math.abs(pr) > .55) return 99; const ca = Math.cos(pr), sa = Math.sin(pr), rx = (h[i] - h[0]) * r, rz = (h[i + 2] - h[2]) * r, kx = rx * ca + rz * sa + (q.k[1] - h[i]) * z, kz = -rx * sa + rz * ca + (q.k[3] - h[i + 2]) * z, miss = hyp(lx - kx, lz - kz); if (miss > .62) return 99;
      return miss * 1.7 + Math.abs(q.v0 - v) * .22 + Math.abs(wrap(q.ib - ib)) * .55 + Math.abs(wrap(q.turn - e)) * .6 + Math.abs(q.v1 - want) * .13 + hy * .8 + (q.ld ? .5 : 0) + T * .35 + (v > 1.5 ? Math.abs(pr) * .5 : 0);
    }, 2.35); if (!w) return false;
    const q = w[0].mv, A = m.move(w[0], { fade: .1, rate, xs: q.k[0], pr: v > 1.5 ? wrap(mv - q.a0) : 0, ex: cl(wrap(e - q.turn), -.7, .7), s0: pace(v, q.v0), s1: q.v1 > 1.5 ? cl(Math.max(want, 2.5) / q.v1, .75, 1.2) : 1 }); A.free = true; A.v1 = q.v1 > 1.2 ? q.v1 * A.s1 : 0; A.end = Math.max(q.k[0] + .12, w[0].d - .04); this.aimTrap(m, A); return true;
  },
  // تصحيح خطوة اللاعب عشان رجله توصل مكان الكورة في لحظتها
  aimTrap(m, A) { const T = (A.tk - A.t) / A.rate; if (T < .02) return; const p = this.at(T), g = A.sp = spot(m, A, A.sp), left = 1 - (A.w || 0); if (left < .08) return; const ex = cl((p[0] - g.x) / left, -.5, .5), ez = cl((p[2] - g.z) / left, -.5, .5); A.ax += ex; A.az += ez; const l = hyp(A.ax, A.az); if (l > .7) { A.ax *= .7 / l; A.az *= .7 / l; } },
  trapping(m, A, dt) {
    const b = this.ball; if (this.owner || b.held) { m.stop(.18); return; } if (A.t < A.tk) { this.aimTrap(m, A); if (A.t + dt * A.rate < A.tk) return; }
    if (A.done) return; const d = hyp(b.p.x - m.x, b.p.z - m.z), g = spot(m, A, {}); if (hyp(b.p.x - g.x, b.p.z - g.z) < .85 && d < 1.6 && Math.abs(b.p.y - A.mv.k[2]) < .7) { A.done = true; m.cool = 0; this.catchBy = A; this.control(m); this.catchBy = null; } else if (A.t > A.tk + .1) m.stop(.15);
  },
  /* ---------- التمرير والتسديد ---------- */
  // kind: p تمرير، s تسديد. بيرجّع الوقت لحد لمس الكورة
  strikeMove(m, kind, yaw, power, T, high) {
    if (!this.mv || m.speed > 9) return 0; const v = m.speed, a = wrap(yaw - m.yaw), b = this.ball, c = Math.cos(m.yaw), s = Math.sin(m.yaw), dx = b.p.x - m.x, dz = b.p.z - m.z, bx = dx * c - dz * s, bz = dx * s + dz * c, rate = 1.16; if (b.p.y > .45) return 0; let W = null, bc = 2.5;
    for (const k of this.mv[kind]) {
      const q = k.mv; if (q.k[2] > .3 || q.ld || q.pw < power || q.ends || Math.abs(q.v0 - v) > 2.9) continue; const t0 = Math.max(0, q.k[0] - T * rate), off = Math.abs(wrap(q.bd - a)); if (off > .85) continue; const tt = (q.k[0] - t0) / rate, r = k.hip, i = Math.round(t0 / k.d * (k.n - 1)) * 3, y = yawAt(k, t0), C = Math.cos(-y), S = Math.sin(-y), kx = q.k[1] - r[i], kz = (q.k[3] - r[i + 2]) * pace(v, q.v0), lx = kx * C + kz * S, lz = -kx * S + kz * C;
      const sc = off * 1.25 + Math.abs(q.v0 - v) * .22 + hyp(lx - bx - (b.v.x * c - b.v.z * s) * tt * .7, lz - bz - (b.v.x * s + b.v.z * c) * tt * .7) * .5 + legs(m, k, t0) * 1.1 + Math.abs(y) * .5; if (sc < bc) { bc = sc; W = [k, t0]; }
    } if (!W) return 0;
    const [k, t0] = W, q = k.mv, A = m.move(k, { start: t0, fade: .08, rate, te: q.k[0], ex: cl(wrap(a - q.bd), -.8, .8), s0: pace(v, q.v0), s1: pace(Math.max(v, 2), Math.max(1.6, q.v0)) }); A.end = Math.min(k.d, q.k[0] + (kind === 's' ? .3 : .2)); A.v1 = Math.min(v, q.v1 * A.s1) * .9; m.gb = null; return (q.k[0] - t0) / rate;
  },
  // قبل اللمس: الكورة بتروح لمكان القدم بالظبط
  strikeBall(m, dt) { const A = m.act, b = this.ball, T = Math.max(m.kick.t, dt), g = spot(m, A, this.sg ??= {}), ex = g.x - b.p.x, ez = g.z - b.p.z; if (hyp(ex, ez) > 1.9) return; b.v.set(ex / T, 0, ez / T).clampLength(0, 15); b.p.y += (R - b.p.y) * Math.min(1, dt / T); },
  /* ---------- اللفّ من غير كورة ---------- */
  turnRun(m, dir, want) {
    if (!this.mv || m.act || !m.i || m.kick || m.sk || this.now < (m.mvT || 0) || m.down > 0 || want < 2.6) return false; const e = wrap(dir - m.yaw), ae = Math.abs(e), v = m.speed; if (Math.abs(m.rel || 0) > .5) return false; if (!(v > 3.2 && ae > 2 || v < .7 && ae > 1 && want > 3.2)) return false;
    const w = best(m, this.mv.m, (q, k) => { if (Math.abs(q.v0 - v) > 2.4 || Math.abs(q.a0) > .45 && v > 2 || Math.abs(wrap(q.turn - e)) > .8 || Math.abs(wrap(q.a1 - q.turn)) > .5 && q.v1 > 1.4) return 99; return Math.abs(q.v0 - v) * .25 + Math.abs(wrap(q.turn - e)) * 1.1 + Math.abs(q.v1 - want) * .14 + k.d * 1.1; }, 3); if (!w) return false;
    const q = w[0].mv, A = m.move(w[0], { fade: .11, rate: 1.16, ex: wrap(e - q.turn), s0: pace(v, q.v0), s1: q.v1 > 1.5 ? cl(want / q.v1, .75, 1.3) : 1 }); A.free = true; A.dir = dir; A.v1 = q.v1 > 1.5 ? Math.min(want, q.v1 * A.s1) : Math.min(want, 2); A.end = w[0].d - .02; m.mvT = this.now + w[0].d / 1.16 + 1.3; return true;
  },
  /* ---------- الاحتكاك ---------- */
  // محاولة قطع: يمد رجله للكورة على حسب مكانها وسرعته
  poke(m) {
    if (!this.mv?.i) return 0; const v = m.speed, b = this.ball.p, c = Math.cos(m.yaw), s = Math.sin(m.yaw), dx = b.x - m.x, dz = b.z - m.z, bx = dx * c - dz * s, bz = dx * s + dz * c, w = best(m, this.mv.i, q => q.k[2] > .3 || Math.abs(q.v0 - v) > 3 ? 99 : Math.abs(q.v0 - v) * .25 + hyp(q.k[1] - bx, q.k[3] * pace(v, q.v0) - bz) * .9 + q.k[0], 3.2); if (!w) return 0;
    const q = w[0].mv, t0 = Math.max(0, q.k[0] - .15), A = m.move(w[0], { start: t0, fade: .07, rate: 1.25, s0: pace(v, q.v0), s1: .9 }); A.end = Math.min(w[0].d, q.k[0] + .16); A.v1 = v * .6; return (q.k[0] - t0) / 1.25;
  },
  // وقعة أو تعثّر: a اتجاه الخبطة في الملعب، hard وقعة كاملة
  tumble(m, a, hard) {
    if (!this.mv?.r) return false; const v = m.speed, r = wrap(a - m.yaw), w = best(m, this.mv.r, (q, k) => { if (!!q.ends !== !!hard || Math.abs(q.v0 - v) > 3.6) return 99; return Math.abs(q.v0 - v) * .3 + Math.abs(wrap(q.bp - r)) * .4 + Math.abs(q.turn) * .2 + (hard ? 0 : k.d * .6) + rnd() * .3; }, 6); if (!w) return false;
    const q = w[0].mv, A = m.move(w[0], { fade: .09, rate: hard ? 1.12 : 1.15, s0: pace(v, q.v0), s1: 1, hold: hard }); A.v1 = hard ? 0 : Math.min(v, q.v1) * .8; m.lies = hard ? q.ends : ''; return true;
  },
  rise(m) { const c = this.mv?.u?.find(k => k.mv.from === m.lies && !k.key.includes('~') && !/hold/.test(k.key)); if (!m.lies || !c) return false; m.move(c, { fade: .22, rate: 1.05 }).v1 = 0; m.down = c.d / 1.05 + .03; m.lies = ''; return true; }
};
