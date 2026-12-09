import * as THREE from './three.module.js';
import { GLTFLoader } from './GLTFLoader.js';
import { MeshoptDecoder } from './meshopt_decoder.module.js';
import { buildGround, skyDome, sun } from './units.js';

const q = new URLSearchParams(location.search);
const dist = Number(q.get('dist') || 3.0), el = Number(q.get('el') || 8), az = Number(q.get('az') || 200), ty = Number(q.get('ty') || 0.95);
const clip = q.get('clip') || 'walk';
const t = Number(q.get('t') || 0.35);
const hud = document.getElementById('hud');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(1); renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#cdcabb', 0.012);
const sky = skyDome(); sky.traverse(o => { if (o.material) o.material.fog = false; }); scene.add(sky);
const ec = document.createElement('canvas'); ec.width = 512; ec.height = 256;
const ex = ec.getContext('2d'); const grd = ex.createLinearGradient(0, 0, 0, 256);
grd.addColorStop(0, '#b9c4c9'); grd.addColorStop(0.45, '#d3d8d6'); grd.addColorStop(0.55, '#cbc6b4'); grd.addColorStop(1, '#8e8465');
ex.fillStyle = grd; ex.fillRect(0, 0, 512, 256);
const envTex = new THREE.CanvasTexture(ec); envTex.mapping = THREE.EquirectangularReflectionMapping; envTex.colorSpace = THREE.SRGBColorSpace;
scene.environment = envTex;
scene.add(buildGround()); sun(scene);

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
let note = '';
loader.load('./models/human-mit.glb', (g) => {
    const root = g.scene;
    root.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(root);
    root.position.set(0, -bb.min.y, 0);
    root.rotation.y = Number(q.get('rot') || 0);
    let tris = 0, bones = 0;
    root.traverse(o => { if (o.isMesh) { tris += (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3; o.castShadow = true; } if (o.isBone) bones++; });
    scene.add(root);
    note = `human tris ${tris} bones ${bones} height ${(bb.max.y - bb.min.y).toFixed(2)}`;
    loader.load(`./models/${clip}-mit.glb`, (c) => {
        const clipObj = c.animations[0];
        const mixer = new THREE.AnimationMixer(root);
        const action = mixer.clipAction(clipObj);
        action.play();
        mixer.setTime(t);
        const tracks = clipObj.tracks.length;
        const bound = clipObj.tracks.filter(tr => {
            const name = tr.name.split('.')[0];
            return root.getObjectByName(name);
        }).length;
        note += `\nclip ${clip} ${clipObj.duration.toFixed(2)}s tracks ${tracks} bound ${bound}`;
        hud.textContent = note;
    }, undefined, e => { hud.textContent = note + '\nCLIP ERR ' + e; });
}, undefined, e => { hud.textContent = 'ERR ' + e; });

const cam = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 300);
const target = new THREE.Vector3(0, ty, 0);
const A = az * Math.PI / 180, E = el * Math.PI / 180;
cam.position.set(Math.sin(A) * Math.cos(E) * dist, ty + Math.sin(E) * dist, Math.cos(A) * Math.cos(E) * dist);
cam.lookAt(target);
let n = 0;
function loop() { renderer.render(scene, cam); if (++n < 30) requestAnimationFrame(loop); }
loop();
window.__ready = true;
