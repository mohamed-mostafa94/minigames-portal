import * as THREE from './three.module.js';
import { GLTFLoader } from './GLTFLoader.js';
import { MeshoptDecoder } from './meshopt_decoder.module.js';
import { buildGround, skyDome, sun, M } from './units.js';
import { horse3, horseMaterials } from './horse3.js';

const q = new URLSearchParams(location.search);
const dist = Number(q.get('dist') || 4.6), el = Number(q.get('el') || 14), az = Number(q.get('az') || 180), ty = Number(q.get('ty') || 1.05);
const hud = document.getElementById('hud');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#cdcabb', 0.02);
const sky = skyDome(); sky.traverse(o => { if (o.material) o.material.fog = false; }); scene.add(sky);
const ec = document.createElement('canvas'); ec.width = 512; ec.height = 256;
const ex = ec.getContext('2d'); const grd = ex.createLinearGradient(0, 0, 0, 256);
grd.addColorStop(0, '#b9c4c9'); grd.addColorStop(0.45, '#d3d8d6'); grd.addColorStop(0.55, '#cbc6b4'); grd.addColorStop(1, '#8e8465');
ex.fillStyle = grd; ex.fillRect(0, 0, 512, 256);
const envTex = new THREE.CanvasTexture(ec); envTex.mapping = THREE.EquirectangularReflectionMapping; envTex.colorSpace = THREE.SRGBColorSpace;
scene.environment = envTex; scene.environmentIntensity = 1.0;
scene.add(buildGround()); sun(scene);

const proc = horse3({ mats: horseMaterials({ coat: '#6b4630', dark: '#2b1e15' }), tack: { saddle: M.leather, cloth: M.green } });
proc.position.set(-1.25, 0, 0);
scene.add(proc);
const pb = new THREE.Box3().setFromObject(proc); const ps = pb.getSize(new THREE.Vector3());

let note = '';
new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load('./models/horse-mit.glb', (g) => {
    const root = g.scene;
    const bb = new THREE.Box3().setFromObject(root);
    const sz = bb.getSize(new THREE.Vector3());
    const s = ps.y / sz.y;
    root.scale.setScalar(s);
    root.updateMatrixWorld(true);
    const bb2 = new THREE.Box3().setFromObject(root);
    root.position.set(1.25, -bb2.min.y, 0);
    root.rotation.y = Number(q.get('grot') || 0);
    let tris = 0, skinned = 0;
    root.traverse(o => {
        if (o.isMesh || o.isSkinnedMesh) {
            const p = o.geometry.attributes.position;
            tris += (o.geometry.index ? o.geometry.index.count : p.count) / 3;
            if (o.isSkinnedMesh) skinned++;
            o.castShadow = true; o.receiveShadow = true;
            if (o.material) { o.material.envMapIntensity = 1.0; }
        }
    });
    scene.add(root);
    note = `glb tris ${tris} skinnedMeshes ${skinned}\nraw size ${sz.x.toFixed(2)} ${sz.y.toFixed(2)} ${sz.z.toFixed(2)}  scale ${s.toFixed(3)}\nproc size ${ps.x.toFixed(2)} ${ps.y.toFixed(2)} ${ps.z.toFixed(2)}\nanims ${g.animations.length}`;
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
setTimeout(() => { hud.textContent = (note || 'no note') + `\ntris ${renderer.info.render.triangles}`; }, 1500);
window.__ready = true;
