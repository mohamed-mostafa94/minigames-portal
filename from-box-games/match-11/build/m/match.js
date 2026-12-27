// محرّك الماتش: 11 ضد 11. الفريق 0 بيهاجم يمين (+x)، والفريق 1 شمال
import * as THREE from 'three';
import { Actor } from './anim.js';
import { PITCH, GOAL, BOX } from './stadium.js';
import { R, solveShot, solveLob, rollSpeed, stepFree } from './ball.js';
import { Keeper } from './keeper.js';
import { TRICK, trickAt, trickPose } from './tricks.js';
import { build } from './teams.js';
import { moves } from './moves.js';
import { HIT, meetAt, ahead, footTo, nearFoot, handsTo, palms, cradle } from './limbs.js';

export const HL = PITCH.L / 2, HW = PITCH.W / 2;
const cl = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, rnd = Math.random, hyp = Math.hypot, V3 = THREE.Vector3;
const wrap = a => ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI, gauss = () => (rnd() + rnd() + rnd() - 1.5) / .75;

// الخطط: [عمق، عرض] من ناحية مرمى الفريق
const D4 = [[-.70, -.72], [-.80, -.25], [-.80, .25], [-.70, .72]];
export const FORMS = {
  '4-3-3': [...D4, [-.24, -.40], [-.36, 0], [-.24, .40], [.34, -.68], [.46, 0], [.34, .68]],
  '4-4-2': [...D4, [-.14, -.74], [-.28, -.22], [-.28, .22], [-.14, .74], [.40, -.20], [.40, .20]],
  '4-2-3-1': [...D4, [-.42, -.22], [-.42, .22], [.06, -.66], [.02, 0], [.06, .66], [.46, 0]],
  '3-5-2': [[-.78, -.42], [-.83, 0], [-.78, .42], [-.14, -.84], [-.28, -.34], [-.42, 0], [-.28, .34], [-.14, .84], [.40, -.22], [.40, .22]],
  '5-3-2': [[-.64, -.80], [-.80, -.40], [-.83, 0], [-.80, .40], [-.64, .80], [-.24, -.42], [-.36, 0], [-.24, .42], [.38, -.22], [.38, .22]],
  '4-1-4-1': [...D4, [-.50, 0], [-.06, -.72], [-.14, -.25], [-.14, .25], [-.06, .72], [.45, 0]]
};

const pr0 = (M, m) => M.nearOpp(m)[0];
class Man extends Actor {
  constructor(model, lib, t, i) { super(model, lib); this.t = t; this.i = i; this.d = t ? -1 : 1; this.reset(); }
  reset() { Object.assign(this, { act: null, fade: 0, speed: 0, lean: 0, pitch: 0, rel: 0, mv: this.yaw, cool: 0, poke: .5, down: 0, trap: null, slow: 0, ai: rnd() * .3, da: 0, kick: null, job: '', tx: this.x, tz: this.z, sx: 0, sz: 0, runT: rnd(), sl: false, urgent: false, react: 0, sk: null, skc: 0, burst: 0 }); }
}
Object.defineProperties(Actor.prototype, { wx: { get() { return this.flip ? -this.x : this.x; } }, wz: { get() { return this.flip ? -this.z : this.z; } } });

const CK = 1.35;   // وقت ما اللاعب يوصل للركنية
export class Match {
  // o: {lib, models:[[11],[11]], ball, teams:[{squad(11), form, ment}], human, level, half, golden, on}
  constructor(o) {
    Object.assign(this, o); this.now = 0; this.pt = 0; this.clock = 0; this.part = 1; this.inj = 1 + rnd() * 1.4; this.addS = null; this.bp = -1; this.to = null; this.noT = null; this.ind = null; this.score = [0, 0]; this.stats = [0, 1].map(() => ({ shots: 0, on: 0, pass: 0, good: 0, poss: 0, fouls: 0, corners: 0, saves: 0 }));
    this.men = [0, 1].map(t => o.models[t].map((m, i) => { const a = i ? new Man(m, o.lib, t, i) : new Keeper(m, o.lib, t ? 1 : -1); a.pal = (m.userData.pal ??= palms(a)); a.t = t; a.i = i; a.d = t ? -1 : 1; a.info = o.teams[t].squad[i]; build(a, a.info); if (!i) a.skill = o.duo ? .80 : !o.human ? .72 + .27 * o.level : t ? .56 + .40 * o.level : .95 - .17 * o.level; return a; }));
    this.all = this.men.flat(); this.out = this.all.filter(m => m.i); this.H = [0, 1].map(t => (t ? o.duo : o.human) ? { t, inp: { x: 0, z: 0, sprint: false }, active: null, recv: null, swT: 0 } : null); this.owner = null; this.last = null; this.prev = null; this.path = []; this.tT = 0; this.tL = 0; this.tY = 0; this.rt = [0, .07]; this.offs = null; this.shot = null; this.lines = [0, 0];
    this.boost = [1.02, .85 + .17 * o.level]; if (!o.human || o.duo) this.boost = [1, 1];
    this.ball.on = { goal: s => this.goal(s), post: v => { this.on('post', v); if (this.shot) this.shot.post = 1; }, net: v => this.on('net', v), bounce: v => this.on('bounce', v) };
    if (!o.ghost) this.kickoff(o.first ?? 0);
  }
  F(t) { const T = this.teams[t]; return T.form === 'custom' && T.pts || FORMS[T.form] || FORMS['4-3-3']; }
  /* ---------- أدوات ---------- */
  get inp() { return this.H[0]?.inp; } set inp(v) { if (this.H[0]) this.H[0].inp = v; }
  get active() { return this.H[0]?.active; }
  setActive(m) { const h = this.H[m.t]; if (h) h.active = m; }
  setRecv(t, q) { const h = this.H[t]; if (h) { h.recv = q; if (q) h.active = q; } }
  noRecv() { for (const h of this.H) if (h) h.recv = null; }
  opp(t) { return this.men[1 - t]; }
  top(m, has, sp) { const e = m.info.energy, tired = e < .3 ? .84 + e * .53 : 1; return (has ? (sp ? 7.15 : 4.95) : (sp ? 7.7 : 5.6)) * (.86 + .19 * m.info.speed) * tired * this.boost[m.t] * (m.slow > 0 ? .5 : 1) * (m.burst > 0 ? 1.13 : 1); }
  nearOpp(m, x = m.x, z = m.z, keep = false) { let b = 99, w = null; for (const o of this.opp(m.t)) { if (!o.i && !keep) continue; if (o.down > 0) continue; const d = hyp(o.wx - x, o.wz - z); if (d < b) { b = d; w = o; } } return [b, w]; }
  predict() { const p = this.ball.p.clone(), v = this.ball.v.clone(), w = this.ball.w.clone(), o = []; for (let t = 0; t <= 3.2; t += .1) { o.push([t, p.x, p.y, p.z]); stepFree(p, v, w, .05); stepFree(p, v, w, .05); } return o; }
  eta(m, high = 1.15) { if (m.down > 0 || !this.path.length) return [9, m.wx, m.wz]; const s = 6.6 * this.boost[m.t]; for (const q of this.path) { if (q[2] > high && !(q[2] > 1.5 && q[2] < 2.25 && m.i)) continue; const d = hyp(q[1] - m.wx, q[3] - m.wz); if (Math.max(0, d - .55) / s + .12 <= q[0]) return [q[0], q[1], q[3]]; } const e = this.path.at(-1), d = hyp(e[1] - m.wx, e[3] - m.wz); return [Math.max(3.2, d / s), e[1], e[3]]; }
  // خط التسلل لكل فريق مهاجم
  offLine(t) { const d = t ? -1 : 1, xs = this.opp(t).filter(o => !(o.down > 2)).map(o => o.wx * d).sort((a, b) => b - a); return Math.max(xs[1] ?? HL, this.ball.p.x * d, 0); }

  /* ---------- الدورة ---------- */
  update(dt) {
    this.now += dt; this.pt += dt; const b = this.ball; if (this.phase === 'play' || this.phase === 'ready') { this.clock += dt; if (this.owner) this.stats[this.owner.t].poss += dt; }
    this.lines = [this.offLine(0), this.offLine(1)]; if (!this.owner && !b.held) this.path = this.predict();
    for (const t of [0, 1]) { this.rt[t] -= dt; if (this.rt[t] <= 0) { this.rt[t] = .14; this.roles(t); } }
    if (this.human && !this.H[1] && !this.idle && (this.adT = (this.adT || 0) - dt) <= 0) { this.adT = 4; const mn = this.minute(), df = this.score[1] - this.score[0], T = this.teams[1]; T.ment = mn > 60 && df < 0 ? 1 : mn > 75 && df > 0 ? -1 : 0; if (T.tac) T.tac.press = mn > 72 && df < 0 ? 2 : mn > 80 && df > 0 ? 0 : T.p0 ?? 1; }
    for (const h of this.H) if (h) this.pickActive(h, dt);
    for (const m of this.all) this.drive(m, dt);
    this.separate(dt); for (const m of this.all) { m.update(dt); if (m.sk) trickPose(m, m.sk.id, m.sk.t, m.sk.side); }
    for (const g of [this.men[0][0], this.men[1][0]]) g.root.updateMatrixWorld(true);
    if (this.owner?.gb) this.ballStep(this.owner, dt); for (const m of this.all) if (m.kick) { if (m.kick.hd) this.toHead(m, dt); else if (m.kick.hit) if (m.act?.mv) { if (m.act.mv.k && !b.held && this.owner === m) this.strikeBall(m, dt); } else this.toFoot(m, dt); m.kick.t -= dt; if (m.kick.t <= 0) { const k = m.kick; m.kick = null; k.fn(); } }
    b.step(dt, h => this.touch(h)); this.rules(dt);
  }
  separate() { const a = this.out; for (let i = 0; i < a.length; i++) for (let j = i + 1; j < a.length; j++) { const p = a[i], q = a[j]; if (p.down > 0 || q.down > 0) continue; const dx = q.x - p.x, dz = q.z - p.z, d2 = dx * dx + dz * dz; if (d2 > .42 || d2 < 1e-6) continue; const d = Math.sqrt(d2), k = (.65 - d) * .5; const nx = dx / d * k, nz = dz / d * k; if (p !== this.taker) { p.x -= nx; p.z -= nz; } if (q !== this.taker) { q.x += nx; q.z += nz; } } }

  /* ---------- توزيع الأدوار ---------- */
  spot(m, bx, bz, own) { const T = this.teams[m.t], f = this.F(m.t)[m.i - 1], tc = T.tac, me = (T.ment || 0) * 4 + (own || !tc ? 0 : (tc.press - 1) * 5), wd = tc ? [.80, 1, 1.13][tc.width] : 1; let X = own ? f[0] * HL * .76 + bx * .58 + 8 + me : f[0] * HL * .54 + bx * .52 - 6 + me * .7, Z = f[1] * HW * (own ? .92 * wd : .60) + bz * (own ? .08 : .36); if (f[0] < -.6) X = Math.min(X, own ? 8 : 0); return [cl(X, -HL + 7, HL - 5), cl(Z, -HW + 2, HW - 2)]; }
  roles(t) {
    const M = this.men[t], d = t ? -1 : 1, b = this.ball, O = this.owner, own = O?.t === t, bx = b.p.x * d, bz = b.p.z * d, F = M.filter(m => m.i && !(m.down > 0)); if (this.phase === 'goal' || this.phase === 'end') return;
    for (const m of F) { const [X, Z] = this.spot(m, bx, bz, own || (!O && this.last?.t === t)); m.fx0 = X; m.fz0 = Z; m.job = 'form'; m.urgent = false; m.tx = X * d; m.tz = Z * d; }
    const hd = this.H[t];
    if (!O && !b.held && this.phase === 'play') {      // كورة سايبة
      let c = null, e = null; for (const m of F) { if (this.offs?.has(m) && this.last?.t === t) continue; const q = this.eta(m); q[0] -= m === hd?.recv || m === this.to ? .35 : 0; if (!e || q[0] < e[0]) { e = q; c = m; } }
      if (c) { c.job = 'chase'; c.urgent = true; c.tx = e[1]; c.tz = e[2]; }
      const o = this.opp(t).filter(m => m.i).reduce((s, m) => Math.min(s, this.eta(m)[0]), 9); const theirs = this.last && this.last.t !== t; if (e && (theirs ? o < e[0] + .3 : o < e[0] - (this.to?.t === t ? .5 : .25))) this.defend(t, F.filter(m => m !== c), d, null); else this.support(t, F.filter(m => m !== c), d);
    } else if (own) { if (this.phase === 'play') O.i || O.foots && false ? this.support(t, F.filter(m => m !== O), d) : this.outlet(t, F, d); }
    else if (O && (O.i || O.foots) && this.phase === 'play') {      // ضغط وتغطية
      const gx = -HL * d, px = O.wx + (O.i ? Math.sin(O.yaw) * O.speed * .22 : 0), pz = O.wz + (O.i ? Math.cos(O.yaw) * O.speed * .22 : 0), gd = hyp(gx - px, pz) || 1, ux = (gx - px) / gd, uz = -pz / gd;
      const me = hd && this.manual(hd) ? hd.active : null, cost = m => hyp(m.x - px - ux * 1.2, m.z - pz - uz * 1.2) + ((m.x - px) * -d > 0 ? 0 : 2.2), S = F.filter(m => m !== me).sort((a, c) => cost(a) - cost(c)); let k = 0;
      if (!me || cost(me) > 8 || hd?.call) { const p = S[k++], ps = this.teams[t].tac?.press ?? 1; if (p && (ps || px * d < 4 || cost(p) < 5)) { p.job = 'press'; p.urgent = cost(p) > 2.5 && (cost(p) < 11 + (ps === 2 ? 8 : 0) || px * d < -14); const q = cost(p) < 2.6 ? .35 : 1; p.tx = px + ux * q; p.tz = pz + uz * q; } }
      const hi = this.teams[t].tac?.press === 2; if (px * d < (hi ? 44 : 16)) { const c = S[k++]; if (c) { c.job = hi && cost(c) < 13 ? 'press' : 'cover'; c.urgent = cost(c) > (hi ? 2.5 : 6); const q = hi ? 1.6 : Math.min(5, gd * .4); c.tx = px + ux * q; c.tz = pz + uz * q; } }
      this.defend(t, S.slice(k), d, O);
    } else if (O && !O.i) { this.defend(t, F, d, null); for (const m of F) { const lim = HL - BOX.d - (this.teams[t].tac?.press === 2 ? 4 : 8), X = m.tx * d; if (X > lim) m.tx = lim * d; if (m.x * d > lim + 1.5) { m.tx = lim * d; m.urgent = m.x * d > HL - BOX.d - 1; m.react = 0; } } }
  }
  // الحارس ماسك: المدافعين يفتحوا على الجنبين، والوسط ينزل ياخد الكورة
  outlet(t, F, d) {
    const line = this.lines[t], cb = F.filter(m => this.F(t)[m.i - 1][0] < -.6).sort((a, b) => this.F(t)[a.i - 1][1] - this.F(t)[b.i - 1][1]);
    for (const m of F) {
      const f = this.F(t)[m.i - 1], k = cb.indexOf(m); let X, Z; if (k >= 0) { const n = cb.length, wide = n > 3 && (k === 0 || k === n - 1); Z = wide ? Math.sign(f[1] || 1) * (HW - 5) : n === 1 ? 0 : (n > 3 ? (k - (n - 1) / 2) / ((n - 3) / 2 || 1) : k - (n - 1) / 2) * (n === 3 ? 15 : 13); X = -HL + (wide ? 18.5 : Math.abs(Z) < 4 ? 19 : 15.5); }
      else { X = f[0] < .1 ? -HL + 30 + (f[0] + .5) * 24 : Math.min(8 + f[0] * 10, line - .6); Z = f[1] * HW * .95; }
      let b = 9, w = null; for (const o of this.opp(t)) { if (!o.i) continue; const q = hyp(o.x * d - X, o.z - Z); if (q < b) { b = q; w = o; } } if (b < 5.5 && w) { const l = hyp(X - w.x * d, Z - w.z) || 1; X += (X - w.x * d) / l * (5.5 - b) * .6; Z += (Z - w.z) / l * (5.5 - b); }
      m.tx = cl(X, -HL + 9, HL - 5) * d; m.tz = cl(Z, -HW + 2.5, HW - 2.5); m.job = 'form'; m.urgent = hyp(m.tx - m.x, m.tz - m.z) > 7;
    }
  }
  // رقابة: كل مدافع ياخد أقرب مهاجم لمكانه
  defend(t, F, d, O) {
    const A = this.opp(t).filter(m => m.i && m !== O && m.x * d < 12).sort((a, b) => a.x * d - b.x * d), used = new Set();
    for (const a of A) { let w = null, c = 9; for (const m of F) { if (used.has(m)) continue; const q = hyp(m.fx0 - a.x * d, m.fz0 - a.z * d) * .7 + hyp(m.x - a.x, m.z - a.z) * .3; if (q < c) { c = q; w = m; } } if (!w) continue; used.add(w); const X = a.x * d, Z = a.z * d, g = hyp(HL + X, Z) || 1, near = X < -HL + 24 ? 1.6 : 4.2, tx = X - (HL + X) / g * near, tz = Z - Z / g * near, k = X < -HL + 26 ? .86 : this.human && !t ? .64 : .5; w.job = 'mark'; w.tx = lerp(w.fx0, tx, k) * d; w.tz = lerp(w.fz0, tz, k) * d; w.urgent = hyp(w.x - w.tx, w.z - w.tz) > 5 && X < 0; }
  }
  // تحركات من غير كورة: دوّر على مساحة فاضية
  support(t, F, d) {
    const O = this.owner, line = this.lines[t], bx = this.ball.p.x, bz = this.ball.p.z, brk = (this.ctr?.[t] || 0) > this.now;
    // أقرب اتنين للكورة يفتحوا زاوية تمريرة قصيرة، والباقي يجري ورا الدفاع أو يحافظ على شكله
    const near = O?.i && O.t === t ? F.filter(m => this.F(t)[m.i - 1][0] > -.79 || hyp(m.x - O.x, m.z - O.z) < 12).sort((a, b) => hyp(a.x - O.x, a.z - O.z) - hyp(b.x - O.x, b.z - O.z)).slice(0, 2) : [], fwd = d > 0 ? Math.PI / 2 : -Math.PI / 2; let taken = null;
    for (const m of near) {
      if ((m.showT = (m.showT || 0) - .14) > 0 && m.shown) { m.tx = m.sx; m.tz = m.sz; m.urgent = m.sr; m.job = 'run'; taken = [m.sx, m.sz]; continue; }
      let best = -99; for (const a of [-1.9, -1.35, -.85, -.4, .4, .85, 1.35, 1.9]) for (const D of [8, 12]) { const x = O.x + Math.sin(fwd + a) * D, z = O.z + Math.cos(fwd + a) * D, X = x * d; if (Math.abs(z) > HW - 1.5 || Math.abs(x) > HL - 3 || X > line - .4) continue; let op = 7; for (const o of this.opp(t)) if (o.i) op = Math.min(op, hyp(o.x - x, o.z - z)); const s = Math.min(op, 6) * .55 + cl(this.lane(t, bx, bz, x, z) * 4, -2, 2) - hyp(x - m.x, z - m.z) * .16 - Math.abs(a) * .35 - (taken && hyp(taken[0] - x, taken[1] - z) < 8 ? 2.2 : 0); if (s > best) { best = s; m.sx = x; m.sz = z; } }
      if (best < -90) { m.sx = m.fx0 * d; m.sz = m.fz0 * d; } m.showT = .42; m.shown = true; m.runT = .3; m.sr = hyp(m.sx - m.x, m.sz - m.z) > 4.5; m.tx = m.sx; m.tz = m.sz; m.urgent = m.sr; m.job = 'run'; taken = [m.sx, m.sz];
    }
    for (const m of F) {
      if (near.includes(m)) continue; m.shown = false; m.runT -= .14; const role = this.F(t)[m.i - 1][0]; if (m.runT > 0) { m.tx = m.sx; m.tz = m.sz; m.urgent = m.sr; m.job = 'run'; continue; }
      m.runT = .5 + rnd() * .6; let best = -99, bxz = [m.fx0, m.fz0], run = false; const n = role > -.6 ? 9 : 4;
      for (let k = 0; k < n; k++) {
        const tp = this.teams[t].tac?.pass ?? 1, deep = role > -.2 && k > (brk ? 1 : [6, 4, 2][tp]); let X = m.fx0 + (k ? (rnd() - .4) * (role > -.3 ? 13 : 6) : 0) + (deep ? brk ? 18 : 12 : 0), Z = cl(m.fz0 + (k ? (rnd() - .5) * 15 : 0), -HW + 1.5, HW - 1.5); X = cl(X, -HL + 6, Math.min(HL - 4, line + (deep && rnd() < .16 ? .9 : -.5)));
        const x = X * d, z = Z * d; let op = 9; for (const o of this.opp(t)) if (o.i) op = Math.min(op, hyp(o.x - x, o.z - z)); let mate = 9; for (const o of this.men[t]) if (o.i && o !== m) mate = Math.min(mate, hyp((o.tx + o.x) / 2 - x, (o.tz + o.z) / 2 - z));
        const ln = this.lane(t, bx, bz, x, z), db = hyp(x - bx, z - bz), s = Math.min(op, 6) * .55 + Math.min(mate, 8) * .32 + cl(ln * 4, -2, 2) * .55 + X * (brk ? .12 : .078) - hyp(X - m.fx0, Z - m.fz0) * (brk ? .05 : .085) - Math.abs(db - [11, 15, 21][tp]) * .035 - hyp(x - m.x, z - m.z) * .05;
        if (s > best) { best = s; bxz = [X, Z]; run = deep; }
      }
      m.sx = bxz[0] * d; m.sz = bxz[1] * d; m.sr = run || brk && role > -.4 || hyp(m.sx - m.x, m.sz - m.z) > 8.5; m.tx = m.sx; m.tz = m.sz; m.urgent = m.sr; m.job = 'run';
    }
  }
  // هامش الأمان بالثواني: الخصم هيوصل لخط التمريرة بعد الكورة بقد إيه
  lane(t, x0, z0, x1, z1) { const dx = x1 - x0, dz = z1 - z0, L = hyp(dx, dz) || 1; let m = .8; for (const o of this.opp(t)) { if (!o.i || o.down > 0) continue; const u = ((o.x - x0) * dx + (o.z - z0) * dz) / L; if (u < .4 || u > L + 2) continue; const p = Math.abs((o.x - x0) * dz - (o.z - z0) * dx) / L; m = Math.min(m, Math.max(0, p - .55) / 6.6 + .36 - Math.min(u, L) / 12.5); } return m; }

  /* ---------- اللاعب المتحكم فيه ---------- */
  manual(h) { return hyp(h.inp.x, h.inp.z) > .12 || h.inp.sprint; }
  pickActive(h, dt) {
    h.swT += dt; const O = this.owner, t = h.t, d = t ? -1 : 1, T = this.men[t]; if (this.phase === 'ready') { if (this.taker?.t === t) h.active = this.taker; if (h.active) return; }
    if (O?.t === t && O.i) { h.active = O; h.recv = null; return; } if (!O && h.recv && !(h.recv.down > 0)) { h.active = h.recv; return; } if (O) h.recv = null;
    const px = this.ball.p.x, pz = this.ball.p.z, c = m => (O ? hyp(m.x - px + d, m.z - pz) + ((m.x - px) * d > 1 ? 3 : 0) : this.eta(m)[0] * 6), S = T.filter(m => m.i && !(m.down > 0)).sort((a, b) => c(a) - c(b));
    if (!h.active || h.active.down > 0 || (S[0] !== h.active && h.swT > 1.1 && c(h.active) - c(S[0]) > 5)) { h.active = S[0]; h.swT = 0; }
  }
  switch(h) { const px = this.ball.p.x, pz = this.ball.p.z, S = this.men[h.t].filter(m => m.i && !(m.down > 0)).sort((a, b) => hyp(a.x - px, a.z - pz) - hyp(b.x - px, b.z - pz)); const k = S.indexOf(h.active); h.active = S[k === 0 ? 1 : k === 1 ? 2 : 0] || S[0]; h.swT = -1.2; }
  // أزرار اللاعب
  pass(hold = 0, t = 0) { if (this.corner(t)) return this.cornerKick(hold < .2 ? 0 : hold, t); if (this.gkOrder(t, hold > .32)) return; const h = this.H[t], m = h?.active; if (!m || m.sk) return; if (this.soon(h)) { h.buf = { k: 'pass', v: hold, at: this.now }; return; } if (this.so) return this.fire(.45, t); if (this.owner === m && !m.kick) { const a = hyp(h.inp.x, h.inp.z) > .12 ? Math.atan2(h.inp.x, h.inp.z) : m.yaw; this.aimPass(m, a, hold > .2, hold); } else if (this.owner?.t !== t || !this.owner?.i) this.switch(h); }
  fire(p, t = 0) {
    if (this.gkOrder(t, true)) return;
    const h = this.H[t], m = h?.active; if (!m || m.sk) return; if (this.soon(h)) { h.buf = { k: 'fire', v: p, at: this.now }; return; } const I = h.inp, d = m.d;
    if (this.owner === m && !m.kick) { if (this.corner(t)) return this.cornerKick(1, t); if (this.phase === 'ready' && this.dead.type === 'throw') return this.aimPass(m, hyp(I.x, I.z) > .12 ? Math.atan2(I.x, I.z) : Math.atan2((HL - 8) * d - m.x, -m.z), true); let z = cl(I.z * 1.55, -1, 1) * 3.2; if (Math.abs(I.z) < .22) z = (this.men[1 - t][0].wz > 0 ? -1 : 1) * 2.7; if (m.x * d < -5) return this.clear(m); this.shoot(m, p, z * d); }
    else if (this.owner?.t === 1 - t || !this.owner) this.challenge(m);
  }
  call(v, t = 0) { const h = this.H[t]; if (h) h.call = v; }
  // بينية: كورة في المساحة قدام زميل بيجري، ودوسة طويلة ترفعها
  thru(hold = 0, t = 0) {
    if (this.gkOrder(t, true)) return;
    const h = this.H[t], m = h?.active; if (m && this.soon(h)) { h.buf = { k: 'thru', v: hold, at: this.now }; return; } if (!m || m.sk || this.owner !== m || m.kick) return; if (this.so) return this.fire(.45, t); const I = h.inp, d = m.d, stick = hyp(I.x, I.z) > .12, a = stick ? Math.atan2(I.x, I.z) : d > 0 ? Math.PI / 2 : -Math.PI / 2; if (this.corner(t)) return this.cornerKick(1, t); if (this.phase === 'ready' && this.dead.type === 'throw') return this.aimPass(m, a, true);
    const sx = Math.sin(a), sz = Math.cos(a); let best = null; for (const q of this.men[t]) {
      if (!q.i || q === m || q.down > 0) continue; const off = q.x * d > this.lines[t] + .25 ? 2.4 : 0; for (const L of [6, 9, 12.5]) {
        const x = cl(q.x + (d * .85 + sx * .3) * L, -HL + 2, HL - 3), z = cl(q.z * .97 + sz * .4 * L, -HW + 1.2, HW - 1.2), D = hyp(x - m.x, z - m.z); if (D < 6 || D > 44) continue; const e = Math.abs(wrap(Math.atan2(x - m.x, z - m.z) - a)); if (e > .95) continue;
        const ta = hyp(x - q.x, z - q.z) / 7.2; let g = 1.4; for (const o of this.opp(t)) { if (o.down > 0) continue; g = Math.min(g, Math.max(0, hyp(o.wx - x, o.wz - z) - .6) / (o.i ? 6.9 : 6) + .3 - ta); } const s = -e * 2.4 + cl(g * 2.2, -1.5, 1.5) + cl(this.lane(t, m.x, m.z, x, z) * 3, -1.4, .8) + (x - m.x) * d * .035 - off - Math.abs(D - 18) * .012; if (!best || s > best.s) best = { s, q, x, z, ta, D };
      }
    }
    if (best) { best.q.react = 0; best.q.burst = 1.2; this.send(m, best.q, best.x, best.z, hold > .32, cl(best.ta + .12, best.D / 19, best.D / 6.5)); this.on('thru', { m, q: best.q }); } else this.send(m, null, cl(m.x + sx * 20, -HL + 1, HL - 1), cl(m.z + sz * 20, -HW + 1, HW - 1), hold > .32);
  }
  // مهارة: من غير نوع يبقى مهارة اللاعب المميزة
  skill(id, t = 0) { const h = this.H[t], m = h?.active; if (!m || this.owner !== m) return false; const g = hyp(h.inp.x, h.inp.z), e = g > .2 ? wrap(Math.atan2(h.inp.x, h.inp.z) - m.yaw) : 0; return this.trick(m, id || m.info.move, Math.abs(e) > .25 ? Math.sign(e) : 0); }
  trick(m, id, side = 0) {
    const K = TRICK[id]; if (!K || this.phase !== 'play' || this.owner !== m || m.kick || m.act && !m.act.mv || m.sk || m.skc > 0 || m.down > 0) return false; const b = this.ball.p; if (hyp(b.x - m.x, b.z - m.z) > 1.5 || b.y > .6) return false;
    const h = m.yaw, f = [Math.sin(h), Math.cos(h)], l = [f[1], -f[0]]; let D = null, bd = 9, near = 9; for (const o of this.opp(m.t)) { if (!o.i || o.down > 0) continue; const dx = o.x - m.x, dz = o.z - m.z, u = dx * f[0] + dz * f[1], w = dx * l[0] + dz * l[1], d = hyp(dx, dz); near = Math.min(near, d); if (u < -.4 || u > 4 || Math.abs(w) > 1.9) continue; if (d < bd) { bd = d; D = o; } }
    if (!side) { let L = 0; for (const o of this.opp(m.t)) { const dx = o.x - m.x, dz = o.z - m.z, d = hyp(dx, dz); if (d < 7) L += (dx * l[0] + dz * l[1]) / (1 + d); } const g = wrap(Math.atan2(HL * m.d - m.x, -m.z) - h); side = Math.abs(L) > .12 ? -Math.sign(L) : g > 0 ? 1 : -1; }
    const st = m.info.skill || 2, lv = this.H[D?.t] ? .5 : this.level, p = cl(.44 + .09 * st + (id === m.info.move ? .07 : 0) - .13 * Math.max(0, K.need - st) - ((D?.info.def ?? .7) - .7) * .7 - (lv - .5) * .34 + (bd > .95 && bd < 2.9 ? .06 : -.10), .12, .93), ok = !D || rnd() < p;
    if (m.act) { m.stop(.1); m.gb = null; } m.sk = { id, side, h, t: 0, ok, D, bd, v: cl(m.speed, 3.9, 5.4), x: m.x, z: m.z, bx: b.x, bz: b.z, dist: id === 'nut' && D && bd < 3.2 ? cl(bd, .9, 3.2) : 1.7 }; m.info.energy = Math.max(.06, m.info.energy - .015); if (this.H[m.t]) this.H[m.t].recv = null; this.on('skill', { m, id, ok, beat: !!D && ok, D }); return true;
  }
  tricking(m, dt) {
    m.trap = null; const s = m.sk, K = TRICK[s.id], b = this.ball, o = trickAt(s, s.t += dt, this.tk ??= {}), D = s.D, wx = m.x, wz = m.z, px = b.p.x, pz = b.p.z; m.withBall = false; m.x = o.x; m.z = o.z; m.yaw = o.yaw; m.lean = o.lean; m.pitch = 0; m.rel = 0; m.speed = cl(hyp(o.x - wx, o.z - wz) / dt, 2.5, 7.4); m.mv = o.yaw;
    if (D && !s.done && s.t > K.T * (s.id === 'rain' ? .24 : .42)) { s.done = 1; if (s.ok) { D.slow = 1.15; D.poke = 1.25; D.react = .6; D.cool = .8; D.mv = D.yaw; if (s.id === 'step' || s.id === 'elas') D.speed = Math.min(D.speed, 2.2); if (!D.act && rnd() < .6) this.tumble(D, D.yaw + s.side, false); } else if (hyp(D.x - o.bx, D.z - o.bz) < 1.9 && !D.act) { m.sk = null; m.slow = .7; m.cool = .7; m.skc = 1.2; m.lean = 0; b.p.set(o.bx, Math.min(o.by, .5), o.bz); this.release(m); this.last = D; this.passer = null; this.control(D); this.on('tackle', D); return; } }
    b.p.set(o.bx, o.by, o.bz); b.v.set(0, 0, 0); b.w.set((o.bz - pz) / dt / R, 0, -(o.bx - px) / dt / R); this.last = m;
    if (o.k >= 1) { const a = wrap(o.yaw); m.sk = null; m.skc = 1.0; m.yaw = m.mv = m.da = a; m.lean = 0; m.speed = 6.2; m.burst = s.ok ? 1.1 : .3; m.ai = .1; this.tT = 0; this.tY = a; b.p.y = R; b.v.set(Math.sin(a) * 6.8, 0, Math.cos(a) * 6.8); }
  }
  challenge(m) { if (m.act || m.down > 0 || this.phase !== 'play') return; const d = hyp(this.ball.p.x - m.x, this.ball.p.z - m.z); if (d < 1.7) this.tackle(m, 1.12); else if (d < 6 && m.speed > 2) this.slide(m); }

  /* ---------- حركة لاعب ---------- */
  steer(m, ax, az, want, dt, face = null) { m.stp = true;
    m.speed += cl(want - m.speed, -(want < .1 ? 12 : 10) * dt, (m.speed < 3 ? 9.5 : 5.6) * dt); m.withBall = this.owner === m;
    if (want < .06) { if (m.speed < .15) m.speed = 0; if (face !== null && m.speed < 1.2) m.yaw += cl(wrap(face - m.yaw), -5 * dt, 5 * dt); m.x += Math.sin(m.mv) * m.speed * dt; m.z += Math.cos(m.mv) * m.speed * dt; m.lean *= Math.exp(-8 * dt); if (m.speed === 0) { m.rel = 0; m.mv = m.yaw; } return 0; }
    const dir = Math.atan2(ax, az); let tr = 0;
    if (face !== null && want < 4.3 && Math.abs(wrap(dir - face)) > .85) { m.yaw += cl(wrap(face - m.yaw), -6 * dt, 6 * dt); m.mv += cl(wrap(dir - m.mv), -8 * dt, 8 * dt); m.rel = wrap(m.mv - m.yaw); }
    else { const e = wrap(dir - m.yaw), rate = lerp(11, 4.7, cl(m.speed / 7, 0, 1)); tr = cl(e * 9, -rate, rate); m.yaw += tr * dt; if (Math.abs(e) > 1.5) m.speed *= Math.exp(-3.6 * dt); m.mv += cl(wrap(m.yaw - m.mv), -14 * dt, 14 * dt); m.rel = 0; }
    m.lean += (cl(-tr * m.speed * .0105, -.24, .24) - m.lean) * Math.min(1, 9 * dt); m.pitch += (cl((want - m.speed) * .02, -.08, .07) - m.pitch) * Math.min(1, 6 * dt);
    m.x += Math.sin(m.mv) * m.speed * dt; m.z += Math.cos(m.mv) * m.speed * dt; m.x = cl(m.x, -HL - 2.5, HL + 2.5); m.z = cl(m.z, -HW - 2.5, HW + 2.5); const e = m.info; e.energy = Math.max(.06, e.energy - dt / (2 * this.half) * (m.speed > 5.6 ? 1.15 : m.speed > 2 ? .42 : .12) * (this.teams[m.t].tac?.press === 2 ? 1.18 : 1)); return tr;
  }
  // أنسب نقطة استلام: يستنى الكورة مكانه أو يتقدّم معاها، ويرجع لها بس لو فيه منافس هيخطفها
  meet(m) {
    const P = this.path, s = 6.6 * this.boost[m.t], O = this.opp(m.t), d = m.d, T = this.thruT && m === this.to; let best = null, bs = -99; for (let i = 0; i < P.length; i++) {
      const q = P[i]; if (q[2] > 1.3) continue; const D = hyp(q[1] - m.wx, q[3] - m.wz); let foe = 9; for (const o of O) { if (!o.i || o.down > 0) continue; foe = Math.min(foe, Math.max(0, hyp(o.x - q[1], o.z - q[3]) - .6) / 6.9 + .22 + Math.max(0, o.react) * .7); }
      if (Math.max(0, D - .5) / s + .08 <= q[0]) { const sc = -D * (T ? .12 : .36) + (q[1] - m.wx) * d * (T ? .5 : .3) - q[0] * .45 + cl((foe - q[0]) * 5, -4, .8); if (sc > bs) { bs = sc; best = [q[0], q[1], q[3]]; } } if (foe < q[0] - .15 && best) break;
    } return best || this.eta(m, 1.3);
  }
  // الكمبيوتر بيستلم ناحية المساحة الفاضية
  exitDir(m) { const g = Math.atan2((HL - m.x * m.d) * m.d, -m.z * .3), O = this.opp(m.t); let b = -9, w = g; for (let k = -3; k <= 3; k++) { const a = g + k * .6, x = m.x + Math.sin(a) * 4, z = m.z + Math.cos(a) * 4; let n = 6; for (const o of O) if (o.i && !(o.down > 0)) n = Math.min(n, hyp(o.x - x, o.z - z)); const s = n * .5 + Math.cos(k * .6) * 1.3 - Math.abs(wrap(a - m.yaw)) * .35 - (Math.abs(z) > HW - 1 ? 3 : 0); if (s > b) { b = s; w = a; } } return w; }
  // استلام التمريرة: يقابل الكورة بوشه، ولو جاية من وراه يجري جنبها وما تخبطش في ضهره
  receive(m, dt) {
    const b = this.ball, p = b.p, sp = hyp(b.v.x, b.v.z); if (sp < 3 || this.owner || b.held || b.inNet) return false;
    const ux = b.v.x / sp, uz = b.v.z / sp, rx = m.x - p.x, rz = m.z - p.z, al = rx * ux + rz * uz, lat = rx * uz - rz * ux; if (al < -.5 || al > 16 || Math.abs(lat) > 6) return false;
    const h = this.H[m.t], I = h?.inp, st = h?.active === m && hyp(I.x, I.z) > .3, dx = st ? I.x : m.d, dz = st ? I.z : -m.z * .012, run = (ux * dx + uz * dz) / (hyp(dx, dz) || 1), e = this.meet(m), ta = al / sp; m.react = 0;
    const nr = st ? Math.atan2(I.x, I.z) : this.exitDir(m); if (ta < .62 && ta > .04 && this.trapMove(m, nr, st ? this.top(m, true, I.sprint) : pr0(this, m) < 3 ? 4.6 : 2.6)) return true;
    const lead = (e[1] - m.x) * ux + (e[2] - m.z) * uz; if (run > .25 && al > -.4 && sp > m.speed + .4 && (this.thruT && m === this.to || lead > 5) && sp > 5) {      // بينية: يكمّل جريه والكورة تعدّي من جنبه، وياخدها قدامه
      const sd = Math.abs(lat) > .1 ? Math.sign(lat) : m.z * ux > 0 ? 1 : -1, k = cl((sd * .6 - lat) * .55, -1.1, 1.1); this.steer(m, ux + uz * k, uz - ux * k, al > 4 ? this.top(m, false, true) : cl(sp - (al > .2 ? 1.3 : .3), 2.6, this.top(m, false, true)), dt); return true;
    }
    const f0 = Math.atan2(p.x - m.x, p.z - m.z), x = e[1] - m.x, z = e[2] - m.z, d = hyp(x, z); if (d > 1.5 && ta > .5) { { const nd = d / Math.max(e[0] - .12, .12) * 1.12; this.steer(m, x, z, Math.min(this.top(m, false, nd > 4.8), Math.max(1.2, nd)), dt, f0); } return true; }
    // آخر لحظة: وشه للكورة، ورجله جاهزة
    const face = f0 + cl(wrap(Math.atan2(dx, dz) - f0), -.75, .75) * (ta < .45 ? 1 : .5), want = d < .16 ? 0 : Math.min(5, Math.max(.8, d / Math.max(.12, e[0]) * 1.15)); m.yaw += cl(wrap(face - m.yaw), -10 * dt, 10 * dt); m.speed += cl(want - m.speed, -15 * dt, 11 * dt);
    if (want) { m.mv += cl(wrap(Math.atan2(x, z) - m.mv), -13 * dt, 13 * dt); m.rel = wrap(m.mv - m.yaw); } else if (m.speed < .2) { m.speed = 0; m.rel = 0; m.mv = m.yaw; } else m.rel = wrap(m.mv - m.yaw); m.lean *= Math.exp(-8 * dt); m.x += Math.sin(m.mv) * m.speed * dt; m.z += Math.cos(m.mv) * m.speed * dt;
    if (!m.act && ta < .2 && ta > 0 && m.speed < 2.6 && Math.abs(lat) < .6 && Math.abs(wrap(face - m.yaw)) < .7) this.trapAnim(m, p.y); return true;
  }
  trapAnim(m, y) { if (y > .75 && y < 1.5) m.play('knee', { rate: 1.5, sx: 0, sz: 0, fade: .09, end: .6 }); else if (y < .75) m.play('recv', { rate: 1.45, sx: 0, sz: 0, fade: .09, end: .62 }); else return; m.act.soft = true; }
  // اللمسة الأولى: الكورة بتلف حوالين اللاعب لقدام رجله، مش بتعدّي من جسمه
  trapStep(m, dt) {
    const T = m.trap, b = this.ball, u = Math.min(1, (T.t += dt) / T.T), k = u * u * (3 - 2 * u), a = m.yaw + T.th * (1 - k), rr = Math.max(Math.abs(T.th) * (1 - k) > .9 ? .5 : .3, lerp(T.r, ahead(m.speed) * m.root.scale.x, k)), px = b.p.x, pz = b.p.z, x = m.wx + Math.sin(m.i ? a : a + (m.flip ? Math.PI : 0)) * rr, z = m.wz + Math.cos(m.i ? a : a + (m.flip ? Math.PI : 0)) * rr;
    b.p.set(x, lerp(T.y, R, k), z); b.v.set(0, 0, 0); b.w.set((z - pz) / dt / R, 0, -(x - px) / dt / R); if (u >= 1) { m.trap = null; m.ft = m.ft0 = null; this.tT = 0; this.tY = m.yaw; const v = m.i ? m.speed : 0; b.v.set(Math.sin(m.yaw) * v, 0, Math.cos(m.yaw) * v); }
  }
  // الكمبيوتر ضد لاعب حقيقي: السرعة والقرار على قد الصعوبة
  ez(t) { return this.human && !this.duo && t === 1; }
  soon(h) { return !!h && !this.owner && !this.ball.held && this.phase === 'play' && !!h.recv && h.active === h.recv && this.last?.t === h.t; }
  go(m, dt) { if (m.react > 0) { m.react -= dt; return void this.steer(m, Math.sin(m.mv), Math.cos(m.mv), m.speed * .97, dt); } const dx = m.tx - m.x, dz = m.tz - m.z, d = hyp(dx, dz), b = this.ball.p, face = Math.atan2(b.x - m.x, b.z - m.z), sp = m.urgent || d > 14, want = d < .35 ? 0 : Math.min(this.top(m, false, sp), Math.max(.8, d * (m.urgent ? 3 : 1.5))); if (d > 3 && this.phase === 'play' && (want >= 4.3 || Math.abs(wrap(Math.atan2(dx, dz) - face)) < .85) && this.turnRun(m, Math.atan2(dx, dz), want)) return; this.steer(m, dx, dz, want, dt, face); }
  drive(m, dt) {
    m.cool = Math.max(0, m.cool - dt); m.poke -= dt; if (m.slow > 0) m.slow -= dt; if (m.skc > 0) m.skc -= dt; if (m.burst > 0) m.burst -= dt; if (m.sk) { if (this.phase === 'play' && this.owner === m) return this.tricking(m, dt); m.sk = null; m.lean = 0; } if (!m.i) return this.gkDrive(m, dt);
    if (m.down > 0) { m.down -= dt; if (m.lies) { if (m.down < 1.05) this.rise(m); } else if (!m.act && m.down > .05 && m.down < 1.75) m.play('up', { rate: 1.05, sx: .3, sz: .3 }); return; }
    if (this.phase === 'ready' && m === this.taker) return this.takerDrive(m, dt); if (m.sl) this.sliding(m); if (m.act?.mv) return this.moving(m, dt); if (m.act && !m.act.soft) return;
    if (this.phase === 'goal') return this.party(m, dt);
    if (this.idle && m.t === 1) { if (this.owner?.t === 0 && hyp(m.x - this.owner.x, m.z - this.owner.z) < 2.6) return void this.steer(m, 0, 0, 0, dt, Math.atan2(this.owner.x - m.x, this.owner.z - m.z)); if (this.owner !== m) return void this.steer(m, m.hx - m.x, m.hz - m.z, hyp(m.hx - m.x, m.hz - m.z) > .6 ? 2.2 : 0, dt, -Math.PI / 2); }
    if (this.phase === 'dead' || this.phase === 'end') return this.steer(m, Math.sin(m.yaw), Math.cos(m.yaw), 0, dt);
    if (this.phase === 'ready') { const q = this.dead, opp = m.t !== q.t, R0 = q.type === 'throw' ? 2.5 : 9.3; if (q.type === 'goalkick') { const X = m.tx * m.d; if (opp && X > HL - BOX.d - 1) m.tx = (HL - BOX.d - 1.5) * m.d; return this.go(m, dt); } let x = m.tx, z = m.tz; if (opp) { const dx = x - q.x, dz = z - q.z, l = hyp(dx, dz) || 1; if (l < R0) { x = q.x + dx / l * R0; z = q.z + dz / l * R0; } } if (q.type === 'pen') return this.steer(m, 0, 0, 0, dt, Math.atan2(q.x - m.x, q.z - m.z)); m.tx = x; m.tz = z; m.urgent = false; return this.go(m, dt); }
    if (this.owner === m && m.trap) this.trapStep(m, dt); this.header(m); if (m.act && !m.act.soft) return; if (m.act?.soft && this.owner === m && (m.speed > 2.8 || !m.trap && m.act.t > .3)) m.stop(.16);
    const hd = this.H[m.t]; if (hd && m === hd.active) { const I = hd.inp, g = hyp(I.x, I.z);
      if (this.owner === m) { const sp = I.sprint && g > .3, want = Math.min(1, g) * this.top(m, true, sp); if (g > .3 && this.turnBall(m, Math.atan2(I.x, I.z), want)) return; this.steer(m, I.x, I.z, want, dt); return this.dribble(m, dt, g > .1 ? Math.atan2(I.x, I.z) : null, want); }
      if (!(hd.recv === m && !this.owner) && g > .12) { const w = Math.min(1, g) * this.top(m, false, I.sprint); if (this.turnRun(m, Math.atan2(I.x, I.z), w)) return; return void this.steer(m, I.x, I.z, w, dt); }
    }
    if (this.owner === m) return this.carrier(m, dt);
    if (!this.owner && (m === this.to || !this.to && m.job === 'chase' && this.last?.t === m.t) && this.receive(m, dt)) return;
    this.go(m, dt); if (m.job === 'press') this.pressing(m);
  }
  // الاحتفال بالجول
  party(m, dt) {
    const s = this.scorer, t = this.pt; if (m === s) {
      const c = m.info.cel ??= ['win', 'plane', 'slide', 'arms'][(m.info.id ?? m.i) % 4], fx = m.d * (HL - 4), fz = Math.sign(m.z || 1) * (HW - 5), dx = fx - m.x, dz = fz - m.z, far = hyp(dx, dz) > 3; if (m.act && m.act.key !== 'win' && m.act.key !== 'slide' && m.act.key !== 'sajda') return;
      if (t < .55) return void this.steer(m, m.fx, m.fz, 2, dt); if (c === 'win') { if (!m.won) { m.won = true; m.speed = 0; m.yaw = .35; m.play('win', { fade: .3, start: .5, end: 5.5 }); } return; }
      if (c === 'plane') { const a = Math.atan2(dx, dz) + Math.sin(t * 2.6) * .5; return void (far ? this.steer(m, Math.sin(a), Math.cos(a), 6, dt) : this.steer(m, 0, 0, 0, dt, 0)); }
      if (c === 'slide') { if (!m.won && t < 1.7) return void this.steer(m, dx, dz, 6.6, dt); if (!m.won) { m.won = true; m.play('slide', { fade: .1, rate: .8, sz: 1.1, sx: 0, end: 1.2 }); return; } if (!m.act) this.steer(m, 0, 0, 0, dt, 0); return; }
      if (c === 'sajda') { if (!m.won && t < 1.1) return void this.steer(m, dx, dz, 5.2, dt); if (!m.won && m.speed > .9) return void this.steer(m, m.fx, m.fz, 0, dt); if (!m.won) { m.won = true; m.speed = 0; m.play('sajda', { fade: .22, sx: 0, sz: 0, hold: true }); } return; }
      return void (t < 1.5 ? this.steer(m, dx, dz, 5, dt) : this.steer(m, 0, 0, 0, dt, .1));
    }
    const mate = m.t === s?.t, d = hyp(m.x - s.x, m.z - s.z);
    // أقرب اتنين من زمايله يسجدوا جنبه
    if (mate && s.info.cel === 'sajda' && (m.act?.key === 'sajda' || s.act?.key === 'sajda' && s.act.t < 2.2 && d < 3.4 && d > 1.1 && !m.act && this.men[m.t].filter(q => q !== s && q.act?.key === 'sajda').length < 2)) { if (!m.act) { m.yaw = s.yaw; m.speed = 0; m.play('sajda', { fade: .22, start: .1, sx: 0, sz: 0, hold: true }); } return; } this.steer(m, s.x - m.x, s.z - m.z, mate && d > 2.2 && t > .7 ? Math.min(6.2, d) : 0, dt, mate ? Math.atan2(s.x - m.x, s.z - m.z) : null);
  }
  // كل لمسة بتيجي مع خطوة: الكورة توصل قدام القدم في اللحظة اللي بتتمد فيها، وبعدها تسبقه شوية وترجع له
  dribble(m, dt, dir, want) {
    if (m.trap || m.gb) return; const b = this.ball, p = b.p, d = hyp(p.x - m.x, p.z - m.z); if (d > 1.9) { this.release(m); return; } this.tT -= dt; if (m.kick) return; const k = m.root.scale.x;
    if (m.speed < .5) { const c = Math.cos(m.yaw), f = ahead(0) * k; b.v.set((m.x + m.fx * f - c * .09 - p.x) * 7, 0, (m.z + m.fz * f + m.fx * .09 - p.z) * 7).clampLength(0, 3.4); p.y = lerp(p.y, R, Math.min(1, 9 * dt)); this.tT = 0; m.ft = null; return; }
    const turn = Math.abs(wrap(m.yaw - this.tY)), was = this.tT <= 0;
    if (was || (turn > .36 && this.tT < this.tL - .1)) { const [T, side] = m.step1(was ? .27 : .14); this.tT = this.tL = T; this.tY = m.yaw; p.y = R; if (was && m.ft) this.on('touch', m); m.ft0 = m.ft; m.ft = { s: side, at: this.now + T }; }
    // تصليح مستمر عشان الكورة تقابل القدم بالظبط
    const T = Math.max(this.tT, dt), aim = dir !== null ? m.yaw + cl(wrap(dir - m.yaw), -.5, .5) * Math.min(1, T * 2.2) : m.yaw, v = lerp(m.speed, Math.max(want, m.speed * .7), Math.min(.5, T)), f = ahead(v) * k, lt = (m.ft?.s === 'Left' ? .075 : -.075) * k, s1 = Math.sin(aim), c1 = Math.cos(aim), nx = m.x + s1 * (v * T + f) + c1 * lt - p.x, nz = m.z + c1 * (v * T + f) - s1 * lt - p.z, l = hyp(nx, nz) || 1, D = l / T, ac = 1.9 + .1 * D + 3, v0 = Math.min(D + ac * T * .5, D * 1.6 + 2.5), g = T < .05 ? 1 : 1 - Math.exp(-14 * dt);
    b.v.x -= b.v.x * Math.min(1, 3 * dt / Math.max(1, b.v.length())); b.v.z -= b.v.z * Math.min(1, 3 * dt / Math.max(1, b.v.length())); b.v.x += (nx / l * v0 - b.v.x) * (was ? 1 : g); b.v.z += (nz / l * v0 - b.v.z) * (was ? 1 : g); b.v.y = 0;
  }
  // الكورة والقدم يتقابلوا في لحظة الضربة: في اللعب الكورة بتروح للقدم، وفي الضربات الثابتة اللاعب بيظبط خطوته
  toFoot(m, dt) {
    const b = this.ball, K = m.kick, q = this.mt ??= {}; if (!K || !K.hit || b.held) return; const f = m.i ? 1 : m.flip ? -1 : 1, T = Math.max(K.t, dt), e = m.i && m.turn !== undefined && K.st !== 1 ? wrap(m.turn - m.yaw) : 0; if (e) m.yaw += e * Math.min(1, dt / T); if (!meetAt(m, T, q)) return; const ex = b.p.x * f - q.x, ez = b.p.z * f - q.z;
    if (K.st) { const u = Math.min(1, dt / T), l = Math.min(1, 5 * dt / Math.max(1e-4, hyp(ex, ez) * u)); m.x += ex * u * l; m.z += ez * u * l; return; } if (hyp(ex, ez) > 1.5) return; b.v.set(-ex * f / T, 0, -ez * f / T).clampLength(0, 17); b.p.y = lerp(b.p.y, R, Math.min(1, dt / T));
  }
  // آخر ظبط قبل الرسم: القدم على الكورة، والإيدين حواليها
  limbs() {
    const b = this.ball, t = this.now; this.lk = null; const hd = b.held || this.heldBy ? this.owner || this.taker : null;
    if (hd) { const w = cl((t - (hd.hw ?? 0)) / .14, 0, 1); if (!(t - (hd.hw ?? 0) < 0)) { if (hd.act?.key === 'gkKick') handsTo(hd, b.p, w * cl((1.62 - hd.act.t) / .14, 0, 1), 'Left'); else if (hd.one) { const u = cl((t - (hd.oneAt ?? -9)) / .2, 0, 1); handsTo(hd, b.p, w * .9, 'Right'); if (u < 1) handsTo(hd, b.p, w * (1 - u), 'Left'); } else handsTo(hd, b.p, w); } }
    for (const m of this.all) {
      if (m.off || m.sk || !m.root.visible) continue; const dx = b.p.x - m.wx, dz = b.p.z - m.wz; if (dx * dx + dz * dz > 3.2 || m === hd && m.act?.key !== 'gkKick') continue; let s = '', w = 0; const h = HIT[m.act?.key], G = m.act?.mv;
      if (G?.k && G.k[2] < .4 && G.t !== 'i' && (this.owner === m || this.last === m)) { const u = (m.act.t - m.act.tk) / m.act.rate; s = G.f; w = u < 0 ? cl(1 + u / .12, 0, 1) : cl(1 - u / .05, 0, 1); if (u > 0 && hyp(dx, dz) > 1.3) w = 0; }
      else if (h && (this.owner === m || this.last === m)) { const u = (m.act.t - h.t) / m.act.rate; s = 'Right'; w = u < 0 ? cl(1 + u / .13, 0, 1) : cl(1 - u / .045, 0, 1); if (u > 0 && hyp(dx, dz) > 1.15) w = 0; }
      else if (this.owner === m && m.trap) { s = m.trap.s ??= nearFoot(m, b.p); w = b.p.y < .7 ? cl(m.trap.t / .05, 0, 1) * cl((m.trap.T + .1 - m.trap.t) / .1, 0, 1) : 0; }
      else if (this.owner === m && !m.act && m.ft) { const a = m.ft.at - t, c = m.ft0 ? t - m.ft0.at : 9; if (a < .13) { s = m.ft.s; w = 1 - Math.max(0, a) / .13; } else if (c < .07) { s = m.ft0.s; w = 1 - c / .07; } }
      else if (this.ghosty && this.owner === m && !m.act && b.p.y < .4) { s = nearFoot(m, b.p); w = .75; }
      if (s && w > .03) { w = w * w * (3 - 2 * w); footTo(m, s, b.p, w); this.lk = [this.all.indexOf(m), s === 'Left' ? 0 : 1, w]; }
    }
  }

  /* ---------- ذكاء حامل الكورة ---------- */
  shotVal(m) { const X = m.x * m.d, Z = m.z * m.d, w = GOAL.w / 2, dx = Math.max(1, HL - X), ang = Math.atan((w - Z) / dx) - Math.atan((-w - Z) / dx), gd = hyp(dx, Z); let bl = 0; for (const o of this.opp(m.t)) { if (!o.i || o.down > 0) continue; const ox = o.x * m.d - X, oz = o.z * m.d - Z; if (ox < .4 || ox > dx) continue; const zz = oz + (Z * ox / dx); if (Math.abs(zz) < .55 + ox * .07) bl += ox < 6 ? 1 : .6; } return ang * 2.3 - bl * .26 - Math.max(0, gd - 19) * .06; }
  options(m, keep = true) {
    const d = m.d, L = this.lines[m.t], X0 = m.x * d, o = [], pr0 = this.nearOpp(m)[0], brk = (this.ctr?.[m.t] || 0) > this.now; for (const q of this.men[m.t]) {
      if (q === m || q.down > 0 || (!q.i && !keep)) continue; const D0 = hyp(q.wx - m.x, q.wz - m.z); if (D0 < 3.5 || D0 > 42) continue; if (q.i && q.x * d > L + .15 && this.dead?.type !== 'throw') continue;
      const T = Math.min(1.5, D0 / 12.5), sp = q.i ? q.speed : 0, x = cl(q.wx + Math.sin(q.mv || 0) * sp * T * .95 + (q.sr && q.job === 'run' && q.x * d > 0 ? d * 1.5 : 0), -HL + 1, HL - 1.5), z = cl(q.wz + Math.cos(q.mv || 0) * sp * T * .85, -HW + .8, HW - .8), D = hyp(x - m.x, z - m.z), [op] = this.nearOpp(m, x, z); let ln = this.lane(m.t, m.x, m.z, x, z), lob = false; if (ln < 0 && D > 21 && op > 6) { lob = true; ln = .1; } else if (ln < .02 && q.i && X0 > HL - 20 && Math.abs(m.z) > 11 && x * d > HL - 15 && Math.abs(z) < 9 && op > 1.1) { lob = true; ln = .1; }
      const prog = (x - m.x) * d, s = cl(ln * 4, -3, 1.6) * 1.05 + Math.min(op, 7) * .20 + prog * (prog > 0 ? (brk ? .15 : .115) * (this.ez(m.t) ? .6 + .45 * this.level : 1) : X0 < -HL + 26 ? .10 : .15) - D * .018 - (lob ? D > 21 ? 1.9 : .9 : 0) - (q.i ? 0 : pr0 < 2.6 && X0 < -HL + 34 ? 1.3 : 2.4) + (x * d > HL - 20 ? .5 : 0) - (x * d < -HL + 24 && Math.abs(z) < 13 && X0 < -HL + 30 ? .8 : 0) + (q.i && x * d > HL - 24 && X0 > HL - 36 ? cl(this.shotVal({ x, z, d, t: m.t }), 0, .9) * 1.9 : 0); o.push({ q, x, z, D, s, lob, ln, op });
      if (q.i && !this.dead?.w0 && q.x * d > L - 6 && q.x * d < HL - 12 && X0 > -8) {           // بينية ورا الدفاع
        const X2 = Math.min(q.x * d + 8 + rnd() * 4, HL - 8), z2 = cl(q.z * .86, -HW + 3, HW - 3), x2 = X2 * d, D2 = hyp(x2 - m.x, z2 - m.z), ta = hyp(x2 - q.x, z2 - q.z) / 7.1; let mg = 1.2; for (const e of this.opp(m.t)) { if (e.down > 0) continue; mg = Math.min(mg, Math.max(0, hyp(e.wx - x2, e.wz - z2) - .5) / (e.i ? 6.9 : 6) + .34 - ta); }
        const l2 = this.lane(m.t, m.x, m.z, x2, z2); if (mg > .05 && l2 > -.10 && D2 < 34 && D2 / ta > 6) o.push({ q, x: x2, z: z2, D: D2, s: 1.2 + mg * 1.2 + (X2 - m.x * d) * .065, lob: false, ln: Math.max(.03, l2), op: 5, T: ta + .12, thru: true });
      }
    } return o.sort((a, b) => b.s - a.s);
  }
  carrier(m, dt) {
    const d = m.d, X = m.x * d, Z = m.z * d, gd = hyp(HL - X, Z), [pr] = this.nearOpp(m), lv = m.t === 0 && !this.human ? .6 : this.level * 1.05; m.ai -= dt;
    if (pr < 2.5 && pr > .9 && !m.kick && (m.info.skill || 1) >= 3 && !(m.skc > 0) && X > -20 && rnd() < dt * (.25 + .5 * lv) * (m.info.skill - 2) && this.trick(m, rnd() < .6 ? m.info.move : 'step')) return;
    if (m.ai <= 0 && !m.kick) {
      m.ai = .14 + rnd() * .26 * (1.45 - lv); const sv = this.shotVal(m);
      const bar = .37 - .20 * lv - (gd < 16 ? .16 : 0) + rnd() * .26, blast = gd > 17 && gd < 29 && pr > 1.8 && Math.abs(Z) < 15 && rnd() < .02 + .07 * lv;
      if (gd < 28 && (sv > bar || blast || gd < 7.5)) { const k = this.opp(m.t)[0], z = (k.wz * d > Z * .1 ? -1 : 1) * (1.7 + rnd() * 2.0); return this.shoot(m, cl(.27 + gd * .0135 + rnd() * .25, .32, .95), z * d); }
      m.heldT = (m.heldT || 0); const O = this.options(m), b = O[0], deep = X < -HL + 22, safe = b && b.ln > (deep ? .13 : gd < 30 ? .02 : .05), prog = b ? (b.x - m.x) * d : 0;
      if (b && ((pr < 1.9 && (safe || b.s > 1.7)) || (safe && prog > 5 && rnd() < (b.thru ? .3 + .6 * lv : .24 + .32 * lv)) || (safe && prog > -4 && this.now - m.gotT > 2.2 && rnd() < .5))) { const c = O.length > 1 && O[1].ln > .02 && O[1].s > b.s - .3 && rnd() < .3 ? O[1] : b; return this.send(m, c.q, c.x, c.z, c.lob, c.T); }
      if (deep && (pr < 1.5 && rnd() < .45 || pr < 2.6 && Math.abs(Z) < 14 && rnd() < .4)) return this.clear(m);
      let best = -9; const g = Math.atan2((HL - X) * d, -m.z * (X > 10 ? .8 : .25)); for (let k = -4; k <= 4; k++) { const a = g + k * .42, sx = Math.sin(a), sz = Math.cos(a); let c = 6; for (const o of this.opp(m.t)) { if (!o.i || o.down > 0) continue; const ox = o.x - m.x, oz = o.z - m.z, u = ox * sx + oz * sz; if (u < -.5 || u > 7) continue; c = Math.min(c, Math.abs(ox * sz - oz * sx) + u * .30); } const ex = m.x + sx * 5, ez = m.z + sz * 5, s = c * .50 + Math.cos(k * .42) * 2.1 - (Math.abs(ez) > HW - 1 ? 3 : 0) - (Math.abs(ex) > HL - 1 ? 2 : 0) - Math.abs(wrap(a - m.yaw)) * .22; if (s > best) { best = s; m.da = a; m.free = c; } }
    }
    const want = this.top(m, true, m.free > 2.7 && pr > 1.9); if (this.turnBall(m, m.da, want)) return; this.steer(m, Math.sin(m.da), Math.cos(m.da), want, dt); this.dribble(m, dt, m.da, want);
  }
  pressing(m) { if (m.poke > 0 || this.phase !== 'play') return; const O = this.owner; if (!O || O.t === m.t || !O.i && !O.foots) return; const d = hyp(this.ball.p.x - m.x, this.ball.p.z - m.z), lv = this.H[m.t] ? .68 : this.level; if (d < 1.35) { m.poke = .46; if (rnd() < .07 + .42 * lv) this.tackle(m, .44 + .54 * lv); } else if (d > 1.8 && d < 3 && m.speed > 5 && rnd() < .012) this.slide(m); }

  /* ---------- قطع الكورة ---------- */
  // جاي منين؟ 1 من ورا بالظبط، 0 من الجنب، -1 من قدام
  from(m, O) { const sg = O.flip ? -1 : 1, dx = O.wx - m.wx, dz = O.wz - m.wz, l = hyp(dx, dz) || 1; return (dx * O.fx * sg + dz * O.fz * sg) / l; }
  hack(m, O, how) { this.trip(O, m); this.stats[m.t].fouls++; this.foul(m, O, how); }
  tackle(m, k = 1) {
    const O = this.owner, b = this.ball; m.poke = .75; const pk = this.poke(m); if (!pk) { m.play('kick2', { fade: .07, rate: 1.1 }); m.act.glide = m.speed * .8; } if (!O) { return; } if (O.t === m.t || !O.i && !O.foots) return;
    const gap = hyp(b.p.x - O.wx, b.p.z - O.wz), bk = this.from(m, O) > .5, p = cl((.34 + cl((gap - .5) * .7, 0, .34) + (m.info.def - .7) * .5) * k * (bk ? .5 : 1), .06, .88);
    m.kick = { t: pk || .1, fn: () => { if (this.owner !== O || this.phase !== 'play' || hyp(b.p.x - m.x, b.p.z - m.z) > 1.7) return; const fr = this.from(m, O); if (rnd() < (O.sk ? O.sk.ok ? .04 : p * .7 : p)) { if (O.i && fr > .55 && rnd() < .3) return this.hack(m, O, 'back'); this.release(O); O.cool = .75; O.slow = .5; const a = m.yaw + (rnd() - .5) * 1.2, v = 3 + rnd() * 3.5; b.v.set(Math.sin(a) * v, .3, Math.cos(a) * v); m.cool = .08; this.last = m; this.mark(m); this.on('tackle', m); } else { m.slow = .55; if (O.i && !O.sk && rnd() < (fr > .55 ? .5 : fr > 0 ? .2 : .1)) this.hack(m, O, fr > .55 ? 'back' : ''); } } };
  }
  slide(m) { m.play('slide', { fade: .08, rate: 1.2, sz: .85, sx: 0 }); m.sl = true; m.hit = false; m.poke = 2; m.info.energy = Math.max(.06, m.info.energy - .012); this.on('slide', m); }
  sliding(m) {
    const A = m.act, b = this.ball; if (!A || A.key !== 'slide' || A.t > .62) { m.sl = false; return; } const tx = m.x + m.fx * .85, tz = m.z + m.fz * .85, O = this.owner;
    if (!m.hit && !b.held && b.p.y < .6 && hyp(b.p.x - tx, b.p.z - tz) < .85) { m.hit = true; if (O) { if (O.i && hyp(O.x - m.x, O.z - m.z) < 1.6) { const fr = this.from(m, O); if (fr > .45 || rnd() < (fr > 0 ? .4 : .18)) return this.hack(m, O, fr > .45 ? 'slide' : ''); O.slow = .7; } this.release(O); O.cool = 1; } const a = m.yaw + (rnd() - .5) * .8; b.v.set(Math.sin(a) * 8, .8, Math.cos(a) * 8); this.last = m; this.mark(m); this.to = null; this.on('tackle', m); }
    for (const o of this.opp(m.t)) if (o.i && !m.hit && !(o.down > 0) && hyp(o.x - m.x - m.fx * .4, o.z - m.z - m.fz * .4) < .62) { m.hit = true; if (this.phase === 'play') this.hack(m, o, this.from(m, o) > .45 ? 'slide' : 'late'); else this.trip(o, m); }
  }
  trip(o, by) { if (this.owner === o) this.release(o); o.kick = null; o.gb = null; o.down = 2.9; if (this.tumble(o, by ? Math.atan2(o.x - by.x, o.z - by.z) : o.yaw, true)) return; o.play('trip', { rate: 1.25, sz: .55, sx: .5, fade: .08 }); }
  foul(m, o, how = '') {
    // إتاحة الفرصة: زميله قريب من الكورة والهجمة ماشية، الحكم يسيب اللعب ثانية ويشوف
    if (how !== 'slide' && how !== 'done' && !this.adv && !(o.x * o.d > HL - BOX.d && Math.abs(o.z) < BOX.w) && o.x * o.d > 16) { const b = this.ball.p, q = this.men[o.t].filter(k => k.i && k !== o && !(k.down > 0)).map(k => hyp(k.x - b.x, k.z - b.z)).sort((a, c) => a - c)[0], e = this.opp(o.t).filter(k => k.i && k !== m).map(k => hyp(k.x - b.x, k.z - b.z)).sort((a, c) => a - c)[0]; if (q < 6 && q < e - 2.5) { this.adv = { m, o, at: this.now, x: o.x, z: o.z, own: false }; return; } }
    const t = o.t, d = o.d, pen = o.x * d > HL - BOX.d && Math.abs(o.z) < BOX.w; let card = ''; const last = o.x * d > 14 && !this.men[m.t].some(q => q.i && q !== m && !(q.down > 0) && q.x * d > o.x * d + 1), r = rnd(); const hard = how === 'slide' ? .62 : how === 'late' ? .45 : how === 'back' ? .26 : .1; if (last && r < .32 || r < (how === 'slide' ? .05 : .006)) card = 'red'; else if (r < hard) { m.info.cards = (m.info.cards || 0) + 1; card = m.info.cards > 1 ? 'second' : 'yellow'; } if (card === 'red' && pen) card = 'yellow'; if (card === 'red' || card === 'second') m.off = true; this.inj += card ? .5 : .15; this.on('foul', { m, o, pen, card, how }); this.stop(pen ? 'pen' : 'free', t, pen ? (HL - BOX.spot) * d : cl(o.fx1 ?? o.x, -HL + 1, HL - 1), pen ? 0 : cl(o.fz1 ?? o.z, -HW + 1, HW - 1), card ? 3.8 : 2.1); o.fx1 = o.fz1 = undefined; }

  /* ---------- التمرير والتسديد ---------- */
  release(m) { m.trap = m.gb = null; if (!m.i) m.busyT = .7; if (this.owner === m) { this.owner = null; m.foots = false; } }
  // رفعية: كل ما الدوسة تطول، الكورة تروح أبعد. ومن الجنب جوه آخر الملعب بتبقى عرضية ذكية
  aimPass(m, a, lob, hold = 0) {
    const want = lob ? hold ? 13 + 33 * cl((hold - .2) / .75, 0, 1) : 24 : 13; if (lob && this.phase === 'play' && this.wide(m) && Math.cos(wrap(a - Math.atan2((HL - 7) * m.d - m.x, -m.z))) > .1 && this.cross(m, a, hold)) return;
    let best = null; const thr = this.dead?.type === 'throw' && this.phase === 'ready'; for (const q of this.men[m.t]) { if (q === m || q.down > 0) continue; const D0 = hyp(q.wx - m.x, q.wz - m.z); if (D0 < (lob && hold ? Math.max(9, want * .6) : 2.5) || D0 > (thr ? 24 : 50)) continue; const T = Math.min(1.6, D0 / 13), sp = q.i ? q.speed : 0, x = cl(q.wx + Math.sin(q.mv || 0) * sp * T * .85, -HL + 1, HL - 1.5), z = cl(q.wz + Math.cos(q.mv || 0) * sp * T * .85, -HW + .8, HW - .8), e = Math.abs(wrap(Math.atan2(x - m.x, z - m.z) - a)); if (e > 1.0) continue; const D = hyp(x - m.x, z - m.z), s = -e * 2.6 - Math.abs(D - want) * (lob && hold ? .085 : D > 20 && !lob ? .05 : .028) + cl(this.lane(m.t, m.x, m.z, x, z) * 4, -2, 2) * .26 - (q.i ? 0 : .9); if (!best || s > best.s) best = { s, q, x, z }; }
    if (best) this.send(m, best.q, best.x, best.z, lob); else { const D = lob ? want : 15; this.send(m, null, cl(m.x + Math.sin(a) * D, -HL + 1, HL - 1), cl(m.z + Math.cos(a) * D, -HW + 1, HW - 1), lob); }
  }
  wide(m) { return m.x * m.d > HL - 32 && Math.abs(m.z) > 12; }
  // مين أحسن واحد ياخد العرضية: بعيد عن المدافعين والحارس، وبيسبق للكورة
  heads(m, X, Z, near = 60) {
    const d = m.d, L = this.phase === 'ready' ? HL : this.lines[m.t], O = []; for (const q of this.men[m.t]) { if (!q.i || q === m || q.off || q.down > 0 || q.x * d < HL - 24 || q.x * d > L + .3) continue; const D = hyp(q.x - m.x, q.z - m.z), T = cl(.62 + D * .031, .8, 2), run = cl(T - .35, .3, 1.5) * 5.4, gx = X === null ? (HL - 7.2) * d : X, gz = X === null ? cl(q.z * .75, -5.5, 5.5) : Z, dx = gx - q.x, dz = gz - q.z, l = hyp(dx, dz) || 1, r = Math.min(l, run), x = q.x + dx / l * r, z = q.z + dz / l * r; let op = 9; for (const o of this.opp(m.t)) if (o.i && !(o.down > 0)) op = Math.min(op, hyp(o.wx - x, o.wz - z) + Math.max(0, hyp(o.wx - q.x, o.wz - q.z) - 1) * .25); const kp = HL - x * d < 4.5 && Math.abs(z) < 4 ? 2.4 : 0, off = hyp(gx - x, gz - z), s = Math.min(op, 4.5) * .75 - kp - Math.abs(z) * .07 - Math.max(0, HL - x * d - 11) * .16 - off * (X === null ? 0 : near === 0 ? .5 : .3) + (q.info.aim || .7) * .8; O.push({ q, x, z, s }); } return O.sort((a, b) => b.s - a.s);
  }
  // باقي المهاجمين بيتحركوا: واحد للقايم القريب، وواحد للبعيد، وواحد على حدود المنطقة
  attack(m, k) { const d = m.d, sd = Math.sign(m.z || 1), P = [[HL - 4.6, sd * 2.6], [HL - 6, -sd * 4.4], [HL - 14, 0]]; const F = this.men[m.t].filter(q => q.i && q !== m && q !== k.q && !q.off && !(q.down > 0) && q.x * d > HL - 26); for (const [X, Z] of P) { const q = F.sort((a, b) => hyp(a.x - X * d, a.z - Z) - hyp(b.x - X * d, b.z - Z)).shift(); if (!q) break; q.runT = 1.9; q.sx = Math.min(X, this.phase === 'ready' ? X : Math.max(this.lines[m.t] - .5, q.x * d)) * d; q.sz = Z; q.sr = true; } }
  cross(m, a, hold) { const O = this.heads(m, null, 0); if (!O.length) return false; const far = cl((hold - .2) / .6, 0, 1), sd = Math.sign(m.z || 1); for (const o of O) o.s -= hold ? Math.abs((sd * o.z + 5.5) / 11 - (1 - far)) * 1.5 : 0; const k = O.sort((x, y) => y.s - x.s)[0]; this.attack(m, k); this.send(m, k.q, k.x, k.z, true); return true; }
  /* ---------- الركنية ---------- */
  corner(t) { return this.phase === 'ready' && this.dead.type === 'corner' && this.dead.t === t; }
  // تمرير خفيف: قصيرة لأقرب زميل. دوسة أطول أو تسديد أو بينية: عرضية على العلامة
  cornerKick(p, t) {
    const m = this.taker, q = this.dead; if (!m || m.kick) return; if (this.pt < CK) { q.go = { p, t }; return; } const A = q.aim || { x: (HL - 7.5) * m.d, z: 0 };
    if (!p) { const s = this.men[t].filter(o => o.i && o !== m && !o.off).sort((a, b) => hyp(a.x - m.x, a.z - m.z) - hyp(b.x - m.x, b.z - m.z))[0]; if (s && hyp(s.x - m.x, s.z - m.z) < 20) return this.send(m, s, s.x, s.z, false); }
    const O = this.heads(m, A.x, A.z, 0), k = O[0]; if (k) { this.attack(m, k); this.send(m, k.q, k.x, k.z, true); } else this.send(m, null, A.x, A.z, true);
  }
  send(m, q, x, z, lob, T = 0) {
    const b = this.ball, st = this.phase === 'ready' ? this.dead.type : '', er = (1.5 - m.info.aim) * (!this.human ? 1.35 - .5 * this.level : this.H[m.t] ? .72 : 1.7 - .95 * this.level), yaw = Math.atan2(x - m.x, z - m.z); if (st === 'throw') return this.throwIn(m, q, x, z);
    const fn = () => {
      if (!st && (this.owner !== m || hyp(b.p.x - m.x, b.p.z - m.z) > 1.6)) return; this.release(m); if (st) this.live(); this.last = m; m.cool = .55; const D = hyp(x - b.p.x, z - b.p.z) || 1, a = Math.atan2(x - b.p.x, z - b.p.z) + gauss() * .035 * er;
      b.soft = .03; if (lob) { const h = st === 'corner' || (Math.abs(x) > HL - 17 && Math.abs(z) < 12 && Math.abs(b.p.z) > 14) ? 1.95 : .5, T = cl(.62 + D * .031, .8, 2), k = 1 + gauss() * .035 * er; b.v.copy(solveLob(b.p, { x: b.p.x + Math.sin(a) * D * k, y: h, z: b.p.z + Math.cos(a) * D * k }, T, new V3(0, 0, 0))); b.w.set(0, 0, 0); }
      else { let v = rollSpeed(D, 9.2 + D * .11); if (T) { v = D / T; for (let i = 0; i < 6; i++) { let u = v, k = 0, t = 0; while (t < T) { k += u * .05; u -= (1.9 + .1 * u) * .05; t += .05; } v += (D - k) / T; } } v = Math.min(27, v * (1 + gauss() * .03 * er)); b.v.set(Math.sin(a) * v, .15, Math.cos(a) * v); b.p.y = R; }
      this.setRecv(m.t, q && q.i ? q : null); const L = this.lines[m.t]; this.offs = st === 'corner' ? null : new Set(this.men[m.t].filter(o => o.i && o !== m && o.x * m.d > L + .3)); for (const o of this.opp(m.t)) if (o.i) o.react = .24 + rnd() * .36 * (1.5 - (this.H[o.t] ? .5 : this.level)); this.mark(m, true); if (st) { this.noT = m; if (this.dead.ind || st === 'throw') this.ind = { m }; } this.passer = m; this.to = q?.i ? q : null; this.thruT = T > 0; this.shot = null; this.stats[m.t].pass++; if (q?.i && !st && D < 24 && this.F(m.t)[m.i - 1][0] > -.62 && m !== this.H[m.t]?.active && rnd() < .7) { const X = Math.min(m.x * m.d + 12, L - .6, HL - 6); if (X > m.x * m.d + 3) { m.runT = 1.5; m.sx = X * m.d; m.sz = cl(m.z + (rnd() - .5) * 6, -HW + 2, HW - 2); m.sr = true; } } this.on('pass', { m, q, lob, D });
    };
    if (st === 'corner' || st === 'free') { m.yaw = yaw; m.play('strike', { rate: 1.38, sz: .6, sx: 0, fade: .1 }); m.kick = { t: HIT.strike.t / 1.38, fn, hit: 1, st: 1 }; }
    else if ((this.tk0 = this.strikeMove(m, 'p', yaw, lob ? .8 : hyp(x - m.x, z - m.z) > 24 ? .7 : .4, .165)) > 0) { m.trap = null; m.turn = undefined; m.kick = { t: this.tk0, fn, hit: 1 }; }
    else { m.trap = null; const g = m.speed; m.turn = yaw; if (Math.abs(wrap(yaw - m.yaw)) < 2.2 || m.speed < 2) m.yaw += wrap(yaw - m.yaw) * .55; m.play('kick2', { fade: .07, rate: 1.08 }); m.act.glide = g * .85; m.kick = { t: HIT.kick2.t / 1.08, fn, hit: 1 }; }
  }
  clear(m) { const a = m.d > 0 ? Math.PI / 2 : -Math.PI / 2; this.send(m, null, cl(m.x + m.d * (30 + rnd() * 10), -HL + 3, HL - 6), cl(m.z * .8 + (rnd() - .5) * 24, -HW + 2, HW - 2), true); }
  shoot(m, p, tz) {
    const b = this.ball, d = m.d, st = this.phase === 'ready' ? this.dead.type : ''; p = cl(p, .14, 1); const X = m.x * d, Z = m.z * d, dist = hyp(HL - X, Z), w = !this.human ? 1.35 - .5 * this.level : this.H[m.t] ? 1.12 : 1.85 - .9 * this.level; let z = tz * d;
    const over = Math.max(0, p - .87) / .13, er = (this.H[m.t] ? .20 + .55 * p * p + dist * .019 + (m.speed > 5 ? .16 : 0) : .55 + 1.15 * p * p + dist * .046 + (m.speed > 5 ? .28 : 0)) * (1.8 - m.info.aim) * w * (m.info.energy < .3 ? 1.3 : 1) * (st === 'pen' ? .6 : 1); z += gauss() * er * .85; const ty = Math.max(.14, lerp(.18, 2.15, Math.pow(p, 1.35)) + over * 1.1 + gauss() * er * .55);
    const yaw = Math.atan2((HL - X) * d, (z - Z) * d), rate = 1.38, tc = HIT.strike.t / rate, sz = st ? .6 : cl(Math.max(m.speed, 2.2) * tc / 1.32, .5, 1.75), y0 = m.yaw;
    const gs = st ? 0 : this.strikeMove(m, 's', yaw, .4, .27); if (!gs) { m.trap = null; m.play('strike', { rate, sz, sx: .6, fade: .1 }); m.act.keep = .5; m.lean = 0; m.yaw = y0 + wrap(yaw - y0) * .85; m.turn = yaw; } else { m.trap = null; m.turn = undefined; }
    m.kick = { t: gs || tc, hit: 1, st: st ? 2 : 0, fn: () => {
      if (!st && this.owner !== m) return; if (hyp(b.p.x - m.x, b.p.z - m.z) > 2) return; if (!gs) m.yaw = yaw; this.release(m); if (st) this.live(); this.last = m; m.cool = .7; const f = new V3(b.p.x * d, Math.max(b.p.y, R), b.p.z * d), s = new V3(0, (z > f.z ? -1 : 1) * (8 + 24 * p) * (rnd() < .8 ? 1 : -.4), p > .6 ? -10 : 10), v = solveShot(f, z, ty, 17 + p * (10.6 + 4.2 * m.info.power), s);
      b.p.y = Math.max(b.p.y, R); b.soft = .034; b.v.set(v.x * d, v.y, v.z * d); b.w.set(s.x * d, s.y, s.z * d); this.offs = null; this.noRecv(); this.shot = { m, t: this.now, dist, high: ty > 1.6 }; this.stats[m.t].shots++; if (Math.abs(z) < GOAL.w / 2 && ty < GOAL.h) { this.stats[m.t].on++; this.shot.on = true; } this.mark(m, true); if (st) { this.noT = m; if (this.dead.ind) this.ind = { m }; } this.on('shot', { m, p, dist });
    } };
  }
  // مكان الكورة بعد وقت قصير بالظبط
  ballAt(T) { if (T < 1e-4) return this.ball.p; const b = this.ball, p = (this.qp0 ??= b.p.clone()).copy(b.p), v = (this.qv0 ??= b.v.clone()).copy(b.v), w = (this.qw0 ??= b.w.clone()).copy(b.w); for (let n = Math.ceil(T / .02), i = 0; i < n; i++) stepFree(p, v, w, T / n); return p; }
  headSpot(h, B) { const s = Math.sin(h.yaw), c = Math.cos(h.yaw); return [B.x - s * h.f - c * h.s, B.z - c * h.f + s * h.s]; }
  // مكان مركز الكورة وهي لازقة في الجبهة أو في القدم
  brow(m, h) { const o = m.cp ??= this.ball.p.clone(), k = m.root.scale.y, q = m.yaw + (m.flip ? Math.PI : 0); m.apply(); m.root.updateMatrixWorld(true); m.bone(h.vol ? 'RightToeBase' : 'Head', o); const f = (h.vol ? -.10 : .185) * k; o.x += Math.sin(q) * f; o.z += Math.cos(q) * f; o.y += (h.vol ? .06 : .105) * k; return o; }
  toHead(m, dt) {
    const h = m.kick.hd, T = Math.max(m.kick.t, dt), b = this.ball, u = Math.min(1, dt / T); if (this.owner || b.held) return; m.yaw += wrap(h.yaw - m.yaw) * Math.min(1, u * 1.6); m.mv = m.yaw; const [x, z] = this.headSpot(h, this.ballAt(Math.max(0, T - dt))), ax = (x - m.x) / T, az = (z - m.z) / T, g = 1 - Math.exp(-16 * dt); h.vx += (ax - h.vx) * g; h.vz += (az - h.vz) * g; const l = hyp(h.vx, h.vz); if (l > 7.5) { h.vx *= 7.5 / l; h.vz *= 7.5 / l; } m.x += (T < .1 ? cl(ax, -7, 7) : h.vx) * dt; m.z += (T < .1 ? cl(az, -7, 7) : h.vz) * dt;
    // آخر عُشر ثانية: فرق سنتيهات بين الجبهة والكورة بيتقفل
    if (T < .1) { const C = this.brow(m, h), n = u * .8; for (const a of ['x', 'y', 'z']) b.p[a] += cl(C[a] - b.p[a] - b.v[a] * Math.max(0, T - dt) * (a === 'y' ? .6 : 1), -.12, .12) * n * .5; }
  }
  // ضربة راس: اللاعب بيتحرك وينط لحد ما جبهته تيجي على الكورة بالظبط، ولو مش هيوصلها ما بيلعبهاش
  header(m) {
    if (this.owner || this.ball.held || m.cool > 0 || m.kick || this.phase !== 'play') return; const q = this.path[4]; if (!q || q[2] < 1.5 || q[2] > 2.3 || this.path[0][2] < 1.2) return; if (hyp(q[1] - m.x, q[3] - m.z) > 3.4) return;
    if (this.offs?.has(m) && this.last?.t === m.t || this.now < (this.gkFree || 0)) return; const d = m.d, X = m.x * d, atk = X > HL - 15 && Math.abs(m.z) < 11; if (!atk && m === this.to && this.nearOpp(m)[0] > 2.3) return;
    const T = .39, B = this.ballAt(T), k = m.root.scale.y, def = X < -HL + 25; if (B.y < 1.52 * k || B.y > 2.26 * k) return;
    let vol = atk && X < HL - 5 && m.speed < 5.2 && B.y > 1.63 * k && B.y < 2.05 * k && rnd() < (this.H[m.t]?.buf?.k === 'fire' ? .6 : .26);
    // الوش بين الكورة وهي جاية والمكان اللي هتروحه
    const z = (rnd() < .5 ? -1 : 1) * (1.2 + rnd() * 2.2), o = atk || def ? null : this.options(m, false)[0], out = atk ? Math.atan2(HL * d - B.x, z - B.z) : def ? Math.atan2(d, (m.z >= 0 ? 1 : -1) * (.3 + rnd() * .7)) : o ? Math.atan2(o.x - m.x, o.z - m.z) : d > 0 ? 1.57 : -1.57, inn = Math.atan2(-this.ball.v.x, -this.ball.v.z), ok = h => { const [x, z] = this.headSpot(h, B, m), c = Math.sin(m.mv) * m.speed * T, e = Math.cos(m.mv) * m.speed * T; return hyp(x - m.x - c * .8, z - m.z - e * .8) < .62; };
    const V = { vol: true, yaw: Math.atan2(-(HL * d - m.x), m.z), f: .60 * k, s: -.42 * k, y: 1.8 * k }, D = { yaw: out + cl(wrap(inn - out), -1.1, 1.1) * .5, f: .34 * k, s: 0, y: 1.655 * k }; if (vol && !ok(V)) vol = false; const h = vol ? V : D; if (!vol && !ok(D)) return; m.speed = Math.min(m.speed, 7);
    if (vol) { const at = .42 + (B.y / k - 1.62) / .43 * .06; m.play('volley', { rate: 1.2, start: Math.max(0, at - T * 1.2), fade: .1, sx: 0, sz: 0 }); this.on('volley', m); } else { m.play('head', { start: .11, rate: 1.1, fade: .1, sx: 0, sz: 0 }); const up = B.y - D.y; if (up > .03) { m.act.lift = up / k; m.act.lf = .11 + T * 1.1; } } m.cool = .6; h.vx = Math.sin(m.mv) * m.speed; h.vz = Math.cos(m.mv) * m.speed; if (this.H[m.t]) this.H[m.t].buf = null;
    m.kick = { t: T, hd: h, fn: () => { const b = this.ball; m.speed = Math.min(m.speed, hyp(h.vx, h.vz)); if (this.owner || b.held || this.phase !== 'play') return; const C = this.brow(m, h), miss = C.distanceTo(b.p); if (miss > .17) return; b.p.copy(C); this.last = m; this.mark(m); this.offs = null; m.cool = .5; this.to = null;
      if (atk) { const dx = HL - b.p.x * d, dz = z * 1 - b.p.z, l = hyp(dx, dz) || 1, v = vol ? 19 + rnd() * 5 : 12 + rnd() * 4.5; b.v.set(dx / l * v * d, (rnd() - .55) * 2.6, dz / l * v); this.shot = { m, t: this.now, dist: l, head: !vol, vol, on: Math.abs(z) < 3.6 }; this.stats[m.t].shots++; if (this.shot.on) this.stats[m.t].on++; this.on('shot', { m, p: vol ? .9 : .5, dist: l, head: !vol, vol }); }
      else { const a = out, v = def ? 10 + rnd() * 4 : 7 + rnd() * 2; b.v.set(Math.sin(a) * v, def ? 3.5 : 1, Math.cos(a) * v); b.w.set(0, 0, 0); this.on('head', m); } } };
  }

  /* ---------- لمس الكورة ---------- */
  touch() {
    const b = this.ball; if (b.inNet || b.held || this.phase !== 'play') return;
    for (const g of [this.men[0][0], this.men[1][0]]) {
      if (this.owner === g || this.noT === g) continue; const near = hyp(b.p.x - g.wx, b.p.z - g.wz);
      // زميله شاطها له، أو هو برّه منطقته: ممنوع الإيد، يلعبها برجله
      if (this.noHands(g)) { if (near < 1.05 && b.p.y < 1 && !(g.busyT > 0) && !this.owner) { this.foot(g); return; } continue; }
      if (this.now - (g.par ?? -9) < .16) continue; const r = g.collide(b); if (!r) continue; if (r === 'parry') g.par = this.now; this.on('glove'); const sh = this.shot; this.last = g; this.mark(g); if (this.owner) this.release(this.owner); if (sh?.on && sh.m.t !== g.t) { this.stats[g.t].saves++; sh.on = false; this.on('save', { g, hold: r === 'hold', sh }); } this.shot = null; if (r === 'hold') this.hold(g); return;
    }
    const O = this.owner, sp = b.v.length(); if (O) { const d = hyp(b.p.x - O.wx, b.p.z - O.wz); if (d > .85 && !O.kick && !O.sk) for (const m of this.opp(O.t)) if (m.i && !(m.down > 0) && !m.act && m.cool <= 0 && hyp(b.p.x - m.x, b.p.z - m.z) < .5 && b.p.y < .5) { this.release(O); O.cool = .5; this.control(m); return; } return; }
    if (this.now < (this.gkFree || 0)) return; const to = this.to, free = to && this.last?.t === to.t && sp > 5; let w = null, wd = 9;
    for (const m of this.out) { if (m.cool > 0 || m.down > 0 || m === this.noT || (m.act && m.act.key !== 'kick2' && !m.act.soft && !(m.act.mv && /[mi]/.test(m.act.mv.t)))) continue; if (free && m.t === to.t && m !== to) continue; const d = hyp(b.p.x - m.x, b.p.z - m.z), q = d / (m === to ? .95 : .8); if (q < 1 && d < wd && b.p.y < 1.9) { wd = d; w = m; } } if (!w) return;
    const mine = w === to || w.t === this.last?.t && sp < 15;
    // الكورة جاية من وراه وهو بيجري: يستنى لما تعدّي جنبه
    if (mine && w.speed > 2.5 && sp > w.speed + .6 && b.p.y < 1) { const dx = b.p.x - w.x, dz = b.p.z - w.z, f = dx * w.fx + dz * w.fz; if (f < .1 && b.v.x * w.fx + b.v.z * w.fz > sp * .5) return; }
    if (mine && sp < 25 && (w === to || rnd() < .6 + .38 * w.info.aim) || b.p.y < .78 && sp < 20 && (sp < 13 || rnd() < .5)) return this.control(w);
    if (wd < .42 && sp > 6) { w.cool = .3; if (rnd() < .85) { const dx = b.p.x - w.x, dz = b.p.z - w.z, l = hyp(dx, dz) || 1, k = .25 + rnd() * .2; if (this.shot && this.shot.m.t !== w.t && w.x * w.d < -HL + 24 && rnd() < .8) b.v.set(b.v.x * .7, 1.8 + rnd() * 3.8, b.v.z * .4 + Math.sign(b.p.z + rnd() * 6 - 3 || 1) * (6 + rnd() * 6)); else b.v.set(b.v.x * -.12 + dx / l * sp * k, Math.abs(b.v.y) * .4 + rnd() * 2.2, b.v.z * -.12 + dz / l * sp * k); if (this.shot && this.shot.m.t !== w.t) { if (this.shot.on) this.stats[this.shot.m.t].on--; this.on('block', w); this.shot = null; } this.last = w; this.mark(w); this.noRecv(); this.to = null; } }
  }
  // مين آخر واحد لمس وبإيه: للرجوع للحارس، والضربة غير المباشرة، ومنع لمس الكورة مرتين
  mark(m, kick) { if (this.noT && this.noT !== m) this.noT = null; if (this.ind && this.ind.m !== m) this.ind = null; this.bp = kick ? m.t : -1; }
  noHands(g) { const X = g.wx * g.s, b = this.ball.p; return this.bp === g.t || X < HL - BOX.d - .1 || Math.abs(g.wz) > BOX.w + .1 || b.x * g.s < HL - BOX.d || Math.abs(b.z) > BOX.w; }
  control(m) {
    this.to = null;
    const L = this.last; if (this.offs?.has(m) && L?.t === m.t) { this.on('offside', m); this.stop('free', 1 - m.t, cl(m.x, -HL + 2, HL - 2), cl(m.z, -HW + 2, HW - 2), 1.3, true); this.offs = null; this.to = null; return; }
    if (this.passer && this.passer.t === m.t && this.passer !== m) { this.stats[m.t].good++; this.prev = this.passer; } else if (L && L.t !== m.t) { this.prev = null; (this.ctr ??= [0, 0])[m.t] = this.now + (this.ez(m.t) ? 1 + 4.5 * this.level : 6); for (const q of this.men[m.t]) if (q.i && this.F(m.t)[q.i - 1][0] > -.4) { q.runT = 0; q.react = 0; } this.on('win', m); } this.passer = null; this.offs = null; this.owner = m; this.last = m; this.mark(m, true); m.gotT = this.now; this.tT = 0; this.tY = m.yaw; m.ai = this.ez(m.t) ? .10 + rnd() * .55 * (1.35 - this.level) : .05 + rnd() * .15; m.da = m.yaw; this.shot = null; this.noRecv(); const b = this.ball, th = wrap(Math.atan2(b.p.x - m.x, b.p.z - m.z) - m.yaw), rr = hyp(b.p.x - m.x, b.p.z - m.z);
    const CB = this.catchBy; if (CB) { const g = { A: CB }; m.gb = g; this.touched(m, g); m.trap = null; b.v.set(0, 0, 0); this.on('touch', m); this.setActive(m); const h = this.H[m.t], q = h?.buf; if (h) h.buf = null; if (q && this.now - q.at < 1.5) this[q.k](q.v, m.t); return; } if (m.act?.mv) m.stop(.12);
    m.trap = { t: 0, T: cl(.09 + .12 * Math.abs(th) + (b.p.y > .5 ? .12 : 0), .1, .46), th, r: cl(rr, .3, 1), y: b.p.y }; if (!m.act && m.speed < 2.6 && b.v.length() > 3 && Math.abs(th) < 1) this.trapAnim(m, b.p.y); b.v.set(0, 0, 0); this.on('touch', m); this.setActive(m);
    const h = this.H[m.t], q = h?.buf; if (h) h.buf = null; if (q && this.now - q.at < 1.5) this[q.k](q.v, m.t);
  }

  /* ---------- الحارس ---------- */
  // رجوع من زميل: الحارس يستلم برجله ويمرّر، والمنافس يقدر يضغط عليه ويخطفها
  foot(g) {
    const b = this.ball; if (this.passer && this.passer.t === g.t) this.stats[g.t].good++; this.passer = null; if (this.last && this.last.t !== g.t) this.on('win', g); this.owner = g; this.last = g; this.mark(g, true); this.offs = null; this.to = null; this.shot = null; this.noRecv(); g.foots = true; g.ht = 0; g.order = g.aimQ = null; g.pkT = 0; g.rush = null; g.plan = null; if (g.act) g.stop(.12);
    const wy = g.yaw + (g.flip ? Math.PI : 0); g.trap = { t: 0, T: .22, th: wrap(Math.atan2(b.p.x - g.wx, b.p.z - g.wz) - wy), r: cl(hyp(b.p.x - g.wx, b.p.z - g.wz), .3, 1), y: b.p.y }; b.v.set(0, 0, 0); this.on('gkfoot', g); this.on('touch', g);
  }
  gkFeet(g, dt) {
    const b = this.ball, hd = this.H[g.t]; if (g.act) { g.think(dt, g.see(b), null, false); if (g.kick) return; } g.ht += dt; g.keeper = true; g.speed = 0; g.side = 0; g.vx = g.vz = 0; const wy = () => g.yaw + (g.flip ? Math.PI : 0); if (g.trap) this.trapStep(g, dt); else if (!g.kick) { const a = wy(), f = ahead(0); b.p.set(g.wx + Math.sin(a) * f - Math.cos(a) * .09, R, g.wz + Math.cos(a) * f + Math.sin(a) * .09); b.v.set(0, 0, 0); }
    const [pr] = this.nearOpp(g, g.wx, g.wz); if (!g.order && (g.pkT -= dt) <= 0) { g.pkT = .16; g.aimQ = this.gkGround(g); } const out = Math.abs(g.wx) < HL - BOX.d; if (!g.order && (pr < (hd ? 2.6 : 3.4) || out && pr < 9)) g.order = g.aimQ && g.aimQ.ln > .1 && !out ? g.aimQ : this.gkLong(g);
    const q = g.order || g.aimQ, wait = g.order ? 0 : hd ? 2.2 : .5, a = q ? Math.atan2((q.x - g.wx) * g.s, (q.z - g.wz) * g.s) : -Math.PI / 2, e = wrap(a - g.yaw); g.yaw += cl(e, -8 * dt, 8 * dt); if (g.trap || g.ht < wait || Math.abs(e) > .3) return; this.gkBoot(g, q || this.gkLong(g));
  }
  // تمريرة أرضية من الحارس لزميل خطه مفتوح
  gkGround(g, dir = null) {
    const d = g.d, X0 = g.wx, Z0 = g.wz; let best = null; for (const q of this.men[g.t]) { if (!q.i || q.off || q.down > 0) continue; const D0 = hyp(q.x - X0, q.z - Z0), T = Math.min(1.6, D0 / 13), x = cl(q.x + Math.sin(q.mv) * q.speed * T * .8, -HL + 3, HL - 2), z = cl(q.z + Math.cos(q.mv) * q.speed * T * .8, -HW + 1.5, HW - 1.5), dx = (x - X0) * d, dz = z - Z0, D = hyp(dx, dz); if (D < 5 || D > 36 || dx - (this.phase === 'ready' ? 1.9 : 0) < D * .45) continue;
      const ln = this.lane(g.t, X0, Z0, x, z), [op] = this.nearOpp(g, x, z), e = dir === null ? 0 : Math.abs(wrap(Math.atan2(x - X0, z - Z0) - dir)); if (dir === null ? ln < .06 || op < 3.2 : e > 1.1) continue; const sc = Math.min(op, 9) * .4 + cl(ln * 4, -2, 2) + dx * .05 - e * 4 - Math.abs(D - 17) * .03; if (!best || sc > best.s) best = { s: sc, q, x, z, D, op, ln, short: true, roll: true }; } return best;
  }
  // شوطة الحارس من الأرض: رجوع من زميل أو ضربة مرمى
  gkBoot(g, k) {
    if (g.kick) return; const st = this.phase === 'ready', short = k.short && k.roll; g.order = g.aimQ = null; const tap = short && !st; if (tap) g.play('kick2', { fade: .07, rate: 1.08 }); else g.play('chip', { fade: .1, rate: 1.3, sx: 0, sz: st ? .75 : .25, end: .82 }); g.kick = { t: tap ? HIT.kick2.t / 1.08 : HIT.chip.t / 1.3, hit: 1, st: st ? 1 : 0, fn: () => {
      const b = this.ball, q = k.q; if (!st && (this.owner !== g || !g.foots)) return; g.foots = false; g.trap = null; this.owner = null; if (st) { this.live(); this.noT = g; } this.last = g; this.mark(g, true); g.busyT = .8; g.busy = true; this.gkFree = this.now + .12; this.passer = g; this.stats[g.t].pass++; let x = k.x, z = k.z, T = 1; for (let i = 0; i < 3; i++) { const D = hyp(x - b.p.x, z - b.p.z); T = short ? D / 13.5 : cl(.6 + D * .033, .8, 2.5); if (q) { x = q.x + Math.sin(q.mv) * q.speed * T * .8; z = q.z + Math.cos(q.mv) * q.speed * T * .8; } }
      const e = short ? .25 : 2, X = cl(x + gauss() * e, -HL + 2, HL - 2), Z = cl(z + gauss() * e, -HW + 1, HW - 1), D = hyp(X - b.p.x, Z - b.p.z) || 1; b.p.y = R; b.soft = .03; if (short) { const v = Math.min(27, rollSpeed(D, 8.6 + D * .1)); b.v.set((X - b.p.x) / D * v, .15, (Z - b.p.z) / D * v); } else b.v.copy(solveLob(b.p, { x: X, y: R, z: Z }, T, new V3())); b.w.set(0, 0, 0);
      const L = this.lines[g.t]; this.offs = st ? null : new Set(this.men[g.t].filter(o => o.i && o.x * g.d > L + .3)); if (q) q.react = 0; for (const o of this.opp(g.t)) if (o.i) o.react = .15 + rnd() * .2; this.to = q; this.setRecv(g.t, q); this.on(short ? 'gkpass' : 'gkkick', g);
    } };
  }
  // ضربة المرمى: كورة على الأرض، والمنافس برّه المنطقة، ومفيش تسلل
  gkTake(g, dt) {
    const hd = this.H[g.t], q = this.dead; g.keeper = false; g.speed = 0; if (g.act) { g.think(dt, g.see(this.ball), null, false); return; } if (g.kick) return; let dir = null; if (hd) { const I = hd.inp; if (hyp(I.x, I.z) > .2) dir = Math.atan2(I.x, I.z); } if (!g.order && (g.pkT -= dt) <= 0) { g.pkT = .25; g.aimQ = this.gkGround(g, dir); }
    const a0 = g.order ? Math.atan2(g.order.x - q.x, g.order.z - q.z) : dir ?? (g.aimQ ? Math.atan2(g.aimQ.x - q.x, g.aimQ.z - q.z) : g.d * Math.PI / 2), a = Math.abs(wrap(a0 - g.d * Math.PI / 2)) > 1.45 ? g.d * Math.PI / 2 : a0, w = g.yaw + (g.flip ? Math.PI : 0), n = w + cl(wrap(a - w), -5 * dt, 5 * dt), bk = 1.15 + .62; g.yaw = wrap(n - (g.flip ? Math.PI : 0)); const f = g.flip ? -1 : 1; g.x = (q.x - Math.sin(n) * bk) * f; g.z = (q.z - Math.cos(n) * bk) * f;
    if (!g.order && this.pt > (hd ? 5 : .75 + (this.score[g.t] > this.score[1 - g.t] && this.minute() > 80 ? 2 : 0))) g.order = g.aimQ && (hd || rnd() < .6) ? g.aimQ : this.gkLong(g); if (g.order) { g.ot = (g.ot || 0) + dt; if (g.ot > 1.1 || Math.abs(wrap(Math.atan2(g.order.x - q.x, g.order.z - q.z) - n)) < .25) { g.ot = 0; this.gkBoot(g, g.order); } } else g.ot = 0;
  }
  hold(g) { const b = this.ball; this.mark(g); this.to = null; g.foots = false; g.trap = null; this.owner = g; this.last = g; this.offs = null; this.noRecv(); g.ht = 0; g.rush = null; b.v.set(0, 0, 0); g.order = !this.H[g.t] && rnd() < .15 ? this.gkLong(g) : null; g.aimQ = null; g.pkT = 0; g.one = g.foot = false; const p0 = b.p.clone(), t0 = this.now; g.hb = null; g.hbT = -9; g.hw = t0; b.held = () => { const u = cl((this.now - t0) / .16, 0, 1), l = cradle(g, this.now); return u < 1 ? l.lerp(p0, (1 - u) * (1 - u)) : l; }; this.on('gkhold', g); }
  gkDrive(g, dt) {
    g.holds = this.owner === g && !g.foots && this.phase === 'play';
    if (this.phase === 'ready' && this.dead.type === 'pen' && this.dead.t !== g.t) { const I = this.H[g.t]?.inp; g.guess = I && Math.abs(I.z) > .35 ? Math.sign(I.z) * g.s : (g.gs ??= rnd() < .5 ? 1 : -1); } else if (this.phase === 'dead') g.gs = undefined;
    const b = this.ball, v = g.see(b), O = this.owner, live = this.phase === 'play'; g.busyT = Math.max(0, (g.busyT || 0) - dt); g.busy = g.busyT > 0;
    if (this.phase === 'ready' && this.taker === g) return this.gkTake(g, dt); if (O === g && g.foots) return this.gkFeet(g, dt); g.foots = false; if (O === g) { g.rush = null; if (g.act) { if (g.act.key !== 'gkThrow' && g.act.key !== 'gkKick') g.ht = 0; g.think(dt, v, null, false); return; } g.ht += dt; g.keeper = true; g.side = 0; g.speed = 0; if (!g.kick && this.phase === 'play') this.gkThink(g, dt); return; }
    if (g.act || g.plan) { g.think(dt, v, null, live); return; }
    if (live && !O && v.v.x > 6 && v.p.x < GX0 && !(this.bp === g.t && v.v.length() < 19)) { const t = (GX0 - v.p.x) / v.v.x, z = v.p.z + v.v.z * t; if (t < 1.5 && t > .05 && Math.abs(z) < 6.5) { g.onShot(v, this.dead?.type === 'pen' && this.pt < 1.5 ? g.guess : 0); if (g.plan) return g.think(dt, v, null, live); } }
    g.rush = null; const X = v.p.x, Z = v.p.z, inBox = X > HL - BOX.d + 1 && Math.abs(Z) < BOX.w - 2;
    if (live && !O && !b.inNet) { const e = this.eta(g, 1.6), q = [e[1] * g.s, e[2] * g.s], o = this.opp(g.t).reduce((s, m) => m.i ? Math.min(s, this.eta(m)[0]) : s, 9); const back = this.bp === g.t, far = q[0] < HL - BOX.d + 1.5 || Math.abs(q[1]) > BOX.w - 3; if ((!far && e[0] < o - (back ? -.25 : .12) || far && q[0] > HL - 31 && Math.abs(q[1]) < 24 && e[0] < o - .4 && !(this.to && this.to.t === g.t)) && b.v.length() < (back ? 24 : 17)) g.rush = q; }
    else if (live && O && O.t !== g.t && O.i && inBox) { const back = this.men[g.t].some(m => m.i && !(m.down > 0) && m.x * g.s > X + .5 && Math.abs(m.z * g.s - Z) < 4); if (!back && hyp(X - g.x, Z - g.z) < 8) g.rush = [X, Z]; }
    g.think(dt, v, null, live); const d = hyp(X - g.x, Z - g.z);
    if (live && !g.busy && !b.held && !b.inNet && d < 1.0 && v.p.y < 1.4 && !this.noHands(g)) { if (!O) this.hold(g); else if (O.t !== g.t && g.poke <= 0) { g.poke = .4; if (rnd() < .5 && !O.kick) { this.release(O); O.cool = .8; O.slow = .6; this.hold(g); this.on('save', { g, hold: true }); } } }
  }
  // الحارس بيدوّر على زميل فاضي قدامه أو على الجنب، وعمره ما يرمي لورا ولا في زحمة
  gkPick(g, dir = null) {
    const d = g.d, X0 = g.wx, Z0 = g.wz, L = this.lines[g.t]; let best = null;
    for (const q of this.men[g.t]) {
      if (!q.i || q.off || q.down > 0 || q.x * d > L + .2) continue; const T = .42 + hyp(q.x - X0, q.z - Z0) * .029, x = cl(q.x + Math.sin(q.mv) * q.speed * T * .8, -HL + 4, HL - 2), z = cl(q.z + Math.cos(q.mv) * q.speed * T * .8, -HW + 1.8, HW - 1.8), dx = (x - X0) * d, dz = z - Z0, D = hyp(dx, dz); if (D < 7 || D > (dir === null ? 27 : 38) || dx < D * (dir === null ? .5 : .4)) continue;
      let op = 11, ln = 4; for (const o of this.opp(g.t)) { if (!o.i || o.down > 0) continue; { const od = hyp(o.wx - x, o.wz - z); op = Math.min(op, od, od - (T - .2) * 6.8 + 4); } const ox = (o.wx - X0) * d, oz = o.wz - Z0, u = (ox * dx + oz * dz) / D; if (u > -.3 && u < D && (u < 5 || u > D - 7)) ln = Math.min(ln, Math.abs(ox * dz - oz * dx) / D); }
      const e = dir === null ? 0 : Math.abs(wrap(Math.atan2(x - X0, z - Z0) - dir)); if (dir === null ? op < 4.6 || ln < 1.5 : e > 1.1 || op < 1.6) continue; const s = Math.min(op, 9) * .5 + ln * .55 + dx * .055 - Math.abs(D - 19) * .035 - e * 4; if (!best || s > best.s) best = { s, q, x, z, D, op, short: true };
    } return best;
  }
  // الكورة الطويلة: لأكتر واحد فاضي قدام
  gkLong(g, dir = null) { const d = g.d; let best = null; for (const q of this.men[g.t]) { if (!q.i || q.off || q.down > 0) continue; const dx = (q.x - g.wx) * d, D = hyp(dx, q.z - g.wz); if (dx < 28 || q.x * d > this.lines[g.t] + .2) continue; const [op] = this.nearOpp(q), e = dir === null ? 0 : Math.abs(wrap(Math.atan2(q.x - g.wx, q.z - g.wz) - dir)), s = Math.min(op, 7) * .5 - Math.abs(D - 50) * .05 - e * 3 + rnd() * .6; if (!best || s > best.s) best = { s, q, x: q.x, z: q.z, D, op, short: false }; } return best || { q: null, x: 2 * d, z: 0, D: 45, op: 0, short: false }; }
  gkOrder(t, long) { const g = this.men[t][0], h = this.H[t]; const st = this.phase === 'ready' && this.taker === g; if (!h || this.owner !== g || !(this.phase === 'play' || st)) return false; if (g.kick || g.act && !g.foots) return true; const I = h.inp, a = hyp(I.x, I.z) > .15 ? Math.atan2(I.x, I.z) : null, near = g.foots || st ? this.gkGround(g, a) || this.gkGround(g) : this.gkPick(g, a) || this.gkPick(g); g.order = long ? this.gkLong(g, a) : near || this.gkLong(g, a); return true; }
  gkThink(g, dt) {
    const hd = this.H[g.t]; if (!g.order && (g.pkT -= dt) <= 0) { g.pkT = .22; const n = this.gkPick(g); if (!g.aimQ || !n || n.q === g.aimQ.q || n.s > g.aimQ.s + .5 || !g.aimQ.short) g.aimQ = n; else { const k = g.aimQ; g.aimQ = this.opp(g.t).some(o => o.i && hyp(o.wx - k.q.x, o.wz - k.q.z) < 4.6) ? n : { ...k, x: k.q.x, z: k.q.z }; } }
    const lead = this.score[g.t] - this.score[1 - g.t] > 0 && this.minute() > 75 ? 1.6 : 0, q = g.order || g.aimQ, wait = g.order ? .05 : hd ? 1.7 : .45 + lead, a = q ? Math.atan2((q.x - g.wx) * g.s, (q.z - g.wz) * g.s) : -Math.PI / 2, e = wrap(a - g.yaw); g.yaw += cl(e, -7.5 * dt, 7.5 * dt); if (Math.abs(e) > .3) g.side = Math.sign(e) * .7; if (g.ht < wait || Math.abs(e) > .12) return;
    if (q) return this.gkRelease(g, q); if (g.ht > wait + .6) g.order = this.gkLong(g);
  }
  gkRelease(g, q) {
    g.side = 0; if (q.short) { g.play('gkThrow', { start: .85, rate: 1.25, sz: .4, sx: .3, fade: .2, end: 2.2 }); g.kick = { t: (1.47 - .85) / 1.25, fn: () => this.gkSend(g, q, true) }; g.one = true; g.oneAt = this.now; }
    else { g.play('gkKick', { start: 1.1, rate: 1.3, sz: .5, sx: .3, fade: .25, end: 2.9 }); g.kick = { t: (HIT.gkKick.t - 1.1) / 1.3, fn: () => this.gkSend(g, q, false) }; g.foot = true; }
  }
  gkSend(g, k, short) {
    const b = this.ball, q = k.q, fx = g.fx * g.s, fz = g.fz * g.s; b.held = null; g.one = false; g.foot = false; g.order = g.aimQ = null; this.owner = null; this.last = g; this.mark(g); g.busyT = 1.2; g.busy = true; this.gkFree = this.now + .5;
    // الكورة بتطلع من قدام الحارس في اتجاه وشه
    if (short) b.p.y = cl(b.p.y, 1.6, 2.2); else { b.p.y = cl(b.p.y, .2, .8); b.soft = .034; } let x = k.x, z = k.z, T = 1; for (let i = 0; i < 3; i++) { const D = hyp(x - b.p.x, z - b.p.z); T = short ? cl(.42 + D * .029, .55, 1.6) : cl(.5 + D * .034, .6, 2.4); if (q) { x = q.x + Math.sin(q.mv) * q.speed * T * .8 + (short ? g.d * .3 : 0); z = q.z + Math.cos(q.mv) * q.speed * T * .8; } }
    const e = short ? .28 : 1.7; b.v.copy(solveLob(b.p, { x: cl(x + gauss() * e, -HL + 2, HL - 2), y: R, z: cl(z + gauss() * e, -HW + 1, HW - 1) }, T, new V3())); b.w.set(0, 0, 0); this.passer = null; const L = this.lines[g.t]; this.offs = new Set(this.men[g.t].filter(o => o.i && o.x * g.d > L + .3)); if (q) q.react = 0; for (const o of this.opp(g.t)) if (o.i) o.react = .2 + rnd() * .2; this.to = q; this.setRecv(g.t, q); this.on(short ? 'throw' : 'gkkick', g);
  }

  /* ---------- قوانين اللعبة ---------- */
  rules() {
    if (this.adv && this.phase === 'play') { const A = this.adv, O = this.owner; if (O?.t === A.o.t && O.i) { if (!A.own) A.own = this.now; else if (this.now - A.own > .35) { this.adv = null; this.on('adv', A); } } else if (O && O.t !== A.o.t || this.now - A.at > 1.3) { A.o.fx1 = A.x; A.o.fz1 = A.z; this.foul(A.m, A.o, 'done'); return; } }
    const b = this.ball, p = b.p; if (this.so && this.phase === 'play') { if (!this.idle && (b.held || this.pt > 2.7 || this.pt > .5 && b.v.length() < 1 || Math.abs(p.x) > HL + .35 && !b.inNet)) this.soKick(false); return; }
    if (this.phase === 'play') {
      if (this.shot && this.now - this.shot.t > 3) this.shot = null; const t = this.last?.t ?? 0;
      if (!b.held && !b.inNet) {
        if (Math.abs(p.x) > HL + R + .03) { const s = Math.sign(p.x), def = s > 0 ? 1 : 0, sh = this.shot; if (sh) this.on(sh.post ? 'postout' : p.y > GOAL.h && Math.abs(p.z) < 4.5 ? 'over' : 'wide', sh); if (t === def) { this.stats[1 - def].corners++; this.on('corner', 1 - def); return this.stop('corner', 1 - def, s * (HL - .25), Math.sign(p.z || 1) * (HW - .25), 1.2); } return this.stop('goalkick', def, s * (HL - 5.4), Math.sign(p.z || 1) * 4.6, 1.0); }
        if (Math.abs(p.z) > HW + R + .03) { this.on('out'); return this.stop('throw', 1 - t, cl(p.x, -HL + 1, HL - 1), Math.sign(p.z) * (HW + .12), .8); }
      }
      const calm = !this.shot && !(Math.abs(p.x) > HL - 18 && this.owner && this.owner.d * p.x > 0); if (!this.idle && this.clock >= this.len) { if (this.addS === null) { const n = this.part > 2 ? Math.min(2, Math.round(this.inj * .5)) : cl(Math.round(this.inj), 1, 6); this.addS = n * this.half / 45; if (n) this.on('added', n); } if (this.clock >= this.len + this.addS && (calm || this.clock > this.len + this.addS + 9)) this.finish(); }
    } else if (this.phase === 'dead') { if (this.pt > this.dead.wait - .22 && !this.dead.w) { this.dead.w = 1; this.on('wipe', true); } if (this.pt > this.dead.wait) { this.setup(); this.on('wipe', false); } }
    else if (this.phase === 'goal') { const L = this.scorer?.info.cel === 'sajda' ? 1.7 : 0; if (this.pt > 5.4 + L && !this.dead.w) { this.dead.w = 1; this.on('wipe', true); } if (this.pt > 5.7 + L) { this.on('wipe', false); this.kickoff(this.dead.t); } }
  }
  get len() { return this.part > 2 ? this.half / 3 : this.half; }
  /* ضربات الترجيح: 5 لكل فريق، وبعدها ضربة بضربة */
  shootout() { const ord = t => this.men[t].filter(m => m.i && !m.off).sort((a, b) => b.info.aim + b.info.power * .6 - a.info.aim - a.info.power * .6); this.so = { k: [0, 0], g: [0, 0], log: [[], []], ord: [ord(0), ord(1)], t: rnd() < .5 ? 0 : 1 }; for (const m of this.all) if (!m.off) { m.down = 0; m.act = null; } this.soNext(.4); }
  soNext(wait) { const t = this.so.t, d = t ? -1 : 1; this.stop('pen', t, (HL - BOX.spot) * d, 0, wait); }
  soKick(ok) { const S = this.so, t = S.t, m = S.now; S.k[t]++; if (ok) S.g[t]++; S.log[t].push(ok); const [a, b] = S.k, [x, y] = S.g, done = a <= 5 && b <= 5 ? x > y + 5 - b || y > x + 5 - a : a === b && x !== y; S.t = 1 - t; if (done) { this.winner = x > y ? 0 : 1; this.phase = 'end'; this.pt = 0; this.owner = null; } else this.soNext(2.1); this.on('so', { t, m, ok, g: [x, y], log: S.log, done }); if (done) this.on('full'); }
  finish(force) { this.phase = 'end'; this.pt = 0; this.owner = null; this.ball.held = null; const draw = this.score[0] === this.score[1]; if (!force && this.golden && draw && this.part === 2) return this.on('extra'); if (!force && this.golden && this.part === 3) return this.on('xhalf'); if (!force && this.golden && draw && this.part === 4) { this.part = 5; return this.on('shootout'); } this.on(this.part === 1 ? 'half' : 'full'); }
  second() { this.part++; this.clock = 0; this.inj = 1 + rnd() * 1.2; this.addS = null; for (const m of this.all) m.info.energy = Math.min(1, m.info.energy + .15); this.kickoff(this.part % 2 ? this.first ?? 0 : 1 - (this.first ?? 0)); }
  goal(side) {
    if (this.phase === 'goal') return; const t = side > 0 ? 0 : 1, sh = this.shot, L = this.last; if (this.phase !== 'play') return; if (this.so) return this.soKick(true);
    if (this.ind) { const k = this.ind.m, z = Math.sign(this.ball.p.z || 1); this.on('nogoal', k); this.ball.inNet = true; return k.t === t ? this.stop('goalkick', 1 - t, side * (HL - 5.4), z * 4.6, 1.6) : this.stop('corner', t, side * (HL - .25), z * (HW - .25), 1.6); } this.phase = 'goal'; this.pt = 0; this.score[t]++; this.inj += .5; let s = sh?.m.t === t ? sh.m : L?.t === t && L.i ? L : null; const own = !s; if (!s) s = this.men[t].filter(m => m.i && !m.off).sort((a, b) => hyp(a.x - this.ball.p.x, a.z - this.ball.p.z) - hyp(b.x - this.ball.p.x, b.z - this.ball.p.z))[0]; if (sh && !sh.on && sh.m === s) this.stats[t].on++;
    this.scorer = s; s.won = false; s.kick = null; this.owner = null; this.dead = { type: 'kick', t: 1 - t }; this.on('goal', { t, m: s, own, sh, high: sh?.high, assist: this.prev?.t === t && this.prev !== s ? this.prev : null, min: this.minute() }); if (!own) s.info.goals = (s.info.goals || 0) + 1; this.shot = null;
  }
  minute() { const P = this.part, base = [0, 0, 45, 90, 105][P] ?? 120, n = P > 2 ? 15 : 45; return P > 4 ? 120 : Math.min(base + n, base + Math.floor(this.clock / this.len * n) + 1); }
  // الدقيقة زي ما بتتكتب على الشاشة: 45+2
  stamp() { const m = this.minute(); if (this.part > 4 || this.clock < this.len) return String(m); return m + '+' + Math.max(1, Math.ceil((this.clock - this.len) / (this.half / 45))); }
  stop(type, t, x, z, wait = 1.2, ind = false) { this.phase = 'dead'; this.pt = 0; this.owner = null; this.noRecv(); this.shot = null; this.dead = { type, t, x, z, wait, w: 0, ind }; this.to = null; this.adv = null; for (const m of this.all) m.kick = null; }
  live() { this.phase = 'play'; this.pt = 0; if (this.taker) { this.taker.cool = .4; this.noT = this.taker; } this.taker = null; }
  kickoff(t) { this.dead = { type: 'kick', t, x: 0, z: 0, wait: 0, w: 0 }; this.setup(); }
  put(m, x, z, yaw) { m.x = x; m.z = z; m.yaw = yaw; m.reset(); }
  // ترتيب اللاعيبة قبل أي ضربة ثابتة
  setup() {
    const q = this.dead; this.to = this.noT = this.ind = null; this.bp = -1; this.thruT = false; for (const h of this.H) if (h) h.buf = null; for (const m of this.all) m.trap = null; const b = this.ball, d = q.t ? -1 : 1; b.held = null; b.inNet = false; b.v.set(0, 0, 0); b.w.set(0, 0, 0); b.p.set(q.x, R, q.z); this.owner = null; this.noRecv(); this.shot = null; this.offs = null; this.passer = null; this.scorer = null; this.adv = null; this.lines = [HL, HL]; this.rt = [0, 0];
    const keepDown = new Set(); for (const m of this.all) { if (m.off) { m.x = m.wx > 0 ? HL + 30 : -HL - 30; m.z = -HW - 30; m.down = 1e9; m.act = null; m.speed = 0; m.root.visible = false; m.info.red = true; continue; } if (!m.i) { m.reset(); m.poke = 0; m.ht = 0; m.one = m.foot = false; m.busyT = 0; m.kick = null; continue; } if (m.down > 0) keepDown.add(m); const e = m.t ? -1 : 1; let [X, Z] = q.type === 'kick' ? [Math.min(this.F(m.t)[m.i - 1][0] * HL * .72 - 3, -1.2), this.F(m.t)[m.i - 1][1] * HW * .78] : this.spot(m, q.x * e, q.z * e, m.t === q.t); this.put(m, X * e, Z * e, e > 0 ? Math.PI / 2 : -Math.PI / 2); }
    const A = this.men[q.t], B = this.men[1 - q.t], F = A.filter(m => m.i && !m.off), G = B.filter(m => m.i && !m.off); if (q.type === 'goalkick') {
      const g = A[0]; this.outlet(q.t, F, d); for (const m of F) this.put(m, m.tx, m.tz, d * Math.PI / 2); this.defend(1 - q.t, G, -d, null); for (const m of G) { const lim = HL - BOX.d - 1.5, X = Math.min(m.tx * m.d, lim); this.put(m, X * m.d, m.tz, -d * Math.PI / 2); }
      g.yaw = -Math.PI / 2; g.order = g.aimQ = null; g.pkT = 0; g.foots = false; this.phase = 'ready'; this.pt = 0; this.taker = g; this.owner = g; this.last = g; this.setActive(g); this.gkTake(g, 0); this.on('ready', q); return;
    }
    const fwd = [...F].sort((a, c) => this.F(q.t)[c.i - 1][0] - this.F(q.t)[a.i - 1][0]); let k; if (this.so) this.so.now = this.so.ord[q.t][this.so.k[q.t] % this.so.ord[q.t].length];
    const tk = this.men[q.t][this.teams[q.t].takers?.[q.type] ?? -1], ok = tk && tk.i && !tk.off; if (q.type === 'kick') k = fwd[0]; else if (this.so) k = this.so.now; else if (ok && q.type === 'pen' || ok && q.type === 'corner' || ok && q.type === 'free' && q.x * d > HL - 34) k = tk; else if (q.type === 'pen') k = [...F].sort((a, c) => c.info.aim + c.info.power - a.info.aim - a.info.power)[0]; else k = [...F].sort((a, c) => hyp(a.x - q.x, a.z - q.z) - hyp(c.x - q.x, c.z - q.z))[q.type === 'corner' && F.length > 6 ? 1 : 0];
    this.taker = k; const side = Math.sign(q.z || 1);
    if (q.type === 'corner') {
      const sp = [[HL - 6, -side * 2.5], [HL - 9, side * 2], [HL - 7.5, side * 5], [HL - 11, -side * 5], [HL - 18, 0]], at = fwd.filter(m => m !== k).slice(0, 5); at.forEach((m, i) => { const [X, Z] = sp[i]; this.put(m, X * d, Z + rnd() - .5, Math.atan2(q.x - X * d, q.z - Z)); });
      [...G].sort((a, c) => this.F(1 - q.t)[a.i - 1][0] - this.F(1 - q.t)[c.i - 1][0]).slice(0, 7).forEach((m, i) => { const [X, Z] = i < 5 ? [sp[i][0] + 1, sp[i][1] * .85] : [[HL - 2, side * 3.2], [HL - 3.5, -1]][i - 5]; this.put(m, X * d, Z, Math.atan2(q.x - X * d, q.z - Z)); }); const a = Math.atan2((HL - 9) * d - q.x, -q.z); this.put(k, q.x - Math.sin(a) * 4.6, q.z - Math.cos(a) * 4.6, a); q.a = a; q.go = null; q.aim = { x: (HL - 7.5) * d, z: -side * 1.5 }; { const s = fwd.filter(m => m !== k)[5]; if (s) this.put(s, (HL - 8) * d, side * (HW - 9), Math.atan2(q.x - (HL - 8) * d, q.z - side * (HW - 9))); }
    } else if (q.type === 'pen') { const a = d > 0 ? Math.PI / 2 : -Math.PI / 2; this.put(k, q.x - d * 1.5, 0, a); if (this.so) [...F, ...G].filter(m => m !== k).forEach((m, i) => this.put(m, m.t ? 1.5 + (i % 10) * .85 : -1.5 - (i % 10) * .85, -4, 0)); else [...F, ...G].filter(m => m !== k).forEach((m, i) => this.put(m, (HL - BOX.d - 1 - (Math.abs((i - 9) * 2.1) < 7.5 ? 3 : 0) - (i % 3) * 1.3) * d, (i - 9) * 2.1, a)); }
    else if (q.type === 'throw') { const a = q.z > 0 ? Math.PI : 0; this.put(k, q.x, q.z + side * .25, a + (q.z > 0 ? -1 : 1) * .35 * d); }
    else { const a = q.type === 'kick' ? -d * Math.PI / 2 : Math.atan2(HL * d - q.x, -q.z * .4), bk = q.type === 'kick' ? .5 : 1.45; this.put(k, q.x - Math.sin(a) * bk, q.z - Math.cos(a) * bk, a); if (q.type === 'kick') { const m2 = fwd[1]; this.put(m2, -d * 6, 4, d * Math.PI / 2); } }
    const rad = q.type === 'throw' ? 2.5 : q.type === 'pen' ? 0 : 9.15; for (const m of G) { const dx = m.x - q.x, dz = m.z - q.z, l = hyp(dx, dz) || 1; if (l < rad) { if (q.type === 'kick') m.x = Math.sqrt(Math.max(0, rad * rad - m.z * m.z)) * d + d * .1; else { m.x = q.x + dx / l * rad; m.z = q.z + dz / l * rad; if (Math.abs(m.x) > HL - .6) { m.x = Math.sign(m.x) * (HL - .6); m.z = q.z + (dz < 0 ? -1 : 1) * Math.sqrt(Math.max(0, rad * rad - (m.x - q.x) ** 2)); } } } } if (q.type === 'free' && !q.ind && (HL - q.x * d) < 27 && Math.abs(q.z) < 18) [...G].sort((a, c) => a.info.def - c.info.def).slice(0, 4).forEach((m, i) => { const a = Math.atan2(HL * d - q.x, -q.z), x = q.x + Math.sin(a) * 9.15, z = q.z + Math.cos(a) * 9.15; this.put(m, x + Math.cos(a) * (i - 1.5) * .62, z - Math.sin(a) * (i - 1.5) * .62, a + Math.PI); });
    this.phase = 'ready'; this.pt = 0; this.owner = k; this.last = k; this.setActive(k); this.tT = 0;
    if (q.type === 'throw') { k.play('throwin', { start: .86, rate: 0, sx: 0, sz: 0, fade: .01, hold: true }); k.hw = -9; b.held = () => { k.root.updateMatrixWorld(true); const c = k.bone('LeftHand', new V3()).add(k.bone('RightHand', new V3())).multiplyScalar(.5); return c.add(k.bone('LeftForeArm', new V3()).add(k.bone('RightForeArm', new V3())).multiplyScalar(-.5).add(c).normalize().multiplyScalar(.07)); }; }
    this.on('ready', q);
  }
  takerDrive(m, dt) {
    const q = this.dead, hd = this.H[m.t]; m.speed = 0; if (m.kick) return;
    if (q.type === 'corner') {
      const f = cl(this.pt / (CK - .25), 0, 1), r = 4.6 - 3.1 * f * (2 - f); m.x = q.x - Math.sin(q.a) * r; m.z = q.z - Math.cos(q.a) * r; m.yaw = m.mv = q.a; m.speed = f < 1 ? 3.1 * 2 * (1 - f) / (CK - .25) : 0; if (this.pt < CK) return; if (q.go) { const g = q.go; q.go = null; return this.cornerKick(g.p, g.t); }
      if (hd) { const I = hd.inp, d = m.d; q.aim.x = cl(q.aim.x + I.x * 9 * dt, d > 0 ? HL - 17 : -HL + 3.5, d > 0 ? HL - 3.5 : -HL + 17); q.aim.z = cl(q.aim.z + I.z * 11 * dt, -13, 13); if (this.pt < 25) return; } else if (this.pt < CK + .7) return; return this.autoTake(m, q);
    }
    if (hd) { const I = hd.inp; if (hyp(I.x, I.z) > .2 && q.type !== 'pen' && q.type !== 'corner') { const a = Math.atan2(I.x, I.z), ox = this.ball.p.x, oz = this.ball.p.z; if (q.type === 'kick') { this.live(); m.cool = 0; this.owner = m; return; } m.yaw += cl(wrap(a - m.yaw), -4 * dt, 4 * dt); if (q.type === 'free') { m.x = ox - Math.sin(m.yaw) * 1.45; m.z = oz - Math.cos(m.yaw) * 1.45; } } if (this.pt < (q.type === 'kick' ? 8 : 20)) return; }
    else if (this.pt < (q.type === 'kick' ? .7 : q.type === 'pen' ? 1.2 : .85)) return; this.autoTake(m, q);
  }
  autoTake(m, q) {
    const d = m.d, X = m.x * d; if (q.type === 'pen' || (q.type === 'free' && !q.ind && hyp(HL - X, m.z) < 25 && rnd() < .7)) { if (!m.kick) this.shoot(m, .4 + rnd() * .3, (rnd() < .5 ? -1 : 1) * (1.8 + rnd() * 1.4)); return; }
    if (q.type === 'corner') { const O = this.heads(m, null, 0), k = O[Math.min(O.length - 1, rnd() < .7 ? 0 : 1)]; if (k) { this.attack(m, k); return this.send(m, k.q, k.x, k.z, true); } }
    const O = this.options(m, false).filter(o => q.type !== 'throw' || o.D < 20), o = O[0] || (() => { const r = this.men[m.t].filter(o => o.i && !o.off && o !== m).sort((a, b) => hyp(a.x - m.x, a.z - m.z) - hyp(b.x - m.x, b.z - m.z))[0]; return { q: r, x: r.x, z: r.z, lob: false }; })(); this.send(m, o.q, o.x, o.z, o.lob);
  }
  throwIn(m, q, x, z) {
    if (m.kick) return; m.yaw = Math.atan2(x - m.x, z - m.z); m.play('throwin', { start: .86, rate: 1.25, sx: 0, sz: 0, fade: .05 }); m.kick = { t: .42, fn: () => { const b = this.ball; b.held = null; this.owner = null; this.live(); this.last = m; this.mark(m, true); this.noT = m; this.to = q?.i ? q : null; this.ind = { m }; m.cool = .9; const D = Math.min(20, hyp(x - m.x, z - m.z)) || 4, a = Math.atan2(x - m.x, z - m.z); b.p.z = cl(b.p.z, -HW + .06, HW - .06); b.p.y = cl(b.p.y, 1.7, 2.3); b.v.copy(solveLob(b.p, { x: m.x + Math.sin(a) * D, y: .35, z: m.z + Math.cos(a) * D }, .5 + D * .036, new V3())); if (q?.i) this.setRecv(m.t, q); this.passer = m; this.offs = null; this.stats[m.t].pass++; this.on('throwin', m); } };
  }
  // تبديل: بيستلم مكان زميله
  swap(t, i, info) { this.inj += .3; const m = this.men[t][i]; m.info = info; build(m, info); return m; }
}
const GX0 = HL;
Object.defineProperties(Match.prototype, Object.getOwnPropertyDescriptors(moves));
