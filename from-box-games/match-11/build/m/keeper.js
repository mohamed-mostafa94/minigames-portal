// الحارس: تمركز، قراءة التسديدة، واختيار الرمية المناسبة
import * as THREE from 'three';
import { Actor, rootAt } from './anim.js';
import { GX, R, stepFree } from './ball.js';
const cl = THREE.MathUtils.clamp, H = new THREE.Vector3(), H2 = new THREE.Vector3();
const MOVES = [ // [حركة، أول فريم لمس، آخر فريم، حدود المدى الجانبي]
  ['diveL', 19, 35], ['diveR', 19, 35], ['blockL', 18, 31], ['blockR', 18, 31], ['catch1', 14, 26], ['catch2', 8, 24], ['catch4', 15, 30]];
// كل كورة ليها حركة واحدة معروفة: قدامه يمسك (أرضي، صدر، عالي)، وعلى الجنب يرمي (واطي أو طاير)
const pickMove = (key, lx, y) => { const side = Math.abs(lx) > .5; if (key[0] === 'c') return !side && (key === 'catch1' ? y < .7 : key === 'catch2' ? y >= .5 && y < 1.75 : y >= 1.55); return side && (key[0] === 'b' ? y < 1.0 : y > .65); };

export class Keeper extends Actor {
  constructor(m, lib, side = 1) { super(m, lib); this.gk = true; this.flip = side < 0; this.s = side; this.keeper = true; this.rush = null; this.view = { p: new THREE.Vector3(), v: new THREE.Vector3(), w: new THREE.Vector3() }; this.idleClip = lib.clips.gkIdle; this.skill = .76; this.reset(); }
  reset() { this.keeper = true; this.speed = 0; this.rush = null; this.x = GX - 1.2; this.z = 0; this.yaw = -Math.PI / 2; this.act = null; this.fade = 0; this.plan = null; this.touched = false; this.side = 0; this.vz = this.vx = 0; this.mood = null; }
  // الحارس بيفكر دايمًا كأن مرماه يمين
  see(b) { const s = this.s, o = this.view; o.p.set(b.p.x * s, b.p.y, b.p.z * s); o.v.set(b.v.x * s, b.v.y, b.v.z * s); o.w.set(b.w.x * s, b.w.y, b.w.z * s); return o; }
  // محاكاة الكورة قدام
  predict(ball, T = 1.6) { const p = ball.p.clone(), v = ball.v.clone(), w = ball.w.clone(), o = []; for (let t = 0; t < T; t += 1 / 120) { o.push([t, p.x, p.y, p.z]); if (p.x > GX + .3) break; stepFree(p, v, w, 1 / 120); } return o; }
  // guess: اللاعب اختار ناحية ينط فيها الحارس في ضربة الجزاء
  onShot(ball, guess = 0) {
    const tr = this.predict(ball), end = tr.at(-1); if (guess && Math.abs(end[3]) > .5 && Math.sign(end[3]) !== guess) { const key = rootAt(this.C.diveL, .7)[0] * guess > 0 ? 'diveL' : 'diveR'; this.plan = { t: .03, key, rate: 1.25, sx: 1, sz: .2, f: 22 }; return; } const sk = this.skill; if (guess) this.skill = Math.max(sk, .95); try { this.read(tr, end, guess ? .015 : undefined); } finally { this.skill = sk; }
  }
  read(tr, end, fast) {
    const rt = fast ?? .09 + (1 - this.skill) * .34 + Math.random() * .06, on = end[1] > GX && Math.abs(end[3]) < 4.3 && end[2] < 3.0;
    if (!on) { this.plan = { t: rt, key: end[2] > 2.4 && end[2] < 2.9 && Math.abs(end[3] - this.z) < 1.2 ? 'catch4' : null, rate: 1.2, sx: .4, sz: .2, f: 20 }; return; }
    const L = this.C, e = (1 - this.skill) * .55, ez = (Math.random() + Math.random() - 1) * e, ey = (Math.random() + Math.random() - 1) * e * .8; let best = null;
    for (const strict of [true, false]) { if (best) break; for (const [key, f0, f1] of MOVES) {
      const c = L[key], n = c.lh;
      for (let f = f0; f <= f1; f += 2) for (const sz of [.12, .45, .85]) {
        const r = rootAt(c, f / 30), hx = (n[f * 3] + c.rh[f * 3]) / 2 - r[0], hy = (n[f * 3 + 1] + c.rh[f * 3 + 1]) / 2, hz = (n[f * 3 + 2] + c.rh[f * 3 + 2]) / 2 - r[1], plane = r[1] * sz + hz, wx = this.x - plane;
        let s = null; for (const q of tr) if (q[1] >= wx) { s = q; break; } if (!s) continue;
        const lx = s[3] + ez - this.z, y = s[2] + ey, av = s[0] - rt; if (av < .06 || strict && !pickMove(key, lx, y)) continue;          // يمين الموديل +x = ز+
        const sx = Math.abs(r[0]) > .12 ? (lx - hx) / r[0] : 1, rate = f / 30 / av;
        const miss = Math.abs(r[0]) > .12 ? Math.max(0, sx - 1.5) * Math.abs(r[0]) + Math.max(0, .1 - sx) * Math.abs(r[0]) : Math.abs(lx - hx), slow = Math.max(0, rate - 2.2);
        const lift = key[0] === 'd' ? cl(y - hy, 0, .5) : cl(y - hy, 0, .12);
        const cost = Math.abs(y - hy - lift) * 2.2 + lift * .35 + miss * 2.4 + slow * 1.5 + Math.abs(Math.log(cl(rate, .5, 4))) * .28 + Math.abs(cl(sx, .1, 1.5) - .9) * .22 + sz * .12 + (key[0] === 'c' ? -.12 : 0);
        if (!best || cost < best.cost) best = { cost, key, lift, f, rate: cl(rate, .8, 2.2), sx: cl(sx, .1, 1.5), sz, t: rt, hit: s[0], wait: rate < .8 ? av - f / 30 / .8 : 0 };
      }
    }
    }
    if (best) { best.t += Math.max(0, best.wait); this.plan = best; }
  }
  think(dt, ball, player, live) {
    if (this.plan) { this.plan.t -= dt; if (this.plan.t <= 0) { const p = this.plan; this.plan = null; if (p.key) { this.play(p.key, { rate: p.rate, sx: p.sx, sz: p.sz, fade: .13 }); this.act.lift = p.lift || 0; this.act.lf = p.f / 30; this.last = p; } } }
    if (this.act) { if (this.act.t > this.act.c.d * .62) this.act.rate = 1.55; return; }
    if (!live) { this.side *= Math.exp(-6 * dt); this.keeper = true; this.speed = 0; return; }
    if (this.rush) { this.keeper = false; const q = this.rush, a = Math.atan2(q[0] - this.x, q[1] - this.z), d = Math.hypot(q[0] - this.x, q[1] - this.z), e = ((a - this.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; this.yaw += cl(e, -9 * dt, 9 * dt); this.speed += cl(Math.min(6.4, d * 5) - this.speed, -14 * dt, 11 * dt); this.x += this.fx * this.speed * dt; this.z += this.fz * this.speed * dt; return; }
    if (!this.keeper) { this.keeper = true; this.blendFrom(.2); this.speed = 0; }
    // التمركز على خط بين الكورة ونص الجون
    const dx = GX - ball.p.x, d = Math.hypot(dx, ball.p.z), out = cl(6.0 - d * .16, .9, 4.6) * (d < 9 ? cl(d / 9, .45, 1) : 1), ang = Math.atan2(ball.p.z, Math.max(dx, .5));
    const tx = GX - Math.max(.6, Math.cos(ang) * out), tz = cl(Math.sin(ang) * out * 1.05, -3, 3);
    const want = Math.atan2(ball.p.x - this.x, ball.p.z - this.z); let dy = ((want - this.yaw + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; this.yaw += cl(dy, -4 * dt, 4 * dt);
    // بيثبت في وقفته، ويتحرك بس لما الكورة تبعد عن خطه
    const off = Math.hypot(tx - this.x, tz - this.z), near = d < 24; if (off > (near ? .28 : .55)) this.go = true; else if (off < .07) this.go = false; const ax = this.go ? cl((tx - this.x) * 4, -2.4, 2.4) : 0, az = this.go ? cl((tz - this.z) * 5, -3.3, 3.3) : 0; this.vx += (ax - this.vx) * Math.min(1, 7 * dt); this.vz += (az - this.vz) * Math.min(1, 7 * dt);
    this.x += this.vx * dt; this.z += this.vz * dt; const c = Math.cos(this.yaw), s = Math.sin(this.yaw), lat = this.vx * c - this.vz * s, sp = Math.hypot(this.vx, this.vz); this.side = Math.abs(lat) > .12 ? Math.sign(lat) * Math.max(Math.abs(lat), sp * .8) : (sp > .35 ? sp * .7 : lat);
  }
  // التصدي بيطلع الكورة لبرّه: ركنية لو قريبة من القايم أو العارضة، أو على الجنب بعيد عن المهاجمين
  push(ball, sd) {
    const p = ball.p, v = ball.v, s = v.length(), side = Math.sign(Math.abs(p.z) > .35 ? p.z : (this.danger || 0) * -1 || p.z || 1), gap = Math.max(.15, GX - p.x * sd), rest = Math.max(0, 4.15 - Math.abs(p.z));
    const vx = Math.min(5.5, 1.6 + s * .13), T = gap / vx; if (rest / T < 8.5 && Math.abs(p.z) > 2.4) { v.set(sd * vx, .8 + Math.random() * 1.6, side * Math.max(3, rest / T * 1.15 + .6)); return; }
    if (p.y > 2.05 && s > 15) { v.set(sd * Math.min(4.5, 2 + s * .07), 5.2 + Math.random(), side * (1 + Math.random() * 2)); if (p.y + v.y * T - 4.9 * T * T > 2.75) return; }
    v.set(-sd * (2.2 + Math.random() * 2.4), 1 + Math.random() * 1.4, side * (6.2 + Math.random() * 3.2));
  }
  // تصادم حقيقي بين الكورة وإيد وجسم الحارس
  collide(ball) {
    if (ball.held || ball.inNet || this.busy) return null; const p = ball.p, v = ball.v; const sd = this.s; if (Math.abs(p.x * sd - this.x) > 3.6 || Math.abs(p.z * sd - this.z) > 4.6) return null;
    const seg = (a, b, r) => { this.bone(a, H); this.bone(b, H2); const d = H2.clone().sub(H), t = cl(p.clone().sub(H).dot(d) / Math.max(d.lengthSq(), 1e-5), 0, 1), q = H.clone().addScaledVector(d, t), n = p.clone().sub(q), l = n.length(); return l < r + R ? { n: n.divideScalar(l || 1), l, q, r } : null; };
    for (const h of ['LeftHand', 'RightHand']) {
      this.bone(h, H); this.bone(h.replace('Hand', 'ForeArm'), H2); const tip = H.clone().addScaledVector(H.clone().sub(H2).normalize(), .1), n = p.clone().sub(tip), l = n.length();
      if (l < .2 + R) {
        const k = this.act?.key || '', s = v.length(); this.touched = true;
        const L = this.bone('LeftHand', H).distanceTo(p), Rr = this.bone('RightHand', H2).distanceTo(p);
        const far = Math.max(L, Rr), sk = this.skill, soft = k.startsWith('catch') ? s < 25 : s < 14 || s < 27 && Math.random() < (s < 19 ? .34 + .5 * sk : s < 23 ? .12 + .42 * sk : .30 * sk);
        if (soft && far < .66 && Math.min(L, Rr) < .46) return 'hold';
        this.push(ball, sd); return 'parry';
      }
    }
    for (const [a, b, r] of [['Hips', 'Neck', .2], ['Neck', 'Head', .13], ['LeftUpLeg', 'LeftLeg', .1], ['RightUpLeg', 'RightLeg', .1], ['LeftLeg', 'LeftFoot', .08], ['RightLeg', 'RightFoot', .08], ['LeftArm', 'LeftForeArm', .07], ['RightArm', 'RightForeArm', .07]]) {
      const c = seg(a, b, r); if (!c) continue; const vn = v.dot(c.n); p.copy(c.q).addScaledVector(c.n, c.r + R + .005); if (vn < 0) { const s0 = v.length(); v.addScaledVector(c.n, -1.4 * vn); v.multiplyScalar(.55); this.touched = true; if (s0 < 15 && (a === 'Hips' || /Arm/.test(a))) return 'hold'; if (v.x * sd > .5) this.push(ball, sd); return 'parry'; }
    }
    return null;
  }
}
