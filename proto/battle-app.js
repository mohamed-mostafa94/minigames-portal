// Two armies on one field: Saladin's line against the Crusader line.
// Mobile first: one finger drags the camera round, two fingers pinch the distance.
import * as THREE from './three.module.js';
import { buildGround, skyDome, sun, M, buildUnit, groundHeight } from './units.js';
import { citadelScene } from './citadel.js';

const q = new URLSearchParams(location.search);
const hud = document.getElementById('hud');
const banner = document.getElementById('banner');

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#cdcabb', 0.011);
const sky = skyDome(); sky.traverse(o => { if (o.material) o.material.fog = false; }); scene.add(sky);

const ec = document.createElement('canvas'); ec.width = 512; ec.height = 256;
const ex = ec.getContext('2d'); const grd = ex.createLinearGradient(0, 0, 0, 256);
grd.addColorStop(0, '#b9c4c9'); grd.addColorStop(0.45, '#d3d8d6'); grd.addColorStop(0.55, '#cbc6b4'); grd.addColorStop(1, '#8e8465');
ex.fillStyle = grd; ex.fillRect(0, 0, 512, 256);
const envTex = new THREE.CanvasTexture(ec); envTex.mapping = THREE.EquirectangularReflectionMapping; envTex.colorSpace = THREE.SRGBColorSpace;
scene.environment = envTex;

scene.add(buildGround());
const sunLight = sun(scene);
const sc = sunLight.shadow.camera;
sc.left = -26; sc.right = 26; sc.top = 26; sc.bottom = -26; sc.far = 90;
sc.updateProjectionMatrix();
sunLight.shadow.bias = -0.0009; sunLight.shadow.normalBias = 0.05;

// the citadel sits behind Saladin's line, so the field has a horizon to fight in front of
if (q.get('citadel') !== '0') {
    const c = citadelScene();
    c.position.set(0, 0, -44);
    c.rotation.y = 0;   // gate faces the field, not away from it
    scene.add(c);
}

const camera = new THREE.PerspectiveCamera(46, innerWidth / innerHeight, 0.1, 400);

// ---------------------------------------------------------------- units
const RANGE = 1.5, FOOT = 1.35, MOUNTED = 2.15;
const units = [];
let over = null;

let unitSeq = 0;
function spawn(kind, side, x, z) {
    const mesh = buildUnit(kind, unitSeq++);
    const mounted = kind.includes('mounted') || kind.includes('horsearcher');
    mesh.position.set(x, groundHeight(x, z) + 0.02, z);
    mesh.rotation.y = side === 'ayyubid' ? Math.PI : 0;
    scene.add(mesh);
    const u = {
        mesh, kind, side, mounted, hp: mounted ? 130 : 100, maxHp: mounted ? 130 : 100,
        speed: mounted ? MOUNTED : FOOT, cool: Math.random() * 0.6, dead: false, fall: 0,
        dmg: mounted ? 16 : 10
    };
    units.push(u);
    return u;
}

function army(side, list, z, dir) {
    const n = list.length;
    list.forEach((kind, i) => {
        const x = (i - (n - 1) / 2) * 2.1;
        spawn(kind, side, x + (Math.random() - 0.5) * 0.4, z + (Math.random() - 0.5) * 0.9);
    });
}

const hero = () => 'ayyubid-horsearcher';
function build() {
    for (const u of units) scene.remove(u.mesh);
    units.length = 0; over = null; banner.className = '';
    army('ayyubid', ['ayyubid-spearman', 'ayyubid-spearman', 'ayyubid-horsearcher', 'ayyubid-spearman',
                     'ayyubid-spearman', 'ayyubid-spearman'], -8, 1);
    army('crusader', ['crusader-mounted', 'crusader-foot', 'crusader-foot', 'crusader-mounted',
                      'crusader-foot'], 8, -1);
    // the hero rides behind Saladin's line, a head taller than the rest
    const k = spawn('crusader-mounted', 'crusader', 0, 10.4);
    k.mesh.scale.setScalar(1.05); k.leader = true; k.hp = k.maxHp = 150; k.dmg = 16;
    const h = spawn(hero(), 'ayyubid', 0, -10.4);
    h.mesh.scale.setScalar(1.05); h.hero = true; h.hp = h.maxHp = 150; h.dmg = 16;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.1, 6),
        new THREE.MeshStandardMaterial({ color: '#5b4630', roughness: 0.9 }));
    pole.position.set(0.42, 2.2, -0.1); pole.castShadow = true;
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55),
        new THREE.MeshStandardMaterial({ color: '#c8a13a', roughness: 0.85, side: THREE.DoubleSide }));
    flag.position.set(0.88, 3.3, -0.1); flag.castShadow = true;
    h.mesh.add(pole, flag);
    hud.innerHTML = counts();
}

const alive = side => units.filter(u => !u.dead && u.side === side).length;
function counts() {
    return `Ayyubid ${alive('ayyubid')}` + `<span class="sep">·</span>` + `${alive('crusader')} Crusader`;
}

// ---------------------------------------------------------------- simulation
const tmp = new THREE.Vector3();
function nearest(u) {
    let best = null, bd = 1e9;
    for (const v of units) {
        if (v.dead || v.side === u.side) continue;
        const d = u.mesh.position.distanceToSquared(v.mesh.position);
        if (d < bd) { bd = d; best = v; }
    }
    return best;
}

function step(dt) {
    if (over) return;
    for (const u of units) {
        if (u.dead) {
            if (u.fall < 1) {
                u.fall = Math.min(1, u.fall + dt * 3.2);
                u.mesh.rotation.x = -Math.PI * 0.5 * u.fall;
                u.mesh.position.y = groundHeight(u.mesh.position.x, u.mesh.position.z) + 0.02 - 0.05 * u.fall;
            }
            continue;
        }
        const t = nearest(u);
        if (!t) continue;
        tmp.copy(t.mesh.position).sub(u.mesh.position);
        const d = tmp.length();
        tmp.y = 0; tmp.normalize();
        if (d > RANGE) {
            const stepLen = u.speed * dt;
            const px = u.mesh.position.x, pz = u.mesh.position.z;
            u.mesh.position.addScaledVector(tmp, Math.min(stepLen, d - RANGE));
            const moved = Math.hypot(u.mesh.position.x - px, u.mesh.position.z - pz);
            u.phase = (u.phase || 0) + (moved / (u.mounted ? 1.55 : 0.98)) * Math.PI * 2;
            const bob = Math.abs(Math.sin(u.phase)) * (u.mounted ? 0.028 : 0.022);
            u.mesh.position.y = groundHeight(u.mesh.position.x, u.mesh.position.z) + 0.02 + bob;
            // the stride is driven by distance travelled, so the feet keep up with the ground
            const legs = u.mesh.userData.legs;
            if (legs) {
                const a = Math.sin(u.phase) * 0.52;
                if (legs.L) legs.L.rotation.x = a;
                if (legs.R) legs.R.rotation.x = -a;
            }
            const hl = u.mesh.userData.hlegs;
            if (hl && hl.length === 4) {
                const off = [0, Math.PI, Math.PI * 0.5, Math.PI * 1.5];
                hl.forEach((lg, i) => { lg.rotation.x = Math.sin(u.phase + off[i]) * 0.34; });
            }
            const want = Math.atan2(tmp.x, tmp.z);
            let diff = ((want - u.mesh.rotation.y + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
            u.mesh.rotation.y += diff * Math.min(1, dt * 6);
        } else {
            u.cool -= dt;
            if (u.cool <= 0) {
                u.cool = 0.75 + Math.random() * 0.35;
                t.hp -= u.dmg * (0.75 + Math.random() * 0.5);
                if (t.hp <= 0 && !t.dead) { t.dead = true; }
            }
        }
    }
    hud.innerHTML = counts();
    const a = alive('ayyubid'), c = alive('crusader');
    if (a === 0 || c === 0) {
        over = c === 0 ? 'win' : 'lose';
        banner.innerHTML = (over === 'win' ? 'Victory' : 'Defeat') + '<small>tap to fight again</small>';
        banner.className = 'on';
    }
}

// ---------------------------------------------------------------- camera: one finger, one hand
const cam = { yaw: 0, pitch: 0.50, dist: innerWidth < innerHeight ? 21 : 23, tx: 0, ty: 1.5, tz: 0 };
let pinch0 = 0, dragId = null, lx = 0, ly = 0;
const canvas = renderer.domElement;

canvas.addEventListener('pointerdown', e => {
    canvas.setPointerCapture(e.pointerId);
    if (dragId === null) { dragId = e.pointerId; lx = e.clientX; ly = e.clientY; }
    else pinch0 = 0;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
});
const pointers = new Map();
canvas.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.size >= 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch0) cam.dist = Math.max(5, Math.min(44, cam.dist * (pinch0 / d)));
        pinch0 = d;
        return;
    }
    if (e.pointerId !== dragId) return;
    const dx = e.clientX - lx, dy = e.clientY - ly;
    lx = e.clientX; ly = e.clientY;
    cam.yaw -= dx * 0.006;
    cam.pitch = Math.max(0.18, Math.min(1.15, cam.pitch + dy * 0.004));
});
function up(e) {
    pointers.delete(e.pointerId);
    if (e.pointerId === dragId) dragId = null;
    if (pointers.size < 2) pinch0 = 0;
}
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);
canvas.addEventListener('wheel', e => {
    e.preventDefault();
    cam.dist = Math.max(5, Math.min(44, cam.dist * (1 + Math.sign(e.deltaY) * 0.08)));
}, { passive: false });
canvas.addEventListener('click', () => { if (over) build(); });

function placeCamera(dt) {
    // keep the fight in frame: aim at the middle of the living
    const live = units.filter(u => !u.dead);
    if (live.length && !cam.freeze) {
        let x = 0, z = 0;
        for (const u of live) { x += u.mesh.position.x; z += u.mesh.position.z; }
        x /= live.length; z /= live.length;
        cam.tx += (x - cam.tx) * Math.min(1, dt * 2);
        cam.tz += (z - cam.tz) * Math.min(1, dt * 2);
    }
    const cy = Math.cos(cam.pitch), sy = Math.sin(cam.pitch);
    camera.position.set(
        cam.tx + Math.sin(cam.yaw) * cy * cam.dist,
        cam.ty + sy * cam.dist,
        cam.tz + Math.cos(cam.yaw) * cy * cam.dist
    );
    camera.lookAt(cam.tx, cam.ty, cam.tz);
}

addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
});

build();
const clock = new THREE.Clock();
let acc = 0;
let paused = false;
function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta());
    acc += dt;
    if (paused) acc = 0;
    else while (acc > 0.033) { step(0.033); acc -= 0.033; }
    placeCamera(dt);
    renderer.render(scene, camera);
}
frame();

window.__battle = {
    ready: true,
    counts: () => ({ ayyubid: alive('ayyubid'), crusader: alive('crusader'), over }),
    step: n => { for (let i = 0; i < n; i++) step(0.033); return window.__battle.counts(); },
    cam: (yaw, pitch, dist) => { cam.yaw = yaw; cam.pitch = pitch; cam.dist = dist; placeCamera(1); },
    rebuild: () => build(),
    pause: v => { paused = v !== false; return paused; },
    face: (i, d = 2.0, turn = 0, pitch = 0.10, hy = 1.60) => {
        const u = units[i]; if (!u) return null;
        const p = u.mesh.position;
        paused = true; cam.freeze = true; cam.tx = p.x; cam.tz = p.z; cam.ty = p.y + hy;
        u.mesh.rotation.y = 0;
        cam.dist = d; cam.yaw = turn; cam.pitch = pitch;
        placeCamera(1);
        return { kind: u.kind, x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), rot: +u.mesh.rotation.y.toFixed(2) };
    }
};
