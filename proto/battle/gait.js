// Procedural gait on the horse skeleton.
//
// Two things learned the hard way (2026-12-09):
//  1. three.js names bones underscore-separated ("horse_L_Thigh"), so normalise before keying.
//  2. Bone rest poses are NOT identity. Writing bone.rotation.z = angle destroys the bind
//     pose and the mesh collapses. Always compose the delta on top of the stored rest
//     quaternion: bone.quaternion = rest * delta.
//
// Measured world axes of the rest pose:
//   front UpperArm / Forearm : local Z = world +X  -> swing/bend about local Z
//   hind  Thigh / Calf       : local Z = world -X  -> same axis, opposite sign
//   Tail chain               : local Z = world +X  -> negative drops the tail
import * as THREE from './three.module.js';

const AX = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
const TAU = Math.PI * 2;

export function findBones(root) {
    const b = {};
    root.traverse(o => {
        if (o.isBone) {
            if (!o.userData.rest) o.userData.rest = o.quaternion.clone();
            const n = o.name.replace(/_/g, ' ').replace(/^horse\s*/i, '').trim();
            b[n] = o;
        }
    });
    return b;
}

const _q = new THREE.Quaternion();

function poseHorse(bones, t, axis = 'z', amp = 1.0, parts = 'all') {
    const A = AX[axis] ? axis : 'z';
    const set = (bone, v) => {
        if (!bone) return;
        bone.quaternion.copy(bone.userData.rest);
        _q.setFromAxisAngle(AX[A], v);
        bone.quaternion.multiply(_q);
    };
    const legs = [
        { up: bones['L Thigh'], mid: bones['L Calf'], low: bones['L Foot'], toe: bones['L Toe0'], ph: 0.00, front: false },
        { up: bones['L UpperArm'], mid: bones['L Forearm'], low: bones['L Hand'], toe: bones['L Finger0'], ph: 0.25, front: true },
        { up: bones['R Thigh'], mid: bones['R Calf'], low: bones['R Foot'], toe: bones['R Toe0'], ph: 0.50, front: false },
        { up: bones['R UpperArm'], mid: bones['R Forearm'], low: bones['R Hand'], toe: bones['R Finger0'], ph: 0.75, front: true }
    ];
    if (parts !== 'body') for (const L of legs) {
        const p = TAU * (t + L.ph);
        const s = Math.sin(p), c = Math.cos(p);
        set(L.up, (L.front ? -0.40 : 0.40) * s * amp);
        set(L.mid, 0.55 * (0.5 - 0.5 * c) * amp);
        set(L.low, (L.front ? 0.45 : -0.45) * Math.max(0, Math.sin(p + 0.9)) * amp);
        set(L.toe, 0.3 * Math.max(0, Math.sin(p + 1.6)) * amp);
    }
    if (parts === 'legs') return;
    set(bones['Spine'], 0.03 * Math.sin(TAU * t * 2) * amp);
    set(bones['Spine1'], -0.02 * Math.sin(TAU * t * 2) * amp);
    set(bones['Neck'], 0.05 * Math.sin(TAU * t * 2 + 1) * amp);
    set(bones['Neck1'], 0.04 * Math.sin(TAU * t * 2 + 1) * amp);
    set(bones['Head'], -0.04 * Math.sin(TAU * t * 2 + 1) * amp);
    if (parts === 'body') return;
    set(bones['Tail'], -0.95 + 0.08 * Math.sin(TAU * t) * amp);
    set(bones['Tail1'], -0.28 + 0.1 * Math.sin(TAU * t + 0.6) * amp);
    set(bones['Tail2'], -0.2 + 0.09 * Math.sin(TAU * t + 1.1) * amp);
    set(bones['Tail3'], -0.14 + 0.07 * Math.sin(TAU * t + 1.6) * amp);
}

export { poseHorse };
