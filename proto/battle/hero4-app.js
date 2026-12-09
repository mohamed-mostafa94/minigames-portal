import * as THREE from './three.module.js';
import { GLTFLoader } from './GLTFLoader.js';
import { MeshoptDecoder } from './meshopt_decoder.module.js';
import { buildGround, skyDome, sun, M, buildUnit, groundHeight } from './units.js';
import { citadelScene } from './citadel.js';
import { humanBones, seatPose, trueBounds, poseClip } from './seat.js';
import { dressRider } from './rider.js';
import { dressTack } from './tack.js';
import { findBones, poseHorse } from './gait.js';
import { makeWalker } from './walk.js';

const q = new URLSearchParams(location.search);
const narrow = innerWidth < 560;
const dist = Number(q.get('dist') || (narrow ? 18 : 3.4)), el = Number(q.get('el') || (narrow ? 13 : 14)), az = Number(q.get('az') || (narrow ? 205 : 190));
const ty = Number(q.get('ty') || (narrow ? 2.6 : 1.45));
let seatY = Number(q.get('seat') || 1.50), seatZ = Number(q.get('seatz') || 0.12);
let placeY = null;
const hud = document.getElementById('hud');
if (q.get('debug') !== '1') hud.style.display = 'none';   // no readouts on anything that ships
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#cdcabb', Number(q.get('fog') || 0.012));
const sky = skyDome(); sky.traverse(o => { if (o.material) o.material.fog = false; }); scene.add(sky);
const ec = document.createElement('canvas'); ec.width = 512; ec.height = 256;
const ex = ec.getContext('2d'); const grd = ex.createLinearGradient(0, 0, 0, 256);
grd.addColorStop(0, '#b9c4c9'); grd.addColorStop(0.45, '#d3d8d6'); grd.addColorStop(0.55, '#cbc6b4'); grd.addColorStop(1, '#8e8465');
ex.fillStyle = grd; ex.fillRect(0, 0, 512, 256);
const envTex = new THREE.CanvasTexture(ec); envTex.mapping = THREE.EquirectangularReflectionMapping; envTex.colorSpace = THREE.SRGBColorSpace;
scene.environment = envTex;
scene.add(buildGround()); const sunLight = sun(scene);
if (q.get('citadel') !== '0') {
    const c = citadelScene();
    c.position.set(Number(q.get('cx') || 0), 0, Number(q.get('cz') || 14));
    c.rotation.y = Math.PI;   // gatehouse towards the camera
    scene.add(c);
    // the castle sits well outside the rider-sized shadow frustum: widen it so the walls
    // throw real contact shadows onto the rock and into their own corners
    const sc = sunLight.shadow.camera;
    sc.left = -34; sc.right = 34; sc.top = 34; sc.bottom = -34; sc.far = 96;
    sc.updateProjectionMatrix();
    sunLight.shadow.bias = -0.0009;
    sunLight.shadow.normalBias = 0.05;
    // a few of our own units on the ground in front of the walls
    const kinds = ['ayyubid-spearman', 'ayyubid-spearman', 'ayyubid-spearman', 'ayyubid-spearman', 'ayyubid-horsearcher'];
    const spots = [[-3.6, 3.4], [-1.4, 4.4], [1.2, 3.6], [3.4, 4.2], [6.6, 3.2]];
    spots.forEach((s, i) => {
        const u = buildUnit(kinds[i % kinds.length]);
        u.position.set(s[0], groundHeight(s[0], s[1]) + 0.02, s[1]);
        u.rotation.y = Math.PI + (i % 2 ? 0.25 : -0.2);
        scene.add(u);
    });
}
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const notes = [];
const horseTail = new THREE.Group();

function groundShadow(w, d, strength) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 6, 64, 64, 62);
    gr.addColorStop(0, `rgba(0,0,0,${strength})`);
    gr.addColorStop(0.55, `rgba(0,0,0,${strength * 0.45})`);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.renderOrder = 2;
    return m;
}

function saddle(seatY, seatZ) {
    const g = new THREE.Group();
    // saddle blanket: a pad on the back with a short flap each side, stopping above the thigh
    const blanket = new THREE.MeshStandardMaterial({ color: '#5e1f19', roughness: 0.94 });
    const pad = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.035, 0.62), blanket);
    pad.position.set(0, seatY - 0.10, seatZ); pad.rotation.x = -0.03;
    pad.castShadow = true; pad.receiveShadow = true;
    g.add(pad);
    for (const sx of [-1, 1]) {
        const flap = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.30, 0.56), blanket);
        flap.position.set(sx * 0.215, seatY - 0.24, seatZ);
        flap.rotation.z = sx * 0.10;
        flap.castShadow = true; flap.receiveShadow = true;
        g.add(flap);
    }
    const seat = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), M.leather);
    seat.scale.set(1.0, 0.40, 1.5); seat.position.set(0, seatY - 0.06, seatZ); seat.castShadow = true;
    g.add(seat);
    return g;
}

loader.load('./models/horse-mit.glb', g => {
    const root = g.scene;
    root.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.receiveShadow = true; } });
    // procedural walk: pose the skeleton, then drop the lowest hoof onto the ground
    const hb = findBones(root);
    window.__hb = hb;
    const gt = Number(q.get('gt') || 0);
    if (q.get('gait') === '1') {
        poseHorse(hb, gt, q.get('gaxis') || 'z', Number(q.get('gamp') || 1), q.get('gparts') || 'all');
        root.updateMatrixWorld(true);
        if (!q.get('seat') && hb['Spine2']) {
            const v = hb['Spine2'].getWorldPosition(new THREE.Vector3());
            seatY = v.y + 0.02; seatZ = v.z - 0.02;
            notes.push('seat from spine ' + seatY.toFixed(2));
        }
    }
    root.scale.setScalar(Number(q.get('hscale') || 1.054));   // 1.47 m withers -> 1.55 m
    // the model's head is small for the body; open it up a little
    if (hb['Head']) hb['Head'].scale.setScalar(1.13);
    if (hb['Neck2']) hb['Neck2'].scale.setScalar(1.04);
    // the model tail is a flat plank: collapse it and grow a proper one below
    for (const n of ['Tail', 'Tail1', 'Tail2', 'Tail3']) if (hb[n]) hb[n].scale.setScalar(0.0005);
    root.updateMatrixWorld(true);
    if (hb['Tail']) {
        const dock = hb['Tail'].getWorldPosition(new THREE.Vector3());
        const pts = [
            dock.clone(),
            dock.clone().add(new THREE.Vector3(0.02, -0.30, -0.12)),
            dock.clone().add(new THREE.Vector3(-0.01, -0.62, -0.10)),
            dock.clone().add(new THREE.Vector3(0.01, -0.88, 0.02))
        ];
        const curve = new THREE.CatmullRomCurve3(pts);
        const hairMat = new THREE.MeshStandardMaterial({ color: '#6a4c30', roughness: 0.88 });
        const tail = new THREE.Mesh(new THREE.TubeGeometry(curve, 26, 0.060, 8, false), hairMat);
        tail.castShadow = true;
        horseTail.add(tail);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.34, 10), hairMat);
        tip.position.copy(pts[3]).add(new THREE.Vector3(0, -0.10, 0.02));
        tip.castShadow = true;
        horseTail.add(tip);
    }
    const bb = trueBounds(root);
    root.position.y = -bb.min.y;
    root.updateMatrixWorld(true);
    if (q.get('measure') === '1') {
        const hbb = trueBounds(root);
        const wv = hb['Spine2'] ? hb['Spine2'].getWorldPosition(new THREE.Vector3()) : new THREE.Vector3();
        notes.push('horseH ' + (hbb.max.y - hbb.min.y).toFixed(2) + ' withers ' + wv.y.toFixed(2) + ' len ' + (hbb.max.z - hbb.min.z).toFixed(2));
    }
    const horse = new THREE.Group();
    horse.add(root);
    horse.add(saddle(seatY, seatZ));
    horseTail.position.y = root.position.y;
    horse.add(horseTail);
    // contact shadow: a soft pool under the barrel plus a dark patch at each hoof
    const pool = groundShadow(2.1, 3.5, 0.42);
    pool.position.set(0, 0.016, 0);
    horse.add(pool);
    for (const n of ['L Hand', 'R Hand', 'L Foot', 'R Foot']) {
        if (!hb[n]) continue;
        const v = hb[n].getWorldPosition(new THREE.Vector3());
        const blob = groundShadow(0.42, 0.42, 0.5);
        blob.position.set(v.x, 0.018, v.z);
        horse.add(blob);
    }
    scene.add(horse);
    window.__horse = horse;
    notes.push('horse ok');
    hud.textContent = notes.join(' | ');

    loader.load('./models/human-mit.glb', hg => {
        const man = hg.scene;
        man.scale.setScalar(Number(q.get('mscale') || 0.9615));   // 1.82 m -> 1.75 m
        const b = humanBones(man);
        const th = Number(q.get('thigh') || -1.45), kn = Number(q.get('knee') || 1.55), ax = q.get('axis') || 'x';
        const splay = Number(q.get('splay') || 0.78);
        const angles = {
            'Bip01 L Thigh': { v: th, axis: ax, axis2: 'z', v2: splay },
            'Bip01 R Thigh': { v: th, axis: ax, axis2: 'z', v2: -splay },
            'Bip01 L Calf': { v: kn, axis: ax }, 'Bip01 R Calf': { v: kn, axis: ax },
            'Bip01 L Foot': { v: -0.15, axis: ax }, 'Bip01 R Foot': { v: -0.15, axis: ax },
            'Bip01 Spine': { v: 0.16, axis: 'x' }, 'Bip01 Spine1': { v: 0.10, axis: 'x' },
            'Bip01 L UpperArm': { v: -0.22, axis: 'x', axis2: 'z', v2: 0.25 },
            'Bip01 R UpperArm': { v: -0.22, axis: 'x', axis2: 'z', v2: -0.25 },
            'Bip01 L Forearm': { v: -0.80, axis: 'x' }, 'Bip01 R Forearm': { v: -0.80, axis: 'x' }
        };
        const mixer = new THREE.AnimationMixer(man);
        window.__anglesNow = () => JSON.stringify(angles);
        window.__track = () => {
            const pc3 = poseClip(man, angles);
            const tr = pc3.tracks.find(t => /L_Thigh/.test(t.name));
            return tr ? tr.name + ' ' + Array.from(tr.values).map(v => v.toFixed(3)).join(',') : 'no track';
        };
        window.__setSeat = (o = {}) => {
            if (o.splay !== undefined) { angles['Bip01 L Thigh'].v2 = o.splay; angles['Bip01 R Thigh'].v2 = -o.splay; }
            if (o.axis2) { angles['Bip01 L Thigh'].axis2 = o.axis2; angles['Bip01 R Thigh'].axis2 = o.axis2; }
            if (o.thigh !== undefined) { angles['Bip01 L Thigh'].v = o.thigh; angles['Bip01 R Thigh'].v = o.thigh; }
            if (o.knee !== undefined) { angles['Bip01 L Calf'].v = o.knee; angles['Bip01 R Calf'].v = o.knee; }
            if (o.lift) { man.position.y += o.lift; }
            if (o.armX !== undefined) { angles['Bip01 L UpperArm'].v = o.armX; angles['Bip01 R UpperArm'].v = o.armX; }
            if (o.armZ !== undefined) {
                angles['Bip01 L UpperArm'].axis2 = 'z'; angles['Bip01 L UpperArm'].v2 = o.armZ;
                angles['Bip01 R UpperArm'].axis2 = 'z'; angles['Bip01 R UpperArm'].v2 = -o.armZ;
            }
            if (o.fore !== undefined) { angles['Bip01 L Forearm'].v = o.fore; angles['Bip01 R Forearm'].v = o.fore; }
            if (o.spine !== undefined) { angles['Bip01 Spine'].v = o.spine; }
            if (o.spine1 !== undefined) { angles['Bip01 Spine1'].v = o.spine1; }
            if (o.foot !== undefined) { angles['Bip01 L Foot'].v = o.foot; angles['Bip01 R Foot'].v = o.foot; }
            const pc2 = poseClip(man, angles); pc2.duration = 1;
            mixer.stopAllAction();
            mixer.clipAction(pc2).play(); mixer.setTime(0.5);
            man.traverse(o2 => { if (o2.isSkinnedMesh) o2.skeleton.update(); });
            return window.__seat ? window.__seat() : null;
        };
        const kneeX = () => { horse.updateMatrixWorld(true); const pw = b['Bip01 L Calf'].getWorldPosition(new THREE.Vector3()); return +horse.worldToLocal(pw.clone()).x.toFixed(3); };
        function placeKit() {
            window.__knee2 = kneeX();
            if (q.get('noarm') === '1') return;
            horse.updateMatrixWorld(true);
            man.updateMatrixWorld(true);
            const kit = dressRider(man);
            horse.add(kit);
            const tack = dressTack(horse);
            horse.add(tack);
            notes.push('kit ' + kit.children.length + ' tack ' + tack.children.length);
            hud.textContent = notes.join('\n');
        }
        if (q.get('test') === 'seat' || !q.get('test')) {
            notes.push('BR seat');
            // the idle clip is animation-only and its loader callback does not fire on this
            // rig, which left the man in his bind pose all along: pose him directly here
            const pc = poseClip(man, angles);
            pc.duration = 1;
            mixer.clipAction(pc).play();
            mixer.setTime(Number(q.get('t') || 0.5));
            man.traverse(o => { if (o.isSkinnedMesh) o.skeleton.update(); });
            for (const tr of pc.tracks) {
                const node = man.getObjectByName(tr.name.split('.')[0]);
                if (node && /quaternion$/.test(tr.name)) node.quaternion.fromArray(tr.values, 0);
            }
            window.__knee1 = kneeX();
            const mb2 = trueBounds(man);
            const seatTopY = seatY - 0.06 + 0.2 * 0.40;
            const pel = b['Bip01 Pelvis'];
            if (q.get('seatmode') === 'boot') {
                placeY = Number(q.get('boot') || 0.86) - mb2.min.y;
            } else if (pel) {
                man.updateMatrixWorld(true);
                const py = man.worldToLocal(pel.getWorldPosition(new THREE.Vector3())).y;
                placeY = seatTopY + Number(q.get('seatlift') || 0.08) - py;
            }
            notes.push('seat pose applied ' + (placeY === null ? 'none' : placeY.toFixed(2)));
        } else if (q.get('test') !== 'pose') {
            notes.push('BR clip');
            const clipName = q.get('clip') || 'idle';
            loader.load(`./models/${clipName}-mit.glb`, c => {
                const cl = c.animations[0];
                mixer.clipAction(cl).play(); mixer.setTime(Number(q.get('t') || 0.6));
                notes.push(`${clipName} ${cl.duration.toFixed(1)}s`);
                hud.textContent = notes.join('\n');
                placeKit();
            }, undefined, e => { notes.push('CLIP ERR ' + e); hud.textContent = notes.join('\n'); });
        } else if (q.get('test') === 'walk') {
            notes.push('BR walk');
            loader.load('./models/walk-mit.glb', c => {
                const cl = c.animations[0];
                mixer.clipAction(cl).play(); mixer.setTime(0.35);
                notes.push('walk tracks: ' + cl.tracks.slice(0, 3).map(t => t.name).join(' | '));
                hud.textContent = notes.join('\n');
            });
        } else {
            const pc = poseClip(man, angles);
            notes.push('pose tracks: ' + pc.tracks.slice(0, 2).map(t => t.name).join(' | '));
            const act = mixer.clipAction(pc);
            act.play(); mixer.setTime(0.5);
            hud.textContent = notes.join('\n');
        }
        man.traverse(o => { if (o.isMesh) o.castShadow = true; });
        // stand him on the seat: measure from the posed mesh
        man.updateMatrixWorld(true);
        const mb = trueBounds(man);
        if (q.get('measure') === '1') notes.push('manH ' + (mb.max.y - mb.min.y).toFixed(2));
        // the rider sits on the saddle: put his pelvis at the saddle top, not his boots
        // 0.90 m below it, which is what buried him in the barrel
        let baseY = placeY;
        if (baseY === null) {
            const pel2 = b['Bip01 Pelvis'];
            if (pel2 && q.get('seatmode') !== 'boot') {
                man.updateMatrixWorld(true);
                const py2 = man.worldToLocal(pel2.getWorldPosition(new THREE.Vector3())).y;
                baseY = (seatY - 0.06 + 0.08) + Number(q.get('seatlift') || 0.08) - py2;
                notes.push('seat by pelvis ' + baseY.toFixed(3));
            } else {
                baseY = seatY - mb.min.y - 0.90;
            }
        }
        man.position.set(0, baseY + Number(q.get('dy') || 0), seatZ);
        window.__rider = man;
        // the kit is measured off the bones, so it must be fitted after the man is in place,
        // not before, or the armour sits where the figure used to be
        if (q.get('test') === 'seat' || !q.get('test')) placeKit();

        // seat diagnostic: where the pelvis sits against the saddle top, and whether the
        // thighs clear the barrel at their own height. Numbers, not eyeballing.
        window.__seat = () => {
            horse.updateMatrixWorld(true);
            const L = v => horse.worldToLocal(v.clone());
            const out = { saddleTop: +(seatY - 0.06 + 0.08).toFixed(3), seatZ: +seatZ.toFixed(3) };
            const pel = b['Bip01 Pelvis'];
            if (pel) { const p = L(pel.getWorldPosition(new THREE.Vector3())); out.pelvis = [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3)]; }
            const verts = [];
            root.updateMatrixWorld(true);
            root.traverse(o => {
                if (!o.isSkinnedMesh) return;
                o.skeleton.update();
                const pos = o.geometry.attributes.position, v = new THREE.Vector3();
                for (let i = 0; i < pos.count; i += 3) { v.fromBufferAttribute(pos, i); o.applyBoneTransform(i, v); o.localToWorld(v); verts.push(L(v)); }
            });
            const band = (y, z) => { let m = 0; for (const v of verts) if (Math.abs(v.y - y) < 0.08 && Math.abs(v.z - z) < 0.35) m = Math.max(m, Math.abs(v.x)); return +m.toFixed(3); };
            for (const side of ['L', 'R']) {
                for (const [key, bone] of [['thigh', b['Bip01 ' + side + ' Thigh']], ['knee', b['Bip01 ' + side + ' Calf']], ['foot', b['Bip01 ' + side + ' Foot']]]) {
                    if (!bone) continue;
                    const p = L(bone.getWorldPosition(new THREE.Vector3()));
                    out[key + side] = [+p.x.toFixed(3), +p.y.toFixed(3), +p.z.toFixed(3)];
                    out['barrel' + key + side] = band(p.y, p.z);
                }
            }
            const mb3 = trueBounds(man);
            out.manLow = +mb3.min.y.toFixed(3); out.manHigh = +mb3.max.y.toFixed(3);
            return out;
        };
        const armHolder = {};
        horse.add(man);
        // our armour, sized in the figure's own space, added to the figure so it follows it
        notes.push(`bones ${Object.keys(b).length} h ${(mb.max.y - mb.min.y).toFixed(2)}`);
        notes.push(Object.keys(b).slice(0, 14).join(','));
        hud.textContent = notes.join('\n');
    }, undefined, e => { hud.textContent = 'HUMAN ERR ' + e; });
}, undefined, e => { hud.textContent = 'HORSE ERR ' + e; });

const cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 400);
const target = new THREE.Vector3(0, ty, 0);
const A = az * Math.PI / 180, E = el * Math.PI / 180;
cam.position.set(Math.sin(A) * Math.cos(E) * dist, ty + Math.sin(E) * dist, Math.cos(A) * Math.cos(E) * dist);
cam.lookAt(target);
let n = 0;
function loop() { renderer.render(scene, cam); if (++n < 30) requestAnimationFrame(loop); }
loop();

// ---- clip hooks: drive the walk and the camera from outside, one frame at a time
let walker = null;
window.__clip = (t, z0, d, e2, tyy, azz, follow) => {
    if (!walker && window.__hb) {
        try { walker = makeWalker(window.__hb); } catch (err) { hud.textContent += '\nWALK ERR ' + err; }
        if (walker) window.__walker = walker;
    }
    window.__gait = (n) => {
        try { walker = makeWalker(window.__hb, n); window.__walker = walker; } catch (err) { hud.textContent += '\nGAIT ERR ' + err; }
        return n;
    };
    {
    }
    if (walker) { const rz = walker.pose(t); if (window.__horse) window.__horse.position.z = z0 + rz; }
    const A2 = azz * Math.PI / 180, E2 = e2 * Math.PI / 180;
    const tz = follow ? (window.__horse ? window.__horse.position.z : 0) * follow : 0;
    cam.position.set(Math.sin(A2) * Math.cos(E2) * d, tyy + Math.sin(E2) * d, Math.cos(A2) * Math.cos(E2) * d + tz);
    cam.lookAt(new THREE.Vector3(0, tyy, tz));
    renderer.render(scene, cam);
    return walker ? 'walk' : 'static';
};
window.__orbit = (cx, cz, tyy, d, e2, azz) => {
    hud.style.display = 'none';
    const A2 = azz * Math.PI / 180, E2 = e2 * Math.PI / 180;
    // hold the shot for a moment: a loader callback that finishes later re-renders the
    // scene with its own camera and would otherwise wipe a single-frame orbit
    const place = () => {
        cam.position.set(cx + Math.sin(A2) * Math.cos(E2) * d, tyy + Math.sin(E2) * d, cz + Math.cos(A2) * Math.cos(E2) * d);
        cam.lookAt(new THREE.Vector3(cx, tyy, cz));
        renderer.render(scene, cam);
    };
    place();
    let n = 0;
    const hold = () => { place(); if (++n < 120) requestAnimationFrame(hold); };
    requestAnimationFrame(hold);
    return 'orbit';
};
window.__report = () => (walker ? walker.report().join(' | ') : 'no walker');
window.__ready = true;
