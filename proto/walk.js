// Walk with root motion: the planted hoof holds a fixed point on the ground while
// the body advances, so the feet stop sliding. Two-bone IK per leg, solved against
// the leg's own rest measurements in the horse's own frame, and applied as a
// world-axis rotation converted into each bone's parent space (a bone's local Z is
// not the swing axis of a Blender rig, so rotating about local Z does nothing useful).
import * as THREE from './three.module.js';

const TAU = Math.PI * 2;
const DUTY = 0.62;      // fraction of the cycle each hoof is on the ground
const LIFT = 0.09;      // swing clearance, metres
const STRIDE = 1.35;    // metres travelled per cycle

const clamp = v => Math.min(1, Math.max(-1, v));
const frac = v => v - Math.floor(v);
const _q = new THREE.Quaternion();

export function makeWalker(bones) {
    const legs = [
        { name: 'LH', up: bones['L Thigh'], mid: bones['L Calf'], low: bones['L Foot'], ph: 0.00, knee: -1 },
        { name: 'LF', up: bones['L UpperArm'], mid: bones['L Forearm'], low: bones['L Hand'], ph: 0.25, knee: 1 },
        { name: 'RH', up: bones['R Thigh'], mid: bones['R Calf'], low: bones['R Foot'], ph: 0.50, knee: -1 },
        { name: 'RF', up: bones['R UpperArm'], mid: bones['R Forearm'], low: bones['R Hand'], ph: 0.75, knee: 1 }
    ].filter(L => L.up && L.mid && L.low);

    // the horse's own root: the outermost ancestor of a leg bone
    let root = legs[0].up;
    while (root.parent && root.parent.parent) root = root.parent;
    root.updateMatrixWorld(true);

    const wp = o => o.getWorldPosition(new THREE.Vector3());
    const wq = o => o.getWorldQuaternion(new THREE.Quaternion());
    const rootQ = wq(root);
    const toLocal = v => root.worldToLocal(v.clone());

    // sagittal frame of the horse, in root-local coordinates
    const hipL = {}, footL = {};
    for (const L of legs) { hipL[L.name] = toLocal(wp(L.up)); footL[L.name] = toLocal(wp(L.low)); }
    const hind = hipL.LH || hipL.RH, fore = hipL.RF || hipL.LF;
    const right = new THREE.Vector3().crossVectors(
        toLocal(wp(legs[0].mid)).sub(hipL[legs[0].name]),
        footL[legs[0].name].clone().sub(toLocal(wp(legs[0].mid)))).normalize();
    if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
    const up = new THREE.Vector3(0, 1, 0).addScaledVector(right, -right.y).normalize();
    const fwd = new THREE.Vector3().crossVectors(up, right).normalize();
    if (fore && hind && fwd.dot(fore.clone().sub(hind)) < 0) fwd.negate();
    if (fwd.dot(fore.clone().sub(hind)) === 0 && fwd.z < 0) fwd.negate();

    const axisWorld = right.clone().applyQuaternion(rootQ).normalize();

    for (const L of legs) {
        const hip = hipL[L.name], knee = toLocal(wp(L.mid)), foot = footL[L.name];
        L.hip = hip; L.fwd0 = hip.dot(fwd);
        L.restUp = L.up.quaternion.clone();
        L.restMid = L.mid.quaternion.clone();
        const pUp = wq(L.up.parent).invert();
        const pMid = wq(L.mid.parent).invert();
        L.axisUp = axisWorld.clone().applyQuaternion(pUp).normalize();
        L.axisMid = axisWorld.clone().applyQuaternion(pMid).normalize();

        L.L1 = knee.distanceTo(hip);
        L.L2 = foot.distanceTo(knee);
        const dz = foot.dot(fwd) - hip.dot(fwd), dy = foot.dot(up) - hip.dot(up);
        L.dz0 = dz; L.dy0 = dy;
        L.d0 = Math.hypot(dz, dy);
        L.a0 = Math.atan2(dz, -dy);
        L.b0 = Math.acos(clamp((L.L1 * L.L1 + L.d0 * L.d0 - L.L2 * L.L2) / (2 * L.L1 * L.d0)));
        L.g0 = Math.acos(clamp((L.L1 * L.L1 + L.L2 * L.L2 - L.d0 * L.d0) / (2 * L.L1 * L.L2)));

        // which sign of rotation swings this leg forward, measured on the rig itself
        L.up.quaternion.copy(L.restUp).premultiply(_q.setFromAxisAngle(L.axisUp, 0.05));
        root.updateMatrixWorld(true);
        const moved = toLocal(wp(L.low)).sub(foot).dot(fwd);
        L.s = moved >= 0 ? 1 : -1;
        L.up.quaternion.copy(L.restUp);
        root.updateMatrixWorld(true);
    }

    function pose(t) {
        const rootZ = STRIDE * t;
        for (const L of legs) {
            const p = frac(t - L.ph);
            let bz, lift = 0;
            if (p < DUTY) {
                bz = STRIDE * (DUTY * 0.5 - p);          // hoof holds still in the world
            } else {
                const q = (p - DUTY) / (1 - DUTY);
                bz = STRIDE * (-DUTY * 0.5 + DUTY * q);  // swings forward
                lift = LIFT * Math.sin(Math.PI * q);
            }
            const dz = L.dz0 + bz, dy = L.dy0 + lift;
            const d = Math.max(1e-4, Math.min(L.L1 + L.L2 - 1e-3, Math.hypot(dz, dy)));
            const a = Math.atan2(dz, -dy);
            const b = Math.acos(clamp((L.L1 * L.L1 + d * d - L.L2 * L.L2) / (2 * L.L1 * d)));
            const g = Math.acos(clamp((L.L1 * L.L1 + L.L2 * L.L2 - d * d) / (2 * L.L1 * L.L2)));
            const thigh = L.s * ((a - L.a0) + L.knee * (b - L.b0));
            const calf = L.s * (-L.knee * (g - L.g0));
            L.up.quaternion.copy(L.restUp).premultiply(_q.setFromAxisAngle(L.axisUp, thigh));
            L.mid.quaternion.copy(L.restMid).premultiply(_q.setFromAxisAngle(L.axisMid, calf));
            L.targetZ = L.fwd0 + dz;
            L.targetD = d;
        }
        return rootZ;
    }

    function report() {
        root.updateMatrixWorld(true);
        return legs.map(L => {
            const fLocal = toLocal(wp(L.low));
            const f = fLocal.dot(fwd);
            const achD = fLocal.distanceTo(L.hip);
            return `${L.name} err ${(f - L.targetZ).toFixed(3)} D tgt ${(L.targetD||0).toFixed(3)} act ${achD.toFixed(3)}`;
        });
    }
    return { pose, report, legs, STRIDE };
}
