// العرض: الحكم، الإعادة، الاحتفال، ودخول الفريقين
import * as THREE from 'three';
import { Actor, Pose } from './anim.js';
import { arm } from './tricks.js';
import { footTo } from './limbs.js';
import { HL, HW } from './match.js';
const cl = THREE.MathUtils.clamp, V3 = THREE.Vector3, hyp = Math.hypot, wrap = a => ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;

/* ---------- الحكم ---------- */
export class Ref extends Actor {
  constructor(model, lib) {
    super(model, lib); this.idleClip = lib.clips.rest; this.mv = 0; this.card = new THREE.Mesh(new THREE.BoxGeometry(.13, .18, .008), new THREE.MeshBasicMaterial({ color: 0xffd21f, toneMapped: false })); this.card.visible = false; this.root.add(this.card); this.show = null; this.t = 0;
  }
  reset() { Object.assign(this, { x: -6, z: -9, yaw: .6, mv: .6, speed: 0, act: null, show: null, lean: 0, pitch: 0, rel: 0 }); this.card.visible = false; }
  whistle(m, card) { this.show = { m, card, t: 0 }; }
  go(tx, tz, max, dt, face) {
    const dx = tx - this.x, dz = tz - this.z, d = hyp(dx, dz), want = d < 1 ? 0 : Math.min(max, d * .8); this.speed += cl(want - this.speed, -9 * dt, 5 * dt); if (this.speed < .1 && want === 0) this.speed = 0; const a = want > .3 ? Math.atan2(dx, dz) : face; if (a !== undefined) this.yaw += cl(wrap(a - this.yaw), -6 * dt, 6 * dt); this.mv = this.yaw; this.x += Math.sin(this.yaw) * this.speed * dt; this.z += Math.cos(this.yaw) * this.speed * dt;
  }
  step(dt, M) {
    const b = M.ball.p, S = this.show; if (S) {
      S.t += dt; const o = S.m, dx = o.x - this.x, dz = o.z - this.z, d = hyp(dx, dz) || 1, f = Math.atan2(dx, dz); this.go(o.x - dx / d * 1.7, o.z - dz / d * 1.7, S.card ? 7.5 : 3.5, dt, f); if (S.card && S.at === undefined && (d < 2.6 || S.t > 1.7)) { if (d > 4) { this.x = o.x + 1.4; this.z = o.z + 1; this.yaw = Math.atan2(o.x - this.x, o.z - this.z); this.speed = 0; } S.at = S.t; } if (M.phase !== 'dead') { this.show = null; this.card.visible = false; }
    } else { const side = this.sd ??= 1, bx = b.x + M.ball.v.x * .5, bz = b.z + M.ball.v.z * .5; if (Math.abs(b.x) > 12) this.sd = b.x > 0 ? -1 : 1; let tx = cl(bx + side * 10, -HL + 12, HL - 12), tz = cl(bz - 9, -HW + 8, HW - 8); if (hyp(tx - bx, tz - bz) < 6) tz = bz + 10; const nr = hyp(this.x - bx, this.z - bz); if (nr < 6) { tx = this.x + (this.x - bx) / (nr || 1) * 7; tz = this.z + (this.z - bz) / (nr || 1) * 7; } this.go(tx, tz, nr < 6 ? 7.4 : 6.6, dt, Math.atan2(b.x - this.x, b.z - this.z)); for (const m of M.all) { const dx = this.x - m.wx, dz = this.z - m.wz, d = hyp(dx, dz); if (d < 1.1 && d > .01) { this.x += dx / d * .04; this.z += dz / d * .04; } } }
    this.update(dt); if (S?.at !== undefined) { const k = S.t - S.at, w = Math.min(1, k / .3) * (k > 2.1 ? Math.max(0, 1 - (k - 2.1) / .3) : 1), red = S.card !== 'yellow' && (S.card === 'red' || k > 1.05); this.root.updateMatrixWorld(true); arm(this, 'Right', -.22, 2.22, .16, w); this.card.visible = w > .3; this.card.material.color.set(red ? 0xe0142c : 0xffd21f); this.bone('RightHand', this.card.position); this.root.worldToLocal(this.card.position).add(new V3(0, .15, .02)); }
  }
}

/* ---------- الاحتفال: الدراعين ---------- */
export function cheer(m, kind, t, mate) {
  const w = cl((t - .6) / .3, 0, 1); if (w <= 0) return; m.root.updateMatrixWorld(true);
  // اللي بيسجد أو بيتزحلق إيديه مع الحركة نفسها، مش مرفوعة
  if (m.act && /sajda|slide/.test(m.act.key) || kind === 'sajda') return;
  if (mate) { if (m.speed > 1) return; arm(m, 'Left', .30, 2.0 + Math.sin(t * 9 + m.i) * .12, .15, w); arm(m, 'Right', -.30, 2.0 + Math.cos(t * 9 + m.i) * .12, .15, w); return; }
  if (kind === 'plane') { const s = Math.sin(t * 2.6) * .22; arm(m, 'Left', .82, 1.46 + s, .05, w); arm(m, 'Right', -.82, 1.46 - s, .05, w); } else if (kind === 'arms' && t > 1.4) { const k = cl((t - 1.4) / .35, 0, 1); arm(m, 'Left', .34, 2.12, .18, k); arm(m, 'Right', -.34, 2.12, .18, k); } else if (kind === 'slide' && t > 1.9) { arm(m, 'Left', .72, 1.3, .3, w); arm(m, 'Right', -.72, 1.3, .3, w); }
}

/* ---------- الإعادة ---------- */
const N = 215, NQ = 88;
export class Tape {
  constructor() { this.f = []; this.t = 0; }
  clear() { this.f.length = 0; this.t = 0; }
  // تسجيل 30 لقطة في الثانية
  rec(dt, M, ball) {
    this.t += dt; if (this.t < 1 / 31) return; this.t = 0; const old = this.f.length >= N ? this.f.shift() : null, n = M.all.length, a = old || { m: new Float32Array(n * (NQ + 9)), b: new Float32Array(7), v: new Uint8Array(n) }; M.all.forEach((q, i) => { const o = i * (NQ + 9), p = q.pose; a.m.set(p.q, o); a.m[o + NQ] = p.h[0]; a.m[o + NQ + 1] = p.h[1]; a.m[o + NQ + 2] = p.h[2]; a.m[o + NQ + 3] = q.x; a.m[o + NQ + 4] = q.z; a.m[o + NQ + 5] = q.yaw; a.m[o + NQ + 6] = q.lean; a.m[o + NQ + 7] = q.pitch; a.v[i] = q.off ? 0 : 1; }); a.b.set([ball.p.x, ball.p.y, ball.p.z]); a.g = M.phase === 'goal'; a.k = M.lk; this.f.push(a);
  }
  // مشاهد الإعادة: [من، إلى، سرعة، كاميرا]
  span() { let g = this.f.findIndex(f => f.g); if (g < 0) g = this.f.length - 1; const b = this.f[g].b; let k = g; while (k > 0 && k > g - 75 && Math.hypot(this.f[k].b[0] - this.f[k - 1].b[0], this.f[k].b[2] - this.f[k - 1].b[2]) > .28) k--; const from = this.f[k].b; return { g, k, a: Math.max(0, k - 34), e: Math.min(this.f.length - 1, g + 16), s: Math.sign(b[0]) || 1, from: [from[0], from[2]] }; }
  hold(M) { this.keep = M.all.map(q => ({ p: new Pose().copy(q.pose), x: q.x, z: q.z, yaw: q.yaw, lean: q.lean, pitch: q.pitch, v: q.root.visible })); this.kb = M.ball.p.clone(); }
  cut(M) { const { a, k, e, s, from } = this.span(); this.s = s; this.from = from; this.shots = [[a, e, .62, 'side'], [Math.max(0, k - 14), e, .40, 'goal'], [Math.max(0, k - 8), e, .34, 'back']]; this.i = 0; this.p = this.shots[0][0]; this.hold(M); this.snap = true; return this.f.length > 20; }
  // نسخة صغيرة من الهدف تفضل محفوظة لآخر المباراة: حوالي نص ميجا
  save(M) {
    if (this.f.length < 21) return null; const { a, k, e, g, s, from } = this.span(), F = this.f.slice(a, e + 1), n = M.all.length, c = { s, from, k: k - a, g: g - a, who: M.all.map(q => q.info), q: new Int16Array(F.length * n * NQ), r: new Float32Array(F.length * n * 9), f: F.map(f => ({ b: f.b.slice(), v: f.v.slice(), g: f.g, k: f.k })) };
    F.forEach((f, i) => { for (let j = 0; j < n; j++) { const o = j * (NQ + 9), Q = (i * n + j) * NQ; for (let z = 0; z < NQ; z++) c.q[Q + z] = f.m[o + z] * 32767; c.r.set(f.m.subarray(o + NQ, o + NQ + 9), (i * n + j) * 9); } }); return c;
  }
  load(c, x) {
    const n = c.who.length; this.f = c.f.map((f, i) => { const m = new Float32Array(n * (NQ + 9)); for (let j = 0; j < n; j++) { const o = j * (NQ + 9), Q = (i * n + j) * NQ; for (let z = 0; z < NQ; z++) m[o + z] = c.q[Q + z] / 32767; m.set(c.r.subarray((i * n + j) * 9, (i * n + j) * 9 + 9), o + NQ); } return { ...f, m }; });
    const e = this.f.length - 1; this.s = c.s; this.from = c.from; this.shots = [[0, e, .75, 'side'], [Math.max(0, c.k - 12), e, .42, x % 2 ? 'back' : 'goal']]; this.i = 0; this.p = 0; this.snap = true;
  }
  play(dt, M, ball) {
    const S = this.shots[this.i]; this.p += dt * 30 * S[2]; if (this.p >= S[1]) { if (++this.i >= this.shots.length) return false; this.p = this.shots[this.i][0]; this.snap = true; return 'cut'; }
    const i = Math.min(this.p | 0, this.f.length - 2), k = this.p - i, A = this.f[i], B = this.f[i + 1]; M.all.forEach((q, j) => { const o = j * (NQ + 9), P = q.pose; q.root.visible = !!A.v[j]; for (let c = 0; c < NQ; c += 4) { let d = 0; for (let z = 0; z < 4; z++) d += A.m[o + c + z] * B.m[o + c + z]; const s = d < 0 ? -k : k; let l = 0; for (let z = 0; z < 4; z++) { const v = P.q[c + z] = A.m[o + c + z] * (1 - k) + B.m[o + c + z] * s; l += v * v; } l = 1 / Math.sqrt(l || 1); for (let z = 0; z < 4; z++) P.q[c + z] *= l; } const L = z => A.m[o + z] + (B.m[o + z] - A.m[o + z]) * k; P.h[0] = L(NQ); P.h[1] = L(NQ + 1); P.h[2] = L(NQ + 2); q.x = L(NQ + 3); q.z = L(NQ + 4); q.yaw = A.m[o + NQ + 5] + wrap(B.m[o + NQ + 5] - A.m[o + NQ + 5]) * k; q.lean = L(NQ + 6); q.pitch = L(NQ + 7); q.apply(); });
    const px = ball.p.x, pz = ball.p.z; ball.p.set(A.b[0] + (B.b[0] - A.b[0]) * k, A.b[1] + (B.b[1] - A.b[1]) * k, A.b[2] + (B.b[2] - A.b[2]) * k); ball.v.set((B.b[0] - A.b[0]) * 30, 0, (B.b[2] - A.b[2]) * 30); ball.w.set(ball.v.z / .11, 0, -ball.v.x / .11).multiplyScalar(S[2]); const K = A.k || B.k; if (K && M.all[K[0]]) footTo(M.all[K[0]], K[1] ? 'Right' : 'Left', ball.p, A.k && B.k && A.k[0] === B.k[0] && A.k[1] === B.k[1] ? A.k[2] * (1 - k) + B.k[2] * k : A.k ? A.k[2] * (1 - k) : B.k[2] * k); return true;
  }
  camera(wp, wt, ball) { const s = this.s, k = this.shots[Math.min(this.i, this.shots.length - 1)][3], b = ball.p, [fx, fz] = this.from; if (k === 'side') { const x = cl(b.x - s * 1.5, -HL + 3, HL - 3); wp.set(x, 2.1, b.z + 11); wt.set(b.x + s * 1.5, 1.0, b.z); return 34; } if (k === 'goal') { wp.set(s * (HL + 6.2), 3.1, (fz > 0 ? -1 : 1) * 4.6); wt.set(b.x * .8 + s * HL * .2, Math.max(.7, b.y * .6), b.z * .85); return 36; } const dx = s * HL - fx, dz = -fz, l = hyp(dx, dz) || 1; wp.set(fx - dx / l * 6.5, 2.5, fz - dz / l * 6.5 + 1.2); wt.set(b.x * .6 + s * HL * .4, 1.1, b.z * .75); return 34; }
  done(M, ball) { M.all.forEach((q, i) => { const o = this.keep[i]; q.pose.copy(o.p); Object.assign(q, { x: o.x, z: o.z, yaw: o.yaw, lean: o.lean, pitch: o.pitch }); q.root.visible = o.v; q.apply(); }); ball.p.copy(this.kb); ball.v.set(0, 0, 0); ball.w.set(0, 0, 0); }
}

/* ---------- دخول الفريقين ---------- */
export class Entry {
  constructor(M, ref, low = false) { this.low = low; this.t = low ? 2 : 0; this.M = M; this.ref = ref; this.keep = M.all.map(m => [m.x, m.z, m.yaw]); M.all.forEach(m => { const t = m.t, side = t ? 1 : -1; Object.assign(m, { x: (m.flip ? -1 : 1) * (side * (1.6 + (m.t ? m.i : m.i) * .92)), z: (m.flip ? -1 : 1) * 1.5, yaw: m.flip ? Math.PI : 0, speed: 0, act: null, lean: 0, pitch: 0, keeper: false }); m.root.visible = true; }); Object.assign(ref, { x: 0, z: 1.5, yaw: 0, speed: 0 }); this.snap = true; this.k = -1; }
  // لقطات: الاستاد من فوق، فريقك، المنافس، صورة جماعية
  step(dt) { this.t += dt; for (const m of this.M.all) { const x = m.x, z = m.z, y = m.yaw, kp = m.keeper; m.keeper = false; m.update(dt); m.x = x; m.z = z; m.yaw = y; m.keeper = kp; m.apply(); } this.ref.update(dt); return this.t < 7; }
  camera(wp, wt) { const t = this.t, k = t < 2.2 ? 0 : t < 4 ? 1 : t < 5.8 ? 2 : 3; if (k !== this.k) { this.k = k; this.snap = true; } if (k === 0 && this.low) { const u = t / 2.2, e = u * (2 - u); wp.set(-7.5 + e * 6, .42 + e * .55, 16.5 - e * 5.2); wt.set(-1 + e, 1.75 - e * .3, 1.5); return 42; } if (k === 0) { const a = .9 - t * .26; wp.set(Math.sin(a) * 58, 25 - t * 3.4, Math.cos(a) * 58); wt.set(0, 3, 0); return 46; } if (k === 3) { wp.set((t - 6.4) * .8, 1.9, 13.2); wt.set(0, 1.35, 1.5); return 44; } const s = k === 1 ? -1 : 1, u = (t - (k === 1 ? 2.2 : 4)) / 1.8, x = s * (10.8 - u * 8.6); wp.set(x - s * .7, 1.62, 4.0); wt.set(x, 1.45, 1.5); return 34; }
  done() { this.M.all.forEach((m, i) => { [m.x, m.z, m.yaw] = this.keep[i]; if (!m.i) m.keeper = true; m.apply(); }); }
}

/* ---------- فرحة نهاية المباراة ---------- */
// تلات لقطات: النجم وزمايله جايين عليه، الفريق كله قدام جمهوره، وبعدها الفريق الخسران
const HEAD = new THREE.Quaternion(), AX = new V3(1, 0, 0);
export class Fin {
  constructor(M, star, ref, t, best) {
    this.t = 0; this.k = -1; this.snap = true; this.M = M; this.star = star; this.ref = ref; this.mine = t === 0; this.CUT = this.mine ? [3.6, 8.4, 11.2] : [3.2, 3.2, 6.6];
    this.W = M.men[t].filter(m => !m.off && m.info !== best); this.L = M.men[1 - t].filter(m => !m.off); this.keep = M.all.map(m => [m.x, m.z, m.yaw, m.root.visible, m.keeper]); for (const m of M.all) { m.root.visible = false; Object.assign(m, { act: null, fade: 0, speed: 0, lean: 0, pitch: 0, rel: 0, side: 0, keeper: false, idleClip: m.C.rest }); } ref.root.visible = false; M.ball.held = null; M.ball.p.set(0, .11, 30); M.ball.v.set(0, 0, 0); this.shot(0);
  }
  put(m, x, z, yaw, v = 0) { const f = m.flip ? -1 : 1; Object.assign(m, { x: f * x, z: f * z, yaw: yaw + (m.flip ? Math.PI : 0), speed: v }); m.root.visible = true; m.blendFrom?.(.01); }
  shot(k) {
    this.k = k; this.snap = true; this.t0 = this.t; const S = this.star; for (const m of this.M.all) m.root.visible = false; S.root.visible = k < 2;
    if (k === 0) { this.put(S, 0, 0, 0); this.P = this.W.map((m, i) => { const n = this.W.length - 1 || 1, a = Math.PI + (i / n - .5) * 3.5, r = i % 2 ? 2.5 : 1.55, tx = Math.sin(a) * r, tz = Math.cos(a) * r - .15, q = r + 6.5 + (i * 37 % 10) * .35; this.put(m, Math.sin(a) * q, Math.cos(a) * q, 0, 5); return [tx, tz]; }); }
    if (k === 1) { const A = [S, ...this.W], n = A.length; this.row = A; A.forEach((m, i) => { const s = i % 2 ? 1 : -1, x = s * Math.ceil(i / 2) * .74; this.put(m, x, -HW + 5.5 + 2.2, Math.PI, 3.6); }); }
    if (k === 2) this.L.forEach((m, i) => { const r = i < 5 ? 0 : 1, x = r ? (i - 7.5) * 2.7 : (i - 2) * 1.9; this.put(m, x, r ? -5.5 - (i % 3) : -(i % 2) * 1.3, ((i * 53 % 10) / 10 - .5) * 1.3, i % 4 === 1 ? .9 : 0); m.idleClip = i % 2 ? m.C.rest : m.C.hips; m.idleT = i * 1.3; });
  }
  step(dt) {
    const t = this.t += dt, C = this.CUT; if (t >= C[2]) return false; const k = t < C[0] ? 0 : t < C[1] ? 1 : 2; if (k !== this.k) this.shot(k); const u = t - this.t0, upd = m => { const x = m.x, z = m.z, y = m.yaw; m.update(dt); m.x = x; m.z = z; m.yaw = y; m.apply(); }, S = this.star, hop = (m, i, w) => { m.root.position.y = Math.max(0, Math.sin(u * 7 + i * (k ? .12 : 1.7))) * .15 * w; }, run = (m, tx, tz, face, dt) => { const f = m.flip ? -1 : 1, dx = tx - f * m.x, dz = tz - f * m.z, d = hyp(dx, dz), v = Math.min(6, d * 3.2); m.speed += cl((d < .05 ? 0 : v) - m.speed, -14 * dt, 9 * dt); if (m.speed < .12) m.speed = 0; const a = (m.speed > 1.1 ? Math.atan2(dx, dz) : face) + (m.flip ? Math.PI : 0); m.yaw += cl(wrap(a - m.yaw), -9 * dt, 9 * dt); if (d > .01) { const q = Math.min(d, m.speed * dt); m.x += f * dx / d * q; m.z += f * dz / d * q; } return d; };
    if (k === 0) { upd(S); hop(S, 0, cl(u - 1.6, 0, 1)); S.root.updateMatrixWorld(true); const w = cl((u - .25) / .4, 0, 1), y = 2.02 + Math.sin(u * 7) * .06; arm(S, 'Left', .36, y, .16, w); arm(S, 'Right', -.36, y, .16, w); this.W.forEach((m, i) => { const [x, z] = this.P[i]; run(m, x, z, Math.atan2(-x, -z) * .55, dt); upd(m); if (m.speed < 1) { m.ch = (m.ch || 0) + dt; hop(m, i, cl(m.ch * 2, 0, 1)); cheer(m, '', .6 + m.ch, true); } }); }
    if (k === 1) this.row.forEach((m, i) => { const s = i % 2 ? 1 : -1, d = run(m, s * Math.ceil(i / 2) * .74, -HW + 5.5, Math.PI, dt); upd(m); if (d < .3 && m.speed < 1) { m.c1 = (m.c1 || 0) + dt; const w = cl(m.c1 / .35, 0, 1); hop(m, i, w); m.root.updateMatrixWorld(true); arm(m, 'Left', .33, 2.04 + Math.sin(u * 7) * .05, .14, w); arm(m, 'Right', -.33, 2.04 + Math.sin(u * 7) * .05, .14, w); } });
    // الراس في الأرض
    if (k === 2) this.L.forEach((m, i) => { if (m.speed) { const f = m.flip ? -1 : 1; m.x += Math.sin(m.yaw) * m.speed * dt; m.z += Math.cos(m.yaw) * m.speed * dt; } upd(m); for (const [b, a] of [['Neck', .30], ['Head', .34 + (i % 3) * .06]]) m.B[b]?.quaternion.multiply(HEAD.setFromAxisAngle(AX, a)); });
    return true;
  }
  camera(wp, wt) { const u = this.t - this.t0, k = this.k; if (k === 0) { const a = -.42 + u * .17, r = 5.4 - u * .22; wp.set(Math.sin(a) * r, 1.25 + u * .12, Math.cos(a) * r); wt.set(0, 1.28, -.3); return 38; } if (k === 1) { const a = .95 - u * .13, r = 6.6; wp.set(Math.sin(a) * r, 1.55 + u * .1, -HW + 5.5 + Math.cos(a) * r); wt.set(-.6, 1.75, -HW + 4.6); return 44; } const a = .25 - u * .06; wp.set(Math.sin(a) * 7 + 1.2, 1.35, Math.cos(a) * 7); wt.set(0, 1.12, -1.2); return 38; }
  done() { this.M.all.forEach((m, i) => { const [x, z, y, v, kp] = this.keep[i]; Object.assign(m, { x, z, yaw: y, speed: 0, keeper: kp, idleClip: m.i ? m.C.rest : m.C.gkIdle, ch: 0, c1: 0 }); m.root.visible = v && !m.off; m.apply(); }); this.star.ch = this.star.c1 = 0; this.ref.root.visible = true; this.star.root.visible = false; }
}

/* ---------- رفع الكاس ---------- */
// نفس الكاس اللي في الخلفيات: كورة دهب شايلاها تلات أدرع ملفوفة على قاعدة رخام
function trophy(gold) {
  const G = new THREE.Group(), lathe = (P, m) => { const q = new THREE.Mesh(new THREE.LatheGeometry(P.map(p => new THREE.Vector2(...p)), 32), m); G.add(q); return q; }; gold.side = THREE.DoubleSide;
  lathe([[0, 0], [.082, 0], [.085, .006], [.082, .085], [0, .087]], new THREE.MeshStandardMaterial({ color: 0x15151a, roughness: .22, metalness: .2 })); lathe([[.083, .004], [.09, .008], [.09, .016], [.083, .02]], gold); lathe([[.084, .082], [.09, .086], [.088, .096], [.07, .104], [.058, .12], [.036, .19], [.027, .26], [.034, .31], [.02, .33], [0, .33]], gold);
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#333'; g.lineWidth = 3; for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) { const x = (i + (r % 2) * .5) * 32, y = 12 + r * 26; g.beginPath(); for (let k = 0; k < 6; k++) g.lineTo(x + Math.sin(k * Math.PI / 3) * 18, y + Math.cos(k * Math.PI / 3) * 17); g.closePath(); g.stroke(); }
  const bm = gold.clone(); bm.bumpMap = new THREE.CanvasTexture(c); bm.bumpScale = 1.4; const b = new THREE.Mesh(new THREE.SphereGeometry(.086, 32, 22), bm); b.position.y = .425; G.add(b);
  const N = 26, W = 5; for (let a = 0; a < 3; a++) { const P = [], I = []; for (let i = 0; i <= N; i++) { const u = i / N, y = .115 + u * .345, r = .05 - .026 * Math.sin(Math.min(1, u * 2.1) * Math.PI) * (u < .48 ? 1 : 0) + (u > .4 ? Math.pow((u - .4) / .6, 1.25) * .052 : 0), w = .62 * (1 - u * u * .72) + .12, t = a * Math.PI * 2 / 3 + u * 1.75; for (let j = 0; j <= W; j++) { const v = j / W - .5, q = t + v * w * 1.5, k = r + .006 * Math.cos(v * Math.PI); P.push(Math.sin(q) * k, y + v * .02, Math.cos(q) * k); } } for (let i = 0; i < N; i++) for (let j = 0; j < W; j++) { const o = i * (W + 1) + j; I.push(o, o + 1, o + W + 1, o + 1, o + W + 2, o + W + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); G.add(new THREE.Mesh(q, gold)); }
  return G;
}
export class Champ {
  constructor(M, star, ref, scene, team, best) {
    this.t = 0; this.M = M; this.star = star; this.ref = ref; this.scene = scene; this.snap = true; const L = M.men[0].filter(m => !m.off && m.info !== best); this.L = L; for (const m of M.men[0]) { m.root.visible = false; m.idleClip = m.C.rest; } for (const m of M.men[1]) m.root.visible = false; ref.root.visible = false; M.ball.p.set(0, .11, 60);
    L.forEach((m, i) => { const a = (i / (L.length - 1) - .5) * 2.5, r = i % 2 ? 3.1 : 2.2, f = m.flip ? -1 : 1; Object.assign(m, { x: f * Math.sin(a) * r, z: f * (1.2 - Math.cos(a) * r * .75), yaw: (m.flip ? Math.PI : 0) - a * .25, speed: 0, act: null, lean: 0, pitch: 0, rel: 0, keeper: false, fade: 0 }); m.root.visible = true; }); Object.assign(star, { x: 0, z: 1.3, yaw: 0, speed: 0, act: null, lean: 0, pitch: 0, rel: 0 }); star.root.visible = true;
    const gold = new THREE.MeshStandardMaterial({ color: 0xffc83a, metalness: .55, roughness: .28, emissive: 0x6b4300, emissiveIntensity: .55 }), G = this.cup = trophy(gold); G.traverse(o => { o.castShadow = true; }); scene.add(G);
    const n = this.n = 320, C = this.conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(.055, .085), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }), n), c = new THREE.Color(); this.p = Array.from({ length: n }, (_, i) => { C.setColorAt(i, c.set([team.a, team.b, '#ffc928', '#ffffff'][i % 4])); return [(Math.random() - .5) * 11, 2 + Math.random() * 9, -3 + Math.random() * 8, Math.random() * 6, 1 + Math.random() * 1.2]; }); C.frustumCulled = false; scene.add(C); this.o = new THREE.Object3D();
  }
  step(dt) {
    const t = this.t += dt; this.L.forEach((m, i) => { const x = m.x, z = m.z, y = m.yaw; m.update(dt); m.x = x; m.z = z; m.yaw = y; m.apply(); m.root.position.y = Math.max(0, Math.sin(t * 6.4 + i * 1.7)) * .13; cheer(m, '', t + 1, true); });
    const s = this.star; s.update(dt); s.x = 0; s.z = 1.3; s.yaw = 0; s.apply(); const up = cl((t - 1.1) / .6, 0, 1), k = up * up * (3 - 2 * up); s.root.position.y = t > 2 ? Math.max(0, Math.sin(t * 6.4)) * .09 : 0; s.root.updateMatrixWorld(true); const y = 1.12 + k * .92 + (t > 2 ? Math.sin(t * 6.4) * .05 : 0); arm(s, 'Left', .15, y, .34 - k * .16, 1); arm(s, 'Right', -.15, y, .34 - k * .16, 1); s.root.updateMatrixWorld(true); this.cup.position.copy(s.bone('LeftHand', new V3())).add(s.bone('RightHand', new V3())).multiplyScalar(.5); this.cup.position.y -= .07; this.cup.position.z += .03;
    const o = this.o; this.p.forEach((p, i) => { p[1] -= p[4] * dt; p[0] += Math.sin(t * 1.6 + p[3]) * dt * .5; if (p[1] < .02) p[1] = t < 8.5 ? 8 + Math.random() * 3 : .02; o.position.set(p[0], p[1], p[2]); o.rotation.set(t * 3 + p[3], t * 2.2 + p[3] * 2, p[3]); o.updateMatrix(); this.conf.setMatrixAt(i, o.matrix); }); this.conf.instanceMatrix.needsUpdate = true; return t < 10.5;
  }
  camera(wp, wt) { const t = this.t; if (t < 3.4) { const a = -.35 + t * .1; wp.set(Math.sin(a) * 4.2, 1.5 + t * .08, 1.3 + Math.cos(a) * 4.2); wt.set(0, 1.55, 1.2); return 34; } if (!this.k) { this.k = 1; this.snap = true; } const a = .55 - (t - 3.4) * .13; wp.set(Math.sin(a) * 7.4, 1.3 + (t - 3.4) * .1, 1 + Math.cos(a) * 7.4); wt.set(0, 1.45, .4); return 36; }
  done() { for (const o of [this.cup, this.conf]) { this.scene.remove(o); o.traverse(q => { q.geometry?.dispose(); }); } this.conf.dispose(); this.ref.root.visible = true; this.star.root.visible = false; for (const m of this.M.all) m.root.visible = !m.off; }
}
