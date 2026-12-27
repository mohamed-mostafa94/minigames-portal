// تشغيل ودمج حركات ميكسامو على الشخصية
import * as THREE from 'three';
export const UNIT = .005;

export async function loadClips(url) {
  const j = await (await fetch(url)).json();
  for (const k in j.clips) {
    const c = j.clips[k], s = atob(c.q), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    c.q = Float32Array.from(new Int16Array(u.buffer), x => x / 32767); c.key = k;
    const h = c.hip, e = (c.n - 1) * 3; c.move = [h[e] - h[0], h[e + 2] - h[2]]; c.speed = Math.hypot(...c.move) / c.d;
  }
  return j;
}
// مكتبة حركات الكورة: كل حركة معاها سرعتها ولفّتها ولحظة لمس الكورة، ومنها نسخة مقلوبة للرجل التانية
const SWAP = i => i < 6 ? i : i < 10 ? i + 4 : i < 14 ? i - 4 : i < 18 ? i + 4 : i - 4;
export async function loadMoves(url, lib) {
  const j = await (await fetch(url)).json(); lib.moves = {}; const put = c => { lib.clips[c.key] = c; (lib.moves[c.mv.t] ??= []).push(c); };
  for (const k in j.clips) {
    const e = j.clips[k], s = atob(e.q), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
    const q = Float32Array.from(new Int16Array(u.buffer), x => x / 32767), hip = Float32Array.from(e.h, x => x / 1000), y = Float32Array.from(e.y, x => x / 1000), E = (e.n - 1) * 3, mk = (key, q, hip, mv) => ({ key, n: e.n, d: e.d, loop: false, q, hip, mv, move: [hip[E] - hip[0], hip[E + 2] - hip[2]], speed: e.vo[0] });
    const mv = { t: e.t, y, turn: e.turn, v0: e.vi[0], a0: e.vi[1], v1: e.vo[0], a1: e.vo[1], k: e.k || null, f: e.f === 'L' ? 'Left' : 'Right', bd: e.bd ?? 0, ib: e.ib, ld: !!e.ld, ends: e.ends || '', from: e.from || '', pw: e.pw ?? 1, bp: e.bp ?? 0 }; put(mk(k, q, hip, mv));
    const q2 = new Float32Array(q.length), h2 = hip.slice(); for (let f = 0; f < e.n; f++) { for (let b = 0; b < 22; b++) { const A = (f * 22 + b) * 4, B = (f * 22 + SWAP(b)) * 4; q2[A] = q[B]; q2[A + 1] = -q[B + 1]; q2[A + 2] = -q[B + 2]; q2[A + 3] = q[B + 3]; } h2[f * 3] = -hip[f * 3]; }
    put(mk(k + '~', q2, h2, { ...mv, y: y.map(x => -x), turn: -mv.turn, a0: -mv.a0, a1: -mv.a1, k: mv.k && [mv.k[0], -mv.k[1], mv.k[2], mv.k[3]], f: mv.f === 'Left' ? 'Right' : 'Left', bd: -mv.bd, ib: mv.ib === undefined ? undefined : -mv.ib, bp: -mv.bp }));
  }
}
export function yawAt(c, t) { const y = c.mv.y, f = Math.min(Math.max(t / c.d, 0), 1) * (c.n - 1), i = Math.min(f | 0, c.n - 2); return y[i] + (y[i + 1] - y[i]) * (f - i); }
const s3 = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
// خطوة واحدة من حركة المكتبة: بتحرّك o.{x,z,yaw} من زمن A.t لزمن t
export function ride(A, o, t) {
  const c = A.c, r = rootAt(c, t), k = s3((t - A.xs) / (A.te - A.xs)), pr = A.pr ? A.pr * (1 - s3((t - A.tk) / Math.max(.05, c.d - A.tk))) : 0, u = Math.min(1, Math.max(0, (t - A.ts) / (c.d - A.ts))), ang = A.y0 + A.ex * k, s = A.s0 + (A.s1 - A.s0) * u, dx = (r[0] - A.last[0]) * s, dz = (r[1] - A.last[1]) * s, C = Math.cos(ang + pr), S = Math.sin(ang + pr), w = s3((t - A.ts) / Math.max(.02, A.tk - A.ts)) - (A.w || 0);
  o.x += dx * C + dz * S + (A.ax || 0) * w; o.z += -dx * S + dz * C + (A.az || 0) * w; o.yaw = ang + yawAt(c, t); A.w = (A.w || 0) + w; A.last = r; A.ang = ang; A.sc = s; return o;
}
// مكان اللاعب بعد وقت، من غير ما يتحرك فعلًا
export function foresee(A, m, t) { const B = { ...A, last: [...A.last] }, o = { x: m.x, z: m.z, yaw: m.yaw }; for (let q = A.t; q < t - 1e-6;) { q = Math.min(t, q + .03); ride(B, o, q); } o.ang = B.ang ?? A.y0; o.sc = B.sc ?? A.s0; o.last = B.last; return o; }

const NB = 22;
export class Pose { constructor() { this.q = new Float32Array(NB * 4); this.h = new Float32Array(3); } copy(o) { this.q.set(o.q); this.h.set(o.h); return this; } }

// عينة من حركة عند زمن t، والتحريك الأفقي بيتشال من الحوض ويرجع لوحده
export function sample(c, t, out) {
  let f = c.loop ? ((t / c.d) % 1 + 1) % 1 * (c.n - 1) : Math.min(Math.max(t / c.d, 0), 1) * (c.n - 1);
  const i = Math.min(f | 0, c.n - 2), a = f - i, A = i * NB * 4, B = A + NB * 4, q = c.q, o = out.q;
  for (let k = 0; k < NB * 4; k += 4) {
    const x = q[A + k] + (q[B + k] - q[A + k]) * a, y = q[A + k + 1] + (q[B + k + 1] - q[A + k + 1]) * a, z = q[A + k + 2] + (q[B + k + 2] - q[A + k + 2]) * a, w = q[A + k + 3] + (q[B + k + 3] - q[A + k + 3]) * a;
    const l = 1 / Math.hypot(x, y, z, w); o[k] = x * l; o[k + 1] = y * l; o[k + 2] = z * l; o[k + 3] = w * l;
  }
  const h = c.hip, m = i * 3, p = f / (c.n - 1);
  out.h[1] = h[m + 1] + (h[m + 4] - h[m + 1]) * a;
  if (c.loop) { out.h[0] = h[m] + (h[m + 3] - h[m]) * a - h[0] - c.move[0] * p; out.h[2] = h[m + 2] + (h[m + 5] - h[m + 2]) * a - h[2] - c.move[1] * p; } else out.h[0] = out.h[2] = 0;
  return out;
}
export function rootAt(c, t, o = [0, 0]) {
  const f = Math.min(Math.max(t / c.d, 0), 1) * (c.n - 1), i = Math.min(f | 0, c.n - 2), a = f - i, h = c.hip, m = i * 3;
  o[0] = h[m] + (h[m + 3] - h[m]) * a - h[0]; o[1] = h[m + 2] + (h[m + 5] - h[m + 2]) * a - h[2]; return o;
}
export function mix(a, b, w, out) {
  const A = a.q, B = b.q, o = out.q;
  for (let k = 0; k < NB * 4; k += 4) {
    const s = A[k] * B[k] + A[k + 1] * B[k + 1] + A[k + 2] * B[k + 2] + A[k + 3] * B[k + 3] < 0 ? -w : w, v = 1 - w;
    const x = A[k] * v + B[k] * s, y = A[k + 1] * v + B[k + 1] * s, z = A[k + 2] * v + B[k + 2] * s, u = A[k + 3] * v + B[k + 3] * s, l = 1 / (Math.hypot(x, y, z, u) || 1);
    o[k] = x * l; o[k + 1] = y * l; o[k + 2] = z * l; o[k + 3] = u * l;
  }
  for (let k = 0; k < 3; k++) out.h[k] = a.h[k] + (b.h[k] - a.h[k]) * w; return out;
}

export class Actor {
  constructor(model, lib) {
    this.lib = lib; this.C = lib.clips; this.root = new THREE.Group(); this.tilt = new THREE.Group(); this.root.add(this.tilt); this.tilt.add(model); this.model = model;
    const B = {}; model.traverse(o => { const n = o.name.replace(/^mixamorig:?/, ''); if (o.isBone || n !== o.name) B[n] ??= o; }); this.B = B;
    this.bones = lib.bones.map(n => B[n]);
    this.pose = new Pose(); this.a = new Pose(); this.b = new Pose(); this.from = new Pose(); this.fade = 0; this.fadeT = 1;
    this.x = 0; this.z = 0; this.yaw = 0; this.speed = 0; this.cycle = 0; this.act = null; this.idleT = Math.random() * 3; this.withBall = false; this.lean = 0; this.side = 0; this.pitch = 0; this.rel = 0; this.set = 0;
  }
  get fx() { return Math.sin(this.yaw); } get fz() { return Math.cos(this.yaw); }
  blendFrom(t) { this.from.copy(this.pose); this.fade = this.fadeT = t; }
  // حركة مرة واحدة: rate سرعة، sx/sz مقياس الحركة الأفقية
  play(key, o = {}) { this.blendFrom(o.fade ?? .14); this.act = { c: this.C[key], key, t: o.start || 0, rate: o.rate || 1, sx: o.sx ?? 1, sz: o.sz ?? 1, end: o.end, hold: o.hold, last: rootAt(this.C[key], o.start || 0) }; }
  // حركة من المكتبة: ex لفّة زيادة عن اللي في الحركة، s0 و s1 مقياس السرعة في الأول والآخر
  move(c, o = {}) { const t = o.start || 0; this.blendFrom(o.fade ?? .1); this.act = { c, key: c.key, mv: c.mv, t, ts: t, xs: o.xs ?? t, te: o.te || c.d, pr: o.pr || 0, tk: c.mv.k ? c.mv.k[0] : c.d * .5, rate: o.rate || 1, sx: 1, sz: 1, y0: this.yaw - yawAt(c, t), ex: o.ex || 0, s0: o.s0 ?? 1, s1: o.s1 ?? 1, ax: 0, az: 0, w: 0, in: 0, vx: Math.sin(this.mv ?? this.yaw) * this.speed, vz: Math.cos(this.mv ?? this.yaw) * this.speed, end: o.end, hold: o.hold, last: rootAt(c, t) }; this.rel = 0; return this.act; }
  // أقرب خطوة جري لوضع الرجلين دلوقتي، عشان الجري يكمّل من نفس الخطوة
  phase() { const C = this.C, c = this.speed < 4.2 ? C.jog : this.speed < 6 ? C.run : C.sprint, o = c === C.jog ? .04 : c === C.run ? -.04 : -.03, q = this.pose.q; let b = 9, w = this.cycle % 1; for (let i = 0; i < 16; i++) { sample(c, (((i / 16) + o) % 1 + 1) % 1 * c.d, this.a); let d = 0; for (const n of [14, 15, 18, 19]) { const k = n * 4, a = this.a.q; d += 1 - Math.abs(a[k] * q[k] + a[k + 1] * q[k + 1] + a[k + 2] * q[k + 2] + a[k + 3] * q[k + 3]); } if (d < b) { b = d; w = i / 16; } } this.cycle = w; }
  stop(t = .22) { if (!this.act) return; this.blendFrom(t); this.act = null; }
  // مشي بالجنب أو لورا والعين على الكورة
  strafe(dt, out) { const C = this.C, r = this.rel, c = Math.abs(r) > 2.2 ? C.back : r > 0 ? C.strL : C.strR, v = this.speed; this.idleT += dt; this.cycle += dt / c.d * Math.max(.7, v / c.speed); sample(c, (this.cycle % 1) * c.d, out); if (v < 1.4) { sample(this.idleClip || C.idle, this.idleT, this.a); mix(this.a, out, THREE.MathUtils.smoothstep(v, .06, 1.4), out); } }
  loco(dt, out) {
    const q = this.speed > .5 && Math.abs(this.rel) > .8 ? (Math.abs(this.rel) > 2.2 ? 3 : this.rel > 0 ? 1 : 2) : 0; if (q !== this.set) { if (!this.fade) this.blendFrom(.2); this.set = q; } if (q) return this.strafe(dt, out);
    const C = this.C, v = this.speed, V = [[C.jog, C.jog.speed, .04], [C.run, C.run.speed, -.04], [C.sprint, C.sprint.speed, -.03]];
    this.idleT += dt; const id = this.idleClip || C.idle; if (id !== this.idl) { if (this.idl && !this.fade && v < 1.5) this.blendFrom(.45); this.idl = id; }
    if (v < .06) { sample(this.idleClip || C.idle, this.idleT, out); return; }
    let i = v < V[1][1] ? 0 : 1, w = THREE.MathUtils.clamp((v - V[i][1]) / (V[i + 1][1] - V[i][1]), 0, 1);
    const d = V[i][0].d * (1 - w) + V[i + 1][0].d * w, nat = V[i][1] * (1 - w) + V[i + 1][1] * w;
    this.cycle += dt / d * Math.max(.72, v / nat);
    const ph = k => ((this.cycle + k[2]) % 1) * k[0].d;
    if (i === 0 && this.withBall) sample(C.dribble, ((this.cycle - .72) / 2 + .365) * C.dribble.d, this.a); else sample(V[i][0], ph(V[i]), this.a);
    sample(V[i + 1][0], ph(V[i + 1]), this.b); mix(this.a, this.b, w, out);
    if (v < 1.5) { sample(this.idleClip || C.idle, this.idleT, this.a); mix(this.a, out, THREE.MathUtils.smoothstep(v, .06, 1.5), out); }
  }
  // أقرب خطوة جاية: الوقت لحد ما القدم تتمد قدام، وأنهي رجل
  step1(min) {
    const C = this.C, v = this.speed, V = [[C.jog, .235], [C.run, .325], [C.sprint, .275]], i = v < C.run.speed ? 0 : 1, a = V[i][0], b = V[i + 1][0], w = THREE.MathUtils.clamp((v - a.speed) / (b.speed - a.speed), 0, 1), d = a.d * (1 - w) + b.d * w, nat = a.speed * (1 - w) + b.speed * w, r = Math.max(.72, v / nat) / d, p = V[i][1] * (1 - w) + V[i + 1][1] * w; let k = Math.ceil((this.cycle + min * r - p) * 2 - 1e-6);
    return [(p + k / 2 - this.cycle) / r, (k & 1) === 0 ? 'Left' : 'Right'];
  }
  // خطوات الحارس الجانبية
  shuffle(dt, out) {
    const c = this.side > 0 ? this.C.gkL : this.C.gkR, v = Math.abs(this.side); this.cycle += dt / c.d * Math.max(.7, v / c.speed); this.idleT += dt;
    const id = this.holds ? this.C.stand : this.C.gkIdle; if (id !== this.idc) { if (this.idc && !this.fade) this.blendFrom(.3); this.idc = id; } sample(id, this.idleT, this.a); sample(c, (this.cycle % 1) * c.d, this.b); mix(this.a, this.b, THREE.MathUtils.smoothstep(v, .1, 1.1), out);
  }
  update(dt) {
    if (!this.act) this.stp = false; const P = this.b2 ??= new Pose(); let done = false;
    if (this.act) {
      const A = this.act; if (A.mv) { const x = this.x, z = this.z, end = A.end || A.c.d, part = Math.min(1, Math.max(.01, (end - A.t) / (dt * A.rate))); A.t = Math.min(A.t + dt * A.rate, A.hold ? end : 99); if (!A.still) { ride(A, this, Math.min(A.t, end)); if (A.in < .14) { A.in += dt; const w = 1 - s3(A.in / .14); this.x += (x + A.vx * dt - this.x) * w; this.z += (z + A.vz * dt - this.z) * w; } let v = Math.hypot(this.x - x, this.z - z) / dt; if (part < 1 && !A.hold) { v = A.v ?? v; const a = this.mv; this.x = x + Math.sin(a) * v * dt; this.z = z + Math.cos(a) * v * dt; } A.v = v; if (this.stp) { this.x = x; this.z = z; } this.speed += (Math.min(9, v) - this.speed) * Math.min(1, 14 * dt); this.mv = part < 1 && !A.hold ? this.mv : v > .8 ? Math.atan2(this.x - x, this.z - z) : this.yaw; } this.lean *= Math.exp(-9 * dt); this.pitch *= Math.exp(-9 * dt); this.stp = false; sample(A.c, A.t, P); if (A.t >= end && !A.hold) done = true; } else {
      A.t += dt * A.rate; const r = rootAt(A.c, A.t), dx = (r[0] - A.last[0]) * A.sx, dz = (r[1] - A.last[1]) * A.sz; A.last = r;
      const c = Math.cos(this.yaw), s = Math.sin(this.yaw); this.x += dx * c + dz * s; this.z += -dx * s + dz * c; if (A.glide) { this.x += Math.sin(this.yaw) * A.glide * dt; this.z += Math.cos(this.yaw) * A.glide * dt; A.glide *= Math.exp(-1.1 * dt); }
      sample(A.c, A.t, P); if (A.lift) { const a = A.lf - .42, b = A.lf + .42, u = A.t < A.lf ? (A.t - a) / (A.lf - a) : (b - A.t) / (b - A.lf); if (u > 0) P.h[1] += A.lift * (1 - (1 - u) * (1 - u)); } if (A.t >= (A.end || A.c.d) && !A.hold) done = true; }
    } else if (this.keeper) this.shuffle(dt, P); else this.loco(dt, P);
    if (this.fade > 0) { this.fade = Math.max(0, this.fade - dt); const k = 1 - this.fade / this.fadeT; mix(this.from, P, k * k * (3 - 2 * k), this.pose); } else this.pose.copy(P);
    if (done && this.act.mv) { const A = this.act; this.speed = Math.min(8, A.v ?? 0); if (this.speed < .5) this.mv = this.yaw; else if (Math.abs(Math.atan2(Math.sin(this.mv - this.yaw), Math.cos(this.mv - this.yaw))) > 1.2) { this.mv = this.yaw; this.speed = Math.min(this.speed, .4); } this.rel = 0; this.phase(); this.stop(.17); this.onEnd?.(A.key); }
    else if (done) { const key = this.act.key; this.speed = this.act.glide || this.act.c.speed * this.act.sz * this.act.rate * (this.act.keep ?? 0); this.stop(.24); this.onEnd?.(key); }
    this.apply();
  }
  apply() {
    const q = this.pose.q, h = this.pose.h; this.bones.forEach((b, i) => b && b.quaternion.set(q[i * 4], q[i * 4 + 1], q[i * 4 + 2], q[i * 4 + 3]));
    this.B.Hips.position.set(h[0] / UNIT, h[1] / UNIT, h[2] / UNIT);
    const f = this.flip ? -1 : 1; this.root.position.set(this.x * f, 0, this.z * f); this.root.rotation.y = this.yaw + (this.flip ? Math.PI : 0); this.tilt.rotation.z = this.lean; this.tilt.rotation.x = this.pitch;
  }
  bone(n, v) { return v.setFromMatrixPosition(this.B[n].matrixWorld); }
}
