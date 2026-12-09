// Body comparison panel: our lofted soldier and a rigged, skinned glTF body in the same light,
// the same ground and the same camera, so the only difference in the frame is the body.
import * as THREE from './three.module.js';
import { buildUnit, buildGround, skyDome, sun } from './units.js';
import { GLTFLoader } from './GLTFLoader.js';

const hud = document.getElementById('hud');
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

const ours = buildUnit('ayyubid-spearman');
ours.position.set(-0.85, 0, 0);
scene.add(ours);

const cam = new THREE.PerspectiveCamera(35, window.innerWidth / window.innerHeight, 0.1, 400);
function view(dist = 3.4, yaw = -0.95, pitch = 0.06, tx = 0, tz = 0) {
    const cy = Math.cos(pitch), sy = Math.sin(pitch), d = dist;
    cam.position.set(tx + Math.sin(yaw) * cy * d, 1.1 + sy * d, tz + Math.cos(yaw) * cy * d);
    cam.lookAt(tx, 1.1, tz);
    renderer.render(scene, cam);
    return cam.position.toArray().map(v => +v.toFixed(2));
}
view();
window.__panel = { ready: false, view, scene, ours };

const loader = new GLTFLoader();
loader.load('./KnightCharacter.glb', (gltf) => {
    const root = gltf.scene;
    root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    root.updateMatrixWorld(true);
    let box = new THREE.Box3().setFromObject(root, true);
    const size = new THREE.Vector3(); box.getSize(size);
    root.scale.multiplyScalar(1.85 / Math.max(size.y, 0.001));
    root.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(root, true);
    root.position.set(0.85, -box.min.y, 0);
    scene.add(root);
    // the knight ships with an Idle clip: play that, held a little way in
    let clip = 'none';
    if (gltf.animations.length) {
        const short = a => a.name.split('|').pop();
        const idle = gltf.animations.find(a => short(a) === 'Idle')
            || gltf.animations.find(a => /idle/i.test(a.name)) || gltf.animations[0];
        const mixer = new THREE.AnimationMixer(root);
        mixer.clipAction(idle).play();
        mixer.setTime(idle.duration * 0.4);
        clip = idle.name + ' @' + (idle.duration * 0.4).toFixed(2) + 's of ' + idle.duration.toFixed(2) + 's · clips ' + gltf.animations.length;
        window.__panel.mixer = mixer;
    }
    // the two props that make a silhouette read at nine metres: a helmet on the head bone and a
    // sword in the right hand. Nothing else is dressed.
    const rs = root.scale.x;
    const fit = (obj, target, boneName, off) => {
        // glTFLoader sanitises node names, so MiddleHand.R arrives as MiddleHand_R
        const bone = root.getObjectByName(boneName) || root.getObjectByName(boneName.replace(/\./g, '_'));
        if (!bone) { hud.textContent += ' · NO BONE ' + boneName; return; }
        obj.updateMatrixWorld(true);
        const b = new THREE.Box3().setFromObject(obj, true);
        const sz = new THREE.Vector3(); b.getSize(sz);
        const k = target / Math.max(sz.y, 1e-4) / rs;
        obj.scale.setScalar(k);
        obj.position.set(off[0], off[1], off[2]);
        obj.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
        bone.add(obj);
    };
    new GLTFLoader().load('./Helmet1.glb', g => { fit(g.scene, 0.34, 'Head', [0, 0.04, 0]); view(); });
    new GLTFLoader().load('./Sword.glb', g => { fit(g.scene, 1.05, 'MiddleHand.R', [0, 0, 0]); view(); });
    window.__panel.rigged = root;
    window.__panel.ready = true;
    hud.textContent = 'KnightCharacter ready · ' + clip;
    view();
}, undefined, (err) => { hud.textContent = 'LOAD ERROR ' + err; });
