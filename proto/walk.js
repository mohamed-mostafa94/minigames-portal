// Walk with root motion: the planted hoof holds a fixed point on the ground while
// the body advances, so the feet stop sliding. Two-bone IK per leg, solved against
// the leg's own rest measurements in the horse's own frame, and applied as a
// world-axis rotation converted into each bone's parent space (a bone's local Z is
// not the swing axis of a Blender rig, so rotating about local Z does nothing useful).
import * as THREE from './three.module.js';

const TAU = Math.PI * 2;
// Per-gait numbers. Phases are in leg order LH, LF, RH, RF. A walk is a four-beat lateral
// sequence with most of each leg's cycle on the ground; a transverse gallop is two beats, a
// short stance, a long swing, and a moment with no hoof down at all.
const GAITS = {
    walk:   { DUTY: 0.62, LIFT: 0.130, STRIDE: 0.55, ph: [0.00, 0.25, 0.50, 0.75], bob: 0.000, pitch: 0.000 },
    // three-beat canter, left lead: LH, then RH, then the diagonal pair LF+RF, then a
    // suspension while nothing is down. Half the stride and lift of a gallop, which is
    // what keeps it inside the reach of the two-bone solve.
    canter: { DUTY: 0.42, LIFT: 0.100, STRIDE: 0.75, ph: [0.00, 0.60, 0.30, 0.70], bob: 0.035, pitch: 0.025 },
    gallop: { DUTY: 0.30, LIFT: 0.170, STRIDE: 1.05, ph: [0.00, 0.45, 0.12, 0.60], bob: 0.070, pitch: 0.055 }
};

const clamp = v => Math.min(1, Math.max(-1, v));
const frac = v => v - Math.floor(v);
const _q = new THREE.Quaternion();

export function makeWalker(bones, mode = 'walk') {
    const G = GAITS[mode] || GAITS.walk;
    const DUTY = G.DUTY, LIFT = G.LIFT, STRIDE = G.STRIDE;
    const legs = [
        { name: 'LH', up: bones['L Thigh'], mid: bones['L Calf'], low: bones['L Foot'], ph: G.ph[0], knee: 1 },
        { name: 'LF', up: bones['L UpperArm'], mid: bones['L Forearm'], low: bones['L Hand'], ph: G.ph[1], knee: -1 },
        { name: 'RH', up: bones['R Thigh'], mid: bones['R Calf'], low: bones['R Foot'], ph: G.ph[2], knee: 1 },
        { name: 'RF', up: bones['R UpperArm'], mid: bones['R Forearm'], low: bones['R Hand'], ph: G.ph[3], knee: -1 }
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

        // the pastern: which bone carries the hoof, and which local axis swings it in the
        // sagittal plane (measured on the rig: front pastern turns about local Y, hind about Z)
        const PAST = {
            LH: ['L Toe0', 'L Toe01', new THREE.Vector3(0, 0, 1)],
            RH: ['R Toe0', 'R Toe01', new THREE.Vector3(0, 0, 1)],
            LF: ['L Finger0', 'L Finger01', new THREE.Vector3(0, 1, 0)],
            RF: ['R Finger0', 'R Finger01', new THREE.Vector3(0, 1, 0)]
        }[L.name];
        if (PAST && bones[PAST[0]] && bones[PAST[1]]) {
            L.past = bones[PAST[0]]; L.hoof = bones[PAST[1]]; L.pastAxis = PAST[2];
            L.restPast = L.past.quaternion.clone();
            L.hoofY0 = toLocal(wp(L.hoof)).y;
        }
        if (L.hoof) {
            const h = toLocal(wp(L.hoof));
            L.hz0 = h.dot(fwd) - hip.dot(fwd);
            L.hy0 = h.dot(up) - hip.dot(up);
            const fz = foot.dot(fwd) - hip.dot(fwd), fy = foot.dot(up) - hip.dot(up);
            const kz = knee.dot(fwd) - hip.dot(fwd), ky = knee.dot(up) - hip.dot(up);
            L.pastLen = Math.hypot(L.hz0 - fz, L.hy0 - fy);
            L.pastRel = Math.atan2(L.hz0 - fz, -(L.hy0 - fy)) - Math.atan2(fz - kz, -(fy - ky));
            L.cannon0 = Math.atan2(fz - kz, -(fy - ky));
        }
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

    const baseY = root.position.y, basePitch = root.rotation.x;
    function pose(t) {
        const rootZ = STRIDE * t;
        // the body rises through the suspension and drops over the planted legs
        const bobY = G.bob ? G.bob * (0.5 - 0.5 * Math.cos(TAU * (t - 0.45))) : 0;
        if (G.bob) root.position.y = baseY + bobY;
        if (G.pitch) root.rotation.x = basePitch + G.pitch * Math.sin(TAU * (t - 0.30));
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
            // the body rises over the cycle, so the target drops by the same amount in body
            // space; without this the planted hooves leave the ground with the body
            let dz = L.dz0 + bz, dy = L.dy0 + lift - bobY;
            // Drive the pastern as the third joint: put the fetlock on the sphere of radius
            // pastLen around the hoof target, solve the two links to it, then turn the pastern
            // so the hoof points exactly at the target. Leaving the pastern rigid swings the
            // hoof through a 0.43 m arc whenever the knee folds, which is what floated it.
            const drive = L.hoof && (G.drivePastern || window.__drivePastern);
            let pastCmd = 0;
            if (drive) {
                const hz = L.hz0 + bz, hy = L.hy0 + lift - bobY;
                let cd = L.cannon0;
                let pa = L.cannon0 + L.pastRel;
                for (let it = 0; it < 4; it++) {
                    const fz = hz - L.pastLen * Math.sin(pa);
                    const fy = hy + L.pastLen * Math.cos(pa);
                    const dd = Math.max(1e-4, Math.min(L.L1 + L.L2 - 1e-3, Math.hypot(fz, fy)));
                    const aa = Math.atan2(fz, -fy);
                    const bb = Math.acos(clamp((L.L1 * L.L1 + dd * dd - L.L2 * L.L2) / (2 * L.L1 * dd)));
                    const kAng = aa + L.knee * bb;
                    const kz2 = L.L1 * Math.sin(kAng), ky2 = -L.L1 * Math.cos(kAng);
                    cd = Math.atan2(fz - kz2, -(fy - ky2));
                    dz = fz; dy = fy;
                    // iterate on the direction the pastern will actually take: fetlock to hoof
                    pa = Math.atan2(hz - fz, -(hy - fy));
                }
                const need = Math.atan2(hz - dz, -(hy - dy));
                pastCmd = need - (cd + L.pastRel);
            }
            const d = Math.max(1e-4, Math.min(L.L1 + L.L2 - 1e-3, Math.hypot(dz, dy)));
            const a = Math.atan2(dz, -dy);
            const b = Math.acos(clamp((L.L1 * L.L1 + d * d - L.L2 * L.L2) / (2 * L.L1 * d)));
            const g = Math.acos(clamp((L.L1 * L.L1 + L.L2 * L.L2 - d * d) / (2 * L.L1 * L.L2)));
            const thigh = L.s * ((a - L.a0) + L.knee * (b - L.b0));
            const calf = L.s * (L.knee * (g - L.g0));
            L.thigh = thigh; L.calf = calf;
            L.up.quaternion.copy(L.restUp).premultiply(_q.setFromAxisAngle(L.axisUp, thigh));
            L.mid.quaternion.copy(L.restMid).premultiply(_q.setFromAxisAngle(L.axisMid, calf));
            if (drive && L.past) L.past.quaternion.copy(L.restPast).multiply(_q.setFromAxisAngle(L.pastAxis, pastCmd));
            L.tY = (L.hoofY0 ?? 0.09) + lift - bobY;
            L.targetZ = L.fwd0 + dz;
            L.targetD = d;
        }
        // The 2-bone solve puts the fetlock where it should be, but the hoof hangs off the
        // pastern, and at gallop amplitudes the pastern's angle throws the hoof a fifth of a
        // metre off. Solve the pastern too, by measurement: nudge it until the hoof is at its
        // target height. Only in gaits that ask for it, so the walk keeps its verified solve.
        if (G.hoofLock) {
            for (const L of legs) {
                if (!L.past || !L.hoof) continue;
                L.pastAng = L.pastAng || 0;
                for (let k = 0; k < 4; k++) {
                    root.updateMatrixWorld(true);
                    const y = toLocal(wp(L.hoof)).y;
                    const err = L.tY - y;
                    if (Math.abs(err) < 0.004) break;
                    L.pastAng += Math.max(-0.25, Math.min(0.25, err * 3));
                    L.past.quaternion.copy(L.restPast).multiply(_q.setFromAxisAngle(L.pastAxis, L.pastAng));
                }
            }
            root.updateMatrixWorld(true);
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
