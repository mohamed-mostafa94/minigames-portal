import * as THREE from './three.module.js';
import { buildUnit, buildGround, skyDome, sun } from './units.js';

const q = new URLSearchParams(location.search);
const dist = Number(q.get('dist') || 9.5);
const el = Number(q.get('el') || 9);
const az = Number(q.get('az') || 14);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(1);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.85;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const sky = skyDome();
scene.add(sky);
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
scene.add(buildGround());
sun(scene);

const kinds = ['ayyubid-spearman', 'crusader-foot', 'ayyubid-horsearcher', 'crusader-mounted'];
kinds.forEach((k, i) => {
    const u = buildUnit(k);
    u.position.set((i - 1.5) * 2.6, 0, 0);
    u.rotation.y = 0.35;
    scene.add(u);
});

const cam = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 400);
const target = new THREE.Vector3(0, 1.1, 0);
const a = az * Math.PI / 180, e = el * Math.PI / 180;
cam.position.set(target.x + Math.sin(a) * Math.cos(e) * dist, target.y + Math.sin(e) * dist, target.z + Math.cos(a) * Math.cos(e) * dist);
cam.lookAt(target);

let n = 0;
function loop() { renderer.render(scene, cam); if (++n < 20) requestAnimationFrame(loop); }
loop();
document.getElementById('hud').textContent = `dist ${dist} · ${renderer.info.render.triangles} tris · ${renderer.info.render.calls} calls`;
window.__ready = true;
