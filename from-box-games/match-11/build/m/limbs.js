// القدم على الكورة والإيدين حواليها: ظبط أخير لشكل الجسم قبل الرسم
import * as THREE from 'three';
import { rootAt } from './anim.js';
import { reachTo, turnBone } from './tricks.js';
import { R } from './ball.js';
const V = () => new THREE.Vector3(), cl = THREE.MathUtils.clamp, A = V(), T = V(), P = V(), N = V(), C = V(), F = V(), L = V(), U = V(), X = V(), Y = V(), Z = V(), sl = V(), sr = V(), m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
const ss = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
// لحظة اللمس في كل حركة، ومكان الكورة قدام اللاعب ساعتها: يمين/شمال وقدام
export const HIT = { strike: { t: .427, x: -.19, z: .70 }, kick2: { t: .14, x: -.145, z: .575 }, chip: { t: .42, x: -.17, z: .68 }, gkKick: { t: 2.09, x: -.52, y: .33, z: .60 } };
// المكان اللي القدم هتقابل فيه الكورة بعد tau ثانية (بإحداثيات اللاعب نفسه)
export function meetAt(m, tau, o, yaw = m.yaw) {
  const a = m.act, h = HIT[a?.key]; if (!h) return null; const r = rootAt(a.c, h.t), g = a.glide || 0, dx = (r[0] - a.last[0]) * a.sx, dz = (r[1] - a.last[1]) * a.sz + g * tau * (1 - .55 * tau), c = Math.cos(m.yaw), s = Math.sin(m.yaw), c2 = Math.cos(yaw), s2 = Math.sin(yaw), k = m.root.scale.x, hx = h.x * k, hz = h.z * k;
  o.x = m.x + dx * c + dz * s + hx * c2 + hz * s2; o.z = m.z - dx * s + dz * c - hx * s2 + hz * c2; return o;
}
// قدام اللاعب بقد إيه الكورة وقت اللمسة
export const ahead = v => .33 + .24 * cl(v / 2.4, 0, 1);

/* ---------- القدم ---------- */
const tip = (m, s, o) => { A.setFromMatrixPosition(m.B[s + 'Foot'].matrixWorld); o.setFromMatrixPosition(m.B[s + 'ToeBase'].matrixWorld); N.subVectors(o, A); return o.addScaledVector(N.normalize(), .045); };
export const nearFoot = (m, p) => { m.root.updateMatrixWorld(true); return tip(m, 'Left', T).distanceTo(p) < tip(m, 'Right', P).distanceTo(p) ? 'Left' : 'Right'; };
// أقل حركة تخلي مقدمة القدم على سطح الكورة
export function footTo(m, s, p, w) {
  if (w < .03 || !m.B[s + 'ToeBase']) return 9; m.root.updateMatrixWorld(true); tip(m, s, T); N.subVectors(T, p); const d = N.length() || 1; N.divideScalar(d); N.y = cl(N.y, -.25, .55); N.normalize(); P.copy(p).addScaledVector(N, R * .97).sub(T); const g = P.length(); if (g > .42) P.multiplyScalar(.42 / g);
  A.setFromMatrixPosition(m.B[s + 'Foot'].matrixWorld).addScaledVector(P, Math.min(1, w)); if (A.y < .07) A.y = .07; reachTo(m, s, A, 1, false, true); return d - R;
}

/* ---------- الإيدين ---------- */
// اتجاه الصوابع وبطن الكف في وضع البداية
export function palms(m) { m.root.updateMatrixWorld(true); const o = {}; for (const [s, k] of [['Left', 1], ['Right', -1]]) { const b = m.B[s + 'Hand'], f = m.B[s + 'ForeArm']; if (!b || !f) return null; b.getWorldQuaternion(qa).invert(); const fg = V().setFromMatrixPosition(b.matrixWorld).sub(X.setFromMatrixPosition(f.matrixWorld)).normalize().applyQuaternion(qa), pn = V().set(0, -1, 0).applyQuaternion(qa); pn.addScaledVector(fg, -pn.dot(fg)).normalize(); o[s] = { fg, pn, k }; } return o; }
const basis = (f, n, m) => { X.crossVectors(f, n); return m.makeBasis(f, n, X); };
export function handsTo(m, p, w, only = '') {
  if (w < .03) return; const H = m.pal; if (!H) return; m.root.updateMatrixWorld(true); sl.setFromMatrixPosition(m.B.LeftArm.matrixWorld); sr.setFromMatrixPosition(m.B.RightArm.matrixWorld); L.subVectors(sl, sr).normalize(); F.copy(p).sub(A.addVectors(sl, sr).multiplyScalar(.5)); F.addScaledVector(L, -F.dot(L)).normalize(); U.crossVectors(F, L);
  for (const s of ['Left', 'Right']) {
    if (only && s !== only) continue; const q = H[s]; C.copy(L).multiplyScalar(q.k * .9).addScaledVector(F, -.16).addScaledVector(U, -.40).normalize(); Y.copy(C).negate(); Z.copy(F).multiplyScalar(.85).addScaledVector(U, .35); Z.addScaledVector(Y, -Z.dot(Y)).normalize();
    T.copy(p).addScaledVector(C, R + .022).addScaledVector(Z, -.075); reachTo(m, s, T, w, true); const b = m.B[s + 'Hand']; basis(Z, Y, m1); basis(q.fg, q.pn, m2); m1.multiply(m2.transpose()); qa.setFromRotationMatrix(m1); b.getWorldQuaternion(qb); qb.slerp(qa, w); turnBone(b, qb);
  }
}
// مكان الكورة وهي في إيد الحارس: بين الإيدين وهو بينط، وفي حضنه وهو واقف
const lo = V(); export function cradle(g, now) {
  const a = g.act, k = g.root.scale.y; g.root.updateMatrixWorld(true); const hand = (s, u, n) => { const q = g.pal?.[s], b = g.B[s + 'Hand']; T.setFromMatrixPosition(b.matrixWorld); if (q) { b.getWorldQuaternion(qa); T.addScaledVector(X.copy(q.fg).applyQuaternion(qa), u).addScaledVector(X.copy(q.pn).applyQuaternion(qa), n); } return T; };
  if (g.one) { const q = V().copy(hand('Right', .09, R + .012)), u = Math.min(1, (now - (g.oneAt ?? -9)) / .26); return u < 1 && u >= 0 && g.hb ? q.lerp(g.root.localToWorld(V().copy(g.hb)), 1 - u * u * (3 - 2 * u)) : q; } let h = null;
  if (a && a.key !== 'gkKick') { lo.copy(hand('Left', .08, 0)); lo.add(hand('Right', .08, 0)).multiplyScalar(.5); lo.y = Math.max(lo.y, R); g.root.worldToLocal(lo); }
  else if (a) { const f = ss(1.42, HIT.gkKick.t, a.t), q = f * f; lo.set(-.16 - .36 * q, (1.0 + .10 * Math.sin(Math.PI * Math.min(1, f * 1.6)) * (f < .62 ? 1 : 0)) * (1 - q) + .33 * q, .46 + .14 * q); h = 1; }
  else { X.setFromMatrixPosition(g.B.Hips.matrixWorld); g.root.worldToLocal(X); lo.set(X.x, 1.06, X.z + .33); }
  const o = g.hb ??= V(), dt = now - (g.hbT ?? -9); g.hbT = now; if (dt > .3 || dt < 0) o.copy(lo); else o.lerp(lo, h ? 1 - Math.exp(-24 * dt) : 1 - Math.exp(-13 * dt)); return g.root.localToWorld(V().copy(o));
}
