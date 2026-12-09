import * as THREE from './three.module.js';
import { buildGround, groundHeight, skyDome, sun, M, body, spear, kiteShield, roundShield, sword, bow } from './units.js';
import { horse3, horseMaterials, SEAT_Y } from './horse3.js';

const q = new URLSearchParams(location.search);
const dist = Number(q.get('dist') || 3.2);
const el = Number(q.get('el') || 13);
const az = Number(q.get('az') || 180);
const ty = Number(q.get('ty') || 1.55);
const heroSide = q.get('side') || 'ayyubid';
const ranks = Number(q.get('ranks') || 1);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(1);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#cdcabb', 0.022);
const sky = skyDome();
sky.traverse(o => { if (o.material) o.material.fog = false; });
scene.add(sky);

// overcast environment: bright grey sky over warm ground
const ec = document.createElement('canvas'); ec.width = 512; ec.height = 256;
const ex = ec.getContext('2d');
const grd = ex.createLinearGradient(0, 0, 0, 256);
grd.addColorStop(0, '#b9c4c9'); grd.addColorStop(0.45, '#d3d8d6');
grd.addColorStop(0.55, '#cbc6b4'); grd.addColorStop(1, '#8e8465');
ex.fillStyle = grd; ex.fillRect(0, 0, 512, 256);
const envTex = new THREE.CanvasTexture(ec);
envTex.mapping = THREE.EquirectangularReflectionMapping;
envTex.colorSpace = THREE.SRGBColorSpace;
scene.environment = envTex;
scene.environmentIntensity = 1.0;
scene.add(buildGround());
sun(scene);

// a mounted figure: the horse, then the man seated on it
function mounted(side, opts = {}) {
    const g = new THREE.Group();
    const coatColour = opts.coat || (side === 'crusader' ? '#4b3323' : '#6b4630');
    const h = horse3({
        mats: horseMaterials({ coat: coatColour, dark: side === 'crusader' ? '#241a12' : '#2b1e15' }),
        tack: { saddle: M.leather, cloth: side === 'crusader' ? M.red : M.green },
    });
    g.add(h);
    const b = body({
        side, seated: true,
        coat: side === 'crusader' ? M.mail : M.mail,
        tunic: side === 'crusader' ? M.white : M.green,
        legDrop: 0.50,
    });
    b.position.set(0, SEAT_Y - 0.95, -0.02);
    g.add(b);
    if (side === 'crusader') {
        const sp = spear(2.1); sp.position.set(0.34, 1.62, 0.46); sp.rotation.set(0.16, 0, -0.08); g.add(sp);
        const sh = kiteShield(); sh.position.set(-0.36, 1.42, 0.30); sh.rotation.y = 0.26; sh.scale.setScalar(0.84); g.add(sh);
    } else {
        const sw = sword(0.95); sw.position.set(0.34, 1.62, 0.22); sw.rotation.set(-0.3, 0, -0.4); g.add(sw);
        const sh = roundShield(); sh.position.set(-0.34, 1.44, 0.22); sh.rotation.y = 0.34; sh.scale.setScalar(0.95); g.add(sh);
    }
    return g;
}

const hero = mounted(heroSide);
scene.add(hero);

// the ranks ahead, receding into haze
if (ranks) {
    const proto = mounted('ayyubid', { coat: '#5e3f2b' });
    const rows = [
        { z: 9.5, n: 5, gap: 2.0, spread: 0 },
        { z: 14.5, n: 6, gap: 2.1, spread: 1.05 },
        { z: 21, n: 6, gap: 2.3, spread: 0 },
        { z: 29, n: 7, gap: 2.4, spread: 1.2 },
        { z: 39, n: 7, gap: 2.6, spread: 0 },
    ];
    rows.forEach((r, ri) => {
        for (let i = 0; i < r.n; i++) {
            const x = (i - (r.n - 1) / 2) * r.gap + r.spread + (Math.random() - 0.5) * 0.4;
            const z = r.z + (Math.random() - 0.5) * 1.4;
            const c = proto.clone();
            c.position.set(x, groundHeight(x, z), z);
            c.rotation.y = (Math.random() - 0.5) * 0.18;
            c.traverse(o => { if (o.isMesh) { o.castShadow = false; } });
            scene.add(c);
        }
    });
}

const cam = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.05, 400);
const target = new THREE.Vector3(0, ty, 0);
const A = az * Math.PI / 180, E = el * Math.PI / 180;
cam.position.set(target.x + Math.sin(A) * Math.cos(E) * dist, target.y + Math.sin(E) * dist, target.z + Math.cos(A) * Math.cos(E) * dist);
cam.lookAt(target);

let n = 0;
function loop() { renderer.render(scene, cam); if (++n < 20) requestAnimationFrame(loop); }
loop();
document.getElementById('hud').textContent = `dist ${dist} · ${renderer.info.render.triangles} tris`;
window.__ready = true;
