import * as THREE from './three.module.js';
import { buildUnit, buildGround, skyDome, sun } from './units.js';
import { unzipSync } from './fflate.js';
import { GLTFLoader } from './GLTFLoader.js';

const hud = document.getElementById('hud');
window.addEventListener('error', (e) => { hud.textContent = 'ERROR: ' + e.message; });

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.85;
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

const ours = buildUnit('crusader-mounted');
ours.position.set(-1.6, 0, 0);
ours.rotation.y = 0.3;
scene.add(ours);
const oursFoot = buildUnit('crusader-foot');
oursFoot.position.set(-3.4, 0, 0.3);
oursFoot.rotation.y = 0.3;
scene.add(oursFoot);

const cam = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 400);
cam.position.set(0.2, 1.9, 7.2);
cam.lookAt(0, 1.1, 0);

function loop() { renderer.render(scene, cam); requestAnimationFrame(loop); }
loop();

const res = await fetch('./model.zip');
const buf = new Uint8Array(await res.arrayBuffer());
const files = unzipSync(buf);
const name = Object.keys(files).find((n) => n.toLowerCase().endsWith('.glb'));
const glb = files[name];
const loader = new GLTFLoader();
loader.parse(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength), '', (gltf) => {
    const root = gltf.scene;
    root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    root.scale.setScalar(0.01);          // glTF from most tools is in cm
    root.updateMatrixWorld(true);
    let box = new THREE.Box3().setFromObject(root, true);
    let size = new THREE.Vector3(); box.getSize(size);
    root.scale.multiplyScalar(1.85 / Math.max(size.y, 0.001));
    root.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(root, true);
    root.position.set(1.7, -box.min.y, 0);
    root.rotation.y = 0.3;
    scene.add(root);
    hud.textContent = `GLB OK ${name} · ${(glb.byteLength / 1024).toFixed(0)} KB · zip ${(buf.byteLength / 1024).toFixed(0)} KB · ${gltf.animations.length} clips`;
}, (err) => { hud.textContent = 'PARSE ERROR ' + err; });
