import * as THREE from './three.module.js';
import { buildUnit, buildGround, skyDome, sun } from './units.js';
import { FBXLoader } from './FBXLoader.js';

const hud = document.getElementById('hud');
window.addEventListener('error', (e) => { hud.textContent = 'ERROR: ' + e.message; });

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.add(skyDome());
scene.add(buildGround());
sun(scene);
const ec = document.createElement('canvas'); ec.width = 512; ec.height = 256;
const ex = ec.getContext('2d');
const grd = ex.createLinearGradient(0, 0, 0, 256);
grd.addColorStop(0, '#7ba6c8'); grd.addColorStop(0.45, '#c3d5de');
grd.addColorStop(0.55, '#e3d3b2'); grd.addColorStop(1, '#c9ab7d');
ex.fillStyle = grd; ex.fillRect(0, 0, 512, 256);
const envTex = new THREE.CanvasTexture(ec);
envTex.mapping = THREE.EquirectangularReflectionMapping;
envTex.colorSpace = THREE.SRGBColorSpace;
scene.environment = envTex;
scene.environmentIntensity = 0.8;

const ours = buildUnit('crusader-foot');
ours.position.set(-1.9, 0, 0.2); ours.rotation.y = 0.25; scene.add(ours);
const oursHorse = buildUnit('crusader-mounted');
oursHorse.position.set(-4.0, 0, -0.3); oursHorse.rotation.y = 0.35; scene.add(oursHorse);

const cam = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 400);
cam.position.set(-0.6, 1.7, 6.4);
cam.lookAt(-1.2, 1.0, 0);
function loop() { renderer.render(scene, cam); requestAnimationFrame(loop); }
loop();

new FBXLoader().load('./quat/KnightCharacter.fbx', (obj) => {
    obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    obj.scale.setScalar(0.01);
    obj.updateMatrixWorld(true);
    let box = new THREE.Box3().setFromObject(obj);
    const size = new THREE.Vector3(); box.getSize(size);
    obj.scale.multiplyScalar(1.85 / Math.max(size.y, 0.001));
    obj.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(obj);
    obj.position.set(1.1, -box.min.y, 0);
    obj.rotation.y = -0.5;
    scene.add(obj);
    const tris = (() => { let t = 0; obj.traverse((o) => { if (o.isMesh) t += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; }); return Math.round(t); })();
    hud.textContent = `FBX OK KnightCharacter.fbx · ${tris} triangles · scaled to 1.85 m`;
}, undefined, (e) => { hud.textContent = 'FBX ERROR ' + (e && e.message ? e.message : e); });
