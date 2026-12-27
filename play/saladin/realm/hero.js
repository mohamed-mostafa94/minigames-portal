// Near the camera the nearest men are drawn as full skinned models (an Ayyubid soldier, a Crusader,
// a worker), posed every frame from the same walk and work angles the crowd figures use. Further off
// the light crowd figures take over. The models ship in the APK; if they are not there the game just
// keeps the crowd figures.
import * as THREE from '../three.module.js?v=b11dec-a';
import { GLTFLoader } from '../lib/GLTFLoader.js';
import { clone as skClone } from '../lib/SkeletonUtils.js';

// Test 226: these were plain strings, so the loader resolved them against the page URL. On the site the page
// sits at /play/saladin/castle, so '../models/...' went to /play/models/... and 404'd. Resolve against this module.
const FILES = Object.fromEntries(Object.entries({ ay: 'ayyubid-review.glb', cr: 'crusader-review.glb', wk: 'worker-crowd-lod.glb' })
    .map(([k, f]) => [k, new URL('../models/' + f, import.meta.url).href]));
const WORKERS = new Set(['peasant', 'woodcutter', 'digger', 'farmer', 'hunter', 'fisher', 'craftsman', 'baker']);
const POOL = 5, RANGE = 20;
const B = n => 'mixamorig' + n;

function modelFor(name) {
    if (WORKERS.has(name)) return 'wk';
    if (/cav|assassin/.test(name)) return null;
    if (name.startsWith('ay-')) return 'ay';
    if (name.startsWith('cr-')) return 'cr';
    return null;
}
// a hand-held weapon or tool, made once per kind of thing
const steel = new THREE.MeshStandardMaterial({ color: '#b8bcc0', metalness: 0.7, roughness: 0.35 });
const wood = new THREE.MeshStandardMaterial({ color: '#6a4a2c', roughness: 0.9 });
// a hand-held thing is built once per kind and then copied (the copies share its shapes): building it anew
// at every change of hands left thousands of shapes behind in a long battle, and the memory only grew
const heldProto = new Map();
function held(name) {
    let pr = heldProto.get(name);
    if (pr === undefined) { pr = heldMake(name); heldProto.set(name, pr); }
    return pr ? pr.clone() : null;
}
function heldMake(name) {
    const g = new THREE.Group();
    const stick = (len, r = 0.022) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), wood); m.position.y = len / 2 - 0.25; g.add(m); return m; };
    if (/spear/.test(name)) { stick(2.3); const t = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.22, 6), steel); t.position.y = 2.15; g.add(t); }
    else if (/sword|lord/.test(name)) { const bl = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.85, 0.012), steel); bl.position.y = 0.5; g.add(bl); const gd = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.04), wood); gd.position.y = 0.07; g.add(gd); }
    else if (/archer|hunter/.test(name)) { const bow = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.018, 4, 14, Math.PI * 0.9), wood); bow.rotation.z = Math.PI / 2 + 0.15; bow.position.y = 0.1; g.add(bow); }
    else if (name === 'woodcutter') { stick(0.8); const h = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.03), steel); h.position.set(0.06, 0.5, 0); g.add(h); }
    else if (name === 'farmer' || name === 'digger') { stick(1.1); const h = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, 0.1), steel); h.position.set(0.06, 0.83, 0.04); g.add(h); }
    else if (name === 'craftsman') { stick(0.35); const h = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.07), steel); h.position.y = 0.1; g.add(h); }
    else if (name === 'fisher') stick(1.8, 0.012);
    g.rotation.x = Math.PI / 2;   // along the closed fist, pointing forward from the hand
    return g;
}

export function createHeroes(scene, opts = {}) {
    const src = {}, pool = { ay: [], cr: [], wk: [] };
    let ready = false, enabled = true;
    const loader = new GLTFLoader();
    const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), qC = new THREE.Quaternion(), e = new THREE.Euler();
    Promise.all(Object.entries(FILES).map(([k, url]) => new Promise((res) => {
        fetch(url, { method: 'HEAD' }).then(r => {
            if (!r.ok) return res();
            loader.load(url, g => { src[k] = g.scene; res(); }, undefined, () => res());
        }).catch(() => res());
    }))).then(() => {
        for (const k of Object.keys(src)) {
            src[k].traverse(o => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; if (o.material) o.material.envMapIntensity = 0.6; } });
            for (let i = 0; i < POOL; i++) pool[k].push(makeOne(src[k]));
        }
        ready = Object.keys(src).length > 0;
    });

    function makeOne(proto) {
        const root = skClone(proto);
        root.visible = false;
        scene.add(root);
        const bones = {};
        root.updateMatrixWorld(true);
        root.traverse(o => { if (o.isBone) bones[o.name] = o; });
        // for each bone we move: its rest rotation, and its parent's rest rotation in model space
        const rig = {};
        for (const n of ['LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg', 'Head', 'Spine1']) {
            const b = bones['mixamorig' + n] || bones['mixamorig:' + n]; if (!b) continue;
            const P = new THREE.Quaternion(); b.parent.getWorldQuaternion(P);
            rig[n] = { b, rest: b.quaternion.clone(), P, Pi: P.clone().invert() };
        }
        const hand = bones.mixamorigRightHand || bones['mixamorig:RightHand'];
        // the armature may be scaled (Mixamo exports often are), so a held thing is sized back to metres
        const ws = new THREE.Vector3(); if (hand) hand.getWorldScale(ws);
        return { root, rig, f: null, holdName: '', hold: null, hand, handInv: hand && ws.x ? 1 / ws.x : 1 };
    }
    // turn a bone by a rotation given in model space, about its own joint
    function turn(r, R) { if (r) r.b.quaternion.copy(r.Pi).multiply(R).multiply(r.P).multiply(r.rest); }
    // the models stand in an A-pose, arms some 40° out from the body: this brings them down to the sides
    const DOWN = 0.62;
    function pose(h, f) {
        const p = f.pz; if (!p) return;
        const rg = h.rig;
        // the crowd's left (-x) is the model's right
        const zR = new THREE.Quaternion().setFromAxisAngle(Z, DOWN - 0.08), zL = new THREE.Quaternion().setFromAxisAngle(Z, -DOWN + 0.08);
        qA.setFromAxisAngle(X, p.aL); turn(rg.RightArm, qB.copy(qA).multiply(zR));
        qA.setFromAxisAngle(X, p.aR); turn(rg.LeftArm, qB.copy(qA).multiply(zL));
        // the elbow bends in the frame of the lowered arm
        qA.setFromAxisAngle(X, p.eL); turn(rg.RightForeArm, qB.copy(zR).invert().multiply(qA).multiply(zR));
        qA.setFromAxisAngle(X, p.eR); turn(rg.LeftForeArm, qB.copy(zL).invert().multiply(qA).multiply(zL));
        qA.setFromAxisAngle(X, p.sw); turn(rg.RightUpLeg, qA);
        qA.setFromAxisAngle(X, -p.sw + 0); turn(rg.LeftUpLeg, qA);
        qA.setFromAxisAngle(X, p.kL); turn(rg.RightLeg, qA);
        qA.setFromAxisAngle(X, p.kR); turn(rg.LeftLeg, qA);
        e.set(p.nod, p.look, 0); qA.setFromEuler(e); turn(rg.Head, qA);
        // the body turns into a blow and sways with the walk
        if (rg.Spine1) {
            const t = f.swingT === undefined ? 9 : f.swingT, k = Math.min(1, t / 0.7);
            const blow = t < 0.7 ? (f.thrust ? (k < 0.4 ? -k : k < 0.55 ? (k - 0.4) * 6 - 0.4 : 0.5 * (1 - k)) : (k < 0.45 ? -k * 0.8 : k < 0.6 ? (k - 0.45) * 6 - 0.36 : 0.54 * (1 - k))) : 0;
            const walkTw = Math.sin(f.phase || 0) * 0.07 * Math.min(1, f.walk || 0);
            e.set((f.pose === 'strike' ? Math.max(0, blow) * 0.25 : 0.04 * Math.min(1, f.walk || 0)) + (p.breath || 0), (f.pose === 'strike' ? blow * 0.55 : walkTw), 0); qA.setFromEuler(e); turn(rg.Spine1, qA);
        }
    }
    const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);

    function tick(crowd, camTarget, camDist, skip) {
        for (const k in pool) for (const h of pool[k]) h.used = false;
        if (!ready || !enabled || camDist > 34) { release(crowd); return; }
        // the nearest men of each sort to the middle of the view
        const near = { ay: [], cr: [], wk: [] };
        for (const f of crowd.figures) {
            f.lod = false;
            if (!f.visible || f.fallen || skip?.(f)) continue;
            const m = modelFor(f.name); if (!m || !src[m]) continue;
            const d = Math.abs(f.x - camTarget.x) + Math.abs(f.z - camTarget.z);
            if (d > RANGE) continue;
            near[m].push([d, f]);
        }
        for (const m in near) {
            near[m].sort((a, b) => a[0] - b[0]);
            const list = near[m].slice(0, pool[m].length).map(x => x[1]);
            // keep each man on the model he had last frame, so nobody pops
            const free = pool[m].filter(h => !h.f || !list.includes(h.f));
            for (const f of list) {
                let h = pool[m].find(h => h.f === f) || free.shift();
                if (!h) continue;
                h.f = f; h.used = true; f.lod = true;
                h.root.visible = true;
                const sc = f.size * f.scale * 0.96;
                h.root.position.set(f.x, f.y + (f.pz ? f.pz.bob : 0), f.z);
                h.root.rotation.set(f.lean || 0, f.rot, 0, 'YXZ');
                h.root.scale.setScalar(sc);
                if (h.holdName !== f.name) {
                    if (h.hold) h.hand.remove(h.hold);
                    h.hold = h.hand ? held(f.name) : null; h.holdName = f.name;
                    if (h.hold) { h.hold.scale.setScalar(h.handInv); h.hand.add(h.hold); }
                }
                pose(h, f);
            }
        }
        for (const k in pool) for (const h of pool[k]) if (!h.used) { h.root.visible = false; h.f = null; }
    }
    function release(crowd) {
        for (const f of crowd.figures) f.lod = false;
        for (const k in pool) for (const h of pool[k]) { h.root.visible = false; h.f = null; }
    }
    // build their shaders once, out of sight, so the first close look does not stall the game
    function warm(renderer, camera) {
        const all = []; for (const k in pool) for (const h of pool[k]) { all.push(h); h.root.visible = true; h.root.position.set(0, -60, 0); }
        try { renderer.compile(scene, camera); } catch (e) { /* compiled on first sight instead */ }
        for (const h of all) h.root.visible = false;
    }
    return { tick, warm, set enabled(v) { enabled = v; }, get ready() { return ready; } };
}
