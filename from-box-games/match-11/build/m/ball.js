// فيزيا الكورة: جاذبية، مقاومة هوا، فلسة، ارتداد، قايم وعارضة وشبكة
import * as THREE from 'three';
import { PITCH, GOAL } from './stadium.js';
export const R = .11, GX = PITCH.L / 2;
const G = 9.81, KD = .0125, KM = .0040;

function accel(v, w, o) {
  const s = Math.hypot(v.x, v.y, v.z);
  o.x = -KD * s * v.x + KM * (w.y * v.z - w.z * v.y); o.y = -G - KD * s * v.y + KM * (w.z * v.x - w.x * v.z); o.z = -KD * s * v.z + KM * (w.x * v.y - w.y * v.x); return o;
}
const A = new THREE.Vector3();
export function stepFree(p, v, w, dt) {
  accel(v, w, A); v.addScaledVector(A, dt); p.addScaledVector(v, dt); w.multiplyScalar(Math.exp(-.35 * dt));
  if (p.y < R) { p.y = R; if (v.y < -.7) { const i = -v.y; v.y = i * .6; const f = Math.max(0, 1 - .22); v.x *= f; v.z *= f; w.multiplyScalar(.55); return i; } v.y = 0; }
  if (p.y <= R + .002 && v.y === 0) { const s = Math.hypot(v.x, v.z), d = Math.min(s, (1.9 + s * .10) * dt); if (s > 0) { v.x -= v.x / s * d; v.z -= v.z / s * d; } w.set(v.z / R, 0, -v.x / R); }
  return 0;
}
// يحسب سرعة البداية عشان الكورة تعدّي من نقطة معينة على خط الجون
// كورة عالية تنزل عند نقطة معينة بعد زمن T
export function solveLob(from, to, T, spin) {
  const v = new THREE.Vector3((to.x - from.x) / T, (to.y - from.y) / T + G * T / 2, (to.z - from.z) / T), p = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3();
  for (let it = 0; it < 6; it++) { p.copy(from); u.copy(v); w.copy(spin); for (let t = 0; t < T; t += 1 / 60) { accel(u, w, A); u.addScaledVector(A, 1 / 60); p.addScaledVector(u, 1 / 60); } v.x += (to.x - p.x) / T; v.y += (to.y - p.y) / T; v.z += (to.z - p.z) / T; }
  return v;
}
// سرعة التمريرة الأرضية عشان توصل بسرعة vf
export function rollSpeed(d, vf) { let v = vf; for (let s = 0; s < d; s += .5) v += (1.9 / v + .10) * .5; return v; }
export function solveShot(from, tz, ty, speed, spin) {
  const v = new THREE.Vector3(GX - from.x, 0, tz - from.z).normalize().multiplyScalar(speed), p = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3(); v.y = 2.5;
  for (let it = 0; it < 14; it++) {
    p.copy(from); u.copy(v); w.copy(spin); let t = 0; while (p.x < GX && t < 3) { accel(u, w, A); u.addScaledVector(A, 1 / 120); p.addScaledVector(u, 1 / 120); t += 1 / 120; if (u.x < .5) break; }
    v.y += (ty - p.y) / t * .9; v.z += (tz - p.z) / t * .9; const s = speed / v.length(); v.multiplyScalar(s);
  }
  return v;
}

export class Ball {
  constructor(scene, goals) {
    this.goals = goals; this.goal = goals[0]; this.side = 1; this.p = new THREE.Vector3(30, R, 0); this.v = new THREE.Vector3(); this.w = new THREE.Vector3(); this.held = null; this.inNet = false; this.on = {};
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(R, 5), new THREE.MeshStandardMaterial({ map: skin(), roughness: .38 })); m.castShadow = true; scene.add(m); this.mesh = m;
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    this.blob = new THREE.Mesh(new THREE.PlaneGeometry(.5, .5).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); this.blob.renderOrder = 2; scene.add(this.blob);
    this.trail = makeTrail(scene);
  }
  step(dt, each) {
    if (this.held) { this.p.copy(this.held()); this.v.set(0, 0, 0); return; }
    // لحظة الخبطة: الكورة بتلزق في القدم جزء من الثانية قبل ما تطير
    if (this.soft > 0) { const q = Math.min(dt, this.soft); this.soft -= q; dt -= q * .72; }
    const n = Math.max(1, Math.ceil(this.v.length() * dt / .07)), h = dt / n;
    for (let i = 0; i < n; i++) { const px = Math.abs(this.p.x), b = stepFree(this.p, this.v, this.w, h); if (b > 1.2) this.on.bounce?.(b); this.frame(px); each?.(h); if (this.held) return; }
  }
  // كل الحسابات على المرمى اليمين، والشمال بيتلف 180 درجة
  frame(px) {
    const s = this.p.x < 0 ? -1 : 1; this.goal = this.goals[s > 0 ? 0 : 1]; this.side = s; if (s < 0) this.spin(); this.frameR(px); if (s < 0) this.spin();
  }
  spin() { this.p.x *= -1; this.p.z *= -1; this.v.x *= -1; this.v.z *= -1; }
  frameR(px) {
    const { p, v } = this, hw = GOAL.w / 2, r = GOAL.r + R;
    const cyl = (cx, a, ca, ax) => { const dx = p.x - cx, d = p[ax] - ca, l = Math.hypot(dx, d); if (l < r && l > 1e-4) { const nx = dx / l, na = d / l, vn = v.x * nx + v[ax] * na; if (vn < 0) { v.x -= 1.62 * vn * nx; v[ax] -= 1.62 * vn * na; this.on.post?.(-vn); } p.x = cx + nx * r; p[ax] = ca + na * r; } };
    const cx = GX + GOAL.r;
    if (p.y < GOAL.h + .25) { if (Math.abs(p.z + hw + GOAL.r) < r + .05) cyl(cx, 0, -hw - GOAL.r, 'z'); if (Math.abs(p.z - hw - GOAL.r) < r + .05) cyl(cx, 0, hw + GOAL.r, 'z'); }
    if (Math.abs(p.z) < hw + .1) cyl(cx, 0, GOAL.h + GOAL.r, 'y');
    const x = p.x - GX;
    if (!this.inNet && px <= GX + R && p.x > GX + R && Math.abs(p.z) < hw && p.y < GOAL.h) { this.inNet = true; this.on.goal?.(this.side); }
    const depthAt = y => { const q = Math.min(1, y / GOAL.h); return GOAL.depth - q * q * (GOAL.depth - .95) * .55; };
    if (this.inNet) {
      const d = depthAt(p.y) - R, imp = v.length(); let hit = null;
      if (x > d) { hit = [v.x, v.y * .4, v.z * .4]; p.x = GX + d; v.x *= -.16; v.y *= .35; v.z *= .35; }
      if (Math.abs(p.z) > hw - R + .06) { hit = [v.x * .3, v.y * .3, v.z]; p.z = Math.sign(p.z) * (hw - R + .06); v.z *= -.18; v.x *= .4; }
      if (p.y > GOAL.h - R + .05) { p.y = GOAL.h - R + .05; v.y *= -.2; hit = hit || [0, v.y, 0]; }
      if (x < R * 1.5 && v.x < 0) v.x = 0;
      if (hit && imp > 2) { this.goal.hit(new THREE.Vector3(x, p.y, p.z), new THREE.Vector3(...hit).multiplyScalar(1.15)); this.on.net?.(imp); }
    } else if (x > 0 && x < GOAL.depth + .3) {   // برا الشبكة
      const s = Math.abs(p.z), out = hw + R + .06;
      if (s < out && s > hw - .1 && p.y < GOAL.h && x < depthAt(p.y)) { p.z = Math.sign(p.z) * out; if (Math.sign(v.z) !== Math.sign(p.z)) { this.goal.hit(new THREE.Vector3(x, p.y, Math.sign(p.z) * hw), new THREE.Vector3(0, 0, v.z)); v.z *= -.2; v.x *= .5; this.on.net?.(5); } }
      if (s < hw && p.y < GOAL.h + .25 && p.y > GOAL.h && v.y < 0) { p.y = GOAL.h + .25; v.y *= -.25; v.x *= .8; }
    }
    if (p.x > GX + 5.6 && p.y < 1.1) { p.x = GX + 5.6; v.x *= -.3; }
  }
  draw(dt) {
    const w = this.w, s = w.length(); if (s > .01 && !this.held) { this.mesh.quaternion.premultiply(Q.setFromAxisAngle(T.copy(w).divideScalar(s), Math.min(s, 45) * dt)); }
    this.mesh.position.copy(this.p); this.blob.position.set(this.p.x, .016, this.p.z); this.blob.material.opacity = Math.max(0, 1 - this.p.y / 2.2) * .8; this.trail(this.p, this.held ? 0 : this.v.length());
  }
}
const Q = new THREE.Quaternion(), T = new THREE.Vector3();

function makeTrail(scene) {
  const N = 16, pos = new Float32Array(N * 6), al = new Float32Array(N * 2), pts = []; for (let i = 0; i < N; i++) { pts.push(new THREE.Vector3()); al[i * 2] = al[i * 2 + 1] = 1 - i / (N - 1); }
  const g = new THREE.BufferGeometry(), ix = []; g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('a', new THREE.BufferAttribute(al, 1)); for (let i = 0; i < N - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } g.setIndex(ix);
  const m = new THREE.ShaderMaterial({ uniforms: { o: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'attribute float a;varying float v;void main(){v=a;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float o;varying float v;void main(){gl_FragColor=vec4(1.,1.,1.,v*v*o);}' });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 4; scene.add(me); let init = false;
  return (p, s) => {
    if (!init || pts[0].distanceTo(p) > 6) { pts.forEach(q => q.copy(p)); init = true; } for (let i = N - 1; i > 0; i--) pts[i].copy(pts[i - 1]); pts[0].copy(p);
    for (let i = 0; i < N; i++) { const w = R * .8 * (1 - i / N), q = pts[i]; pos.set([q.x, q.y + w, q.z, q.x, q.y - w, q.z], i * 6); } g.attributes.position.needsUpdate = true;
    m.uniforms.o.value += (THREE.MathUtils.clamp((s - 13) / 16, 0, .34) - m.uniforms.o.value) * .2;
  };
}
function skin() {
  const W = 1024, H = 512, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), im = g.createImageData(W, H), f = (1 + Math.sqrt(5)) / 2, V = [];
  for (const a of [-1, 1]) for (const b of [-f, f]) V.push([0, a, b], [a, b, 0], [b, 0, a]); const L = Math.hypot(1, f); V.forEach(v => v.forEach((_, i) => v[i] /= L));
  const F = []; for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) { const d = (a, b) => V[a][0] * V[b][0] + V[a][1] * V[b][1] + V[a][2] * V[b][2]; if (d(i, j) > .4 && d(j, k) > .4 && d(i, k) > .4) { const m = [0, 1, 2].map(q => V[i][q] + V[j][q] + V[k][q]), l = Math.hypot(...m); F.push(m.map(x => x / l)); } }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = y / H * Math.PI, u = x / W * Math.PI * 2, n = [-Math.cos(u) * Math.sin(t), Math.cos(t), Math.sin(u) * Math.sin(t)]; let b1 = -1, b2 = -1, pent = 0;
    V.forEach(v => { const d = (v[0] * n[0] + v[1] * n[1] + v[2] * n[2]) - .0175 * 1; if (d > b1) { b2 = b1; b1 = d; pent = 1; } else if (d > b2) b2 = d; }); F.forEach(v => { const d = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]; if (d > b1) { b2 = b1; b1 = d; pent = 0; } else if (d > b2) b2 = d; });
    const seam = Math.min(1, (b1 - b2) / .016), o = (y * W + x) * 4, base = pent ? [24, 26, 32] : [246, 247, 249], k = .45 + .55 * seam; im.data[o] = base[0] * k; im.data[o + 1] = base[1] * k; im.data[o + 2] = base[2] * k; im.data[o + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
