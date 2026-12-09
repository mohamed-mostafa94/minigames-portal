import * as THREE from './three.module.js';
import { head, setHeadMode } from './units.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(1);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#8e949b');
const cam = new THREE.PerspectiveCamera(20, innerWidth / innerHeight, 0.02, 20);
cam.position.set(0, 0.03, 1.30);
cam.lookAt(0, 0.01, 0);
scene.add(new THREE.AmbientLight('#ffffff', 0.5));
const key = new THREE.DirectionalLight('#fff2df', 1.7); key.position.set(-0.7, 0.9, 1.0); scene.add(key);
const fill = new THREE.DirectionalLight('#cdd8e4', 0.55); fill.position.set(1.0, 0.1, 0.7); scene.add(fill);
const rim = new THREE.DirectionalLight('#ffffff', 0.35); rim.position.set(0.2, 0.6, -1.2); scene.add(rim);

const q = new URLSearchParams(location.search);
setHeadMode(q.get('m') || 'loft');
const wrapMat = new THREE.MeshStandardMaterial({ color: '#2f5d3a', roughness: 0.9 });

const one = q.get('one');
const specs = one
    ? [{ wrap: one === 'wrap' ? wrapMat : null, helm: one === 'helm' ? 'nasal' : null, x: 0, ry: +(q.get('ry') || 0) }]
    : [
        { wrap: wrapMat, x: -0.33, ry: 0.0 },
        { helm: 'nasal', x: -0.11, ry: 0.0 },
        { x: 0.11, ry: 0.0 },
        { x: 0.33, ry: -1.35 }
    ];
if (one) { cam.position.z = +(q.get('z') || 0.55); cam.lookAt(0, 0.0, 0); }
for (const s of specs) {
    const g = head({ wrap: s.wrap || null, helm: s.helm || null, beard: true, seed: 1 });
    g.position.set(s.x, -0.005, 0);
    g.rotation.y = s.ry;
    scene.add(g);
}
renderer.render(scene, cam);
window.__ready = true;
