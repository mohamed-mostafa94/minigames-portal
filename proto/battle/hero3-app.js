import * as THREE from './three.module.js';
import { GLTFLoader } from './GLTFLoader.js';
import { MeshoptDecoder } from './meshopt_decoder.module.js';
import { buildGround, groundHeight, skyDome, sun, M, body, sword, roundShield } from './units.js';
import { findBones, poseHorse } from './gait.js';

const q = new URLSearchParams(location.search);
const dist = Number(q.get('dist') || 3.1), el = Number(q.get('el') || 12), az = Number(q.get('az') || 180);
const ty = Number(q.get('ty') || 1.35), seatY = Number(q.get('seat') || 1.48), seatZ = Number(q.get('seatz') || -0.32);
const hud = document.getElementById('hud');

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#cdcabb', 0.012);
const sky = skyDome(); sky.traverse(o => { if (o.material) o.material.fog = false; }); scene.add(sky);
const ec = document.createElement('canvas'); ec.width = 512; ec.height = 256;
const ex = ec.getContext('2d'); const grd = ex.createLinearGradient(0, 0, 0, 256);
grd.addColorStop(0, '#b9c4c9'); grd.addColorStop(0.45, '#d3d8d6'); grd.addColorStop(0.55, '#cbc6b4'); grd.addColorStop(1, '#8e8465');
ex.fillStyle = grd; ex.fillRect(0, 0, 512, 256);
const envTex = new THREE.CanvasTexture(ec); envTex.mapping = THREE.EquirectangularReflectionMapping; envTex.colorSpace = THREE.SRGBColorSpace;
scene.environment = envTex; scene.environmentIntensity = 1.0;
scene.add(buildGround()); sun(scene);

// saddle: cloth panel + seat, our own work
function saddle() {
    const g = new THREE.Group();
    const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.34, 0.30, 24, 1, true, -1.15, 2.3), new THREE.MeshStandardMaterial({ color: '#3d5540', roughness: 0.9, side: THREE.DoubleSide }));
    cloth.rotation.z = Math.PI / 2; cloth.rotation.y = Math.PI / 2; cloth.position.set(0, 1.38, seatZ);
    g.add(cloth);
    const seat = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), M.leather);
    seat.scale.set(1.0, 0.42, 1.5); seat.position.set(0, 1.47, seatZ); seat.castShadow = true;
    g.add(seat);
    const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 10), M.leather);
    pommel.scale.set(1.3, 1.0, 0.9); pommel.position.set(0, 1.54, seatZ + 0.26); g.add(pommel);
    return g;
}

let note = '';
new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load('./models/horse-mit.glb', (g) => {
    const root = g.scene;
    // true posed bounds, so the scale is not fooled by the bind-pose box
    let min = new THREE.Vector3(1e9, 1e9, 1e9), max = new THREE.Vector3(-1e9, -1e9, -1e9);
    const v = new THREE.Vector3();
    root.updateMatrixWorld(true);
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
        }
    });
    const size = new THREE.Vector3().subVectors(max, min);
    const s = 2.05 / size.y;
    root.scale.setScalar(s);
    root.rotation.y = 0;
    root.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(root);
    root.position.set(0, -bb.min.y, 0);
    root.traverse(o => { if (o.isMesh || o.isSkinnedMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const bones = findBones(root);
    const only = q.get('only');
    if (only) {
        const [bn, bv, ba] = only.split(':');
        const b = bones[bn];
        if (b) b.rotation[ba || 'z'] = Number(bv);
        hud.textContent = (b ? 'posed ' + bn : 'NO BONE ' + bn) + ' | keys ' + Object.keys(bones).length;
    } else {
        poseHorse(bones, Number(q.get('t') || 0.12), q.get('axis') || 'z', Number(q.get('amp') || 1), q.get('parts') || 'all');
        const dbg = Object.entries(bones).filter(([k, b]) => Math.abs(b.rotation.x) + Math.abs(b.rotation.y) + Math.abs(b.rotation.z) > 1e-6)
            .map(([k, b]) => k + ' ' + b.rotation.z.toFixed(2)).join(' | ');
        hud.textContent = dbg;
    }
    hud.textContent = Object.keys(bones).length + ' bones found: ' + Object.keys(bones).slice(0, 6).join(', ');
    scene.add(root);
    const horse = new THREE.Group();
    horse.add(root);
    horse.add(saddle());
    const rider = body({ side: 'ayyubid', seated: true, coat: M.mail, tunic: M.green, legDrop: 0.50 });
    rider.position.set(0, seatY - 0.95, seatZ + 0.02);
    horse.add(rider);
    const sh = roundShield(); sh.position.set(0, seatY + 0.10, seatZ - 0.26); sh.rotation.set(-0.22, 0, 0); sh.scale.setScalar(0.9); horse.add(sh);
    scene.add(horse);
    note = `scale ${s.toFixed(3)} size ${size.x.toFixed(2)} ${size.y.toFixed(2)} ${size.z.toFixed(2)} seat ${seatY}`;
    hud.textContent = note;
}, undefined, (e) => { hud.textContent = 'ERR ' + (e && (e.message || e)); });

const cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 400);
const target = new THREE.Vector3(0, ty, 0);
const A = az * Math.PI / 180, E = el * Math.PI / 180;
cam.position.set(Math.sin(A) * Math.cos(E) * dist, ty + Math.sin(E) * dist, Math.cos(A) * Math.cos(E) * dist);
cam.lookAt(target);
let n = 0;
function loop() { renderer.render(scene, cam); if (++n < 30) requestAnimationFrame(loop); }
loop();
window.__ready = true;
