// المهارات: حركة اللاعب والكورة سوا، والرجل بتتظبط على الكورة
import * as THREE from 'three';
export const TRICKS = [
  { id: 'step', name: 'تمويهة', need: 1, T: .62 }, { id: 'elas', name: 'فليب فلاب', need: 3, T: .55 }, { id: 'spin', name: 'لفّة 360', need: 2, T: .74 },
  { id: 'nut', name: 'كوبري', need: 2, T: .72 }, { id: 'rain', name: 'فوق الراس', need: 4, T: .98 }
];
export const TRICK = Object.fromEntries(TRICKS.map(t => [t.id, t]));
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, wrap = a => ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;

// مكان اللاعب والكورة عند زمن t من المهارة. s: {id, side, h, v, x, z, bx, bz, dist}
export function trickAt(s, t, o) {
  const k = Math.min(1, t / TRICK[s.id].T), f = [Math.sin(s.h), Math.cos(s.h)], l = [Math.cos(s.h), -Math.sin(s.h)], S = s.side; let u = 0, w = 0, bu = .6, bw = 0, by = .11, yaw = s.h, lean = 0;
  if (s.id === 'step') { const a = Math.min(t, .36), b = Math.max(0, t - .36), H = .64 * ss(.30, .56, t); yaw = s.h + S * H; u = s.v * a + b * 6.6 * Math.cos(.5); w = S * b * 6.6 * Math.sin(.5) * 1.05; const q = .62 + .25 * ss(.36, .6, t); bu = u + q * Math.cos(H); bw = w + S * q * Math.sin(H); lean = S * (.17 * Math.sin(Math.PI * Math.min(1, t / .36)) - .16 * ss(.34, .5, t)); }
  else if (s.id === 'elas') { const b = Math.max(0, t - .26), H = .72 * ss(.24, .48, t); yaw = s.h - S * .20 * Math.sin(Math.PI * Math.min(1, t / .24)) + S * H; u = s.v * Math.min(t, .26) + b * 6.6 * .84; w = S * b * 6.6 * .62; const p = t < .20 ? -.44 * ss(0, .2, t) : -.44 + (.44 + .5) * ss(.20, .33, t), z = ss(.30, .5, t); bu = u + .6 + .12 * z; bw = w + S * p * (1 - z) + S * .5 * z; lean = S * (.16 * Math.sin(Math.PI * Math.min(1, t / .24)) - .16 * ss(.24, .4, t)); }
  else if (s.id === 'spin') { const e = ss(.04, .96, k), a = S * 2 * Math.PI * e, cu = .5 + s.v * .92 * t, cw = S * 1.05 * ss(.1, .9, k); yaw = s.h + a; u = cu - .5 * Math.cos(a); w = cw - .5 * Math.sin(a); bu = cu; bw = cw; lean = -S * .12 * Math.sin(Math.PI * k); }
  else if (s.id === 'nut') { const L = s.dist + 2.5, e = 1 - (1 - k) * (1 - k); bu = .6 + (L - .6) * e; u = (L - .7) * (.25 * k + .75 * k * k * (3 - 2 * k)); w = S * 1.0 * Math.sin(Math.PI * k); yaw = s.h + S * 1.0 * Math.cos(Math.PI * k) * .62 * ss(0, .15, k) * ss(0, .2, 1 - k); lean = S * -.12 * Math.cos(Math.PI * k); }
  else { const L = 1.0 + s.v * TRICK.rain.T, q = Math.max(0, (t - .17) / (TRICK.rain.T - .17)); u = (L - .55) * (.9 * k + .1 * k * k); w = S * .62 * Math.sin(Math.PI * k); bu = t < .17 ? .6 - .75 * ss(0, .17, t) + s.v * t : (s.v * .17 - .15) + (L - s.v * .17 + .15) * q; by = t < .17 ? .11 + .35 * ss(.06, .17, t) : .46 + (.11 - .46) * q + 4 * 2.3 * q * (1 - q); }
  const j = ss(0, .12, t), R = 1; o.x = s.x + f[0] * u + l[0] * w; o.z = s.z + f[1] * u + l[1] * w; o.yaw = yaw; o.lean = lean; o.k = k;
  const X = s.x + f[0] * bu + l[0] * bw, Z = s.z + f[1] * bu + l[1] * bw, mx = s.bx + f[0] * u, mz = s.bz + f[1] * u; o.bx = mx + (X - mx) * j; o.bz = mz + (Z - mz) * j; o.by = by; return o;
}

const V = () => new THREE.Vector3(), A = V(), B = V(), C = V(), T = V(), U = V(), W = V(), N = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), pq = new THREE.Quaternion(), q0 = new THREE.Quaternion();
const spinBone = (b, r) => { b.parent.getWorldQuaternion(pq); q2.copy(pq).invert().multiply(r).multiply(pq); b.quaternion.premultiply(q2); b.updateMatrixWorld(true); };
// رجل لنقطة: الركبة والفخد بيتظبطوا
function reach(m, side, x, y, z, w, hand = false) { T.set(x, y, z); m.root.localToWorld(T); reachTo(m, side, T, w, hand); }
export const turnBone = (b, q) => { b.parent.getWorldQuaternion(pq); b.quaternion.copy(pq.invert().multiply(q)); b.updateMatrixWorld(true); };
// to: نقطة في الملعب. keep: القدم تفضل بنفس ميلها
export function reachTo(m, side, to, w, hand = false, keep = false) {
  if (w < .02) return; const P = m.B[side + (hand ? 'Arm' : 'UpLeg')], K = m.B[side + (hand ? 'ForeArm' : 'Leg')], F = m.B[side + (hand ? 'Hand' : 'Foot')]; if (!P || !K || !F) return; A.setFromMatrixPosition(P.matrixWorld); B.setFromMatrixPosition(K.matrixWorld); C.setFromMatrixPosition(F.matrixWorld);
  if (keep) F.getWorldQuaternion(q0); T.lerpVectors(C, to, Math.min(1, w)); const a = A.distanceTo(B), b = B.distanceTo(C), d = Math.min(a + b - .004, Math.max(.16, A.distanceTo(T)));
  U.subVectors(A, B).normalize(); W.subVectors(C, B).normalize(); const now = Math.acos(Math.min(1, Math.max(-1, U.dot(W)))), want = Math.acos(Math.min(1, Math.max(-1, (a * a + b * b - d * d) / (2 * a * b)))); N.crossVectors(U, W); if (N.lengthSq() < 1e-5) N.set(-Math.cos(m.root.rotation.y), 0, Math.sin(m.root.rotation.y)); N.normalize(); spinBone(K, q1.setFromAxisAngle(N, want - now));
  C.setFromMatrixPosition(F.matrixWorld); U.subVectors(C, A).normalize(); W.subVectors(T, A).normalize(); spinBone(P, q1.setFromUnitVectors(U, W)); if (keep) turnBone(F, q0);
}
// شكل الجسم وقت المهارة
export function trickPose(m, id, t, S) {
  m.root.updateMatrixWorld(true); const far = S > 0 ? 'Right' : 'Left', near = S > 0 ? 'Left' : 'Right', F = -S; // S=+1 يعني يعدي شمال
  if (id === 'step') { const k = Math.min(1, t / .36), a = Math.PI * k, w = Math.sin(Math.PI * Math.min(1, k * 1.02)); reach(m, far, F * (-.06 + .46 * (1 - Math.cos(a)) / 2), .13 + .17 * Math.sin(a), .52 + .30 * Math.sin(a), w * 1.2); if (t > .34) reach(m, far, F * .12, .14, .55, Math.sin(Math.PI * Math.min(1, (t - .34) / .24)) * .8); }
  else if (id === 'elas') { if (t < .4) { const p = t < .20 ? -.44 * ss(0, .2, t) : -.44 + .94 * ss(.20, .33, t); reach(m, far, S * p + (t < .2 ? S * .10 : F * .10), .11, .54, Math.sin(Math.PI * Math.min(1, t / .4)) * 1.3); } }
  else if (id === 'spin') { const k = t / TRICK.spin.T; reach(m, k < .5 ? near : far, 0, .27, .44, Math.sin(Math.PI * Math.min(1, (k < .5 ? k : k - .5) * 2)) * .9); }
  else if (id === 'nut') { if (t < .24) reach(m, near, 0, .13, .62, Math.sin(Math.PI * t / .24) * 1.1); }
  else if (t < .4) reach(m, near, S * .08, .12 + .5 * ss(.08, .22, t), .1 - .55 * ss(.06, .24, t), Math.sin(Math.PI * t / .4) * 1.2);
}
export { wrap };
export const arm = (m, side, x, y, z, w = 1) => reach(m, side, x, y, z, w, true);
