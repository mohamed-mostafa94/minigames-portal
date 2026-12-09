import * as THREE from './three.module.js';
import { GLTFLoader } from './GLTFLoader.js';
import { MeshoptDecoder } from './meshopt_decoder.module.js';
import { buildGround, skyDome, sun } from './units.js';

const q = new URLSearchParams(location.search);
const dist = Number(q.get('dist') || 5.5), el = Number(q.get('el') || 7), az = Number(q.get('az') || 90), ty = Number(q.get('ty') || 1.0);
const hScale = Number(q.get('hs') || 1.0);   // horse scale multiplier
const hud = document.getElementById('hud');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#cdcabb', 0.010);
const sky = skyDome(); sky.traverse(o => { if (o.material) o.material.fog = false; }); scene.add(sky);
const ec = document.createElement('canvas'); ec.width = 512; ec.height = 256;
const ex = ec.getContext('2d'); const grd = ex.createLinearGradient(0, 0, 0, 256);
grd.addColorStop(0, '#b9c4c9'); grd.addColorStop(0.45, '#d3d8d6'); grd.addColorStop(0.55, '#cbc6b4'); grd.addColorStop(1, '#8e8465');
ex.fillStyle = grd; ex.fillRect(0, 0, 512, 256);
const envTex = new THREE.CanvasTexture(ec); envTex.mapping = THREE.EquirectangularReflectionMapping; envTex.colorSpace = THREE.SRGBColorSpace;
scene.environment = envTex;
scene.add(buildGround()); sun(scene);
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const notes = [];

function drop(root) {
    root.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(root);
    root.position.y -= bb.min.y;
    return bb;
}

loader.load('./models/horse-mit.glb', g => {
    const root = g.scene;
    root.scale.setScalar(hScale);
    const bb = drop(root);
    root.position.x = -1.35;
    root.rotation.y = Math.PI / 2;  // face the camera-left, side on
    root.traverse(o => { if (o.isMesh || o.isSkinnedMesh) o.castShadow = true; });
    scene.add(root);
    notes.push(`horse scale ${hScale} box ${(bb.max.x-bb.min.x).toFixed(2)} x ${(bb.max.y-bb.min.y).toFixed(2)} x ${(bb.max.z-bb.min.z).toFixed(2)}`);
    hud.textContent = notes.join('\n');
});

loader.load('./models/human-mit.glb', g => {
    const root = g.scene;
    const bb = drop(root);
    root.position.x = 0.75;
    root.rotation.y = -0.35;
    root.traverse(o => { if (o.isMesh) o.castShadow = true; });
    scene.add(root);
    notes.push(`human height ${(bb.max.y-bb.min.y).toFixed(2)}`);
    hud.textContent = notes.join('\n');
});

const cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 300);
const target = new THREE.Vector3(0, ty, 0);
const A = az * Math.PI / 180, E = el * Math.PI / 180;
cam.position.set(Math.sin(A) * Math.cos(E) * dist, ty + Math.sin(E) * dist, Math.cos(A) * Math.cos(E) * dist);
cam.lookAt(target);
let n = 0;
function loop() { renderer.render(scene, cam); if (++n < 30) requestAnimationFrame(loop); }
loop();
window.__ready = true;
