// Pose a Bip01 human into a riding seat, composed on top of the rest pose.
import * as THREE from './three.module.js';

const AX = { x: new THREE.Vector3(1,0,0), y: new THREE.Vector3(0,1,0), z: new THREE.Vector3(0,0,1) };
const _q = new THREE.Quaternion();

// true world bounds from the posed vertices: a skinned mesh's bind-pose box lies
export function trueBounds(root) {
    root.updateMatrixWorld(true);
    const min = new THREE.Vector3(1e9, 1e9, 1e9), max = new THREE.Vector3(-1e9, -1e9, -1e9);
    const v = new THREE.Vector3();
    root.traverse(o => {
        if (o.isSkinnedMesh) {
            o.skeleton.update();
            const pos = o.geometry.attributes.position;
            for (let i = 0; i < pos.count; i++) {
                v.fromBufferAttribute(pos, i);
                o.applyBoneTransform(i, v);
                o.localToWorld(v);
                min.min(v); max.max(v);
            }
        } else if (o.isMesh) {
            const pos = o.geometry.attributes.position;
            for (let i = 0; i < pos.count; i++) {
                v.fromBufferAttribute(pos, i);
                o.localToWorld(v);
                min.min(v); max.max(v);
            }
        }
    });
    return new THREE.Box3(min, max);
}

export function humanBones(root) {
    const b = {};
    root.traverse(o => {
        if (o.isBone) {
            if (!o.userData.rest) o.userData.rest = o.quaternion.clone();
            b[o.name.replace(/_/g, ' ').trim()] = o;
        }
    });
    return b;
}

export function rot(bone, axis, v) {
    if (!bone) return;
    bone.quaternion.copy(bone.userData.rest);
    _q.setFromAxisAngle(AX[axis], v);
    bone.quaternion.multiply(_q);
}

// Build a one-frame clip instead of writing quaternions directly: the mixer binding is the
// path already proven to deform this mesh, so we use it.
export function poseClip(root, angles) {
    const tracks = [];
    root.traverse(o => {
        if (!o.isBone) return;
        const spec = angles[o.name] || angles[o.name.replace(/_/g, ' ').trim()];
        if (!spec) return;
        const q = o.userData.rest ? o.userData.rest.clone() : o.quaternion.clone();
        const d = new THREE.Quaternion().setFromAxisAngle(AX[spec.axis || 'x'], spec.v);
        q.multiply(d);
        if (spec.axis2) q.multiply(new THREE.Quaternion().setFromAxisAngle(AX[spec.axis2], spec.v2 || 0));
        tracks.push(new THREE.QuaternionKeyframeTrack(o.name + '.quaternion', [0], q.toArray()));
    });
    return new THREE.AnimationClip('pose', -1, tracks);
}

// angles in radians; axis defaults are a first guess, tune with the url params
export function seatPose(b, o = {}) {
    const thigh = o.thigh ?? -1.15, knee = o.knee ?? 1.25, ankle = o.ankle ?? -0.35;
    const ax = o.axis || 'x';
    rot(b['Bip01 L Thigh'], ax, thigh);
    rot(b['Bip01 R Thigh'], ax, thigh);
    rot(b['Bip01 L Calf'], ax, knee);
    rot(b['Bip01 R Calf'], ax, knee);
    rot(b['Bip01 L Foot'], ax, ankle);
    rot(b['Bip01 R Foot'], ax, ankle);
    // arms forward to the reins
    rot(b['Bip01 L UpperArm'], 'z', -0.55);
    rot(b['Bip01 R UpperArm'], 'z', 0.55);
    rot(b['Bip01 L Forearm'], 'z', -0.75);
    rot(b['Bip01 R Forearm'], 'z', 0.75);
    rot(b['Bip01 Spine'], 'x', 0.10);
}
