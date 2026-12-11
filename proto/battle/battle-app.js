// Two armies on one field: Saladin's line against the Crusader line.
// Mobile first: one finger drags the camera round, two fingers pinch the distance.
import * as THREE from './three.module.js?v=b11dec-a';
import { M, buildUnit, groundHeight, bow, blade, setHeadMode, disposeUnit } from './units.js?v=b11dec-a';
import { buildGround, skyDome, sun, SUN_OFFSET, createField } from './field.js?v=b11dec-a';
import { citadelScene } from './citadel.js?v=b11dec-a';
import { createSound } from './sound.js?v=b18-audio2';

const BUILD = 'b11dec-a';
window.__BUILD = BUILD;
// a page and a script from different builds is how a phone ends up calling a function that
// its cached sound module does not have; say it plainly rather than failing on some line
if (window.__PAGE_BUILD && window.__PAGE_BUILD !== BUILD) {
    const h0 = document.getElementById('hud');
    if (h0) h0.textContent = 'error: stale cache, page ' + window.__PAGE_BUILD + ' script ' + BUILD + ', reload with cache cleared';
}
// pace of the fight: a visible control, not a constant. The sim runs on a fixed step, so the
// multiplier only changes how many steps a frame is worth; nothing in the rules changes.
const SPEEDS = [0.5, 1, 2, 3];
let speedMul = 1;
const q = new URLSearchParams(location.search);
const hud = document.getElementById('hud');
const banner = document.getElementById('banner');
const startEl = document.getElementById('start');
const startBtn = document.getElementById('start-btn');
const startArmies = document.getElementById('start-armies');
const startNote = document.getElementById('start-note');
const chargeBtn = document.getElementById('charge');
const cards = document.getElementById('deploy-cards');
const cells = document.getElementById('deploy-cells');
const hitLayer = document.getElementById('hit-labels');
const squads = [];
const slots = [];
const hitLabels = [];
let selectedSquad = -1;
let dragSquad = null;
let hitCursor = 0;
const screenPoint = new THREE.Vector3();

function drawSquad(sq) {
    const at = slots[sq.slot];
    const per = Math.ceil(sq.men.length / Math.ceil(sq.men.length / 4));
    sq.men.forEach((u, i) => {
        const row = Math.floor(i / per), c = i % per;
        const count = Math.min(per, sq.men.length - row * per);
        const x = at.x + (c - (count - 1) / 2) * 1.23;
        const z = at.z + (row - (Math.ceil(sq.men.length / per) - 1) / 2) * 1.14 * at.dir;
        u.mesh.position.set(x, groundHeight(x, z) + 0.02, z);
    });
}

function paintDeployment(hover = -1) {
    cards.querySelectorAll('button').forEach((b, i) => b.setAttribute('aria-pressed', String(i === selectedSquad)));
    slots.forEach((slot, i) => {
        const occupant = squads.find(sq => sq.slot === i);
        slot.btn.textContent = occupant ? occupant.short : '+';
        slot.btn.classList.toggle('empty', !occupant);
        slot.btn.classList.toggle('hover', i === hover);
        slot.btn.setAttribute('aria-label', `${i < 3 ? 'Front' : 'Rear'} square ${i % 3 + 1}: ${occupant?.name ?? 'empty'}`);
    });
}

function moveSquad(i, j) {
    const sq = squads[i], at = slots[j];
    if (!sq || !at || started) return;
    const old = sq.slot, occupant = squads.find(v => v !== sq && v.slot === j);
    if (occupant) { occupant.slot = old; drawSquad(occupant); }
    sq.slot = j; drawSquad(sq);
    selectedSquad = -1;
    paintDeployment();
}

function resetDeployment() {
    selectedSquad = -1;
    dragSquad = null;
    squads.length = slots.length = 0;
    cards.replaceChildren(); cells.replaceChildren();
    const my = units.filter(u => u.side === SET.playerSide);
    const dir = SET.playerSide === 'ayyubid' ? 1 : -1;
    const gap = SET.gap;
    for (let i = 0; i < 6; i++) {
        const btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'deploy-cell'; btn.dataset.slot = i;
        btn.addEventListener('click', () => {
            if (selectedSquad >= 0) moveSquad(selectedSquad, i);
            else {
                selectedSquad = squads.findIndex(sq => sq.slot === i);
                paintDeployment();
            }
        });
        slots.push({ x: (i % 3 - 1) * 4.65 * dir, z: (gap + (i < 3 ? -2.35 : 4.1)) * dir, dir, btn });
        cells.appendChild(btn);
    }
    const groups = [
        ['Spears', 'SP', 0, u => !u.mounted && u.role === 'spear'],
        ['Swords', 'SW', 2, u => !u.mounted && u.role === 'sword'],
        ['Ranged', 'RA', 4, u => !u.mounted && u.role !== 'spear' && u.role !== 'sword'],
        ['Leader', 'LD', 5, u => u.mounted],
    ];
    for (const [name, short, slot, filter] of groups) {
        const men = my.filter(filter);
        if (!men.length) continue;
        const sq = { name, short, slot, men }, i = squads.push(sq) - 1;
        drawSquad(sq);
        const btn = document.createElement('button'), count = document.createElement('b');
        btn.className = 'squad-card'; btn.type = 'button'; btn.textContent = name;
        count.textContent = men.length; btn.appendChild(count); cards.appendChild(btn);
        btn.addEventListener('click', e => { if (!e.detail) { selectedSquad = i; paintDeployment(); } });
        btn.addEventListener('pointerdown', e => {
            if (dragSquad || e.button !== 0) return;
            btn.setPointerCapture(e.pointerId);
            dragSquad = { id: e.pointerId, i, x: e.clientX, y: e.clientY, moved: false };
            selectedSquad = i; paintDeployment();
        });
        const slotUnder = e => {
            const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest('.deploy-cell');
            if (hit) return Number(hit.dataset.slot);
            if (document.getElementById('deploy-tray').contains(document.elementFromPoint(e.clientX, e.clientY))) return -1;
            let j = -1, best = 46;
            slots.forEach((at, k) => {
                if (at.btn.hidden) return;
                const r = at.btn.getBoundingClientRect(), d = Math.hypot(e.clientX - r.x - r.width / 2, e.clientY - r.y - r.height / 2);
                if (d < best) { best = d; j = k; }
            });
            return j;
        };
        let lastHover = -1;
        btn.addEventListener('pointermove', e => {
            if (dragSquad?.id !== e.pointerId) return;
            if (Math.hypot(e.clientX - dragSquad.x, e.clientY - dragSquad.y) > 7) dragSquad.moved = true;
            if (!dragSquad.moved) return;
            const j = slotUnder(e);
            if (j !== lastHover) { lastHover = j; paintDeployment(j); }
        });
        const release = e => {
            if (dragSquad?.id !== e.pointerId) return;
            const j = dragSquad.moved && e.type === 'pointerup' ? slotUnder(e) : -1;
            dragSquad = null; lastHover = -1;
            if (j >= 0) moveSquad(i, j); else paintDeployment();
        };
        btn.addEventListener('pointerup', release);
        btn.addEventListener('pointercancel', release);
        btn.addEventListener('lostpointercapture', release);
    }
    paintDeployment();
}

function drawDeployment() {
    camera.updateMatrixWorld();
    const trayTop = document.getElementById('deploy-tray').offsetTop;
    for (const at of slots) {
        screenPoint.set(at.x, groundHeight(at.x, at.z) + 0.10, at.z).project(camera);
        const x = (screenPoint.x + 1) * innerWidth / 2, y = (1 - screenPoint.y) * innerHeight / 2;
        at.btn.hidden = screenPoint.z > 1;
        at.btn.style.left = `${Math.max(27, Math.min(innerWidth - 27, x))}px`;
        at.btn.style.top = `${Math.max(113, Math.min(trayTop - 26, y))}px`;
    }
}

function resetHitLabels() {
    for (const h of hitLabels) { h.life = 0; h.el.hidden = true; }
    hitCursor = 0;
}
function showHit(u, damage, point) {
    const i = hitCursor++ % 48;
    if (!hitLabels[i]) {
        const el = document.createElement('span'); hitLayer.appendChild(el);
        hitLabels[i] = { el };
    }
    const h = hitLabels[i], p = u.mesh.position;
    h.x = point?.x ?? p.x; h.y = point ? point.y + 0.22 : p.y + (u.mounted ? 2.0 : 1.55); h.z = point?.z ?? p.z;
    h.life = elapsed + 0.58;
    h.el.textContent = Math.max(1, Math.round(damage));
}
function drawHitLabels() {
    for (const h of hitLabels) {
        if (over || h.life <= elapsed) { h.el.hidden = true; continue; }
        const t = (h.life - elapsed) / 0.58;
        screenPoint.set(h.x, h.y + (1 - t) * 0.9, h.z).project(camera);
        h.el.hidden = screenPoint.z > 1 || Math.abs(screenPoint.x) > 1 || Math.abs(screenPoint.y) > 1;
        if (h.el.hidden) continue;
        const x = (screenPoint.x + 1) * innerWidth / 2, y = (1 - screenPoint.y) * innerHeight / 2;
        h.el.style.transform = `translate(${x}px, ${y}px) translateX(-50%)`;
        h.el.style.opacity = Math.min(1, t * 2.6);
    }
}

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
// the sun's shadow camera follows what the camera is looking at, so the shadows stay sharp
// where the fight is instead of being pinned to the middle of the map
const sunTarget = new THREE.Vector3(0, 0, 0);
const field = createField(scene, { renderer, groundHeight });

// contact darkening: a soft dark patch where a body meets the ground. A shadow map alone
// leaves a man looking pasted on, because the darkest part of the contact is under his feet.
const contactTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const rad = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    rad.addColorStop(0, 'rgba(40,30,18,0.85)');
    rad.addColorStop(0.45, 'rgba(45,34,20,0.42)');
    rad.addColorStop(1, 'rgba(50,38,22,0)');
    g.fillStyle = rad; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const contactMat = new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false, opacity: 0.62 });
const contactGeo = new THREE.PlaneGeometry(1, 1);
function contactPatch(w, h, opacity) {
    const m = new THREE.Mesh(contactGeo, opacity === undefined ? contactMat : contactMat.clone());
    if (opacity !== undefined) m.material.opacity = opacity;
    m.rotation.x = -Math.PI / 2;
    m.scale.set(w, h, 1);
    m.renderOrder = 2;
    return m;
}

// the citadel sits behind Saladin's line, so the field has a horizon to fight in front of
if (q.get('citadel') !== '0') {
    const c = citadelScene();
    // close enough to read as architecture, turned so a corner tower and the return of two walls
    // show instead of one flat elevation
    c.position.set(0, groundHeight(0, -36), -36);
    c.rotation.y = 0.26;
    scene.add(c);
    const base = contactPatch(46, 34, 0.34);
    base.position.set(0, groundHeight(0, -36) + 0.02, -36);
    scene.add(base);
}

const camera = new THREE.PerspectiveCamera(46, innerWidth / innerHeight, 0.1, 400);

// ---------------------------------------------------------------- units
const RANGE = 1.5, FOOT = 1.35, MOUNTED = 2.15, ARCH = 13;
// the charge: his one order in a battle. A sprint that lands the first blow hard, and men who
// arrive winded. Pressed into a fresh line it costs him; pressed into a worn one it breaks it
const CHARGE_WINDOW = 2.6, CHARGE_SPEED = 1.9, CHARGE_HIT = 4.0;
const WINDED_TIME = 4, WINDED_TAKE = 1.25, WINDED_DEAL = 0.8;
// an archer carries a fixed quiver. When it is empty he closes with the line, so the fight is not
// decided by one man standing off at bowshot after everyone else is dead
const QUIVER = 6;
// experiment settings, so the arrival variants run on one build instead of three edited builds
// The line he commands fights a little above itself, by the same fraction whichever side it is.
// One rule, not two: taking the Crusader side is a hard fight he can win, and swapping back to the
// Ayyubids does not make him weaker than he was a moment ago.
let LEAD_EDGE = 0.75;
// His verdict on the first phone build: the strength was backwards - the Muslims were the
// stronger army at Hattin, and the game has to feel like it. So the handicap flips chairs:
// commanding Saladin's line his men fight at 95% and the bigger army tells - a well-timed charge
// is decisive, and watching without giving the order still loses half the time. The Crusader
// chair is the hard one, as it was on the field: that line gives up 15% and the win has to be
// earned, the outcome his to change but never given.
// Measured headless, six seeded fights a cell: Ayyubid chair 6/6 with a timed charge, 3/6
// without one; Crusader chair 1/6 with a timed charge. The shipped b11dec-a had it the other
// way around (Ayyubid 3/6, Crusader 5/6), which is the imbalance he reported.
const EDGE_BY_CHAIR = { ayyubid: 0.95, crusader: 0.85 };
const dmgFor = side => SET.dmgMul[side]
    * (side === SET.playerSide ? (EDGE_BY_CHAIR[SET.playerSide] ?? LEAD_EDGE) : 1);
const SET = { speed: 'normal', gap: 8, heroBow: true, leaderBow: false, extra: 1, dmgMul: { ayyubid: 1, crusader: 1 },
    // Hattin: Saladin's army was the larger, mounted and supplied, against a Crusader army on foot,
    // in the open, short of water. The Ayyubid line therefore fields one more spearman than the
    // Crusader line. Measured over 12 default fights: 11 Ayyubid wins, 1 loss. An extra ARCHER
    // instead was tried first and gave 12/12, a shooting gallery, so the historical edge is carried
    // by the size of the line rather than by archery volume.
    comp: { ayyubid: { spear: 16, sword: 9, archer: 3, sling: 2 }, crusader: { spear: 10, sword: 13, archer: 3, sling: 2 } },
    // whose line he commands. The camera, the head count and the verdict all follow this
    playerSide: 'ayyubid' };
const units = [];
const droppedWeapons = [];
let over = null;
// the battle does not begin by itself: the opening beat holds it until he taps, which also gives
// the phone the gesture it needs before it will play any sound at all
let started = false;
let paused = false;
let bannerTimer = null;
let chargeUsed = false;   // one charge a battle: the button is spent the moment he presses it

// arrows in flight, and the counters the combat pass is judged on
const arrows = [];
const stuck = [];   // shafts left in a shield or the ground, cleared after a few seconds
const volleyClock = { ayyubid: 1.6, crusader: 2.4 };
let elapsed = 0;   // battle clock, for the hard limit
const combat = window.__combat = { diedMidSwing: 0, diedSwingMax: 0, shots: 0, volleys: 0, hits: 0, blocks: 0, misses: 0, kills: 0, melee: { ayyubid: 0, crusader: 0 }, dealt: { ayyubid: 0, crusader: 0 }, byKind: {}, shotsByKind: {}, inFlight: () => arrows.length, stuck: () => stuck.length };
// a real arrow: a slim shaft, an iron head, three fletches, and a streak thin enough that it
// stops being the thing the eye picks up when you are close to it
const arrowGeo = new THREE.CylinderGeometry(0.011, 0.011, 0.70, 6);
const arrowMat = new THREE.MeshStandardMaterial({ color: '#4a3620', roughness: 0.8 });
const headGeo = new THREE.ConeGeometry(0.021, 0.10, 6);
const headMat = new THREE.MeshStandardMaterial({ color: '#6d6a63', roughness: 0.45, metalness: 0.35 });
const fletchGeo = new THREE.ConeGeometry(0.040, 0.13, 4);
const fletchMat = new THREE.MeshStandardMaterial({ color: '#2b2118', roughness: 0.95 });
// the streak exists only so an arrow is not invisible at 21 m; it is a hair, not a plank
const trailGeo = new THREE.CylinderGeometry(0.0015, 0.010, 0.85, 4);
const trailMat = new THREE.MeshBasicMaterial({ color: '#2a1f16', transparent: true, opacity: 0.22, depthWrite: false });
const UP = new THREE.Vector3(0, 1, 0);
// a thrown stone: rough-cut, tumbling, no shaft and no fletching to read at distance
const stoneGeo = new THREE.IcosahedronGeometry(0.085, 0);
const stoneMat = new THREE.MeshStandardMaterial({ color: '#8b8478', roughness: 0.96, flatShading: true });

// three fighting types, each with its own numbers. What a soldier can do comes from his type,
// so changing the composition changes the fight rather than the picture.
const TYPES = {
    spear:  { hp: 105, dmg: 11, reach: 1.85, cool: 0.95, ranged: false },
    sword:  { hp: 100, dmg: 15, reach: 1.15, cool: 0.62, ranged: false },
    archer: { hp: 80,  dmg: 16, reach: 1.10, cool: 1.50, ranged: true,
              // once a charge lands the archer draws a short blade: he fights badly, not not at all
              mdmg: 8, mcool: 1.05, mreach: 0.95 }
};
// how far past a man's own reach a blow can still land: the target's body, not the weapon.
// this pad is what decides whether the reach column means anything, so it is one number, named.
let REACH_PAD = 0.9;
// a landed blow rocks a man back a step. The shove is the same for everyone, which is exactly
// why reach pays: the man with the longer weapon pushes his opponent out of the shorter one's
// range while staying inside his own.
let STAGGER = 3.4;
let INTERRUPT = true;
// past this point in the swing a man is committed and his blow lands even if he is hit.
// only the windup is broken, so being hit costs position and tempo, not the whole exchange.
let COMMIT = 0.35;
// and the man who just landed one needs a beat before he can swing again, so the other man
// always gets an answer instead of the first blow deciding the fight.
let RECOVER = 0.45;
// an arrow knocks a man back a step and breaks his stride, so crossing open ground costs him
// time and the archer gets another shot. This is the archer's value made positional.
let ARROW_PUSH = 3.2;
let ARROW_STAGGER = 0.30;
// a landed arrow costs the man his next swing start, so disruption is priced per arrow that
// lands rather than per arrow that happens to arrive inside a windup
let ARROW_DELAY = 0.55;
// men stand shoulder to shoulder, close enough that a spear can reach the man fighting the
// next man along. Without this the second rank has nobody to reach.
let RANK_SPACING = 1.55;
function roleOf(kind) {
    if (kind.includes('archer') || kind.includes('sling')) return 'archer';
    if (kind.includes('spear') || kind.includes('mounted')) return 'spear';
    return 'sword';
}

// the three types as rigs, per side, so a composition is a list of roles and nothing else
const KIND = {
    ayyubid:  { spear: 'ayyubid-spearman', sword: 'ayyubid-swordsman', archer: 'ayyubid-archer', sling: 'ayyubid-slinger' },
    crusader: { spear: 'crusader-spearman', sword: 'crusader-foot', archer: 'crusader-archer', sling: 'crusader-slinger' }
};
function listFor(side) {
    const c = SET.comp[side], out = [];
    for (const role of ['spear', 'sword', 'archer', 'sling']) {
        for (let i = 0; i < (c[role] || 0); i++) out.push(KIND[side][role]);
    }
    return out;
}

let unitSeq = 0;
function spawn(kind, side, x, z, variant) {
    const seq = unitSeq++;
    // nine looks a side now: six would hide the last three and the ranks would repeat
    const vv = variant === undefined ? seq % 9 : variant;
    const stone = kind.includes('sling');
    const mesh = buildUnit(kind, seq, vv);
    const mounted = kind.includes('mounted') || kind.includes('horsearcher');
    mesh.position.set(x, groundHeight(x, z) + 0.02, z);
    // face the enemy: the Ayyubid line stands at negative z looking toward +z, and the reverse
    mesh.rotation.y = side === 'ayyubid' ? 0 : Math.PI;
    scene.add(mesh);
    const cp = contactPatch(mounted ? 1.7 : 1.05, mounted ? 2.2 : 1.05, mounted ? 0.55 : 0.62);
    cp.position.set(x, groundHeight(x, z) + 0.015, z);
    scene.add(cp);
    const role = roleOf(kind), T = TYPES[role];
    const u = {
        mesh, kind, side, mounted, role, hp: T.hp, maxHp: T.hp,
        speed: SET.speed === 'uniform' ? 1.6 : (SET.speed === 'foot' ? FOOT : (mounted ? MOUNTED : FOOT)), cool: Math.random() * 0.6, dead: false, fall: 0,
        dmg: T.dmg * dmgFor(side),
        mdmg: (T.mdmg || T.dmg) * dmgFor(side),
        mcool: T.mcool || T.cool,
        swing: 0, style: mesh.userData.style || 'chop',
        reach: T.reach,
        coolBase: T.cool,
        contact: cp,
        variant: vv, stone,
        lat: (Math.random() - 0.5) * 0.55, pair: null
    };
    // a stone is a slower, heavier throw than an arrow: it hits harder and takes longer to load
    if (stone) { u.dmg = 14 * dmgFor(side); u.coolBase = 2.5; u.quiver = QUIVER * 2; }
    units.push(u);
    return u;
}

// Men of the same kind and the same look are built from identical shapes, so the army holds one
// copy of each shape and every man points at it. The bodies are already merged per material, so
// this is a handful of geometries per look instead of a set per man: sixty men, six looks, six
// copies in GPU memory rather than sixty.
function shareGeometries() {
    const canon = new Map();
    let dropped = 0;
    for (const u of units) {
        u.mesh.traverse(o => {
            if (!o.isMesh || o.isInstancedMesh || !o.geometry) return;
            const g = o.geometry, at = g.attributes.position;
            if (!at) return;
            const arr = at.array;
            let h = 2166136261;
            for (let i = 0; i < arr.length; i++) { h ^= Math.round(arr[i] * 1000); h = Math.imul(h, 16777619); }
            const key = arr.length + ':' + (h >>> 0);
            const hit = canon.get(key);
            if (!hit) { canon.set(key, g); return; }
            if (hit === g) return;
            // a hash can collide, so the fold is confirmed on the first and last vertices before
            // any man is pointed at another man's geometry
            const b = hit.attributes.position.array;
            let same = b.length === arr.length;
            for (let i = 0; same && i < 12; i++) if (b[i] !== arr[i]) same = false;
            for (let i = 0; same && i < 12; i++) if (b[b.length - 1 - i] !== arr[arr.length - 1 - i]) same = false;
            if (!same) return;
            o.geometry = hit;
            g.dispose();
            dropped++;
        });
    }
    return { unique: canon.size, dropped };
}

// a bigger army stands in ranks rather than one long line: a single row of thirty men is wider
// than the field and nobody in the middle of it ever reaches an enemy
const ROW_MAX = 12, ROW_DEPTH = 2.25;
function army(side, list, z, dir) {
    const front = list.filter(k => roleOf(k) !== 'archer');
    const arch = list.filter(k => roleOf(k) === 'archer');
    const rows = Math.max(1, Math.ceil(front.length / ROW_MAX));
    const per = Math.ceil(front.length / rows);
    let i = 0;
    for (let r = 0; r < rows; r++) {
        const n = Math.min(per, front.length - i);
        for (let c = 0; c < n; c++, i++) {
            const x = (c - (n - 1) / 2) * RANK_SPACING + (Math.random() - 0.5) * 0.5;
            const zz = z - dir * (r * ROW_DEPTH) + (Math.random() - 0.5) * 0.5;
            spawn(front[i], side, x, zz);
        }
    }
    // archers stand behind the line, never in it: choosing archers spends more, it does not
    // thin the front
    arch.forEach((kind, j) => {
        const x = (j - (arch.length - 1) / 2) * RANK_SPACING * 1.2 + (Math.random() - 0.5) * 0.5;
        spawn(kind, side, x, z - dir * (rows * ROW_DEPTH + 2.4) + (Math.random() - 0.5) * 0.5);
    });
}

// every weapon is aligned to the man who holds it, from the orientation of the pivot's parent,
// so the point leads whichever rig it hangs from instead of relying on a hand-tuned sign
const _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _dir = new THREE.Vector3();
const _yUp = new THREE.Vector3(0, 1, 0), _eul = new THREE.Euler();
function alignOne(u) {
    const wp = u.mesh.userData.wp;
    if (!wp || !wp.parent) return;
    u.mesh.updateMatrixWorld(true);
    wp.parent.getWorldQuaternion(_pq).invert();
    const ry = u.mesh.rotation.y;
    _dir.set(Math.sin(ry), 0, Math.cos(ry));
    if (u.style !== 'thrust') _dir.y = 0.85;      // a sword is carried raised, a spear levelled
    else _dir.y = u.mounted ? -0.19 : 0.06;
    _dir.applyQuaternion(_pq).normalize();
    _q.setFromUnitVectors(_yUp, _dir);
    wp.quaternion.copy(_q);
}
// a man turns to face his enemy all through the fight; his weapon has to turn with him or the
// shaft ends up pointing where he used to look
function alignWeapons() { for (const u of units) alignOne(u); }

const hero = () => 'ayyubid-horsearcher';
let openSoundBeat = 0, crowdShouted = false;
const OPEN_SOUND = [0.18, 0.80, 2.32, 4.70];
function approachSound() {
    const t = OPEN_SOUND[openSoundBeat];
    if (t === undefined || elapsed < t || snd.drumState()?.locked !== false) return;
    const cue = openSoundBeat++, at = snd.ctx.currentTime + 0.01;
    if (cue === 1 || cue === 3) snd.bird(at, cue === 1 ? 0.027 : 0.022, cue === 1 ? 1 : 0.83);
    else {
        const hs = units.filter(u => u.mounted && !u.dead);
        if (hs.length) {
            const u = hs[cue === 0 ? 0 : hs.length - 1], p = u.mesh.position;
            const g = snd.falloff(Math.hypot(p.x - cam.tx, p.z - cam.tz));
            if (cue === 0) snd.recordedCue('neigh', 0.55 * g);
            if (cue === 2) snd.recordedCue('hooves', 0.43 * g);
            snd.horseShift(at, 0.15 * g);
        }
    }
}
function build() {
    if (bannerTimer) { clearTimeout(bannerTimer); bannerTimer = null; }
    banner.className = '';
    openSoundBeat = 0; crowdShouted = false;
    snd.resetDrums();
    field.reset();
    paused = false;
    started = false;
    // a rebuild hands the old men back to the GPU before building new ones: the merged bodies,
    // the head parts, the shields and each man's contact shadow are his own geometry and texture,
    // and without this every restart keeps them alive
    for (const u of units) {
        scene.remove(u.mesh); disposeUnit(u.mesh);
        if (u.contact) { scene.remove(u.contact); disposeUnit(u.contact); }
    }
    for (const ar of arrows) scene.remove(ar.mesh);
    for (const s of stuck) s.mesh.removeFromParent();
    for (const d of droppedWeapons) scene.remove(d.mesh);
    droppedWeapons.length = 0;
    arrows.length = 0; stuck.length = 0;
    units.length = 0; over = null; elapsed = 0; banner.className = '';
    banner.innerHTML = '';
    // a new battle starts on the framed shot. This is the only thing that re-centres the camera:
    // never a timer, never the render loop, never the end of a drag
    chargeUsed = false;
    if (chargeBtn) chargeBtn.classList.add('hide');
    if (speedBtn) speedBtn.classList.add('hide');
    cam.manual = false; cam.freeze = false;
    cam.yaw = 0; cam.pitch = innerWidth < innerHeight ? 0.50 : 0.56;
    cam.yawS = cam.yaw; cam.pitchS = cam.pitch;
    cam.dist = innerWidth < innerHeight ? 12 : 13;
    // behind his own line: the Ayyubid line stands at +z and the Crusader line at -z, so the
    // camera turns around when he takes the other side
    cam.yaw = SET.playerSide === 'crusader' ? Math.PI : 0;
    cam.yawS = cam.yaw;
    combat.byKind = {}; combat.shotsByKind = {}; combat.melee = { ayyubid: 0, crusader: 0 }; combat.diedMidSwing = 0; combat.diedSwingMax = 0;
    combat.bladeMisses = combat.shieldTouches = 0;
    combat.missesBy = Object.create(null);
    combat.interrupted = 0; combat.interruptedBy = {}; combat.rankStrikes = 0; combat.swingStarts = {}; combat.arrowBroken = 0;
    // the player commands the Ayyubid line: it stands nearest the camera and the Crusaders are the
    // enemy in the distance, so a player victory is a Muslim victory by construction
    army('ayyubid', listFor('ayyubid'), SET.gap, -1);
    army('crusader', listFor('crusader'), -SET.gap, 1);
    // the horse archers hold at bowshot; everyone else closes
    for (const u of units) if (u.role === 'archer') u.bow = true;
    window.__geoShare = shareGeometries();
    alignWeapons();
    if (SET.hero !== false) {
    // the hero rides behind Saladin's line, a head taller than the rest
    const k = spawn('crusader-mounted', 'crusader', 0, -(SET.gap + 2.4));
    k.mesh.scale.setScalar(1.05); k.leader = true; k.hp = k.maxHp = 150; k.dmg = 16;
    const h = spawn(hero(), 'ayyubid', 0, SET.gap + 2.4);
    h.mesh.scale.setScalar(1.05); h.hero = true; h.hp = h.maxHp = 150; h.dmg = 16;
    // who holds at bowshot and who closes: the two leaders are the asymmetry under test
    h.bow = SET.heroBow;
    k.bow = SET.leaderBow;
    if (k.bow) {
        const kb = bow(); kb.position.set(0.2, 1.86, 0.52); kb.rotation.set(0.1, 1.35, 0);
        k.mesh.add(kb);
    }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.1, 6),
        new THREE.MeshStandardMaterial({ color: '#5b4630', roughness: 0.9 }));
    pole.position.set(0.42, 2.2, -0.1); pole.castShadow = true;
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.55),
        new THREE.MeshStandardMaterial({ color: '#c8a13a', roughness: 0.85, side: THREE.DoubleSide }));
    flag.position.set(0.88, 3.3, -0.1); flag.castShadow = true;
    h.mesh.add(pole, flag);
    }
    SET.startCount = { ayyubid: units.filter(u => u.side === 'ayyubid').length,
                       crusader: units.filter(u => u.side === 'crusader').length };
    hud.innerHTML = counts();
    resetHitLabels();
    resetDeployment();
    openBeat();
}

const alive = side => units.filter(u => !u.dead && u.side === side).length;
const SIDE_NAME = { ayyubid: 'Ayyubid', crusader: 'Crusader' };
const other = s => (s === 'ayyubid' ? 'crusader' : 'ayyubid');
// his side always reads first, whichever line he is commanding
function counts() {
    const p = SET.playerSide, e = other(p);
    return `${SIDE_NAME[p]} ${alive(p)}` + `<span class="sep">·</span>` + `${alive(e)} ${SIDE_NAME[e]}`;
}

// ---------------------------------------------------------------- the opening beat and the verdict
function openBeat() {
    const p = SET.playerSide, e = other(p), c = SET.startCount || { ayyubid: 0, crusader: 0 };
    startArmies.innerHTML = `${SIDE_NAME[p]} ${c[p]}` + `<span class="sep">·</span>` + `${c[e]} ${SIDE_NAME[e]}`;
    // the swap is a challenge, never a claim about what happened at Hattin
    startNote.textContent = p === 'crusader'
        ? 'Do what they could not at Hattin. Drag or tap to deploy.'
        : 'Drag a squad to a square, or tap the squad then the square.';
    startEl.classList.remove('off');
}

// the order: everyone still standing on his side sprints, the first blow each lands in the window
// is the impact, and when the window closes they are winded for a few seconds
function releaseCharge() {
    if (!started || over || chargeUsed) return false;
    chargeUsed = true;
    if (chargeBtn) chargeBtn.classList.add('hide');
    const p = SET.playerSide;
    // the impact only belongs to a man already at grips with the enemy. Give the order while the
    // lines are apart and the sprint buys nothing but a winded line
    let engaged = 0;
    for (const u of units) {
        if (u.dead || u.side !== p) continue;
        u.charge = CHARGE_WINDOW;
        const t = nearest(u);
        const at = t ? Math.hypot(u.mesh.position.x - t.mesh.position.x, u.mesh.position.z - t.mesh.position.z) : 99;
        u.impact = at <= u.reach + 0.45;
        if (u.impact) engaged++;
    }
    combat.chargeEngaged = engaged;
    combat.chargeAt = +elapsed.toFixed(1);
    combat.chargeEnemy = alive(other(p));
    try { if (window.__sound && window.__sound.tap) window.__sound.tap(); } catch (err) { }
    return true;
}

function beginBattle() {
    if (started) return;
    started = true;
    snd.resume();
    snd.startDrums(() => +elapsed.toFixed(3));
    snd.recordedCue('talk', 0.25, 0.14);
    startEl.classList.add('off');
    chargeUsed = false;
    if (speedBtn) speedBtn.classList.remove('hide');
    if (chargeBtn) { chargeBtn.innerHTML = 'Charge<span class="pip">1</span>'; chargeBtn.classList.remove('spent'); chargeBtn.classList.remove('hide'); }
    try { if (window.__sound) { window.__sound.tap(); } } catch (err) { }
    acc = 0;
    try { clock.getDelta(); } catch (err) { }
}

function loadRecord() {
    try { return JSON.parse(localStorage.getItem('sh3d.record') || '{}') || {}; } catch (err) { return {}; }
}
function saveRecord(r) { try { localStorage.setItem('sh3d.record', JSON.stringify(r)); } catch (err) { } }

function endBattle() {
    if (over) return;
    snd.cutoffDrums(+elapsed.toFixed(3), 'battle-ended');
    const p = SET.playerSide, e = other(p);
    const pa = alive(p), ea = alive(e);
    let won;
    if (pa > 0 && ea > 0) {
        // still both standing at the limit: the side with more strength left takes the field
        const str = s => units.reduce((n, u) => n + (u.dead || u.side !== s ? 0 : u.hp), 0);
        won = str(p) >= str(e);
    } else won = ea === 0 && pa > 0;
    over = (pa === 0 && ea === 0) ? 'draw' : (won ? 'win' : 'lose');

    const total = (SET.startCount && SET.startCount[p]) || 0;
    const lost = Math.max(0, total - pa);
    const secs = elapsed;
    // three numbers to beat, kept on his phone, per side because the two sides are not the same fight
    const rec = loadRecord();
    const mine = rec[p] || {};
    let beatTime = false, beatLosses = false;
    if (won) {
        if (mine.time === undefined || secs < mine.time) { mine.time = +secs.toFixed(1); beatTime = true; }
        if (mine.losses === undefined || lost < mine.losses) { mine.losses = lost; beatLosses = true; }
        rec[p] = mine; saveRecord(rec);
    }
    const recLine = (mine.time === undefined)
        ? 'No record yet for this side'
        : `Best ${mine.time.toFixed(1)} s` + (mine.losses !== undefined ? ` · fewest losses ${mine.losses}` : '')
          + (beatTime && beatLosses ? ' · new best time and fewest losses'
             : beatTime ? ' · new best time'
             : beatLosses ? ' · fewest losses yet' : '');

    const head = over === 'draw' ? 'Both lines broken'
        : won ? (p === 'crusader' ? 'You changed the outcome' : 'Victory')
              : 'Defeat';
    const sub = over === 'draw' ? 'Hattin, 4 July 1187'
        : won ? (p === 'crusader' ? 'The Crusaders could not do this at Hattin. You did.' : 'Hattin, 4 July 1187')
              : (p === 'crusader' ? 'The field is theirs' : 'Hattin, 4 July 1187');
    banner.innerHTML = `<div>${head}</div><small>${sub}</small>`
        + `<div class="detail">${pa} of your ${Math.max(total, pa)} men still standing · ${secs.toFixed(1)} s of battle · Speed ${speedMul}x</div>`
        + `<div class="record">${recLine}</div>`
        + `<div class="row"><button type="button" data-act="again" class="primary">Again</button>`
        + `<button type="button" data-act="swap">Swap sides</button></div>`
        + `<div class="swapnote">${p === 'ayyubid' ? 'Lead the Crusaders. Do what they could not at Hattin.' : 'Back to the Ayyubid line.'}</div>`;
    if (chargeBtn) chargeBtn.classList.add('hide');
    if (speedBtn) speedBtn.classList.add('hide');
    // the panel waits a beat: the last man of the battle is still going down, and a banner over
    // the top of it hides the one fall everybody is looking at
    if (bannerTimer) clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => { bannerTimer = null; if (over) banner.className = 'on'; }, 900);
}

startBtn.addEventListener('click', () => beginBattle());
banner.addEventListener('click', e => {
    const b = e.target.closest ? e.target.closest('button') : null;
    if (!b) return;
    if (b.dataset && b.dataset.act === 'swap') SET.playerSide = other(SET.playerSide);
    build();
});

// ---------------------------------------------------------------- simulation
const tmp = new THREE.Vector3();
// who this man fights: assigned once, kept while both are alive, and re-paired only when the
// opponent dies. With nobody unengaged within reach of him he holds his ground rather than
// sprinting across the field, which is what turns the end of a battle into a knot.
function targetFor(u) {
    if (u.pair && !u.pair.dead) return u.pair;
    u.pair = null;
    let best = null, bd = 1e9, fallback = null, fd = 1e9;
    for (const v of units) {
        if (v.dead || v.side === u.side) continue;
        const d = (u.px - v.px) ** 2 + (u.pz - v.pz) ** 2;
        if (d < fd) { fd = d; fallback = v; }
        let taken = false;
        for (const o of units) if (o !== u && !o.dead && o.pair === v) { taken = true; break; }
        if (!taken && d < bd) { bd = d; best = v; }
    }
    // pairing has to be mutual, or a man chases an opponent who is chasing someone else and
    // the two of them never close
    if (best) {
        u.pair = best;
        if (!best.pair || best.pair.dead) best.pair = u;
        return best;
    }
    // with only a handful of the enemy left, nobody holds his ground: the line closes on the
    // remnant instead of standing in the middle of the field waiting for it
    const enemyLeft = units.reduce((n, v) => n + (!v.dead && v.side !== u.side ? 1 : 0), 0);
    if (fallback && (fd < 20 || enemyLeft <= 6)) {
        u.pair = fallback;
        if (!fallback.pair || fallback.pair.dead) fallback.pair = u;
        return fallback;
    }
    return null;
}

function nearest(u) {
    let best = null, bd = 1e9;
    for (const v of units) {
        if (v.dead || v.side === u.side) continue;
        const d = u.mesh.position.distanceToSquared(v.mesh.position);
        if (d < bd) { bd = d; best = v; }
    }
    return best;
}

window.__stage = 'sound';
// if audio cannot start on this device, the battle still has to run: a page that hangs on
// "loading" because a sound could not be built is worse than a silent battle
function silentSound() {
    const noop = () => null, p = Promise.resolve(0);
    return { ctx: { currentTime: 0, state: 'closed' }, ready: p,
        resume: () => {}, hoof: noop, boot: noop, bow: noop, thud: noop, play: noop,
        tap: () => {}, resetDrums: noop, startDrums: noop, cutoffDrums: noop, drumState: noop, bird: noop, horseShift: noop, recordedCue: noop,
        setMuted: v => v, isMuted: () => true, falloff: () => 0 };
}
let snd;
try { snd = createSound(); } catch (err) {
    snd = silentSound();
    window.__audioError = String((err && err.message) || err);
    console.warn('audio off:', err);
}
snd.ready.then(list => { window.__sfxList = list; });
window.__sound = snd;
// a visible mute control: shows its state, persists across reloads, and the M key is the
// shortcut for the same action rather than the only way in
const muteBtn = document.getElementById('mute');
function paintMute() {
    const off = snd.isMuted();
    if (!muteBtn) return;
    muteBtn.textContent = off ? 'Sound: off' : 'Sound: on';
    muteBtn.setAttribute('aria-pressed', off ? 'true' : 'false');
    muteBtn.classList.toggle('off', off);
}
function toggleMute() {
    snd.setMuted(!snd.isMuted());
    try { localStorage.setItem('sh3d.muted', snd.isMuted() ? '1' : '0'); } catch (e) {}
    paintMute();
    return snd.isMuted();
}
try { snd.setMuted(localStorage.getItem('sh3d.muted') === '1'); } catch (e) {}
paintMute();
if (muteBtn) muteBtn.addEventListener('click', e => { e.stopPropagation(); snd.resume(); toggleMute(); });
addEventListener('keydown', e => { if (e.key === 'm' || e.key === 'M') toggleMute(); });
window.__mute = toggleMute;
// the pace control: tap to cycle slow, normal, faster, fastest
const speedBtn = document.getElementById('speed');
function paintSpeed() {
    if (!speedBtn) return;
    speedBtn.textContent = 'Speed ' + (speedMul === 1 ? '1x' : speedMul + 'x');
    speedBtn.classList.toggle('fast', speedMul > 1);
    speedBtn.classList.toggle('slow', speedMul < 1);
    speedBtn.setAttribute('aria-label', 'Battle speed ' + speedMul + ' times');
}
function setSpeed(v) {
    speedMul = SPEEDS.includes(v) ? v : 1;
    try { localStorage.setItem('sh3d.speed', String(speedMul)); } catch (e) {}
    paintSpeed();
    return speedMul;
}
function cycleSpeed() {
    const i = SPEEDS.indexOf(speedMul);
    return setSpeed(SPEEDS[(i + 1) % SPEEDS.length]);
}
try { const st = parseFloat(localStorage.getItem('sh3d.speed')); if (SPEEDS.includes(st)) speedMul = st; } catch (e) {}
paintSpeed();
if (speedBtn) speedBtn.addEventListener('click', e => { e.stopPropagation(); snd.resume(); cycleSpeed(); });
if (chargeBtn) chargeBtn.addEventListener('click', e => { e.stopPropagation(); snd.resume(); releaseCharge(); });
addEventListener('keydown', e => { if (e.key === 's' || e.key === 'S') cycleSpeed(); });
window.__speed = cycleSpeed;
addEventListener('pointerdown', () => { snd.resume(); }, { once: true });

// one footfall per half stride on foot, one per quarter stride mounted: the beats come
// from the same phase that swings the legs, so they cannot drift from the feet
function footfall(u) {
    const per = u.mounted ? Math.PI * 0.5 : Math.PI;
    const k = Math.floor((u.phase || 0) / per);
    if (u.beat === undefined) { u.beat = k; return; }
    if (k === u.beat) return;
    u.beat = k;
    const d = Math.hypot(u.mesh.position.x - cam.tx, u.mesh.position.z - cam.tz);
    if (d > 26) return;
    const g = snd.falloff(d) * (u.mounted ? 0.42 : 0.26);
    const now = snd.ctx.currentTime + 0.005;
    if (u.mounted) snd.hoof(now, g, 0.35 + Math.random() * 0.5);
    else snd.boot(now, g);
    field.dust.foot(u.mesh.position.x, u.mesh.position.z, u.mounted);
}

// a bowman with a man on him: the bow goes down and a short blade comes out. A ranged man with
// an empty quiver goes in with the rest of the line instead of standing off with nothing to shoot
function drawBlade(u) {
    if (u.bladeOut || !u.bow) return;
    // a man on a horse keeps the bow: a rider's arm cannot reach a man on foot from the saddle,
    // and a horse archer's answer at the stirrup is another shaft, not a swing at the air
    if (u.mounted) return;
    const ud = u.mesh.userData;
    if (ud.bow) ud.bow.visible = false;
    if (ud.stone) ud.stone.visible = false;
    if (!blade(u.mesh)) return;
    u.bladeOut = true;
    u.bow = false;
    u.style = 'chop';
    u.reach = 1.05;
    u.cool = Math.max(u.cool || 0, 0.22);
    // his arm comes down out of the bow carry: left up at the height he drew at, the blade would
    // swing over the top of a man on foot instead of into him
    const arm = u.mesh.userData.arm;
    if (arm) { u.mesh.userData.armRest = -0.95; arm.rotation.x = -0.95; }
    combat.blades = (combat.blades || 0) + 1;
}

// one arrow from u at t: the string releases now, the arrow lands a beat later
function shoot(u, t) {
    u.shots = (u.shots || 0) + 1;
    combat.shots++;
    combat.shotsByKind[u.kind] = (combat.shotsByKind[u.kind] || 0) + 1;
    const d = Math.hypot(u.mesh.position.x - cam.tx, u.mesh.position.z - cam.tz);
    const g = snd.falloff(d);
    const t0 = snd.ctx.currentTime + 0.01;
    const releasePitch = 0.94 + Math.random() * 0.12, flightPitch = 0.95 + Math.random() * 0.12;
    if (!u.stone) {
        snd.bow(t0, 0.60 * g, releasePitch);
        snd.play('arrow', 0.34 * g, flightPitch, t0 + 0.065);
    } else {
        // Keep the simulation random stream aligned with p's sample selection.
        Math.random(); Math.random();
    }
    if (u.stone) snd.thud(t0, 0.16 * g, 0.72 + Math.random() * 0.1);
    const stone = !!u.stone;
    const from = new THREE.Vector3(u.mesh.position.x, u.mesh.position.y + (u.mounted ? 2.05 : (stone ? 1.75 : 1.6)), u.mesh.position.z);
    const target = t.mesh.position;
    const distance = Math.hypot(target.x - from.x, target.z - from.z);
    const dur = Math.max(stone ? 0.40 : 0.28, distance / (stone ? 17 : 26));
    const tx = target.x + (t.vx || 0) * dur * 0.78;
    const tz = target.z + (t.vz || 0) * dur * 0.78;
    const wobble = stone ? 0.30 : 0.20;
    const to = new THREE.Vector3(tx + (Math.random() - 0.5) * wobble,
        groundHeight(tx, tz) + (t.mounted ? 1.73 : 1.18), tz + (Math.random() - 0.5) * wobble);
    const tipLast = from.clone();
    let mesh;
    if (stone) {
        mesh = new THREE.Mesh(stoneGeo, stoneMat);
        mesh.position.copy(from);
        mesh.castShadow = true;
        scene.add(mesh);
        arrows.push({ mesh, from, to, tipLast, t: 0, dur, peak: 0.68 + distance * 0.045,
                      dmg: u.dmg, target: t, stone: true });
        return;
    }
    mesh = new THREE.Mesh(arrowGeo, arrowMat);
    const hd = new THREE.Mesh(headGeo, headMat);
    hd.position.y = 0.38; mesh.add(hd);
    const fl = new THREE.Mesh(fletchGeo, fletchMat);
    fl.position.y = -0.30; mesh.add(fl);
    const fl2 = new THREE.Mesh(fletchGeo, fletchMat);
    fl2.position.y = -0.30; fl2.rotation.z = Math.PI / 2; fl2.scale.setScalar(0.8); mesh.add(fl2);
    const tr = new THREE.Mesh(trailGeo, trailMat);
    tr.position.y = -0.72; mesh.add(tr);
    mesh.position.copy(from);
    const dir = new THREE.Vector3().subVectors(to, from).normalize();
    mesh.quaternion.setFromUnitVectors(UP, dir);
    mesh.castShadow = true;
    scene.add(mesh);
    arrows.push({ mesh, from, to, tipLast, t: 0, dur, peak: 0.35 + distance * 0.035,
                  dmg: u.dmg, target: t });
}

// ---- how a blow is shaped ---------------------------------------------------------
// A swing that leaves rest and comes back on the same sine reads as a wave: the blade is never
// further back than it is forward, the body never turns, and two men at the meeting point look
// like figures sliding into each other. A blow has three beats. He loads it back and up, he
// drives it down through the other man, and his weight carries him past it before he recovers.
// The body turns with the arm and the step comes with the turn, so the blow has something
// behind it instead of an arm waving on a stationary trunk.
const SWING_WIND = 0.34;    // phase where the weapon is furthest back
const SWING_HIT = 0.62;     // phase where the blade is on the man
const CONTACT_START = 0.43, CONTACT_END = 0.74;
const FLINCH_TIME = 0.30;   // how long a struck man rocks back from it

function swingCurve(p) {
    // w: how far into the wind-up, s: how far into the strike and its follow-through
    if (p < SWING_WIND) { const k = p / SWING_WIND; return { w: 1 - (1 - k) * (1 - k), s: 0 }; }
    if (p < SWING_HIT) { const k = (p - SWING_WIND) / (SWING_HIT - SWING_WIND); return { w: 1 - k, s: k * k }; }
    // the blade stops on him for a beat before he recovers it: that hold is what the eye reads as
    // the blow having weight behind it, and it is the difference between a hit and a pass
    const k = (p - SWING_HIT) / (1 - SWING_HIT);
    if (k < 0.14) return { w: 0, s: 1 };
    const q = (k - 0.14) / 0.86;
    return { w: 0, s: 1 - q * q };
}

// one pose for the arm, the weapon and the body from one phase, so the blade, the shoulders and
// the step cannot drift apart
function swingPose(u, p) {
    const arm = u.mesh.userData.arm, wp = u.mesh.userData.wp, rest = u.mesh.userData.armRest || 0;
    const thrust = u.style === 'thrust';
    const { w, s } = swingCurve(p);
    if (arm) {
        if (thrust) {
            // the arm barely moves: the point goes where the shaft runs, and the shaft is aimed
            // at the man. Drawing the arm back and dipping it in only steadies the butt of it
            arm.rotation.x = rest + 0.10 * w - 0.06 * s;
            arm.rotation.z = 0.05 * w - 0.04 * s;
        } else {
            // the arm lifts and pulls back over the shoulder, then drives down through the man's
            // guard. On this rig a negative x is the arm going up: the old swing only ever raised
            // the blade, which is why it read as waving it about rather than striking
            arm.rotation.x = rest - 0.62 * w + 0.20 * s;
            arm.rotation.z = -0.20 * w + 0.24 * s;
        }
    }
    if (wp && u.mesh.userData.wpRestPos) {
        wp.position.copy(u.mesh.userData.wpRestPos);
        // a spear runs forward through the fist; a sword's grip only rides a little
        const run = thrust ? (-(u.mounted ? 0.45 : 0.64) * w + (u.pending?.thrustRun ?? 0.56) * s) : (-0.12 * w + 0.20 * s);
        if (run) wp.translateY(run);
    } else if (wp) {
        // a mounted lancer has no arm group: the lance itself is what moves
        if (u.mesh.userData.wpRestRotX === undefined) u.mesh.userData.wpRestRotX = wp.rotation.x;
        wp.rotation.x = u.mesh.userData.wpRestRotX + (thrust ? 0 : (0.30 * w - 0.95 * s));
    }
    return {
        yaw: thrust ? (0.16 * w - 0.24 * s) : (0.20 * w - 0.34 * s),
        lean: thrust ? (0.07 * s) : (0.11 * s - 0.03 * w),
        lunge: thrust ? (0.10 * s) : (0.08 * s)
    };
}

// the body inside the unit: turning it and putting weight on the front foot moves the man
// without moving the root he stands on, so distance and reach stay exactly where they were
function bodyPose(u, yaw, lean, lunge) {
    const b = u.mesh.userData.body;
    if (!b) return;
    if (u.mesh.userData.bodyRestZ === undefined) u.mesh.userData.bodyRestZ = b.position.z;
    b.rotation.y = yaw;
    b.rotation.x = lean;
    b.position.z = u.mesh.userData.bodyRestZ + lunge;
}

// dust and a bright tick where the steel lands. Without it the blow itself is invisible: what
// the eye reads as contact is something thrown off the point of impact.
const dustTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    const rad = g.createRadialGradient(32, 32, 1, 32, 32, 31);
    rad.addColorStop(0, 'rgba(255,248,226,0.95)');
    rad.addColorStop(0.42, 'rgba(214,199,168,0.48)');
    rad.addColorStop(1, 'rgba(196,180,148,0)');
    g.fillStyle = rad; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
})();
const PUFFS = [];
for (let i = 0; i < 28; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTex, transparent: true, depthWrite: false, opacity: 0 }));
    sp.visible = false; sp.renderOrder = 3; scene.add(sp);
    PUFFS.push({ sp, t: 0, life: 0, vx: 0, vy: 0, vz: 0, size: 0.3, peak: 0.5 });
}
let puffCursor = 0;
function puff(x, y, z, n, size, life, peak, bright) {
    for (let i = 0; i < n; i++) {
        const p = PUFFS[puffCursor++ % PUFFS.length];
        p.sp.visible = true;
        p.sp.position.set(x + (Math.random() - 0.5) * 0.16, y + (Math.random() - 0.5) * 0.16, z + (Math.random() - 0.5) * 0.16);
        p.vx = (Math.random() - 0.5) * 0.8; p.vy = 0.3 + Math.random() * 0.5; p.vz = (Math.random() - 0.5) * 0.8;
        p.t = 0; p.life = life * (0.75 + Math.random() * 0.5);
        p.size = size * (0.8 + Math.random() * 0.5); p.peak = peak;
        p.sp.material.color.set(bright ? '#fff6dc' : '#cbbd9c');
        p.sp.scale.setScalar(p.size * 0.5);
        p.sp.material.opacity = 0;
    }
}
function stepPuffs(dt) {
    for (const p of PUFFS) {
        if (!p.sp.visible) continue;
        p.t += dt;
        if (p.t >= p.life) { p.sp.visible = false; p.sp.material.opacity = 0; continue; }
        const k = p.t / p.life;
        p.sp.position.x += p.vx * dt; p.sp.position.y += p.vy * dt; p.sp.position.z += p.vz * dt;
        p.vy -= 0.9 * dt;
        p.sp.scale.setScalar(p.size * (0.5 + 1.5 * k));
        p.sp.material.opacity = p.peak * (k < 0.18 ? k / 0.18 : 1 - (k - 0.18) / 0.82);
    }
}

// a man who goes down mid-swing must not leave his weapon hanging in the air: the arm and the
// weapon go back to their carried pose, so the blade falls with the body instead of outliving it
function resetSwing(u) {
    u.swing = 0;
    const arm = u.mesh.userData.arm, wp = u.mesh.userData.wp;
    if (arm) { arm.rotation.x = u.mesh.userData.armRest || 0; arm.rotation.z = 0; }
    // the grip goes back into the fist; the shaft is re-aimed the next time he turns
    if (wp && u.mesh.userData.wpRestPos) wp.position.copy(u.mesh.userData.wpRestPos);
    else if (wp && u.mesh.userData.wpRestRotX !== undefined) wp.rotation.x = u.mesh.userData.wpRestRotX;
    bodyPose(u, 0, 0, 0);
    u.flinch = 0;
    u.flinchBack = undefined;
}
function stillWeapon(u, dx = 0, dz = 0) {
    u.swing = 0; u.pending = null;
    beginFall(u, dx, dz);
}

const _up = new THREE.Vector3(1, 0, 0);
function dropWeapon(u) {
    const wp = u.mesh.userData.wp;
    if (!wp || wp.userData.droppedWeapon) return;
    scene.attach(wp);
    wp.userData.droppedWeapon = true;
    const from = wp.position.clone(), q = wp.quaternion.clone();
    const dx = from.x + u.fallDX * 0.36, dz = from.z + u.fallDZ * 0.36;
    const to = new THREE.Vector3(dx, groundHeight(dx, dz) + 0.07, dz);
    const qEnd = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0), u.mesh.rotation.y + u.dieRoll);
    qEnd.multiply(new THREE.Quaternion().setFromAxisAngle(_up, Math.PI / 2));
    droppedWeapons.push({ mesh: wp, ttl: 12, t: 0, dur: Math.max(0.21, Math.min(0.55, Math.sqrt(Math.max(0, from.y - to.y) / 5.2))), from, to, q, qEnd });
    u.mesh.userData.wp = null;
}
function updateDropped(dt) {
    for (let i = droppedWeapons.length - 1; i >= 0; i--) {
        const d = droppedWeapons[i]; d.ttl -= dt;
        if (d.ttl <= 0) { scene.remove(d.mesh); droppedWeapons.splice(i, 1); continue; }
        if (d.t >= 1) continue;
        d.t = Math.min(1, d.t + dt / d.dur);
        d.mesh.position.lerpVectors(d.from, d.to, d.t);
        d.mesh.position.y = THREE.MathUtils.lerp(d.from.y, d.to.y, d.t * d.t);
        d.mesh.quaternion.slerpQuaternions(d.q, d.qEnd, d.t);
    }
}

// A frame resolves from one snapshot. Every man who reaches contact this frame is collected
// first, then all of it is applied together: damage to everyone, then deaths, then shoves and
// broken windups. Nothing here depends on the order the men are stepped in, and two lethal
// blows in the same frame kill both men instead of letting whichever was processed first win.
let strikeBatch = [];
// Measure contact against the drawn rigs after everyone's pose is ready. Sword edges
// use a short swept segment; a spear only checks the head, not the full shaft.
const hitRay = new THREE.Ray(), rayDir = new THREE.Vector3(), localA = new THREE.Vector3(), localB = new THREE.Vector3();
const hitPoint = new THREE.Vector3(), toLocal = new THREE.Matrix4();
const torsoBox = new THREE.Box3(new THREE.Vector3(-0.25, 0.69, -0.17), new THREE.Vector3(0.25, 1.76, 0.19));
const shieldBox = new THREE.Box3(new THREE.Vector3(-0.22, -0.25, -0.075), new THREE.Vector3(0.22, 0.28, 0.09));
const lerpA = new THREE.Vector3(), lerpB = new THREE.Vector3();
const riderBox = new THREE.Box3(new THREE.Vector3(-0.34, 1.13, -0.32), new THREE.Vector3(0.34, 2.15, 0.29));
const mountBox = new THREE.Box3(new THREE.Vector3(-0.34, 0.69, -0.69), new THREE.Vector3(0.34, 1.48, 0.76));
const projectilePoint = new THREE.Vector3(), projectileDir = new THREE.Vector3();
const stoneRoll = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0), 2.5);
function hitSurface(a, b, obj, box) {
    toLocal.copy(obj.matrixWorld).invert();
    localA.copy(a).applyMatrix4(toLocal); localB.copy(b).applyMatrix4(toLocal);
    rayDir.subVectors(localB, localA);
    const len = rayDir.length();
    if (box.containsPoint(localA)) return hitPoint.copy(a);
    if (len < 0.0001) return null;
    hitRay.set(localA, rayDir.multiplyScalar(1 / len));
    if (!hitRay.intersectBox(box, hitPoint) || hitPoint.distanceTo(localA) > len) return null;
    return hitPoint.applyMatrix4(obj.matrixWorld);
}
function collectStrike(u) {
    const p = u.pending, wp = u.mesh.userData.wp;
    if (!p || p.done || !wp || u.swing < (u.style === 'thrust' ? 0.345 : CONTACT_START) || u.swing > CONTACT_END) return;
    const tg = p.t;
    if (!tg || tg.dead || !tg.mesh.visible) { p.done = true; return; }
    const ud = u.mesh.userData, vd = tg.mesh.userData;
    wp.updateWorldMatrix(true, false);
    const tip = p.tip || (p.tip = new THREE.Vector3()), heel = p.heel || (p.heel = new THREE.Vector3());
    tip.set(ud.edgeOffset || 0, ud.tip, 0).applyMatrix4(wp.matrixWorld);
    heel.set(0, u.style === 'thrust' ? ud.tip - 0.20 : ud.tip * 0.18, 0).applyMatrix4(wp.matrixWorld);
    const body = vd.body || tg.mesh, shield = vd.shield;
    body.updateWorldMatrix(true, false);
    if (shield) shield.updateWorldMatrix(true, false);
    let pt = null, kind = 'body';
    for (let i = p.lastTip ? 1 : 4; i <= 4 && !pt; i++) {
        const k = i / 4;
        lerpA.copy(p.lastHeel || heel).lerp(heel, k);
        lerpB.copy(p.lastTip || tip).lerp(tip, k);
        if (shield) {
            pt = hitSurface(lerpB, lerpA, shield, shieldBox);
            if (pt) { kind = 'shield'; break; }
        }
        pt = hitSurface(lerpB, lerpA, body, tg.mounted && body === tg.mesh ? mountBox : torsoBox);
    }
    if (!pt) {
        (p.lastTip ||= new THREE.Vector3()).copy(tip);
        (p.lastHeel ||= new THREE.Vector3()).copy(heel);
        return;
    }
    p.done = true;
    const dx = tg.mesh.position.x - u.mesh.position.x, dz = tg.mesh.position.z - u.mesh.position.z;
    const inv = 1 / (Math.hypot(dx, dz) || 1);
    strikeBatch.push({ u, tg, dmg: p.dmg, kind, point: pt.clone(), dx: dx * inv, dz: dz * inv });
}

function applyStrikes() {
    if (!strikeBatch.length) return;
    const batch = strikeBatch;
    strikeBatch = [];
    snd.cutoffDrums(+elapsed.toFixed(3));
    if (!crowdShouted) { crowdShouted = true; snd.recordedCue('shout', 0.49, 0.19); }
    // what each man was doing when the blows landed, read before anything changes
    const pre = new Map();
    for (const s of batch) if (!pre.has(s.tg)) pre.set(s.tg, s.tg.swing);
    // all of the damage first
    for (const s of batch) {
        if (s.u.impact && s.u.charge > 0) { s.dmg *= CHARGE_HIT; s.u.impact = false; }
        if (s.tg.winded > 0) s.dmg *= WINDED_TAKE;
        if (s.kind === 'shield') combat.shieldTouches = (combat.shieldTouches || 0) + 1;
        s.tg.hp -= s.dmg;
        showHit(s.tg, s.dmg, s.point);
        // he takes it in the body: a rock back away from the blow, a turn off the line of it, and
        // what the steel knocks off the point of impact. This is the recoil, and without it a
        // man whose hit points fell is a man whose hit points fell
        s.tg.flinch = FLINCH_TIME;
        const facing = s.tg.mesh.rotation.y;
        s.tg.flinchSide = Math.sign(s.dx * Math.cos(facing) - s.dz * Math.sin(facing)) || 1;
        s.tg.flinchBack = -(s.dx * Math.sin(facing) + s.dz * Math.cos(facing));
        const { x, y, z } = s.point;
        puff(x, y, z, 2, 0.22, 0.33, 0.45, false);
        if (s.kind === 'shield') puff(x, y, z, 1, 0.12, 0.10, 0.75, true);
        combat.damageEvents = (combat.damageEvents || 0) + 1;
        combat.melee[s.u.side]++; combat.dealt[s.u.side] += s.dmg;
        combat.byKind[s.u.kind] = (combat.byKind[s.u.kind] || 0) + 1;
        // the man who landed one needs a beat before he can swing again, so the man he shoved
        // always gets an answer instead of one blow deciding the exchange
        s.u.cool = Math.max(s.u.cool || 0, RECOVER);
        combat.lastStrike = { k: s.u.kind, v: s.tg.kind, fatal: s.tg.hp <= 0 };
        if (combat.log) {
            const a = units[0], c = units[1];
            combat.log.push([+elapsed.toFixed(2), s.u.side, s.tg.side, +s.dmg.toFixed(1),
                             a ? +a.hp.toFixed(0) : null, c ? +c.hp.toFixed(0) : null, !!a.dead, !!c.dead]);
        }
        // heard from where it happened, not from where the man who swung it is standing
        const dd = Math.hypot(x - cam.tx, z - cam.tz);
        if (dd < 26) {
            const gain = snd.falloff(dd);
            const t0 = snd.ctx.currentTime + 0.004;
            // what the blow landed on decides the sound: a shield rings, a body does not. A man
            // on a horse puts his weight through it, and a spear goes in with less of a crack
            // than a sword coming down.
            const heavy = s.u.mounted ? 1 : (s.u.style === 'chop' ? 0.45 : 0);
            const pitch = s.u.style === 'thrust' ? 1.10 : 0.94;
            if (s.kind === 'shield') {
                snd.play('clash', gain * 0.46, 1.03);
                snd.thud(t0 + 0.004, gain * 0.18, 0.74);
            } else {
                snd.bite(t0, 0.34 * gain, pitch, heavy);
            }
            field.dust.contact(x, y, z, Math.min(0.82, 0.24 + s.dmg / 34));
        }
        if (dd < 14) field.kick(Math.min(0.05, 0.012 + s.dmg / 900) * (1 - dd / 14));
    }
    // then every death, including two men who killed each other in the same frame
    for (const s of batch) {
        const tg = s.tg;
        if (tg.hp > 0 || tg.dead) continue;
        tg.dead = true; combat.kills++; combat.killsByHit = (combat.killsByHit || 0) + 1;
        if (tg.swing > 0) { combat.diedMidSwing++; combat.diedSwingMax = Math.max(combat.diedSwingMax, +tg.swing.toFixed(2)); }
        stillWeapon(tg, s.dx, s.dz);
    }
    // shoves, summed so two blows in one frame do not depend on which was applied first
    const shove = new Map();
    for (const s of batch) {
        const tg = s.tg;
        if (tg.dead || !STAGGER) continue;
        const acc = shove.get(tg) || { x: 0, z: 0 };
        acc.x += s.dx; acc.z += s.dz;
        shove.set(tg, acc);
    }
    for (const [tg, v] of shove) {
        const l = Math.hypot(v.x, v.z) || 1;
        const magnitude = STAGGER * (tg.mounted ? 0.55 : 0.70);
        tg.push = { x: (v.x / l) * magnitude, z: (v.z / l) * magnitude, step: true };
    }
    // broken windups last: only a man still in his windup loses the swing, and only once
    if (INTERRUPT) {
        const broken = new Set();
        for (const s of batch) {
            const tg = s.tg;
            if (tg.dead || broken.has(tg)) continue;
            const was = pre.get(tg);
            if (was > 0 && was < COMMIT) {
                broken.add(tg);
                const flinch = tg.flinch, back = tg.flinchBack;
                resetSwing(tg); tg.flinch = flinch; tg.flinchBack = back;
                tg.pending = null; tg.cool = Math.max(tg.cool, 0.25);
                combat.interrupted = (combat.interrupted || 0) + 1;
                combat.interruptedBy[s.u.kind] = (combat.interruptedBy[s.u.kind] || 0) + 1;
            }
        }
    }
}

// a man does not go down as a plank. He tips, his weight takes him over, and his limbs follow
// the body to the sand instead of staying where the last stride left them: the leg that was
// swinging forward when he was hit used to end up pointing at the sky, which reads as a doll
const FALL_TIP = 0.55;   // seconds from the hit to the body flat on the sand
const FALL_SET = 0.30;   // seconds of the landing rocking to rest
function beginFall(u, dx = 0, dz = 0) {
    const legs = u.mesh.userData.legs, arm = u.mesh.userData.arm;
    const rot = u.mesh.rotation.y, m = Math.hypot(dx, dz);
    u.fallDX = m > 0.02 ? dx / m : -Math.sin(rot);
    u.fallDZ = m > 0.02 ? dz / m : -Math.cos(rot);
    u.fallSide = u.fallDX * Math.cos(rot) - u.fallDZ * Math.sin(rot);
    u.fallForward = u.fallDX * Math.sin(rot) + u.fallDZ * Math.cos(rot);
    u.fallX = u.mesh.position.x; u.fallZ = u.mesh.position.z;
    u.fallStartPitch = u.mesh.rotation.x;
    u.fallStartRoll = u.mesh.rotation.z;
    u.fallT = 0;
    u.fall = 0;
    u.fallFrom = {
        lx: legs && legs.L ? legs.L.rotation.x : 0,
        rx: legs && legs.R ? legs.R.rotation.x : 0,
        lz: legs && legs.L ? legs.L.rotation.z : 0,
        rz: legs && legs.R ? legs.R.rotation.z : 0,
        ax: arm ? arm.rotation.x : 0,
        az: arm ? arm.rotation.z : 0
    };
    // no two bodies settle the same way: a roll to one side and an arm that falls where it falls
    const sgn = Math.random() < 0.5 ? -1 : 1;
    u.dieRoll = sgn * (0.05 + Math.random() * 0.14);
    u.dieArmZ = sgn * (0.30 + Math.random() * 0.28);
    u.dieSplay = 0.05 + Math.random() * 0.05;
}
function layDead(u, dt) {
    if (u.fall >= 1) return;
    u.fallT = (u.fallT || 0) + dt;
    const t = u.fallT;
    const buckle = 0.15;
    if (t > 0.105 && t - dt <= 0.105) dropWeapon(u);
    if (t >= FALL_TIP && t - dt < FALL_TIP) {
        const p = u.mesh.position, bx = p.x + u.fallDX * 0.61, bz = p.z + u.fallDZ * 0.61;
        field.dust.fall(bx, bz);
        const d = Math.hypot(bx - cam.tx, bz - cam.tz);
        if (d < 24) snd.thud(snd.ctx.currentTime + 0.006, snd.falloff(d) * (u.mounted ? 0.32 : 0.20), 0.66);
    }
    const k = Math.min(1, t / FALL_TIP);
    let ang = (Math.PI * 0.5) * Math.pow(Math.max(0, (k - buckle) / (1 - buckle)), 1.32);   // the tip accelerates: he is falling, not leaning
    let dip = 0;
    if (t > FALL_TIP) {
        const s = Math.min(1, (t - FALL_TIP) / FALL_SET);
        ang = (Math.PI * 0.5) - 0.05 * Math.sin(s * Math.PI) * (1 - 0.4 * s);  // lands, rocks, settles
        dip = -0.018 * Math.sin(s * Math.PI);
    }
    u.fall = Math.min(1, t / (FALL_TIP + FALL_SET));
    const mesh = u.mesh;
    mesh.rotation.order = 'YXZ';
    mesh.rotation.x = u.fallStartPitch * (1 - k) + ang * u.fallForward;
    mesh.rotation.z = u.fallStartRoll * (1 - k) - ang * u.fallSide + u.dieRoll * k * 0.35;
    const sink = 0.16 * Math.sin(Math.PI * Math.min(1, k * 1.45));
    mesh.position.x = u.fallX + u.fallDX * 0.27 * k;
    mesh.position.z = u.fallZ + u.fallDZ * 0.27 * k;
    const legs = u.mesh.userData.legs, arm = u.mesh.userData.arm;
    const f = u.fallFrom || { lx: 0, rx: 0, lz: 0, rz: 0, ax: 0, az: 0 };
    // the legs come down a beat behind the torso, so the body reads as heavy
    const g2 = Math.min(1, Math.max(0, (k - 0.15) / 0.85));
    if (legs && legs.L) {
        legs.L.rotation.x = f.lx * (1 - g2);
        legs.L.rotation.z = f.lz * (1 - g2) - u.dieSplay * g2;
    }
    if (legs && legs.R) {
        legs.R.rotation.x = f.rx * (1 - g2);
        legs.R.rotation.z = f.rz * (1 - g2) + u.dieSplay * g2;
    }
    if (arm) {
        arm.rotation.x = f.ax * (1 - g2) + 0.05 * g2;
        arm.rotation.z = f.az * (1 - g2) + u.dieArmZ * g2;
    }
    u.mesh.position.y = groundHeight(u.mesh.position.x, u.mesh.position.z) + 0.02 + 0.14 * k - sink + dip;
}

// Positional corrections are symmetric and bounded so a crowd settles instead of exploding.
// Feet absorb the small correction as a step; horses keep a wider envelope than men on foot.
function separateRanks() {
    let tightest = Infinity;
    for (let pass = 0; pass < 3; pass++) {
        for (let i = 0; i < units.length; i++) {
            const a = units[i]; if (a.dead) continue;
            for (let j = i + 1; j < units.length; j++) {
                const b = units[j]; if (b.dead) continue;
                const pa = a.mesh.position, pb = b.mesh.position;
                const min = a.mounted && b.mounted ? 1.60 : a.mounted || b.mounted ? 1.35 : 0.62;
                const dz = pb.z - pa.z, dx = pb.x - pa.x;
                if (Math.abs(dx) >= min || Math.abs(dz) >= min) continue;
                const d = Math.hypot(dx, dz);
                if (d >= min) continue;
                const step = (min - d) * 0.5;
                const x = d > 0.001 ? dx / d * step : step, z = d > 0.001 ? dz / d * step : 0;
                pa.x -= x; pa.z -= z; pb.x += x; pb.z += z;
                pa.y = groundHeight(pa.x, pa.z) + 0.02;
                pb.y = groundHeight(pb.x, pb.z) + 0.02;
                if (pass === 2) tightest = Math.min(tightest, d);
            }
        }
    }
    combat.minPreSeparation = tightest;
}

const REST_TIME = 1.15;          // seconds from the last blow to a resting line
const REST_ARM_DROP = 0.34;      // how far the weapon arm comes down from its carried pose
const REST_WOUND_DROP = 0.72;    // a hurt man lets his weapon hang lower still
const REST_SPEAR_PITCH = 2.30;   // radians the shaft swings off vertical, point down and forward
const REST_SPREAD = 2.6;         // metres each survivor steps out of the knot
const REST_SPREAD_TIME = 1.7;
function winnerSide() {
    if (over === 'win') return SET.playerSide;
    if (over === 'lose') return SET.playerSide === 'ayyubid' ? 'crusader' : 'ayyubid';
    return null;
}
function victoryRest(u, dt) {
    const w = winnerSide();
    const arm = u.mesh.userData.arm, wp = u.mesh.userData.wp;
    const legs = u.mesh.userData.legs;
    if (!u.rest) {
        // the knot he is standing in decides which way he steps out of it
        const mates = units.filter(v => !v.dead && v.side === u.side);
        const cx = mates.reduce((n, v) => n + v.mesh.position.x, 0) / mates.length;
        const cz = mates.reduce((n, v) => n + v.mesh.position.z, 0) / mates.length;
        let dx = u.mesh.position.x - cx, dz = u.mesh.position.z - cz;
        let d = Math.hypot(dx, dz);
        if (d < 0.2) { const a = Math.random() * Math.PI * 2; dx = Math.cos(a); dz = Math.sin(a); d = 1; }
        u.rest = {
            t: 0,
            armFrom: arm ? arm.rotation.x : 0,
            wpFrom: wp ? wp.rotation.x : 0,
            yaw: (Math.random() - 0.5) * 0.5,
            dirX: dx / d, dirZ: dz / d,
            cheer: (w && u.side === w) ? 1.15 + Math.random() * 1.0 : 99,
            wounded: (u.hp || 0) < 34,
            moved: 0
        };
    }
    const r = u.rest;
    r.t += dt;
    const k = Math.min(1, r.t / REST_TIME);
    const e = 1 - Math.pow(1 - k, 2.2);            // the guard drops fast, then settles
    // the line loosens: each man walks his own few steps out of the knot and stops
    if (r.moved < REST_SPREAD && r.t < REST_SPREAD_TIME) {
        const len = (REST_SPREAD / REST_SPREAD_TIME) * dt;
        const nx = u.mesh.position.x + r.dirX * len, nz = u.mesh.position.z + r.dirZ * len;
        let blocked = false;
        for (const v of units) {
            if (v === u || v.dead) continue;
            if (Math.hypot(v.mesh.position.x - nx, v.mesh.position.z - nz) < 0.88) { blocked = true; break; }
        }
        if (!blocked) {
            u.mesh.position.x = nx; u.mesh.position.z = nz;
            u.mesh.position.y = groundHeight(nx, nz) + 0.02;
            r.moved += len;
            if (legs && legs.L) {
                const ph = Math.sin(r.t * 7.4 + r.yaw * 5);
                legs.L.rotation.x = -0.10 - ph * 0.34;
                legs.R.rotation.x = 0.10 + ph * 0.30;
            }
        }
    }
    // the weapon: off vertical, point down and forward, so the row of spears is not a hedge
    const cheering = r.t > r.cheer && r.t < r.cheer + 1.0;
    if (wp) {
        const down = (r.wounded ? REST_SPEAR_PITCH + 0.25 : REST_SPEAR_PITCH) * e;
        let pitch = r.wpFrom + down;
        if (cheering) pitch = r.wpFrom * (1 - e) + (r.wpFrom - down) * e;   // back to upright for the shout
        wp.rotation.x = pitch;
    }
    if (arm) {
        const rest = (u.mesh.userData.armRest || 0) - (r.wounded ? REST_WOUND_DROP : REST_ARM_DROP);
        let a = r.armFrom * (1 - e) + rest * e;
        // one lift, high enough to read against the field, then it comes down
        if (cheering) a -= Math.sin(((r.t - r.cheer) / 1.0) * Math.PI) * 1.45;
        arm.rotation.x = a;
        arm.rotation.z = 0;
    }
    bodyPose(u, r.yaw * e, (r.wounded ? 0.13 : -0.035) * e, 0);
    u.swing = 0;
    u.flinch = 0;
    u.flinchBack = undefined;
}

// A fallen man stops moving, so his parts stop needing to be his own. Once a body has settled it
// is folded into one mesh per material shared with every other corpse on the field: same
// geometry, same material, world transform baked in, so the picture is unchanged, but the
// verdict frame stops paying thirty-odd draws for each of fifty bodies.
const GRAVE = new Map();
let graveDirty = false, graveClock = 0;
function bury(u) {
    u.buried = true;
    u.mesh.updateMatrixWorld(true);
    const move = [];
    u.mesh.traverse(o => {
        if (!o.isMesh || !o.geometry || !o.material || !o.material.isMaterial) return;
        if (o.isInstancedMesh) return;                     // an instanced part carries its own copies
        if (o.userData && o.userData.perUnit) return;      // his shadow patch belongs to him alone
        if (o.material.transparent) return;
        move.push(o);
    });
    for (const c of move) {
        const g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
        g.applyMatrix4(c.matrixWorld);
        if (!g.attributes.normal) g.computeVertexNormals();
        if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        // tile the pile: one mesh per material for the whole field would never be frustum-culled,
        // so corpses behind the camera would still be drawn. A cell keeps the culling honest.
        const key = c.material.uuid + '@' + Math.floor(u.mesh.position.x / 10) + ',' + Math.floor(u.mesh.position.z / 10);
        let p = GRAVE.get(key);
        if (!p) { p = { mat: c.material, geos: [], mesh: null }; GRAVE.set(key, p); }
        p.geos.push(g);
        graveDirty = true;
    }
    for (const c of move) if (c.parent) c.parent.remove(c);
}
function rebuildGrave() {
    for (const p of GRAVE.values()) {
        if (!p.geos.length) continue;
        const geo = mergeGeos(p.geos);
        p.geos = [];
        if (p.mesh) { scene.remove(p.mesh); p.mesh.geometry.dispose(); }
        const mesh = new THREE.Mesh(geo, p.mat);
        mesh.castShadow = true; mesh.receiveShadow = true;
        scene.add(mesh);
        p.mesh = mesh;
    }
    graveDirty = false;
}
function clearGrave() {
    for (const p of GRAVE.values()) { if (p.mesh) { scene.remove(p.mesh); p.mesh.geometry.dispose(); } }
    GRAVE.clear(); graveDirty = false; graveClock = 0;
}

function step(dt) {
    if (!started) return;
    stepPuffs(dt);
    // the fallen keep falling after the battle is decided: a man left standing upright on the
    // victory screen is a defect anyone can see, and it is where a spear seems to hang in the air
    if (over) {
        updateDropped(dt);
        for (const u of units) {
            if (u.dead) { layDead(u, dt); continue; }
            victoryRest(u, dt);
        }
        return;
    }
    const _deadBefore = units.filter(u => u.dead).length;
    const _dmgBefore = combat.damageEvents || 0;
    elapsed += dt;
    approachSound();
    for (const u of units) { u.px = u.mesh.position.x; u.py = u.mesh.position.y; u.pz = u.mesh.position.z; }
    // the charge window, then the winded spell that follows it
    for (const u of units) {
        if (u.charge > 0) { u.charge = Math.max(0, u.charge - dt); if (u.charge === 0) u.winded = WINDED_TIME; }
        else if (u.winded > 0) u.winded = Math.max(0, u.winded - dt);
    }
    // once a side is archers only it advances: an archer standing off alone is a stalemate
    const meleeLeft = { ayyubid: 0, crusader: 0 };
    for (const u of units) if (!u.dead && !u.bow) meleeLeft[u.side]++;
    // an archer is a type, not a volley: he looses on his own clock, so losing archers thins
    // the arrows rather than slowing one shared timer
    for (const u of units) {
        if (u.dead) { u.push = null; continue; }
        if (u.push) {
            u.mesh.position.x += u.push.x * dt;
            u.mesh.position.z += u.push.z * dt;
            const legs = u.mesh.userData.legs;
            if (u.push.step && legs && u.flinch > 0.13) {
                const stride = Math.sin(Math.min(1, (0.30 - u.flinch) / 0.17) * Math.PI) * 0.44;
                legs.L.rotation.x = -0.10 - stride;
                legs.R.rotation.x = 0.10 + stride * 0.42;
            }
            const k = 1 - Math.min(1, dt * 7);
            u.push.x *= k; u.push.z *= k;
            if (Math.hypot(u.push.x, u.push.z) < 0.15) u.push = null;
            u.mesh.position.y = groundHeight(u.mesh.position.x, u.mesh.position.z) + 0.02;
        }
        if (!u.bow) continue;
        const t = nearest(u);
        if (!t) continue;
        const d = u.mesh.position.distanceTo(t.mesh.position);
        if (d <= ARCH) { u.cool -= dt; if (u.cool <= 0) { u.cool = u.coolBase + Math.random() * 0.5; shoot(u, t); combat.volleys++; } }
    }
    for (const u of units) {
        if (u.dead) { layDead(u, dt); continue; }
        const t = targetFor(u);
        if (!t) continue;
        if (u.swing === 0 && t && !t.dead) {
            const to = Math.atan2(t.px - u.px, t.pz - u.pz);
            const delta = Math.atan2(Math.sin(to - u.mesh.rotation.y), Math.cos(to - u.mesh.rotation.y));
            u.mesh.rotation.y += delta * Math.min(1, dt * 10);
        }
        tmp.set(t.px - u.px, t.py - u.py, t.pz - u.pz);
        const d = Math.hypot(tmp.x, tmp.z);
        tmp.y = 0; tmp.normalize();
        // an archer keeps to bowshot while he still has shafts in the quiver and his side has men
        // in the line. An empty quiver sends him in with everyone else
        if (u.bow && (u.shots || 0) >= (u.quiver || QUIVER)) drawBlade(u);
        const hold = (u.bow && meleeLeft[u.side] > 0 && (u.shots || 0) < (u.quiver || QUIVER)) ? ARCH : (u.style === 'thrust' ? u.reach : u.mesh.userData.wp ? Math.min(u.reach, 0.89) : u.reach);
        if (d > hold + 0.05) {
            const closing = d - hold;
            const brake = hold === ARCH ? 1 : Math.max(0.25, Math.min(1, closing / 0.66));
            const stepLen = u.speed * (u.charge > 0 ? CHARGE_SPEED : 1) * (u.winded > 0 ? 0.85 : 1) * brake * dt;
            if (u.flinch > 0.20 && !u.mounted) tmp.multiplyScalar(0.18);
            const px = u.mesh.position.x, pz = u.mesh.position.z;
            u.mesh.position.addScaledVector(tmp, Math.min(stepLen, d - hold));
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
            footfall(u);
            const want = Math.atan2(tmp.x, tmp.z);
            let diff = ((want - u.mesh.rotation.y + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
            u.mesh.rotation.y += diff * Math.min(1, dt * 6);
            // the shaft follows the shoulders: re-aim while he turns, but not mid-swing, where the
            // arm's own rotation is what carries the point forward
            if (Math.abs(diff) > 0.01 && !(u.swing > 0)) alignOne(u);
        } else if (u.bow && d > RANGE) {
            // holding at bowshot: the volley clock decides when this archer looses
        } else if (u.bow && !u.mesh.userData.wp) {
            // no blade in his hand: he does not swing a bow at a man. He keeps loosing at
            // whatever is in front of him, which is what the shot clock above already does
        } else {
            const legs = u.mesh.userData.legs;
            if (legs && !(u.push?.step && u.flinch > 0.13)) {
                if (legs.L) legs.L.rotation.x += (-0.13 - legs.L.rotation.x) * Math.min(1, dt * 15);
                if (legs.R) legs.R.rotation.x += (0.13 - legs.R.rotation.x) * Math.min(1, dt * 15);
            }
            u.cool -= dt;
            if (u.arrowDelay > 0) u.arrowDelay -= dt;
            if (u.cool <= 0 && !(u.arrowDelay > 0)) {
                // an archer with a man on him has the blade out, not the bow
                if (u.bow && d < 1.7) drawBlade(u);
                const inMelee = !!u.bladeOut;
                u.cool = (inMelee ? u.mcool : (u.coolBase || 0.8)) + Math.random() * 0.25;
                // a long weapon hits whatever its point is on. For a spear that can be the man
                // fighting the next man along, which is what a second rank is for
                let victim = t;
                if (u.role === 'spear') {
                    let near = null, nd = 1e9;
                    for (const v of units) {
                        if (v.dead || v.side === u.side) continue;
                        const dd = u.mesh.position.distanceTo(v.mesh.position);
                        if (dd <= u.reach + 0.45 && dd > 0.90 && dd < nd) { nd = dd; near = v; }
                    }
                    if (near) victim = near;
                }
                if (victim !== t) combat.rankStrikes = (combat.rankStrikes || 0) + 1;
                // turn the point onto the man who will take the blow, so what is seen is what lands
                const face = Math.atan2(victim.mesh.position.x - u.mesh.position.x, victim.mesh.position.z - u.mesh.position.z);
                u.mesh.rotation.y = face + (u.style === 'thrust' ? 0.02 : 0.015);
                alignOne(u);
                // the blow lands when the weapon reaches the man, not when the swing starts
                let base = u.bladeOut ? u.mdmg : u.dmg;
                if (u.winded > 0) base *= WINDED_DEAL;
                u.pending = { t: victim, dmg: base * (0.75 + Math.random() * 0.5), done: false };
                if (u.style === 'thrust') {
                    const v = victim.mesh.position, p = u.mesh.position;
                    u.pending.thrustRun = Math.max(-0.68, Math.min(0.64, Math.hypot(v.x-p.x,v.z-p.z) - (u.mounted ? 1.90 : 1.65)));
                }
                u.swing = 0.0001;
                // no two men swing on the same clock: a rank that moves as one machine is the
                // other half of why the line reads as figures rather than men
                u.swingDur = (u.style === 'thrust' ? 0.40 : 0.32) * (0.88 + Math.random() * 0.26);
                const w0 = u.mesh.userData.wp;
                if (w0 && u.mesh.userData.wpRestRotX === undefined) u.mesh.userData.wpRestRotX = w0.rotation.x;
                combat.swingStarts[u.kind] = (combat.swingStarts[u.kind] || 0) + 1;
            }
        }
        // the strike has to be seen: one curve drives the weapon, the arm and the body off the
        // same clock that lands the blow
        let pose = null;
        if (u.swing > 0) {
            const dur = u.swingDur || (u.style === 'thrust' ? 0.40 : 0.32);
            u.swing = Math.min(1, u.swing + dt / dur);
            pose = swingPose(u, u.swing);
            if (u.swing >= 1) {
                if (u.pending && !u.pending.done && u.mesh.userData.wp) {
                    combat.bladeMisses++;
                    combat.missesBy[u.kind] = (combat.missesBy[u.kind] || 0) + 1;
                    // where the miss happened, so a weapon that cannot reach can be told from
                    // one that was stepped away from
                    if (u.mounted) {
                        const v = u.pending.t;
                        (combat.missAt || (combat.missAt = [])).push(+u.mesh.position.distanceTo(v.mesh.position).toFixed(2));
                    }
                }
                pose = null; resetSwing(u);
            }
        }
        // the body turns with the blow and comes down onto the front foot; a man who has just
        // been hit rocks back off it and turns off the line of the next one
        let yaw = 0, lean = 0, lunge = 0;
        if (pose) { yaw += pose.yaw; lean += pose.lean; lunge += pose.lunge; }
        if (u.flinch > 0) {
            u.flinch = Math.max(0, u.flinch - dt);
            const fk = Math.sin((1 - u.flinch / FLINCH_TIME) * Math.PI);
            lean -= 0.25 * fk * (u.flinchBack ?? 1);
            yaw += 0.12 * fk * (u.flinchSide || 1);
        }
        bodyPose(u, yaw, lean, lunge);
    }
    separateRanks();
    for (const u of units) if (!u.dead) {
        u.vx = (u.mesh.position.x - u.px) / dt;
        u.vz = (u.mesh.position.z - u.pz) / dt;
    }
    for (const u of units) if (!u.dead) collectStrike(u);
    applyStrikes();
    for (let i = arrows.length - 1; i >= 0; i--) {
        const ar = arrows[i];
        ar.t += dt / ar.dur;
        const k = ar.t;
        projectilePoint.lerpVectors(ar.from, ar.to, k);
        projectilePoint.y += ar.peak * 4 * k * (1 - k);
        projectileDir.subVectors(ar.to, ar.from);
        projectileDir.y += ar.peak * 4 * (1 - 2 * k);
        projectileDir.normalize();
        const tg = ar.target;
        let outcome = '', hit = null, attachTo = null;
        if (tg && !tg.dead && k > 0.64) {
            const shield = tg.mesh.userData.shield, body = tg.mesh.userData.body || tg.mesh;
            if (shield) {
                shield.updateWorldMatrix(true, false);
                hit = hitSurface(ar.tipLast, projectilePoint, shield, shieldBox);
                if (hit) { outcome = 'block'; attachTo = shield; }
            }
            if (!hit) {
                body.updateWorldMatrix(true, false);
                hit = hitSurface(ar.tipLast, projectilePoint, body, tg.mounted && body === tg.mesh ? riderBox : torsoBox);
                if (hit) { outcome = 'hit'; attachTo = body; }
            }
        }
        const floor = groundHeight(projectilePoint.x, projectilePoint.z) + (ar.stone ? 0.06 : 0.012);
        if (!hit && projectilePoint.y <= floor) {
            const f = THREE.MathUtils.clamp((ar.tipLast.y - floor) / Math.max(0.001, ar.tipLast.y - projectilePoint.y), 0, 1);
            projectilePoint.lerpVectors(ar.tipLast, projectilePoint, f);
            projectilePoint.y = groundHeight(projectilePoint.x, projectilePoint.z) + (ar.stone ? 0.06 : 0.012);
            outcome = 'miss';
        } else if (hit) projectilePoint.copy(hit);
        ar.tipLast.copy(projectilePoint);
        ar.mesh.position.copy(projectilePoint);
        if (ar.stone) { ar.mesh.rotation.x += dt * 11; ar.mesh.rotation.z += dt * 6; }
        else {
            ar.mesh.quaternion.setFromUnitVectors(UP, projectileDir);
            ar.mesh.position.addScaledVector(projectileDir, -0.40);
        }
        if (!outcome && k < 2.1) continue;
        arrows.splice(i, 1);
        if (!outcome) { scene.remove(ar.mesh); continue; }
        if (attachTo && !ar.stone) {
            attachTo.attach(ar.mesh);
            if (ar.mesh.children[3]) ar.mesh.children[3].visible = false;
            stuck.push({ mesh: ar.mesh, ttl: 4.5 });
        } else if (ar.stone && outcome !== 'miss') {
            const start = ar.mesh.position.clone(), end = start.clone().addScaledVector(projectileDir, 0.44);
            end.y = groundHeight(end.x, end.z) + 0.06;
            droppedWeapons.push({ mesh: ar.mesh, ttl: 2.2, t: 0, dur: 0.35, from: start, to: end,
                q: ar.mesh.quaternion.clone(), qEnd: ar.mesh.quaternion.clone().multiply(stoneRoll) });
        } else {
            stuck.push({ mesh: ar.mesh, ttl: ar.stone ? 2.2 : 5 });
            if (ar.mesh.children[3]) ar.mesh.children[3].visible = false;
        }
        if (outcome === 'miss') field.dust.arrow(projectilePoint.x, projectilePoint.z);
        const dd = Math.hypot(ar.mesh.position.x - cam.tx, ar.mesh.position.z - cam.tz);
        const g = snd.falloff(dd);
        if (outcome === 'hit') {
            tg.hp -= ar.dmg;
            showHit(tg, ar.dmg, projectilePoint);
            tg.flinch = FLINCH_TIME * 0.8;
            tg.flinchBack = 1;
            tg.flinchSide = Math.random() < 0.5 ? -1 : 1;
            puff(ar.mesh.position.x, ar.mesh.position.y, ar.mesh.position.z, 1, 0.18, 0.3, 0.4, false);
            combat.damageEvents = (combat.damageEvents || 0) + 1;
            combat.hits++;
            if (tg.hp <= 0) {
                // a man shot down lets go of his spear exactly like a man cut down: every death
                // goes through stillWeapon, or the weapon is left standing where he was
                tg.dead = true; combat.kills++;
                if (tg.swing > 0) { combat.diedMidSwing++; combat.diedSwingMax = Math.max(combat.diedSwingMax, +tg.swing.toFixed(2)); }
                stillWeapon(tg, ar.to.x - ar.from.x, ar.to.z - ar.from.z);
            }
            if (ARROW_DELAY) tg.arrowDelay = Math.max(tg.arrowDelay || 0, ARROW_DELAY);
            if (INTERRUPT && tg.swing > 0 && tg.swing < COMMIT) {
                resetSwing(tg); tg.pending = null; tg.cool = Math.max(tg.cool, 0.25);
                combat.arrowBroken = (combat.arrowBroken || 0) + 1;
            }
            else if (ARROW_PUSH) {
                // an arrow rocks him back and breaks his stride, so a charge across open ground
                // costs him the time of another shot
                const dx = tg.mesh.position.x - ar.from.x, dz = tg.mesh.position.z - ar.from.z;
                const dl = Math.hypot(dx, dz) || 1;
                tg.push = { x: (dx / dl) * ARROW_PUSH, z: (dz / dl) * ARROW_PUSH };
                tg.cool = Math.max(tg.cool || 0, ARROW_STAGGER);
            }
            snd.thud(snd.ctx.currentTime + 0.005, 0.34 * g, 0.9 + Math.random() * 0.2);
        } else if (outcome === 'block') {
            // a shaft on a shield is a hard, bright tick, not a body thud
            combat.blocks++;
            snd.play('clash', 0.20 * g, 1.32 + Math.random() * 0.1);
        } else {
            combat.misses++;
            snd.thud(snd.ctx.currentTime + 0.005, 0.22 * g, 1.12 + Math.random() * 0.15);
        }
    }
    for (let i = stuck.length - 1; i >= 0; i--) {
        stuck[i].ttl -= dt;
        if (stuck[i].ttl <= 0) { stuck[i].mesh.removeFromParent(); stuck.splice(i, 1); }
    }
    updateDropped(dt);
    const _deadAfter = units.filter(u => u.dead).length;
    if (_deadAfter > _deadBefore && (combat.damageEvents || 0) === _dmgBefore) {
        combat.killsNoHit = (combat.killsNoHit || 0) + (_deadAfter - _deadBefore);
    }
    hud.innerHTML = counts();
    const a = alive('ayyubid'), c = alive('crusader');
    if (!over && (a === 0 || c === 0 || elapsed > 240)) endBattle();
}

// ---------------------------------------------------------------- camera: one finger, one hand
// wide by default so the player sees the whole field and the citadel; the same orbit is the
// zoom-in, and the pinch range is untouched so he can still get right in on a face
const cam = { yaw: 0, pitch: innerWidth < innerHeight ? 0.50 : 0.56, dist: innerWidth < innerHeight ? 12 : 13, tx: 0, ty: 1.5, tz: 0 };
// how far the view turns per pixel of finger. A full swipe across a phone turns about a half
// turn, which is the range that feels like the field is in his hand rather than on a lever
const DRAG_YAW = 0.008, DRAG_PITCH = 0.006;
let pinch0 = 0, dragId = null, lx = 0, ly = 0;
const canvas = renderer.domElement;

canvas.addEventListener('pointerdown', e => {
    if (!started) return;
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    if (dragId === null) { dragId = e.pointerId; lx = e.clientX; ly = e.clientY; }
    else pinch0 = 0;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
});
const pointers = new Map();
canvas.addEventListener('pointermove', e => {
    if (!started) return;
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.size >= 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (pinch0) zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, pinch0 / d);
        pinch0 = d;
        return;
    }
    if (e.pointerId !== dragId) return;
    const dx = e.clientX - lx, dy = e.clientY - ly;
    lx = e.clientX; ly = e.clientY;
    // One finger turns the camera, and nothing turns it back. Taking the camera by hand ends the
    // automatic framing for the rest of the battle: before this, every frame pulled the aim back
    // to the middle of the field, which is what made a drag read as "it goes right, then comes
    // back on its own". The finger is the only thing that moves the view now.
    cam.manual = true;
    cam.freeze = false;
    cam.yaw -= dx * DRAG_YAW;
    cam.pitch = Math.max(0.18, Math.min(1.15, cam.pitch + dy * DRAG_PITCH));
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
    if (started) zoomAt(e.clientX, e.clientY, 1 + Math.sign(e.deltaY) * 0.08);
}, { passive: false });
canvas.addEventListener('click', () => { if (over) build(); });

// where a point on the screen meets the ground, so a zoom can close on what the player
// pointed at instead of on the middle of the field
const _ray = new THREE.Raycaster(), _ndc = new THREE.Vector2(), _hit = new THREE.Vector3();
const GROUND_PLANE = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
function groundAt(clientX, clientY) {
    const r = canvas.getBoundingClientRect();
    _ndc.set(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
    _ray.setFromCamera(_ndc, camera);
    return _ray.ray.intersectPlane(GROUND_PLANE, _hit) ? _hit.clone() : null;
}
// zoom about the ground point under the cursor: the point the player is looking at stays put
function zoomAt(clientX, clientY, factor) {
    const p = groundAt(clientX, clientY);
    const before = cam.dist;
    cam.dist = Math.max(5, Math.min(zoomOutLimit(), cam.dist * factor));
    // close in on what the player pointed at; pulling back widens the view around the aim, so
    // the target does not run away from the field as the distance grows
    if (p && before > 0 && factor < 1) {
        const k = cam.dist / before;
        cam.tx = p.x + (cam.tx - p.x) * k;
        cam.tz = p.z + (cam.tz - p.z) * k;
    }
    cam.manual = true;
    cam.freeze = false;
    clampAim();
    return cam.dist;
}

// the citadel's footprint in world space, used by the camera fit
const CIT_VIEW = { x: 0, z: -36, r: 17 };
function fitBox(withCitadel, air) {
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
    for (const u of units) {
        if (u.dead) continue;
        const p = u.mesh.position;
        minX = Math.min(minX, p.x - 0.7); maxX = Math.max(maxX, p.x + 0.7);
        minZ = Math.min(minZ, p.z - 0.7); maxZ = Math.max(maxZ, p.z + 0.7);
    }
    if (!isFinite(minX)) { minX = -6; maxX = 6; minZ = -6; maxZ = 6; }
    if (withCitadel) {
        minX = Math.min(minX, CIT_VIEW.x - CIT_VIEW.r); maxX = Math.max(maxX, CIT_VIEW.x + CIT_VIEW.r);
        minZ = Math.min(minZ, CIT_VIEW.z - CIT_VIEW.r); maxZ = Math.max(maxZ, CIT_VIEW.z + CIT_VIEW.r);
    }
    const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
    const r = Math.max(5, 0.5 * Math.hypot(maxX - minX, maxZ - minZ));
    const vFov = camera.fov * Math.PI / 180;
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
    const d = r / Math.sin(Math.min(vFov, hFov) / 2) * air;
    return { cx, cz, d: Math.min(110, Math.max(6, d)) };
}
// the opening frame: the two lines reading at a glance, without the citadel forcing the
// camera back. The whole battlefield is the far end of the zoom, not the first thing seen.
// Thirty a side makes a line wider than a phone held upright can show at a size where a man
// still reads, so the frame holds the men at the size they had at eight a side and lets the
// outer ranks run past the edge. The whole field is still the far end of the manual pull-back.
const FIT_MEN_MAX = 34;
const fitMen = () => { const b = fitBox(false, 1.30); b.d = Math.min(b.d, FIT_MEN_MAX); return b; };
const fitField = () => fitBox(true, 1.08);
// the far end of the pull-back. The full geometric fit for men plus the whole citadel comes out
// near 96 m, and at that distance the haze washes the field out, so the limit is the distance at
// which the castle's towers sit at the top edge and the lines are still readable
function zoomOutLimit() { return Math.min(60, fitField().d); }
function clampAim() {
    const f = fitField();
    const halfX = 0.5 * Math.hypot(1, 0) * 0; // kept simple below: use the men box
    const b = fitBox(true, 1.08);
    const spanX = Math.max(6, Math.abs(b.cx) + 18), spanZ = Math.max(6, Math.abs(b.cz) + 34);
    cam.tx = Math.max(-spanX, Math.min(spanX, cam.tx));
    cam.tz = Math.max(-spanZ, Math.min(spanZ, cam.tz));
    return f;
}

function placeCamera(dt) {
    if (!started && !cam.freeze) {
        const dir = SET.playerSide === 'ayyubid' ? 1 : -1;
        const d = innerWidth / innerHeight < 0.55 ? 41 : 31;
        camera.position.set(0, d * 0.83, (SET.gap * 0.52 + d * 0.56) * dir);
        camera.lookAt(0, 0, SET.gap * 0.52 * dir);
        return;
    }
    // keep the fight in frame: aim at the middle of the living
    const live = units.filter(u => !u.dead);
    if (live.length && !cam.freeze) {
        // weight the target toward men who are actually engaged, so the frame follows the fight
        // rather than averaging two armies that are still apart
        // frame the fight itself: when men are engaged, follow their centre; only fall back to
        // the middle of everything while the two lines are still apart
        // fit the whole field AND the citadel inside the frame: take the bounds of every living
        // man plus the castle, aim at the middle of that, and set the distance from the radius it
        // subtends at the narrower of the two field-of-view angles. Holding the scrum instead is
        // what lost the line and cropped the castle.
        if (!cam.manual) {
            const f = fitMen();
            cam.tx += (f.cx - cam.tx) * Math.min(1, dt * 4);
            cam.tz += (f.cz - cam.tz) * Math.min(1, dt * 4);
            cam.dist += (f.d - cam.dist) * Math.min(1, dt * 3);
        }
        // pulling back stops at the full battlefield, so nothing falls off the edge
        const lim = zoomOutLimit();
        if (cam.dist > lim) cam.dist += (lim - cam.dist) * Math.min(1, dt * 6);
        if (cam.manual && cam.dist > lim - 0.6) {
            const f = fitField();
            cam.tx += (f.cx - cam.tx) * Math.min(1, dt * 3);
            cam.tz += (f.cz - cam.tz) * Math.min(1, dt * 3);
        }
        cam.zoom = 1;
    }
    // light damping on the angle that is actually drawn: it takes the jitter out of a slow,
    // uneven finger without ever pulling the camera toward a default. It follows the target the
    // drag sets and stops where the drag stops.
    if (cam.yawS === undefined) { cam.yawS = cam.yaw; cam.pitchS = cam.pitch; }
    const ks = Math.min(1, Math.max(0, dt) * 22);
    cam.yawS += (cam.yaw - cam.yawS) * ks;
    cam.pitchS += (cam.pitch - cam.pitchS) * ks;
    const cy = Math.cos(cam.pitchS), sy = Math.sin(cam.pitchS);
    const d = cam.dist * (cam.zoom || 1);
    camera.position.set(
        cam.tx + Math.sin(cam.yawS) * cy * d,
        cam.ty + sy * d,
        cam.tz + Math.cos(cam.yawS) * cy * d
    );
    camera.lookAt(cam.tx, cam.ty, cam.tz);
}

addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
});

build();
window.__stage = 'built';
const clock = new THREE.Clock();
let acc = 0;
function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta());
    if (started) acc += dt * speedMul;
    if (!started || paused) acc = 0;
    else {
        // a cap on steps per frame: a slow device at 3x must not spiral into a frozen page
        let n = 0;
        while (acc > 0.033 && n < 24) { step(0.033); acc -= 0.033; n++; }
        if (n >= 24) acc = 0;
    }
    placeCamera(dt);
    if (started) field.update(dt, camera, cam);
    // the sun follows the point the camera is looking at, and every contact patch is pinned to
    // the ground under its man, including after he has fallen
    sunTarget.set(cam.tx, 0, cam.tz);
    sunLight.target.position.copy(sunTarget);
    sunLight.position.copy(sunTarget).add(SUN_OFFSET);
    for (const u of units) {
        if (!u.contact) continue;
        u.contact.position.set(u.mesh.position.x, groundHeight(u.mesh.position.x, u.mesh.position.z) + 0.015, u.mesh.position.z);
    }
    renderer.render(scene, camera);
    if (!started) drawDeployment();
    drawHitLabels();
    window.__stage = 'frame';
}
frame();

window.__battle = {
    ready: true,
    blades: () => combat.blades || 0,
    missAt: () => combat.missAt || [],
    contactStats: () => ({shield:combat.shieldTouches || 0, misses:combat.bladeMisses || 0,
        strikes:combat.melee.ayyubid + combat.melee.crusader, byKind:combat.byKind, missByKind:combat.missesBy, minPreSolve:combat.minPreSeparation}),
    fieldDust: () => field.dust.live(),
    comp: () => JSON.parse(JSON.stringify(SET.comp)),
    compose: (obj) => {
        if (obj) for (const side of ['ayyubid', 'crusader']) if (obj[side]) Object.assign(SET.comp[side], obj[side]);
        build();
        return JSON.parse(JSON.stringify(SET.comp));
    },
    set: (speed, gap) => { if (speed) SET.speed = speed; if (gap) SET.gap = gap; build(); return { ...SET }; },
    roles: (heroBow, leaderBow) => { SET.heroBow = heroBow; SET.leaderBow = leaderBow; build(); return { ...SET }; },
    dmgMul: (a, c) => { SET.dmgMul = { ayyubid: a, crusader: c }; build(); return { ...SET }; },
    edge: (v) => {
        if (typeof v === 'number') { LEAD_EDGE = v; EDGE_BY_CHAIR.ayyubid = v; EDGE_BY_CHAIR.crusader = v; build(); }
        else if (v) { Object.assign(EDGE_BY_CHAIR, v); build(); }
        return { ...EDGE_BY_CHAIR };
    },
    charge: () => releaseCharge(),
    chargeState: () => ({ used: chargeUsed, at: combat.chargeAt || null, enemyAtPress: combat.chargeEnemy,
        window: CHARGE_WINDOW, engaged: combat.chargeEngaged || 0, charging: units.filter(u => u.charge > 0).length,
        winded: units.filter(u => u.winded > 0).length }),
    extra: n => { SET.extra = n; build(); return { ...SET }; },
    counts: () => ({ ayyubid: alive('ayyubid'), crusader: alive('crusader'), over }),
    side: (v) => { if (v) { SET.playerSide = v; build(); } return SET.playerSide; },
    begin: () => { beginBattle(); return { started, over }; },
    record: () => loadRecord(),
    endState: () => ({ over, started, banner: banner.className, html: banner.innerHTML.slice(0, 400), start: startEl.className, hud: hud.textContent }),
    stats: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles,
        geos: renderer.info.memory.geometries, texs: renderer.info.memory.textures, men: units.length }),
    proj: () => arrows.map(a => ({ stone: !!a.stone, t: +a.t.toFixed(2),
        x: +a.mesh.position.x.toFixed(2), y: +a.mesh.position.y.toFixed(2), z: +a.mesh.position.z.toFixed(2) })),
    roster: () => {
        const by = {};
        for (const u of units) { const k = u.side + '/' + u.kind + '/v' + u.variant; by[k] = (by[k] || 0) + 1; }
        return { n: units.length, by, stones: units.filter(u => u.stone).length };
    },
    step: n => { for (let i = 0; i < n; i++) step(0.033); return window.__battle.counts(); },
    cam: (yaw, pitch, dist) => { cam.yaw = yaw; cam.pitch = pitch; cam.yawS = yaw; cam.pitchS = pitch; cam.dist = dist; placeCamera(1); },
    rebuild: () => build(),
    speed: (v) => (v === undefined ? speedMul : setSpeed(v)),
    pad: (v) => { if (v !== undefined) REACH_PAD = v; return REACH_PAD; },
    stagger: (v) => { if (v !== undefined) STAGGER = v; return STAGGER; },
    arrowPush: (v, w) => { if (v !== undefined) ARROW_PUSH = v; if (w !== undefined) ARROW_STAGGER = w; return [ARROW_PUSH, ARROW_STAGGER]; },
    arrowDelay: (v) => { if (v !== undefined) ARROW_DELAY = v; return ARROW_DELAY; },
    spacing: (v) => { if (v !== undefined) RANK_SPACING = v; return RANK_SPACING; },
    interruptOn: (v) => { if (v !== undefined) INTERRUPT = !!v; return INTERRUPT; },
    commit: (v) => { if (v !== undefined) COMMIT = v; return COMMIT; },
    recover: (v) => { if (v !== undefined) RECOVER = v; return RECOVER; },
    order: (rev) => { if (rev) units.reverse(); return units.map(u => u.side); },
    types: (role, obj) => { if (obj) Object.assign(TYPES[role], obj); return { ...TYPES[role] }; },
    duel: (ak, ck, gap) => {
        SET.hero = false;
        SET.gap = gap || 3;
        SET.comp = { ayyubid: { spear: 0, sword: 0, archer: 0 }, crusader: { spear: 0, sword: 0, archer: 0 } };
        build();
        spawn(ak, 'ayyubid', 0, -SET.gap);
        spawn(ck, 'crusader', 0, SET.gap);
        for (const u of units) if (u.role === 'archer') u.bow = true;
        alignWeapons();
        return units.map(u => u.kind);
    },
    logOn: (v) => { combat.log = v ? [] : null; return combat.log; },
    log: () => (combat.log || []).slice(-30),
    fight: (maxSec) => {
        const n = Math.round((maxSec || 60) / 0.033);
        for (let i = 0; i < n && !over; i++) step(0.033);
        return { sec: +elapsed.toFixed(1), over: !!over,
                 alive: { ayyubid: alive('ayyubid'), crusader: alive('crusader') },
                 melee: { ...combat.melee }, dealt: { ...combat.dealt },
                 hits: combat.melee.ayyubid + combat.melee.crusader,
                 killsNoHit: combat.killsNoHit || 0, damageEvents: combat.damageEvents || 0,
                 interrupted: combat.interrupted || 0, interruptedBy: { ...(combat.interruptedBy || {}) },
                 rankStrikes: combat.rankStrikes || 0, arrowBroken: combat.arrowBroken || 0, swingStarts: { ...(combat.swingStarts || {}) },
                 byKind: { ...combat.byKind } };
    },
    pose: (i, k) => { const u = units[i]; if (!u) return null; u.swing = k; step(0.0001); return u.kind + ' ' + u.style; },
    sunk: () => {
        const v = new THREE.Vector3();
        const out = [];
        for (const u of units) {
            if (!u.dead) continue;
            const gh = groundHeight(u.mesh.position.x, u.mesh.position.z);
            const wp = u.mesh.userData.wp;
            let wy = null;
            if (wp) { wp.getWorldPosition(v); wy = +v.y.toFixed(2); }
            out.push([u.kind.slice(0, 10), +u.mesh.position.y.toFixed(2), +gh.toFixed(2), wy]);
        }
        return out;
    },
    orphans: () => {
        const wps = [];
        scene.traverse(o => { if (o.userData && o.userData.wp) wps.push(o.userData.wp); });
        const v = new THREE.Vector3();
        const far = [];
        let attached = 0;
        for (const w of wps) {
            w.getWorldPosition(v);
            let near = 1e9;
            for (const u of units) {
                const d = Math.hypot(v.x - u.mesh.position.x, v.z - u.mesh.position.z);
                if (d < near) near = d;
            }
            const owned = units.some(u => w.parent === u.mesh || w.parent === u.mesh.userData.arm);
            if (owned) attached++;
            else far.push({ p: [+v.x.toFixed(1), +v.y.toFixed(2), +v.z.toFixed(1)], near: +near.toFixed(2), kind: (w.parent && w.parent.parent && w.parent.parent.userData && w.parent.parent.userData.kind) || '?' });
        }
        return { wpCount: wps.length, units: units.length, attached, orphans: far };
    },
    wpaudit: () => {
        const v = new THREE.Vector3();
        let dropped = 0;
        scene.traverse(o => { if (o.userData && o.userData.droppedWeapon) dropped++; });
        return { dropped, rows: units.map(u => {
            const wp = u.mesh.userData.wp;
            let d = null, wy = null;
            if (wp) { wp.getWorldPosition(v); d = +Math.hypot(v.x - u.mesh.position.x, v.z - u.mesh.position.z).toFixed(2); wy = +v.y.toFixed(2); }
            return { k: u.kind, dead: !!u.dead, wp: !!wp, d, wy };
        }) };
    },
    diagStuck: (v) => { for (const s of stuck) s.mesh.visible = v; return stuck.length; },
    pairFocus: (dist) => {
        let best = -1, bd = 1e9, bt = null;
        for (let i = 0; i < units.length; i++) {
            const u = units[i];
            if (u.dead || !u.mesh.userData.wp) continue;
            const t = nearest(u);
            if (!t || t.dead) continue;
            const d = u.mesh.position.distanceTo(t.mesh.position);
            if (d < 2.2 && d < bd) { bd = d; best = i; bt = t; }
        }
        if (best < 0) return null;
        const u = units[best];
        cam.freeze = true;
        cam.tx = (u.mesh.position.x + bt.mesh.position.x) / 2;
        cam.tz = (u.mesh.position.z + bt.mesh.position.z) / 2;
        cam.ty = 1.3; cam.dist = dist || 7; cam.yaw = 0; cam.pitch = 0.34;
        placeCamera(1);
        return { i: best, mine: u.kind, theirs: bt.kind, d: +bd.toFixed(2) };
    },
    swingAt: (i, k) => {
        const u = units[i];
        if (!u) return null;
        const pose = swingPose(u, k);
        bodyPose(u, pose.yaw, pose.lean, pose.lunge);
        const arm = u.mesh.userData.arm;
        const c = swingCurve(k);
        return u.kind + ' ' + u.style + ' k=' + k + ' w=' + c.w.toFixed(2) + ' s=' + c.s.toFixed(2) +
               ' armx=' + (arm ? arm.rotation.x.toFixed(2) : 'none') + ' yaw=' + pose.yaw.toFixed(2) +
               ' lean=' + pose.lean.toFixed(2) + ' lunge=' + pose.lunge.toFixed(3);
    },
    // where the weapon tip actually is at each phase of a blow, so the arc can be measured
    // rather than argued about: travel, the high point of the wind-up, the low point at contact
    tipArc: (i, phases) => {
        const u = units[i];
        if (!u) return null;
        const wp = u.mesh.userData.wp;
        if (!wp) return null;
        const b = new THREE.Box3(), out = [], v = new THREE.Vector3(), c = new THREE.Vector3();
        // how far the weapon reaches in front of the man, and at what height: that is what has to
        // arrive on the other man at the moment the blow lands
        const fx = Math.sin(u.mesh.rotation.y), fz = Math.cos(u.mesh.rotation.y);
        for (const k of (phases || [0, 0.17, 0.34, 0.48, 0.62, 0.78, 0.95])) {
            window.__battle.swingAt(i, k);
            u.mesh.updateMatrixWorld(true);
            b.setFromObject(wp);
            b.getCenter(v);
            let best = -1e9, bestY = 0;
            for (let ci = 0; ci < 8; ci++) {
                c.set(ci & 1 ? b.max.x : b.min.x, ci & 2 ? b.max.y : b.min.y, ci & 4 ? b.max.z : b.min.z);
                const f = (c.x - u.mesh.position.x) * fx + (c.z - u.mesh.position.z) * fz;
                if (f > best) { best = f; bestY = c.y; }
            }
            out.push({ k, y: +v.y.toFixed(2), miny: +b.min.y.toFixed(2), maxy: +b.max.y.toFixed(2),
                       reach: +best.toFixed(2), tipY: +bestY.toFixed(2) });
        }
        window.__battle.swingAt(i, 0);
        return { kind: u.kind, style: u.style, arc: out };
    },
    flinchAt: (i, k) => {
        const u = units[i];
        if (!u) return null;
        const b = u.mesh.userData.body;
        if (!b) return 'no body group';
        const fk = Math.sin(k * Math.PI);
        bodyPose(u, 0.12 * fk, -0.26 * fk, 0);
        return 'lean=' + b.rotation.x.toFixed(2) + ' yaw=' + b.rotation.y.toFixed(2);
    },
    bodies: () => units.filter(u => u.mesh.userData.body).length,
    noBody: () => units.filter(u => !u.mesh.userData.body).map(u => u.kind),
    // stop the fight on one beat of one blow, side on, so the swing can be looked at: the striker
    // at phase k, and the man he is fighting rocking back by fk
    holdPair: (k, fk, kindRe) => {
        const re = kindRe ? new RegExp(kindRe) : null;
        let u = null, bd = 1e9;
        for (const v of units) {
            if (v.dead || !v.pair || v.pair.dead || v.bow) continue;
            if (re && !re.test(v.kind)) continue;
            const d = v.mesh.position.distanceTo(v.pair.mesh.position);
            // a pair with a gap between them reads: two men already overlapping read as one man
            if (d > 1.1 && d < 2.5 && d < bd) { bd = d; u = v; }
        }
        if (!u) return 'no pair';
        paused = true;
        // aim the weapons as the fight does at the start of a blow, so the blade points where it
        // would really point instead of where it was left pointing
        alignWeapons();
        const pose = swingPose(u, k);
        bodyPose(u, pose.yaw, pose.lean, pose.lunge);
        const tg = u.pair;
        if (fk !== undefined && fk !== null) {
            const s = Math.sin(Math.max(0, Math.min(1, fk)) * Math.PI);
            bodyPose(tg, 0.12 * s, -0.26 * s, 0);
        }
        // the two men only: the rest of the line stands in front of any camera close enough to
        // see a blade, so for this frame it is cleared out and put back by resume()
        for (const v of units) v.mesh.visible = (v === u || v === tg);
        const ax = Math.atan2(tg.mesh.position.x - u.mesh.position.x, tg.mesh.position.z - u.mesh.position.z);
        cam.freeze = true;
        cam.tx = (u.mesh.position.x + tg.mesh.position.x) / 2;
        cam.tz = (u.mesh.position.z + tg.mesh.position.z) / 2;
        cam.ty = 1.35; cam.dist = 4.4; cam.yaw = ax - Math.PI * 0.5; cam.yawS = cam.yaw; cam.pitch = 0.12;
        placeCamera(1);
        return { k, mine: u.kind, style: u.style, theirs: tg.kind, d: +bd.toFixed(2), yaw: +cam.yaw.toFixed(2) };
    },
    resume: () => { paused = false; cam.freeze = false; for (const v of units) v.mesh.visible = true; return true; },
    unitKinds: () => units.map((u, i) => ({ i, k: u.kind, dead: !!u.dead })),
    tipTravel: (i) => {
        const u = units[i];
        if (!u) return null;
        const wp = u.mesh.userData.wp;
        if (!wp) return null;
        const b = new THREE.Box3();
        const pts = {};
        for (const k of [0.05, 0.5, 0.95]) {
            window.__battle.swingAt(i, k);
            u.mesh.updateMatrixWorld(true);
            b.setFromObject(wp);
            pts[k] = [+b.min.x.toFixed(2), +b.min.y.toFixed(2), +b.min.z.toFixed(2), +b.max.x.toFixed(2), +b.max.y.toFixed(2), +b.max.z.toFixed(2)];
        }
        const d = Math.hypot(pts[0.5][3] - pts[0.05][3], pts[0.5][5] - pts[0.05][5]);
        return { kind: u.kind, style: u.style, box: pts, tipMoveXZ: +d.toFixed(3) };
    },
    grip: () => {
        const out = [];
        const a = new THREE.Vector3(), b = new THREE.Vector3(), v = new THREE.Vector3(), d = new THREE.Vector3(), w = new THREE.Vector3();
        for (const u of units) {
            const wp = u.mesh.userData.wp, arm = u.mesh.userData.arm;
            if (!wp) continue;
            u.mesh.updateMatrixWorld(true);
            a.set(0, 0, 0); wp.localToWorld(a);
            b.set(0, 1, 0); wp.localToWorld(b);
            d.copy(b).sub(a).normalize();
            if (arm) { v.set(0.01, -0.44, 0.29); arm.localToWorld(v); } else wp.getWorldPosition(v);
            w.copy(v).sub(a);
            const along = w.dot(d);
            const perp = w.copy(v).sub(a.clone().addScaledVector(d, along)).length();
            const ry = u.mesh.rotation.y;
            out.push({
                k: u.kind, style: u.style, ry: +ry.toFixed(2),
                handOffShaft: +perp.toFixed(3), handAlong: +along.toFixed(2),
                shaftVsFacing: +((Math.sin(ry) * d.x + Math.cos(ry) * d.z) / Math.hypot(d.x, d.z) || 0).toFixed(2)
            });
        }
        return out;
    },
    screenOf: (i) => {
        const u = units[i]; if (!u) return null;
        u.mesh.updateMatrixWorld(true);
        const v = new THREE.Vector3(); u.mesh.getWorldPosition(v); v.y += 1.0;
        v.project(camera);
        return { x: Math.round((v.x * 0.5 + 0.5) * canvas.clientWidth), y: Math.round((-v.y * 0.5 + 0.5) * canvas.clientHeight) };
    },
    camState: () => ({ dist: +cam.dist.toFixed(2), manual: !!cam.manual, tx: +cam.tx.toFixed(2), tz: +cam.tz.toFixed(2), yaw: +cam.yaw.toFixed(3), yawS: +(cam.yawS ?? cam.yaw).toFixed(3), pitch: +cam.pitch.toFixed(3), pitchS: +(cam.pitchS ?? cam.pitch).toFixed(3) }),
    // where the fallen are, so a check can point a camera at a body and its dropped weapon
    deadAt: () => units.filter(u => u.dead).map(u => [u.kind, +u.mesh.position.x.toFixed(2), +u.mesh.position.z.toFixed(2)]),
    spearSize: () => {
        const out = [];
        for (const u of units) {
            const wp = u.mesh.userData.wp;
            if (!wp || u.style !== 'thrust') continue;
            u.mesh.updateMatrixWorld(true);
            const b = new THREE.Box3().setFromObject(wp, true);
            const sz = new THREE.Vector3(); b.getSize(sz);
            out.push({ k: u.kind, overall: +Math.max(sz.x, sz.y, sz.z).toFixed(2) });
        }
        return out.slice(0, 2);
    },
    pointCheck: () => {
        const out = [];
        const v = new THREE.Vector3(), g = new THREE.Vector3();
        for (const u of units) {
            const wp = u.mesh.userData.wp;
            if (!wp) continue;
            u.mesh.updateMatrixWorld(true);
            wp.getWorldPosition(g);
            v.set(0, u.mesh.userData.tip || 0.75, 0);
            wp.localToWorld(v);
            const dx = v.x - g.x, dz = v.z - g.z;
            const m = Math.hypot(dx, dz) || 1;
            const ry = u.mesh.rotation.y;
            const fx = Math.sin(ry), fz = Math.cos(ry);
            out.push({ k: u.kind, style: u.style, dot: +((dx / m) * fx + (dz / m) * fz).toFixed(2) });
        }
        return out;
    },
    focusAt: (x, z, dist, yaw, pitch) => {
        cam.freeze = true; cam.tx = x; cam.tz = z; cam.dist = dist || 5;
        cam.yaw = yaw === undefined ? 1.2 : yaw; cam.pitch = pitch === undefined ? 0.22 : pitch;
        placeCamera(1); return [x, z];
    },
    unitsInfo: () => units.map(u => ({ k: u.kind, role: u.role, reach: u.reach, cool: +u.coolBase.toFixed(2), dmg: +u.dmg.toFixed(0), hp: u.maxHp, ranged: !!u.bow, side: u.side, v: u.variant })),
    solo: (i, keep) => {
        for (let j = 0; j < units.length; j++) units[j].mesh.visible = !!(j === i || (keep !== undefined && j === keep));
        return units[i] ? units[i].kind : null;
    },
    showAll: () => { for (const u of units) u.mesh.visible = true; },
    vis: () => units.map((u, i) => [i, u.kind, u.mesh.visible, !!u.mesh.parent,
        +u.mesh.position.x.toFixed(1), +u.mesh.position.z.toFixed(1)]),
    pick: () => {
        let best = -1, bd = 1e9;
        for (let i = 0; i < units.length; i++) {
            const u = units[i];
            if (u.dead || !u.mesh.userData.wp) continue;
            const t = nearest(u);
            if (!t || t.dead) continue;
            const d = u.mesh.position.distanceTo(t.mesh.position);
            if (d < 2.2 && d < bd) { bd = d; best = i; }
        }
        return best;
    },
    focus: (i, dist) => {
        const u = units[i];
        if (!u) return null;
        cam.freeze = true;
        cam.tx = u.mesh.position.x; cam.tz = u.mesh.position.z;
        cam.dist = dist || 9;
        placeCamera(1);
        return u.kind;
    },
    unfreeze: () => { cam.freeze = false; },
    pairs: () => {
        const live = units.filter(u => !u.dead);
        const paired = live.filter(u => u.pair && !u.pair.dead).length;
        let nn = 0, n = 0;
        for (const u of live) {
            let bd = 1e9;
            for (const v of live) if (v !== u) bd = Math.min(bd, u.mesh.position.distanceTo(v.mesh.position));
            if (bd < 1e8) { nn += bd; n++; }
        }
        const dd = [];
        for (const u of live) if (u.pair && !u.pair.dead) dd.push(u.mesh.position.distanceTo(u.pair.mesh.position));
        const engaged = live.filter(u => u.pair && !u.pair.dead && u.mesh.position.distanceTo(u.pair.mesh.position) <= u.reach + 0.15).length;
        const near = live.filter(u => u.pair && !u.pair.dead && u.mesh.position.distanceTo(u.pair.mesh.position) <= 2.6).length;
        return { live: live.length, paired, engaged, near, meanNeighbour: +(nn / Math.max(1, n)).toFixed(2), meanPairDist: +(dd.reduce((a, b) => a + b, 0) / Math.max(1, dd.length)).toFixed(2) };
    },
    weaponCheck: () => {
        const v = new THREE.Vector3(), c = new THREE.Vector3();
        const out = [];
        for (const u of units) {
            const wp = u.mesh.userData.wp; if (!wp) continue;
            wp.getWorldPosition(v);
            c.set(0, 1.25, 0).applyMatrix4(u.mesh.matrixWorld);
            out.push([u.kind.slice(0, 12), u.dead ? 'dead' : 'live', +v.distanceTo(u.mesh.position).toFixed(2), +v.distanceTo(c).toFixed(2)]);
        }
        return out;
    },
    orphanCheck: () => {
        const v = new THREE.Vector3();
        let far = 0, farDead = 0, farLive = 0, owned = 0;
        for (const u of units) {
            const wp = u.mesh.userData.wp;
            if (!wp) continue;
            owned++;
            wp.getWorldPosition(v);
            if (v.distanceTo(u.mesh.position) > 1.6) { far++; if (u.dead) farDead++; else farLive++; }
        }
        return { men: units.length, weapons: owned, far, farDead, farLive, dead: units.filter(u => u.dead).length };
    },
    deathFrame: (i, k) => {
        const u = units[i]; if (!u) return null;
        paused = true; cam.freeze = true;
        const p = u.mesh.position;
        cam.tx = p.x; cam.tz = p.z; cam.ty = p.y + 1.0; cam.dist = 4.2; cam.yaw = 0.6; cam.pitch = 0.18;
        u.swing = k; u.hp = 0.0001;
        let n = 0;
        while (!u.dead && n < 900) { step(0.033); n++; }
        for (let j = 0; j < 12; j++) step(0.033);
        placeCamera(1);
        return { kind: u.kind, dead: u.dead, fall: +(u.fall || 0).toFixed(2), swing: u.swing };
    },
    pause: v => { paused = v !== false; return paused; },
    kill: (i, dx, dz) => {
        const u = units[i];
        if (!u || u.dead) return null;
        u.hp = 0; u.dead = true;
        stillWeapon(u, dx || 0, dz || 0);
        return { kind: u.kind, x: +u.mesh.position.x.toFixed(2), z: +u.mesh.position.z.toFixed(2) };
    },
    watch: (x, z, dist, yaw, pitch, ty) => {
        paused = true; cam.freeze = true;
        cam.tx = x; cam.tz = z; cam.ty = ty === undefined ? 1.1 : ty;
        cam.dist = dist || 6; cam.yaw = yaw || 0.6; cam.pitch = pitch === undefined ? 0.16 : pitch;
        placeCamera(1);
        return { x, z, dist: cam.dist };
    },
    where: (i) => {
        const u = units[i]; if (!u) return null;
        return { kind: u.kind, dead: !!u.dead, x: +u.mesh.position.x.toFixed(2), z: +u.mesh.position.z.toFixed(2), fall: +(u.fall || 0).toFixed(2) };
    },
    head: m => { setHeadMode(m); build(); return m; },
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
