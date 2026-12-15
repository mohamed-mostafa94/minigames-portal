// صلاح الدين: ابنِ قلعتك. The castle game: a keep, peasants round the fire, workshops whose men
// walk every load from the work to the store, walls of fired brick, and a computer lord across
// the river who builds the same way and comes for you.
import * as THREE from '../three.module.js?v=b11dec-a';
import { mergeGeometries } from '../lib/BufferGeometryUtils.js';
import * as W from './world.js?v=b90';
import { createCrowd, createHerds } from './crowd.js?v=b90';
import { makeBuilding, materials, setStock } from './models.js?v=b90';
const SIEGE = ['mangonel', 'springald', 'ballista'];
const BREACH = ['ram', 'ladder', 'siegetower'];
const NEWT = ['cav', 'slinger', 'naft', 'assassin'];
import { DEF, RES, FOODS, WEAPONS, STORE_OF, CATS, TROOPS, SIDES, TAX } from './defs.js?v=b90';
import * as SND from './sound.js?v=b36';
import { createHeroes } from './hero.js?v=b90web1';
import * as PR from './progress.js?v=b68';
import * as ON from './online.js?v=b72';
import { createFish, createFlocks, graze, boatModel, shipModel, createWeather, cityModel, createDust, createBeasts } from './life.js?v=b90';
import { L, LANG, LANGS, setLang, paint, dir as textDir } from './i18n.js?v=b90';
function sideName(sd) { return sd && sd.leader ? L('ld_' + sd.leader) : L('l_' + (sd ? sd.style : 'cr')); }
const bn = k => k === 'worship' ? L(S.sides[0] && S.sides[0].style === 'cr' ? 'b_church' : 'b_mosque') : L('b_' + k), rn = r => L('r_' + r), tn = t => L(SIEGE.includes(t) ? 'tr_' + t : 'tr_' + t), lordOf = st => L('l_' + st);
const infoOf = k => { const v = L('i_' + k); return v === 'i_' + k ? '' : v; };

const BUILD = 'b12';
window.__BUILD = BUILD;
const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
// every figure on the field stands for a company of men: the counts the player reads are men
const MEN = 50;
const menN = n => (Math.max(0, Math.round(n)) * MEN).toLocaleString('en-US');
let fpsCap = 30;

// ---------------------------------------------------------------- renderer and scene
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// the film look kept, with the colour brought back: ACES alone washes everything toward grey, so the
// tone map adds saturation back after it and a touch of contrast (deep shadows, rich greens, warm stone)
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace(
    'vec3 CustomToneMapping( vec3 color ) { return color; }',
    `vec3 CustomToneMapping( vec3 color ) {
        vec3 c = ACESFilmicToneMapping( color );
        float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
        c = max( vec3( 0.0 ), mix( vec3( l ), c, 1.24 ) );
        c = pow( c, vec3( 1.06 ) );
        return clamp( c, 0.0, 1.0 );
    }`);
renderer.toneMapping = THREE.CustomToneMapping; renderer.toneMappingExposure = 1.24;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.prepend(renderer.domElement);
const scene = new THREE.Scene();
const FOG = new THREE.Color('#cfc6ad');
scene.fog = new THREE.Fog(FOG, 110, 300);
scene.background = FOG;
const camera = new THREE.PerspectiveCamera(42, innerWidth / innerHeight, 0.5, 700);

// light: a warm afternoon sun from the west, a cool sky, warm bounce off the ground
const SUN_DIR = new THREE.Vector3(-0.62, 0.62, 0.32).normalize();
scene.add(new THREE.HemisphereLight('#d4e2ee', '#8a7a58', 0.62));
const sun = new THREE.DirectionalLight('#ffe0b0', 2.9);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.04;
const sc = sun.shadow.camera; sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 220;
scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight('#b8c8d8', 0.25); fill.position.set(40, 30, -30); scene.add(fill);

function skyDome() {
    const c = document.createElement('canvas'); c.width = 16; c.height = 256;
    const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#5b84a8'); g.addColorStop(0.35, '#91aec4'); g.addColorStop(0.5, '#c9cfc6'); g.addColorStop(0.56, '#d8cdb2'); g.addColorStop(1, '#cfc6ad');
    x.fillStyle = g; x.fillRect(0, 0, 16, 256);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false }));
    m.renderOrder = -10;
    return m;
}
const sky = skyDome();
scene.add(sky);

// ---------------------------------------------------------------- the land
const terrain = W.buildTerrain();
scene.add(terrain);
await W.loadStep(0.76);
const water = W.buildWater();
scene.add(water);
W.plantTrees();
await W.loadStep(0.8);
const forest = W.buildForest(W.trees);
scene.add(forest);
scene.add(W.buildScatter());
await W.loadStep(0.84);
// the city and the ships on a named field
const harbour = [];
let cityObj = null;
if (W.CFG.cityAt) {
    const c = W.CFG.cityAt;
    const city = cityObj = cityModel(W.CFG.city, c.w, c.d, (x, z) => W.groundHeight(c.x + x, c.z + z));
    city.position.set(c.x, 0, c.z); scene.add(city);
}
if (W.CFG.sea !== undefined) for (const [x, z, r] of [[-126, -30, 0.4], [-134, 20, 2.2], [-122, 70, 1.2], [-140, -90, 2.8]]) {
    const s = boatModel(); s.scale.setScalar(2.6); s.position.set(x, W.WATER_Y - 0.3, z); s.rotation.y = r; scene.add(s); harbour.push(s);
}
await W.loadStep(0.87);
const crowd = createCrowd(scene);
const heroes = createHeroes(scene);
{ const iv = setInterval(() => { if (heroes.ready) { clearInterval(iv); heroes.warm(renderer, camera); } }, 1000); }
const fishes = createFish(scene, W);
const beasts = createBeasts(scene);
await W.loadStep(0.9);
const weather = createWeather(scene);
const dustStorm = createDust(scene);
let stormK = 0, stormT = 90 + Math.random() * 60, stormLeft = 0;
const SAND = new THREE.Color('#c9a878');
const sheep = [], camels = [];
const MAT = materials();

// land beyond the edge, so the view never runs off into empty sky
{
    const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    x.fillStyle = '#a99a6c'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2600; i++) { x.fillStyle = `rgba(${90 + Math.random() * 60},${85 + Math.random() * 50},${50 + Math.random() * 30},0.35)`; x.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 4, 2 + Math.random() * 4); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(60, 60); t.colorSpace = THREE.SRGBColorSpace;
    const sh = new THREE.Shape([new THREE.Vector2(-800, -800), new THREE.Vector2(800, -800), new THREE.Vector2(800, 800), new THREE.Vector2(-800, 800)]);
    const HB = W.HALF - 1; sh.holes.push(new THREE.Path([new THREE.Vector2(-HB, -HB), new THREE.Vector2(-HB, HB), new THREE.Vector2(HB, HB), new THREE.Vector2(HB, -HB)]));
    const og = new THREE.ShapeGeometry(sh);
    const uv = og.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) + 800) / 1600, (uv.getY(i) + 800) / 1600);
    const outer = new THREE.Mesh(og, new THREE.MeshStandardMaterial({ map: t, roughness: 1 }));
    outer.rotation.x = -Math.PI / 2; outer.position.y = -0.2; outer.receiveShadow = true; outer.renderOrder = -1;
    scene.add(outer);
}
// the day turns slowly (eight minutes) and never too dark to play; the year turns every twenty
const SEASON_TINT = [['#ffffff'], ['#f2e6a8'], ['#ffaa55'], ['#d6dccc']];
let seasonI = -1, nightK = 0;
// ---------------------------------------------------------------- torches at night
// every building gets a torch on a post by its door and the keep and towers a brazier; after dusk the
// flames burn, the nearest ones throw real light, and each casts a warm pool on the ground
const TORCH_MAX = 700;
const flameTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 36, 2, 32, 36, 30); g.addColorStop(0, 'rgba(255,240,190,1)'); g.addColorStop(0.3, 'rgba(255,170,60,0.9)'); g.addColorStop(1, 'rgba(255,90,10,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const torchGlowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 1, 32, 32, 31); g.addColorStop(0, 'rgba(255,190,110,0.55)'); g.addColorStop(1, 'rgba(255,150,60,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const torchPoleGeo = new THREE.CylinderGeometry(0.06, 0.08, 2.4, 5); torchPoleGeo.translate(0, 1.2, 0);
const torchPoles = new THREE.InstancedMesh(torchPoleGeo, new THREE.MeshStandardMaterial({ color: '#4a3422', roughness: 1 }), TORCH_MAX);
torchPoles.count = 0; torchPoles.frustumCulled = false; scene.add(torchPoles);
const flamePos = new Float32Array(TORCH_MAX * 3), flameGeo = new THREE.BufferGeometry(); flameGeo.setAttribute('position', new THREE.BufferAttribute(flamePos, 3));
const flames = new THREE.Points(flameGeo, new THREE.PointsMaterial({ map: flameTex, size: 1.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
flames.frustumCulled = false; scene.add(flames);
const glowGeo = new THREE.PlaneGeometry(1, 1); glowGeo.rotateX(-Math.PI / 2);
const glows = new THREE.InstancedMesh(glowGeo, new THREE.MeshBasicMaterial({ map: torchGlowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }), TORCH_MAX);
glows.count = 0; glows.frustumCulled = false; glows.renderOrder = 2; scene.add(glows);
const torchLights = [];
// three real lights at most, and none on the low picture setting, so the phone does not pay for them by day
if ((() => { try { return localStorage.getItem('quality') !== 'low'; } catch (e) { return true; } })()) for (let i = 0; i < 3; i++) { const l = new THREE.PointLight('#ffb060', 0, 22, 1.6); scene.add(l); torchLights.push(l); }
let torchDirty = true, torchList = [], torchT = 0;
function torchSpots() {
    const out = [];
    for (const b of S.buildings) {
        if (!b.alive || b.rise < 1 || b.def.moat || b.kind === 'campfire' || b.kind === 'farm' || b.kind === 'garden') continue;
        if (b.kind === 'wall' && (b.id % 4)) continue;
        const hx = b.def.w * W.CELL / 2, hz = b.def.d * W.CELL / 2;
        const tall = b.kind === 'keep' || b.kind === 'tower';
        const x = b.x + (tall ? 0 : hx + 0.3), z = b.z + (tall ? hz + 0.6 : hz + 0.3);
        out.push({ x, z, y: W.groundHeight(x, z), top: tall ? (b.kind === 'keep' ? 3 : 2.6) : 2.4, big: tall });
        if (b.kind === 'keep') out.push({ x: b.x - hx - 0.6, z: b.z + hz + 0.6, y: W.groundHeight(b.x - hx, b.z + hz), top: 2.4 });
    }
    return out.slice(0, TORCH_MAX);
}
const _tm = new THREE.Matrix4();
function torchesTick(dt) {
    torchT -= dt;
    if (torchT <= 0 || torchDirty) {
        torchT = 2; torchDirty = false; torchList = torchSpots();
        torchList.forEach((t, i) => {
            _tm.makeTranslation(t.x, t.y, t.z); torchPoles.setMatrixAt(i, _tm);
            flamePos[i * 3] = t.x; flamePos[i * 3 + 1] = t.y + t.top + 0.15; flamePos[i * 3 + 2] = t.z;
            const r = t.big ? 13 : 9; _tm.makeScale(r, 1, r).setPosition(t.x, t.y + 0.08, t.z); glows.setMatrixAt(i, _tm);
        });
        torchPoles.count = glows.count = torchList.length; flameGeo.setDrawRange(0, torchList.length);
        torchPoles.instanceMatrix.needsUpdate = glows.instanceMatrix.needsUpdate = flameGeo.attributes.position.needsUpdate = true;
    }
    const on = Math.max(0, Math.min(1, (nightK - 0.1) / 0.4));
    flames.material.opacity = on * (0.85 + Math.sin(clock * 13) * 0.08);
    flames.material.size = 1.4 + Math.sin(clock * 9.3) * 0.12;
    glows.material.opacity = on * 0.75;
    flames.visible = glows.visible = on > 0.01;
    // the torches nearest the middle of the view throw real light
    if (on > 0.01) {
        const near = torchList.map(t => [Math.abs(t.x - cam.tx) + Math.abs(t.z - cam.tz), t]).sort((a, b) => a[0] - b[0]);
        torchLights.forEach((l, i) => { const t = near[i] && near[i][1]; if (!t) { l.intensity = 0; return; } l.position.set(t.x, t.y + t.top + 0.6, t.z); l.intensity = on * (14 + Math.sin(clock * 11 + i) * 2.5); });
    } else for (const l of torchLights) l.intensity = 0;
}
const hemiLight = scene.children.find(o => o.isHemisphereLight);
const SUN_DAY = new THREE.Color('#ffe0b0'), SUN_DUSK = new THREE.Color('#ff9a5a'), SUN_NIGHT = new THREE.Color('#8aa0d8');
const FOG_DAY = new THREE.Color(FOG), FOG_NIGHT = new THREE.Color('#5a6478');
function seasonTick(dt) {
    if (!S.sides[0]) return;
    // a long day and a short night: four fifths of the turn the sun is up, the night only gives the feeling
    const day = ((S.t + 80) / 480) % 1;   // every game opens in the bright morning, not at a dim dawn
    const h = day < 0.82 ? Math.sin(day / 0.82 * Math.PI) : -Math.sin((day - 0.82) / 0.18 * Math.PI) * 0.75;
    nightK = Math.max(0, Math.min(1, (0.18 - h) / 0.4));
    const lightK = 0.74 + 0.26 * Math.max(0, h);       // the night is dim, never dark
    sun.intensity = 2.9 * (0.5 + 0.5 * Math.max(0, h)) + 0.25;
    sun.color.copy(SUN_DAY).lerp(h < 0.25 ? (h < 0 ? SUN_NIGHT : SUN_DUSK) : SUN_DAY, h < 0.25 ? Math.min(1, (0.25 - h) * 3) : 0);
    if (hemiLight) hemiLight.intensity = 0.62 * lightK + 0.1;
    scene.fog.color.copy(FOG_DAY).lerp(FOG_NIGHT, Math.max(0, -h) * 0.55);
    torchesTick(dt);
    scene.background = scene.fog.color;
    // the season: the foliage colour of the trees
    const si = Math.floor(S.t / 300) % 4;
    if (si !== seasonI) {
        seasonI = si;
        const [a] = SEASON_TINT[si];
        for (const m of forest.userData.foliage || []) if (m.material && m.material.color) m.material.color.set(a);
        if (S.t > 5) toast(L('season' + si));
    }
}

// ---------------------------------------------------------------- state
const S = { t: 0, speed: 1, paused: true, over: false, sides: [], buildings: [], people: [], deer: [], arrows: [], nextId: 1, msg: [],
    glory: 0, record: { won: 0, lost: 0, streak: 0, attackWins: 0 }, lv: { keep: 1, walls: 1, spear: 1, archer: 1, sword: 1, work: 1, lord: 1, armor: 1, horse: 1, fire: 1, siege: 1, drill: 1 },
    battle: null, battleN: 0, giftT: 90 };
// levels: the player's are bought with glory, the computer's grow with the battles fought
const MAXLV = 5;
// which level counts for which troop: horsemen ride on the horse line, engines on the siege line…
const LV_KEY = { cav: 'horse', mangonel: 'siege', springald: 'siege', ballista: 'siege', ram: 'siege', siegetower: 'siege', ladder: 'siege', naft: 'fire', slinger: 'archer', assassin: 'sword' };
function lvKey(k) { return LV_KEY[k] || k; }
// how hard the computer plays: when his first army comes, how big the waves are, how fast he arms, how tough his men are
const DIFF = {
    easy: { first: 900, gap: 420, size: 0.5, cap: 0.6, arms: 0.6, dmg: 0.8, hp: 0.8, qb: 0.7 },
    normal: { first: 600, gap: 300, size: 1, cap: 1, arms: 1, dmg: 1, hp: 1, qb: 1 },
    hard: { first: 360, gap: 220, size: 1.5, cap: 1.3, arms: 1.35, dmg: 1.15, hp: 1.15, qb: 1.3 }
};
let diffPick = (() => { try { return localStorage.getItem('diff') || 'normal'; } catch (e) { return 'normal'; } })();
function D() { return DIFF[S.diff] || DIFF.normal; }
function isFoe(side) { return side !== 0 && !sameTeam(side, 0); }
function diffRow(id) {
    return `<div class="langs diffrow" id="${id}">${['easy', 'normal', 'hard'].map(d => `<button data-diff="${d}" class="${diffPick === d ? 'on' : ''}">${L('df_' + d)}</button>`).join('')}</div><p class="note">${L('dfi_' + diffPick)}</p>`;
}
function wireDiff(box, redraw) { box.querySelectorAll('[data-diff]').forEach(b => b.onclick = () => { diffPick = b.dataset.diff; try { localStorage.setItem('diff', diffPick); } catch (e) { /* storage off */ } redraw(); }); }
function lvOf(side, key) { return side === 0 && !S.qb ? (S.lv[lvKey(key)] || 1) : side === 0 ? 1 : Math.min(MAXLV, 1 + Math.floor(S.battleN / 2)); }
function armorMul(side) { return 1 - 0.07 * (lvOf(side, 'armor') - 1); }
function drillMul(side) { return 1 + 0.05 * (lvOf(side, 'drill') - 1); }
function hpMul(side, key, per) { return 1 + per * (lvOf(side, key) - 1); }
function buildingMul(side, kind) { return kind === 'keep' ? hpMul(side, 'keep', 0.25) : /wall|gate|tower/.test(kind) ? hpMul(side, 'walls', 0.25) : 1; }
function troopKey(p) { return p.role === 'lord' ? 'lord' : p.troop; }
// ---------------------------------------------------------------- the leaders' powers
// each leader has one power, used now and then: for a while his men strike harder, stand firmer, or
// fresh men arrive. The computer's leaders use theirs too.
const ABIL = {
    saladin: { ic: '🌙', dur: 15, cd: 70 }, nuraldin: { ic: '🏹', dur: 15, cd: 60 }, baybars: { ic: '🐎', dur: 15, cd: 60 }, qutuz: { ic: '🛡️', dur: 15, cd: 70 },
    richard: { ic: '🦁', dur: 15, cd: 65 }, philip: { ic: '🎯', dur: 15, cd: 60 }, barbarossa: { ic: '🔱', dur: 15, cd: 60 }, baldwin: { ic: '✝️', dur: 0, cd: 75 }
};
function leaderOf(side) { const sd = S.sides[side]; return sd ? sd.leader || (sd.style === 'ay' ? 'saladin' : 'richard') : null; }
function buffOn(side) { const sd = S.sides[side]; return sd && sd.buff && S.t < sd.buff.until ? sd.buff.id : null; }
function buffDmg(p) {
    const b = buffOn(p.side); if (!b) return 1;
    const tr = TROOPS[p.troop] || {};
    if (b === 'saladin') return 1.35;
    if (b === 'nuraldin') return tr.ranged ? 1.7 : 1;
    if (b === 'baybars') return tr.mounted ? 1.8 : 1;
    if (b === 'richard') return !tr.ranged && !tr.siege ? 1.5 : 1;
    if (b === 'philip') return tr.ranged || tr.siege ? 1.6 : 1;
    if (b === 'barbarossa') return p.troop === 'spear' ? 1.5 : 1;
    return 1;
}
function buffArmor(p) {
    const b = buffOn(p.side); if (!b) return 1;
    if (b === 'qutuz') return 0.6;
    if (b === 'barbarossa' && p.troop === 'spear') return 0.6;
    return 1;
}
function abilityLeft(side) { const sd = S.sides[side]; return Math.max(0, (sd.abilReady || 0) - S.t); }
function useAbility(side) {
    const sd = S.sides[side], id = leaderOf(side), a = ABIL[id];
    if (!sd || !a || abilityLeft(side) > 0) return false;
    sd.abilReady = S.t + a.cd;
    if (side === 0) PR.event('ability');
    const men = soldiersOf(side);
    if (id === 'baldwin') {
        const [rx, rz] = sd.rally || [sd.keep.x, sd.keep.z];
        for (let i = 0; i < 8; i++) { if (S.qb) qbRaise(side, 'spear', true); else { const p = addSoldier(side, 'spear', rx + (Math.random() - 0.5) * 8, rz + (Math.random() - 0.5) * 8); p.post = [p.x, p.z]; } }
    } else {
        sd.buff = { id, until: S.t + a.dur };
        if (id === 'saladin') for (const p of men) p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.3);
    }
    // a glow rises from his men where they stand
    for (let i = 0; i < Math.min(40, men.length); i++) { const p = men[(Math.random() * men.length) | 0]; puff(p.x, p.y + 1, p.z, 0.8, 1.2, 1.4, 1); }
    if (side === 0) floatBig(a.ic + ' ' + L('ab_' + id));
    else toast(a.ic + ' ' + L('abFoe', ldrName(id), L('ab_' + id)), true);
    return true;
}
function abilityAI(dt) {
    for (let s = 1; s < S.sides.length; s++) {
        const sd = S.sides[s];
        if (!sd || sd.out || abilityLeft(s) > 0) continue;
        if (!S.qb && !S.battle) continue;
        if (soldiersOf(s).length >= 12 && Math.random() < dt * 0.04) useAbility(s);
    }
}
// how far a bowman sees and shoots: less at night, in the rain and in a sandstorm (engines are not affected)
function viewK() { return Math.max(0.55, 1 - 0.22 * nightK - 0.12 * wetNow - 0.2 * stormK); }
function dmgOf(p) { const tr = TROOPS[p.troop]; return tr.dmg * hpMul(p.side, troopKey(p), p.role === 'lord' ? 0.2 : 0.15) * (tr.ranged && stormK > 0.5 ? 0.6 : 1) * buffDmg(p) * (isFoe(p.side) ? D().dmg : 1); }
// more buildings of one kind work together: each one also works faster (+15% for every other one, up to +75%)
const crewN = {}; let crewT = -1;
function crewMul(p) {
    if (p.role !== 'worker' || !p.home) return 1;
    if (crewT !== S.t) { crewT = S.t; for (const k in crewN) delete crewN[k]; }
    const key = p.side + ':' + p.home.kind;
    if (crewN[key] === undefined) crewN[key] = S.buildings.filter(b => b.side === p.side && b.kind === p.home.kind && b.alive && b.rise >= 1).length;
    return Math.min(1.75, 1 + 0.15 * (crewN[key] - 1));
}
function workMul(side) { return 1 / hpMul(side, 'work', 0.12); }
const byId = new Map();
function newSide(id, style, ai) {
    const res = {};
    for (const k of Object.keys(RES)) res[k] = 0;
    Object.assign(res, { gold: 0, wood: 100, bricks: 40, iron: 10, bread: 40, spear: 4, bow: 2 });
    return { id, style, ai, res, popularity: 62, tax: ai ? 1 : 0, keep: null, fire: null, foodT: 0, armyT: 0, waveT: 0, lord: null, plan: 0, buildT: 0, rally: null, lost: false };
}

// ---------------------------------------------------------------- buildings
function footprintCells(i0, j0, w, d) {
    const out = [];
    for (let j = j0; j < j0 + d; j++) for (let i = i0; i < i0 + w; i++) out.push([i, j]);
    return out;
}
// the big water (sea or river, the way across): a ship has nowhere to go on a fishing pond
let bigW = null;
function bigWater() {
    if (bigW) return bigW;
    const N = W.N, lab = new Int32Array(N * N).fill(-1), wet = k => W.flags[k] & (W.F_WATER | W.F_FORD);
    bigW = new Uint8Array(N * N);
    for (let s0 = 0; s0 < N * N; s0++) {
        if (!wet(s0) || lab[s0] >= 0) continue;
        const part = [s0], st = [s0]; lab[s0] = s0;
        while (st.length) {
            const k = st.pop(), i = k % N, j = (k / N) | 0;
            for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const ii = i + a, jj = j + b; if (ii < 0 || jj < 0 || ii >= N || jj >= N) continue;
                const q = W.idx(ii, jj); if (lab[q] < 0 && wet(q)) { lab[q] = s0; st.push(q); part.push(q); }
            }
        }
        if (part.length >= 1000) for (const k of part) bigW[k] = 1;
    }
    return bigW;
}
function centreOf(i0, j0, w, d) {
    return [-W.HALF + (i0 + w / 2) * W.CELL, -W.HALF + (j0 + d / 2) * W.CELL];
}
// why a building cannot stand here, or null when it can
// what can be set into a standing wall, replacing the pieces under it
const INWALL = new Set(['gate', 'tower', 'mangtower', 'mangonel', 'ballista']);
const ON_WALL = new Set(['mangonel', 'ballista']);   // engines set on the wall stand on a stone bastion at the wall's height
function placeProblem(side, kind, i0, j0) {
    const def = DEF[kind];
    if (i0 < 1 || j0 < 1 || i0 + def.w > W.N - 1 || j0 + def.d > W.N - 1) return L('pOut');
    let clay = 0, iron = 0, shore = 0;
    const cells = footprintCells(i0, j0, def.w, def.d);
    for (const [i, j] of cells) {
        const k = W.idx(i, j), f = W.flags[k];
        if (def.bridge) {
            if (f & W.F_EDGE) return L('pOut');
            const ob = W.occ[k] >= 0 ? byId.get(W.occ[k]) : null;
            if (ob && ob.alive && !(ob.def.moat && ob.side === side)) return L('pBuilding');
            if (!(f & (W.F_WATER | W.F_FORD)) && !(ob && ob.alive && ob.def.moat)) return L('pBridgeLand');
            continue;
        }
        if (f & (W.F_WATER | W.F_FORD | W.F_EDGE)) return L('pWater');
        if (W.occ[k] >= 0) {
            const ob = byId.get(W.occ[k]);
            if (!(INWALL.has(kind) && ob && ob.side === side && ob.kind === 'wall' && ob.alive)) return L('pBuilding');
        }
        if ((f & W.F_TREE) && W.trees[W.treeAt[k]] && W.trees[W.treeAt[k]].alive) return L('pTrees');
        if (f & W.F_CLAY) clay++;
        if (f & W.F_IRON) iron++;
        if (f & W.F_SHORE) shore++;
    }
    // woodcutters cost nothing, so a castle can never be stuck without wood; but only so many, more as the work upgrade grows
    if (def.max) { const cap = maxOf(kind); if (S.buildings.filter(b => b.side === side && b.kind === kind && b.alive).length >= cap) return L('pMax', cap); }
    if (def.need === 'clay' && clay < cells.length / 2) return L('pClay');
    if (def.need === 'iron' && iron < cells.length / 2) return L('pIron');
    if (def.need === 'shore' && !shore) return L('pShore');
    if (kind === 'shipyard' && !cells.some(([i, j]) => [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => bigWater()[W.idx(Math.max(0, Math.min(W.N - 1, i + a)), Math.max(0, Math.min(W.N - 1, j + b)))]))) return L('pBigWater');
    // own land: within reach of the keep
    const [x, z] = centreOf(i0, j0, def.w, def.d);
    const k = S.sides[side].keep;
    if (k && !def.bridge && Math.hypot(x - k.x, z - k.z) > 70) return L('pFar');
    // the ground must not be too steep
    let lo = 99, hi = -99;
    for (const [i, j] of cells) { const [cx, cz] = W.cellCenter(i, j); const h = W.groundHeight(cx, cz); lo = Math.min(lo, h); hi = Math.max(hi, h); }
    if (hi - lo > (kind === 'mine' ? 6 : 2.4)) return L('pSteep');
    return null;
}
function canAfford(side, cost, times = 1) {
    const r = S.sides[side].res;
    for (const [k, v] of Object.entries(cost)) if (r[k] < v * times) return false;
    return true;
}
function pay(side, cost, times = 1) { const r = S.sides[side].res; for (const [k, v] of Object.entries(cost)) r[k] -= v * times; }
function maxOf(kind) { return DEF[kind].max + 2 * Math.max(0, ((S.lv && S.lv.work) || 1) - 1); }
function costText(cost) {
    const parts = Object.entries(cost).filter(([, v]) => v > 0).map(([k, v]) => `${v} ${rn(k)}`);
    return parts.length ? parts.join(' · ') : L('free');
}

function addBuilding(side, kind, i0, j0, instant = false) {
    const def = DEF[kind];
    const [x, z] = centreOf(i0, j0, def.w, def.d);
    const cells = footprintCells(i0, j0, def.w, def.d);
    // level the ground under it to the mean height, and blend the edge
    let sum = 0;
    for (const [i, j] of cells) { const [cx, cz] = W.cellCenter(i, j); sum += W.groundHeight(cx, cz); }
    // a bridge leaves the water as it is and stands on posts at the level of the banks
    const y = def.bridge ? Math.max(W.WATER_Y + 0.12, W.groundHeight(x, z)) : kind === 'mine' ? W.groundHeight(x, z) : Math.max(W.WATER_Y + 0.15, sum / cells.length);
    const x0 = x - def.w, x1 = x + def.w, z0 = z - def.d, z1 = z + def.d;
    if (kind !== 'mine' && !def.bridge) { W.levelGround(x0, z0, x1, z1, y); W.refreshTerrain(terrain, x0, z0, x1, z1); }
    const mesh = makeBuilding(kind, S.sides[side].style);
    try { mergeStatic(mesh); } catch (e) { /* the building stays in its parts */ }
    mesh.position.set(x, y, z);
    // walls turn to run along their neighbours; a gate turns so its passage goes through the wall
    if (kind === 'wall') mesh.rotation.y = wallTurn(i0, j0);
    if (kind === 'gate') mesh.rotation.y = gateTurn(i0, j0, def.w, def.d);
    if (def.bridge) mesh.rotation.y = bridgeTurn(i0, j0);
    if (def.moat) mesh.rotation.y = moatTurn(i0, j0);
    if (kind === 'dock') {
        // the jetty points at the nearest open water
        let best = null, bd = 1e9;
        for (let a = 0; a < 24; a++) for (const r of [4, 6, 8, 10]) { const px = x + Math.cos(a / 24 * 6.283) * r, pz = z + Math.sin(a / 24 * 6.283) * r; if (W.groundHeight(px, pz) < W.WATER_Y - 0.5 && r < bd) { bd = r; best = [px, pz]; } }
        if (best) mesh.rotation.y = Math.atan2(best[0] - x, best[1] - z) + Math.PI;
    }
    let wallUp = false;
    if (INWALL.has(kind) || def.bridge) {
        // a gate or a tower planned over wall pieces takes their place, anywhere along the wall; a bridge, a moat's
        const replaced = new Set();
        for (const [i, j] of cells) { const o = W.occ[W.idx(i, j)]; if (o >= 0) { const ob = byId.get(o); if (ob && ob.side === side && ob.alive && (def.bridge ? ob.def.moat : ob.kind === 'wall')) replaced.add(ob); } }
        for (const ob of replaced) removeBuilding(ob);
        if (ON_WALL.has(kind) && replaced.size) wallUp = true;
    }
    scene.add(mesh);
    const hp0 = Math.round(def.hp * buildingMul(side, kind));
    const b = { id: S.nextId++, side, kind, def, i0, j0, x, z, y, mesh, hp: hp0, maxHp: hp0, rise: instant ? 1 : 0, worker: null, alive: true,
        note: '', t: 0, grow: 0, busy: 0, cells };
    for (const [i, j] of cells) W.occ[W.idx(i, j)] = b.id;
    if (wallUp) raiseOnWall(b);
    S.buildings.push(b); byId.set(b.id, b); torchDirty = true; pathVer++;
    // a wall piece laid beside a gate: the gate turns to meet it
    if (kind === 'wall') for (const o of S.buildings) if (o.kind === 'gate' && o.side === side && Math.abs(o.i0 - i0) <= 3 && Math.abs(o.j0 - j0) <= 3) o.mesh.rotation.y = gateTurn(o.i0, o.j0, o.def.w, o.def.d);
    if (def.moat) for (const o of S.buildings) if (o.def.moat && o.alive && Math.abs(o.i0 - i0) + Math.abs(o.j0 - j0) <= 1) o.mesh.rotation.y = moatTurn(o.i0, o.j0);
    if (def.bridge) for (const o of S.buildings) if (o.def.bridge && o.alive && Math.abs(o.i0 - i0) + Math.abs(o.j0 - j0) <= 1) o.mesh.rotation.y = bridgeTurn(o.i0, o.j0);
    dressBuilding(b);
    if (kind === 'dock') { const bm = boatModel(); scene.add(bm); b.boat = { mesh: bm, state: 'home', t: 0, x, z, home: null, catch: 0 }; placeBoatHome(b); }
    if (kind === 'shipyard') { const sm = shipModel(S.sides[side] && S.sides[side].style === 'cr' ? '#8e2a20' : '#2f5a3a'); sm.scale.setScalar(1.35); scene.add(sm); b.ship = { mesh: sm, state: 'dock', x, z, home: null, aboard: [] }; placeShipHome(b); }
    if (kind === 'sheepfold') for (let n = 0; n < 7; n++) sheep.push({ fold: b, hx: x, hz: z, x: x + (Math.random() - 0.5) * 5, z: z + (Math.random() - 0.5) * 5, y: y, rot: Math.random() * 6, tx: x, tz: z, t: Math.random() * 4, walk: 0, phase: 0, range: 2.6, speed: 0.6, size: 0.9 + Math.random() * 0.2 });
    if (!instant) mesh.scale.y = 0.02;
    // fix the figures already standing where the ground moved
    for (const p of S.people) if (Math.abs(p.x - x) < def.w + 2 && Math.abs(p.z - z) < def.d + 2) p.y = W.groundHeight(p.x, p.z);
    return b;
}
// a gate turns so its passage crosses the wall: it looks at the wall pieces it stands on and those that touch it
function gateTurn(i0, j0, w = 2, d = 2) {
    const isWall = (i, j) => { if (!W.inGrid(i, j)) return false; const o = W.occ[W.idx(i, j)]; const b = o >= 0 && byId.get(o); return !!(b && b.alive !== false && /wall|gate|tower/.test(b.kind)); };
    let alongX = 0, alongZ = 0;
    for (let j = j0; j < j0 + d; j++) { if (isWall(i0 - 1, j)) alongX++; if (isWall(i0 + w, j)) alongX++; }
    for (let i = i0; i < i0 + w; i++) { if (isWall(i, j0 - 1)) alongZ++; if (isWall(i, j0 + d)) alongZ++; }
    // the pieces under it: a column of them is a wall running along z, a row of them along x
    const cols = new Set(), rows = new Set();
    for (let j = j0; j < j0 + d; j++) for (let i = i0; i < i0 + w; i++) if (isWall(i, j)) { cols.add(i); rows.add(j); }
    if (cols.size && rows.size) { if (rows.size > cols.size) alongZ += 2; else if (cols.size > rows.size) alongX += 2; }
    return alongZ > alongX ? Math.PI / 2 : 0;
}
function wallTurn(i, j) {
    const n = (a, b) => { const k = W.idx(i + a, j + b); return W.inGrid(i + a, j + b) && W.occ[k] >= 0 && byId.get(W.occ[k]) && /wall|gate|tower/.test(byId.get(W.occ[k]).kind); };
    return (n(0, 1) || n(0, -1)) && !(n(1, 0) || n(-1, 0)) ? Math.PI / 2 : 0;
}
function raiseOnWall(b) {
    if (b.wallUp) return;
    b.wallUp = true;
    const h = WALL_TOP.wall, w = b.def.w * W.CELL, d = b.def.d * W.CELL;
    const base = new THREE.Mesh(new THREE.BoxGeometry(w * 0.96, h, d * 0.96), new THREE.MeshStandardMaterial({ color: '#b9a37c', roughness: 0.9 }));
    base.position.y = -h / 2; base.castShadow = true; base.receiveShadow = true; b.mesh.add(base);
    // a low parapet round the platform
    for (const [x, z, sx, sz] of [[0, d / 2 - 0.15, w, 0.3], [0, -d / 2 + 0.15, w, 0.3], [w / 2 - 0.15, 0, 0.3, d], [-w / 2 + 0.15, 0, 0.3, d]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(sx * 0.96, 0.6, sz * 0.96), base.material); r.position.set(x, 0.3, z); r.castShadow = true; b.mesh.add(r); }
    b.mesh.position.y += h;
    b.lift = h;
}
// a moat piece runs along its neighbours, so its banks make one straight ditch like the wall
function moatTurn(i, j) {
    const m = (a, b) => { if (!W.inGrid(i + a, j + b)) return false; const o = W.occ[W.idx(i + a, j + b)]; const ob = o >= 0 ? byId.get(o) : null; return !!(ob && ob.alive && ob.def.moat); };
    return (m(1, 0) || m(-1, 0)) && !(m(0, 1) || m(0, -1)) ? Math.PI / 2 : 0;
}
// a bridge runs along its neighbouring pieces, or across the water it spans; its rails follow it
function bridgeTurn(i, j) {
    const br = (a, b) => { if (!W.inGrid(i + a, j + b)) return false; const o = W.occ[W.idx(i + a, j + b)]; const ob = o >= 0 ? byId.get(o) : null; return !!(ob && ob.alive && ob.def.bridge); };
    const wet = (a, b) => W.inGrid(i + a, j + b) && !!(W.flags[W.idx(i + a, j + b)] & (W.F_WATER | W.F_FORD));
    const alongX = br(1, 0) || br(-1, 0) ? true : br(0, 1) || br(0, -1) ? false : (wet(0, 1) + wet(0, -1)) >= (wet(1, 0) + wet(-1, 0));
    return alongX ? Math.PI / 2 : 0;
}
// the point in front of a building's door where a man stands to come and go
function doorOf(b) {
    if (!b) return [0, 0];
    const zf = b.z + b.def.d * W.CELL / 2 + 0.9;
    return [b.x + (b.kind === 'keep' ? 0 : 0), Math.min(W.HALF - 4, zf)];
}
function removeBuilding(b, ruined = false) {
    if (!b.alive) return;
    if (S.battle && (b.kind === 'gate' || b.kind === 'keep' || b.kind === 'tower') && Math.hypot(b.x - cam.tx, b.z - cam.tz) < 60) { slowMo(1.1); shake(0.5); }
    b.alive = false; pathVer++;
    if (b.boat) { scene.remove(b.boat.mesh); b.boat = null; }
    if (b.ship) { for (const p of b.ship.aboard || []) { p.boarded = null; p.fig.visible = true; p.hp = 0; } scene.remove(b.ship.mesh); b.ship = null; }
    for (let i = sheep.length - 1; i >= 0; i--) if (sheep[i].fold === b) sheep.splice(i, 1);
    for (const [i, j] of b.cells) W.occ[W.idx(i, j)] = -1;
    if (b.worker) { releaseWorker(b.worker); b.worker = null; }
    if (ruined) {
        b.fallT = 0;
        dust(b.x, b.y + 1, b.z, 14, 2.5);
    } else { scene.remove(b.mesh); }
    S.buildings = S.buildings.filter(o => o !== b);
    if (b.side === 0 && typeof menu !== 'undefined' && menu && !RAID) setTimeout(() => { if (!placing) fillMenu(); }, 0);
    if (b.kind === 'keep') {
        // the keep can fall and the war goes on: it is lost with the lord
        void 0;
    }
}
function storesOf(side, kind) { return S.buildings.filter(b => b.side === side && b.kind === kind && b.alive && b.rise >= 1); }
function nearestStore(side, kind, x, z) {
    let best = null, bd = 1e9;
    for (const b of storesOf(side, kind)) { const d = Math.hypot(b.x - x, b.z - z); if (d < bd) { bd = d; best = b; } }
    // no armoury or granary yet: the goods go to the stockpile meanwhile, so nothing waits
    if (!best && kind !== 'stockpile') return nearestStore(side, 'stockpile', x, z);
    return best;
}

// ---------------------------------------------------------------- people
const ROLE_FIG = { peasant: 'peasant' };
function addPerson(side, role, x, z, fig = 'peasant') {
    const p = { id: S.nextId++, side, role, x, z, y: W.groundHeight(x, z), rot: Math.random() * 6, path: null, pi: 0, speed: 2.5, queue: [], act: null,
        carry: null, carryN: 0, home: null, hp: 40, maxHp: 40, dead: false, deadT: 0, troop: null, cool: 0, target: null, order: null, repath: 0, thinkT: Math.random() };
    p.fig = crowd.add(fig, x, p.y, z);
    S.people.push(p);
    return p;
}
function setFig(p, name) { crowd.swap(p.fig, name); }
// the look of a soldier follows his line's level and the armour: level 3 veterans, level 5 elite
// ---------------------------------------------------------------- troop portraits
// each kind of soldier drawn once, from the game's own figure (or engine), into a small picture for the buttons
const portraitCache = {};
let portraitRig = null;
function troopPortrait(troop) {
    const tr = TROOPS[troop]; if (!tr || !S.sides[0]) return '';
    const name = tr.model ? 'm:' + tr.model : figFor(0, troop);
    const key = name + ':' + S.sides[0].style;
    if (portraitCache[key]) return portraitCache[key];
    const P = 192;
    try {
        if (!portraitRig) {
            // a small studio: warm key light from the front-left, a cool rim from behind that lights the edges,
            // a soft fill, and a sRGB target so the colours come out as they do on the field
            const sc = new THREE.Scene();
            sc.add(new THREE.HemisphereLight('#fff3dc', '#6a5a46', 1.9));
            const key = new THREE.DirectionalLight('#fff0d6', 3.4); key.position.set(-2.2, 3.6, 4); sc.add(key);
            const rim = new THREE.DirectionalLight('#cfe2ff', 2.6); rim.position.set(2.5, 2.8, -3.5); sc.add(rim);
            const fill = new THREE.DirectionalLight('#ffd9a8', 0.9); fill.position.set(3, 1, 2); sc.add(fill);
            const rt = new THREE.WebGLRenderTarget(P, P, { samples: 4 }); rt.texture.colorSpace = THREE.SRGBColorSpace;
            portraitRig = { sc, crowd: createCrowd(sc), cam: new THREE.PerspectiveCamera(24, 1, 0.1, 120), rt };
        }
        const R = portraitRig;
        let f = null, m = null;
        const look = new THREE.Vector3(), camP = new THREE.Vector3();
        if (tr.model) {
            m = makeBuilding(tr.model, S.sides[0].style); m.rotation.y = -0.65; R.sc.add(m);
            const bb = new THREE.Box3().setFromObject(m), sp = bb.getBoundingSphere(new THREE.Sphere());
            const d = sp.radius / Math.sin(THREE.MathUtils.degToRad(12)) * 0.86;
            look.copy(sp.center); camP.set(sp.center.x, sp.center.y + d * 0.42, sp.center.z + d * 0.9);
        } else {
            f = R.crowd.add(name, 0, 0, 0); f.rot = -0.5; f.pose = 'guard'; f.walk = 0; f.size = 1; f.idle = 0;
            const h = tr.mounted ? 2.75 : 1.85, d = h * 1.1 / (2 * Math.tan(THREE.MathUtils.degToRad(12)));
            look.set(0, h * 0.52, 0); camP.set(0, h * 0.7, d);
        }
        R.cam.position.copy(camP); R.cam.lookAt(look); R.cam.updateMatrixWorld();
        if (f) R.crowd.update(R.cam);
        const prevT = renderer.getRenderTarget(), prevC = renderer.getClearColor(new THREE.Color()), prevA = renderer.getClearAlpha(), sh = renderer.shadowMap.enabled;
        renderer.shadowMap.enabled = false;
        renderer.setRenderTarget(R.rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(R.sc, R.cam);
        const buf = new Uint8Array(P * P * 4); renderer.readRenderTargetPixels(R.rt, 0, 0, P, P, buf);
        renderer.setRenderTarget(prevT); renderer.setClearColor(prevC, prevA); renderer.shadowMap.enabled = sh;
        if (f) R.crowd.remove(f); if (m) R.sc.remove(m);
        // the figure alone, upright
        const fig = document.createElement('canvas'); fig.width = fig.height = P;
        const fx = fig.getContext('2d'), img = fx.createImageData(P, P);
        for (let y = 0; y < P; y++) img.data.set(buf.subarray((P - 1 - y) * P * 4, (P - y) * P * 4), y * P * 4);
        fx.putImageData(img, 0, 0);
        // a painted round: dusk sky over the sand, a glow behind the man, his shadow on the ground, a gilt ring
        const c = document.createElement('canvas'); c.width = c.height = P;
        const x = c.getContext('2d'), r = P / 2;
        x.save(); x.beginPath(); x.arc(r, r, r - 3, 0, Math.PI * 2); x.clip();
        const sky = x.createLinearGradient(0, 0, 0, P);
        const ay = S.sides[0].style === 'ay';
        sky.addColorStop(0, ay ? '#6f8fae' : '#6d7f99'); sky.addColorStop(0.55, ay ? '#e7c995' : '#d9c7a4'); sky.addColorStop(0.62, '#c9a46a'); sky.addColorStop(1, '#8a6a42');
        x.fillStyle = sky; x.fillRect(0, 0, P, P);
        const glow = x.createRadialGradient(r, P * 0.45, 4, r, P * 0.45, P * 0.55);
        glow.addColorStop(0, 'rgba(255,236,190,.85)'); glow.addColorStop(1, 'rgba(255,236,190,0)');
        x.fillStyle = glow; x.fillRect(0, 0, P, P);
        x.fillStyle = 'rgba(40,26,12,.38)'; x.beginPath(); x.ellipse(r + 6, P * 0.9, P * (tr.model ? 0.4 : 0.22), P * 0.05, 0, 0, Math.PI * 2); x.fill();
        x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 6; x.shadowOffsetY = 2;
        x.drawImage(fig, 0, 0);
        x.restore();
        const vig = x.createRadialGradient(r, r, r * 0.55, r, r, r);
        vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(30,18,6,.35)');
        x.fillStyle = vig; x.beginPath(); x.arc(r, r, r - 3, 0, Math.PI * 2); x.fill();
        const ring = x.createLinearGradient(0, 0, P, P); ring.addColorStop(0, '#f6dc96'); ring.addColorStop(0.5, '#a57a34'); ring.addColorStop(1, '#f0d48a');
        x.strokeStyle = ring; x.lineWidth = 5; x.beginPath(); x.arc(r, r, r - 3.5, 0, Math.PI * 2); x.stroke();
        return (portraitCache[key] = c.toDataURL('image/png'));
    } catch (e) { return (portraitCache[key] = ''); }
}
function troopPic(t) { const u = troopPortrait(t); return u ? `<img class="pt" src="${u}" alt="">` : `<i>${SICON[t] || (TROOPS[t].weapon ? RES[TROOPS[t].weapon].icon : '⚔️')}</i>`; }
function figFor(side, troop) {
    const base = TROOPS[troop].fig[S.sides[side].style];
    if (!/^(ay|cr)-/.test(base) || /lord/.test(base)) return base;
    const tier = Math.max(lvOf(side, troop), lvOf(side, 'armor'));
    return tier >= 5 ? base + '++' : tier >= 3 ? base + '+' : base;
}
function refit(side) { if (side === 0) for (const k in portraitCache) delete portraitCache[k]; for (const p of S.people) if (p.side === side && !p.dead && p.role === 'soldier' && TROOPS[p.troop]) { const f = figFor(side, p.troop); if (p.fig.name !== f) setFig(p, f); } }
// a castle that is upgraded shows it: banners on the keep, a gilded finial, hangings; pennants on the walls and towers
// Phones choke on draw calls: a building is dozens of small meshes, so its still parts are baked into one mesh
// per material. Parts that move or are swapped (doors, flags, arms, the upgrade dress) are named in some
// userData and stay as they are.
function mergeStatic(root, skip) {
    const keep = new Set();
    const mark = (v) => { if (v && v.isObject3D) v.traverse(o => keep.add(o)); else if (Array.isArray(v)) v.forEach(mark); else if (v && typeof v === 'object' && !v.isMaterial && !v.isBufferGeometry && !v.isTexture) for (const k of Object.keys(v)) if (v[k] && (v[k].isObject3D || Array.isArray(v[k]))) mark(v[k]); };
    root.traverse(o => { for (const k of Object.keys(o.userData)) mark(o.userData[k]); });
    if (skip) skip.traverse(o => keep.add(o));
    root.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), m = new THREE.Matrix4();
    const groups = new Map();
    root.traverse(o => {
        if (o === root || keep.has(o) || !o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || Array.isArray(o.material) || !o.visible) return;
        for (let p = o.parent; p && p !== root; p = p.parent) if (keep.has(p)) return;
        const geo = o.geometry; if (!geo || !geo.attributes.position || Object.keys(geo.morphAttributes).length) return;
        const names = Object.keys(geo.attributes).sort().join(',');
        const key = o.material.uuid + '|' + o.castShadow + o.receiveShadow + '|' + names + '|' + !!geo.index;
        m.multiplyMatrices(inv, o.matrixWorld);
        const c = geo.clone(); c.applyMatrix4(m);
        if (!groups.has(key)) groups.set(key, { mat: o.material, cs: o.castShadow, rs: o.receiveShadow, list: [], src: [] });
        groups.get(key).list.push(c); groups.get(key).src.push(o);
    });
    let made = 0;
    for (const gr of groups.values()) {
        if (gr.list.length < 2) { gr.list.forEach(c => c.dispose()); continue; }
        const merged = mergeGeometries(gr.list, false);
        gr.list.forEach(c => c.dispose());
        if (!merged) continue;
        const mesh = new THREE.Mesh(merged, gr.mat); mesh.castShadow = gr.cs; mesh.receiveShadow = gr.rs; mesh.userData.merged = true;
        root.add(mesh); made++;
        for (const o of gr.src) if (o.parent) o.parent.remove(o);
    }
    return made;
}
function dressBuilding(b) {
    if (!b.mesh || !b.alive) return;
    const town = !/keep|wall|gate|tower|farm|garden|moat|campfire|stockpile|sheepfold/.test(b.kind) && !b.def.line;
    const key = b.kind === 'keep' || town ? 'keep' : /wall|gate|tower/.test(b.kind) ? 'walls' : null;
    if (!key) return;
    const lv = lvOf(b.side, key), u = b.mesh.userData;
    if (u.decoLv === lv) return;
    u.decoLv = lv;
    if (u.deco) { b.mesh.remove(u.deco); u.deco = null; }
    if (lv <= 1) return;
    const sy = b.mesh.scale.y; b.mesh.scale.y = 1; b.mesh.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(b.mesh); b.mesh.scale.y = sy;
    const p = b.mesh.position, top = box.max.y - p.y, hx = (box.max.x - box.min.x) / 2, hz = (box.max.z - box.min.z) / 2;
    const cx = (box.max.x + box.min.x) / 2 - p.x, cz = (box.max.z + box.min.z) / 2 - p.z;
    // the height of the roof itself (the tallest point is a turret or a flagpole): rays dropped on the middle
    // of the building, the middle value taken, so a dome or a finial sits on the roof and does not float
    let roof = top;
    {
        const rc = new THREE.Raycaster(), hits = [], parts = b.mesh.children.filter(o => o !== u.deco);
        b.mesh.scale.y = 1; b.mesh.updateMatrixWorld(true);
        for (const fx of [-0.3, 0, 0.3]) for (const fz of [-0.3, 0, 0.3]) {
            rc.set(new THREE.Vector3(p.x + cx + fx * hx, p.y + top + 5, p.z + cz + fz * hz), new THREE.Vector3(0, -1, 0));
            const h = rc.intersectObjects(parts, true)[0]; if (h) hits.push(h.point.y - p.y);
        }
        b.mesh.scale.y = sy; b.mesh.updateMatrixWorld(true);
        if (hits.length) { hits.sort((a, c) => a - c); roof = hits[Math.floor(hits.length / 2)]; }
    }
    const col = (S.sides[b.side] && S.sides[b.side].col) || (S.sides[b.side].style === 'ay' ? '#2f7a3a' : '#a82a20');
    const g = new THREE.Group(); u.deco = g; b.mesh.add(g);
    const cloth = new THREE.MeshStandardMaterial({ color: col, roughness: 0.85, side: THREE.DoubleSide });
    const gold = new THREE.MeshStandardMaterial({ color: '#e0b04a', metalness: 0.75, roughness: 0.3 });
    const wood = new THREE.MeshStandardMaterial({ color: '#4a3422', roughness: 1 });
    const flag = (x, z, h, w) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, h, 5), wood); pole.position.set(x, top + h / 2, z); g.add(pole);
        const f = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.6, 4, 1), cloth);
        const pp = f.geometry.attributes.position; for (let i = 0; i < pp.count; i++) pp.setZ(i, Math.sin(pp.getX(i) * 3) * 0.12);
        f.position.set(x + w / 2, top + h - w * 0.32, z); g.add(f);
        if (lv >= 3) { const ball = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), gold); ball.position.set(x, top + h + 0.08, z); g.add(ball); }
    };
    if (key === 'keep') {
        const n = Math.min(4, lv - 1);
        [[-1, -1], [1, 1], [1, -1], [-1, 1]].slice(0, n).forEach(([sx, sz]) => flag(cx + sx * (hx - 0.6), cz + sz * (hz - 0.6), 3.2, 1.6));
        if (lv >= 3 && lv < 5) { const fin = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.4, 8), gold); fin.position.set(cx, roof + 0.7, cz); g.add(fin); }
        if (lv >= 4) for (const s of [-1, 1]) {
            const hang = new THREE.Mesh(new THREE.PlaneGeometry(1.3, top * 0.45), cloth);
            hang.position.set(cx + s * hx * 0.45, top * 0.62, cz + hz + 0.06); g.add(hang);
            const trim = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.12), gold); trim.position.set(hang.position.x, top * 0.62 - top * 0.225, cz + hz + 0.07); g.add(trim);
        }
        if (lv >= 5) { const em = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.12, 8, 18, S.sides[b.side].style === 'ay' ? Math.PI * 1.4 : Math.PI * 2), gold); em.position.set(cx, top * 0.85, cz + hz + 0.12); g.add(em); }
        // from level 3 the keep grows corner turrets, at level 5 a great dome (or spire) crowns it
        const stoneM = new THREE.MeshStandardMaterial({ color: S.sides[b.side].style === 'ay' ? '#d9c39a' : '#bdb6a8', roughness: 0.9 });
        if (lv >= 3) for (const [sx, sz] of [[-1, -1], [1, 1], [1, -1], [-1, 1]]) {
            const tw = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.05, top * 0.95, 10), stoneM); tw.position.set(cx + sx * (hx + 0.2), top * 0.475, cz + sz * (hz + 0.2)); tw.castShadow = true; g.add(tw);
            const cap = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.6, 10), lv >= 4 ? gold : new THREE.MeshStandardMaterial({ color: '#7a3a2a', roughness: 0.8 })); cap.position.set(tw.position.x, top * 0.95 + 0.8, tw.position.z); g.add(cap);
        }
        if (lv >= 5) {
            const dome = S.sides[b.side].style === 'ay' ? new THREE.Mesh(new THREE.SphereGeometry(hx * 0.45, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), gold) : new THREE.Mesh(new THREE.ConeGeometry(hx * 0.35, hx * 1.2, 8), gold);
            dome.position.set(cx, roof - 0.15 + (S.sides[b.side].style === 'ay' ? 0 : hx * 0.6), cz); dome.castShadow = true; g.add(dome);
            // a drum under the dome, and a gilded crescent or cross on its crown
            const drum = new THREE.Mesh(new THREE.CylinderGeometry(hx * 0.47, hx * 0.5, 0.5, 20), stoneM); drum.position.set(cx, roof + 0.05, cz); g.add(drum);
            if (S.sides[b.side].style === 'ay') { dome.position.y = roof + 0.3; const fin = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.9, 6), gold); fin.position.set(cx, roof + 0.3 + hx * 0.45 + 0.4, cz); g.add(fin); }
        }
    } else if (town) {
        // the town round a strong keep looks better kept: a dressed stone footing, then a pennant, then a gilded finial
        if (lv >= 3) { const base = new THREE.Mesh(new THREE.BoxGeometry(hx * 2 + 0.25, 0.35, hz * 2 + 0.25), new THREE.MeshStandardMaterial({ color: '#b9ab90', roughness: 0.95 })); base.position.set(cx, 0.12, cz); base.receiveShadow = true; g.add(base); }
        if (lv >= 4) flag(cx + hx * 0.6, cz + hz * 0.6, 1.4, 0.7);
        if (lv >= 5) { const fin = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 6), gold); fin.position.set(cx, roof + 0.3, cz); g.add(fin); }
    } else if (b.kind === 'tower' && lv >= 2) flag(cx, cz, 2.4, 1.1);
    else if (b.kind === 'gate' && lv >= 2) {
        for (const s of [-1, 1]) { const band = new THREE.Mesh(new THREE.BoxGeometry(hx * 1.6, 0.14, 0.06), new THREE.MeshStandardMaterial({ color: '#3a3a3a', metalness: 0.6, roughness: 0.5 })); band.position.set(cx, top * (0.35 + s * 0.12), cz + hz + 0.05); g.add(band); }
        if (lv >= 3) flag(cx, cz, 2.0, 1.0);
    } else if (b.kind === 'wall' && lv >= 3 && b.id % 3 === 0) flag(cx, cz, 1.6, 0.8);
}
function addSoldier(side, troop, x, z) {
    const tr = TROOPS[troop], sd = S.sides[side];
    const p = addPerson(side, 'soldier', x, z, figFor(side, troop));
    p.troop = troop; p.hp = p.maxHp = Math.round(tr.hp * hpMul(side, troop, 0.15)); p.speed = tr.speed * drillMul(side); p.post = [x, z];
    p.rot = side === 0 ? 0.6 : 3.7;
    return p;
}

// the cost of stepping onto a cell for this person
function passFor(p) {
    const side = p.side, breach = p.role === 'soldier' || p.role === 'lord';
    return (k) => {
        const f = W.flags[k];
        if (f & (W.F_WATER | W.F_EDGE)) { const bb = W.occ[k] >= 0 ? byId.get(W.occ[k]) : null; return bb && bb.alive && bb.def.bridge && !(f & W.F_EDGE) ? 0 : -1; }
        const bid = W.occ[k];
        if (bid >= 0) {
            const b = byId.get(bid);
            if (!b || !b.alive) return 0;
            if (b.kind === 'campfire') return 0.5;
            if (b.def.moat) return 4;
            if (b.def.bridge) return 0;
            if (b.kind === 'farm') return 0.3;
            if (b.def.gate && sameTeam(b.side, side) && b.gateMode !== 'shut') return 0;
            if (b.climb && b.climb[side] && /wall|tower/.test(b.kind)) return 2;
            if (breach && b.side !== side && p.order === 'attack') return /wall|gate/.test(b.kind) ? 14 : 30;
            return -1;
        }
        return (f & W.F_TREE) ? 0.4 : (f & W.F_FORD ? 1.5 : 0);
    };
}
// Paths are shared out: each step of the game may look at so many cells, and a man whose turn has not come
// waits a moment for his path (a whole army ordered to attack used to search all at once and freeze the
// game for a second). Men setting out from the same spot to the same place share one search for a while.
const PATH_BUDGET = 7000;
let pathBudget = PATH_BUDGET, pathVer = 0;
const pathQ = new Set(), pathCache = new Map();
function pathKey(p, x, z) {
    const [si, sj] = W.cellOf(p.x, p.z), [ti, tj] = W.cellOf(x, z);
    const sh = Math.abs(ti - si) + Math.abs(tj - sj) > 40 ? 3 : 1;   // far off: men from the same quarter share a route
    return p.side + '|' + (p.order === 'attack' ? 'a' : p.role === 'soldier' || p.role === 'lord' ? 's' : 'w') + '|' + (si >> sh) + ',' + (sj >> sh) + '|' + ti + ',' + tj;
}
function setPath(p, r, x, z) {
    p.path = r.pts.slice(); p.pi = 0; p.pathCells = r.cells;
    if (!p.path.length) p.path = [[x, z]];
}
// a road already found by one of his comrades to the same place: he walks straight to the nearest point of it
// he can reach, and follows it from there. A whole army ordered at once used to search one road per man, so
// most of them stood waiting their turn (orders seemed to need two or three taps, half the army stayed)
const routes = new Map();
function routeKey(p, x, z, di = 0, dj = 0) { const [ti, tj] = W.cellOf(x, z); return p.side + '|' + (p.order === 'attack' ? 'a' : p.role === 'soldier' || p.role === 'lord' ? 's' : 'w') + '|' + ((ti >> 2) + di) + ',' + ((tj >> 2) + dj); }   // goals within a few metres share
function borrowRoute(p, x, z) {
    const list = [];
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { const l = routes.get(routeKey(p, x, z, di, dj)); if (l) list.push(...l); }
    for (const R of list) {
        if (R.ver !== pathVer || S.t - R.t > 6 || !R.r.pts.length) continue;
        const pts = R.r.pts; let bk = -1, bd = 900;
        for (let k = 0; k < pts.length; k++) { const dx = pts[k][0] - p.x, dz = pts[k][1] - p.z, d = dx * dx + dz * dz; if (d < bd) { bd = d; bk = k; } }
        if (bk < 0 || !lineClear(p, pts[bk][0], pts[bk][1])) continue;
        const out = { pts: pts.slice(bk), cells: R.r.cells.slice(bk), reached: R.r.reached };
        // the road ends near his own place in the ranks: the last steps go to it
        const e = out.pts[out.pts.length - 1];
        if (Math.hypot(e[0] - x, e[1] - z) > 0.8) {
            if (!lineClear({ x: e[0], z: e[1], side: p.side, role: p.role, order: p.order, troop: p.troop }, x, z)) continue;
            const [ci, cj] = W.cellOf(x, z); out.pts.push([x, z]); out.cells.push(W.idx(ci, cj));
        }
        return out;
    }
    return null;
}
function keepRoute(p, x, z, r) {
    if (!r.pts.length) return;
    const k = routeKey(p, x, z); let list = routes.get(k);
    if (!list) { list = []; routes.set(k, list); if (routes.size > 300) routes.delete(routes.keys().next().value); }
    list.unshift({ r, t: S.t, ver: pathVer }); if (list.length > 6) list.length = 6;
}
function walkTo(p, x, z, force = false) {
    const key = pathKey(p, x, z), hit = pathCache.get(key);
    if (hit && hit.ver === pathVer && S.t - hit.t < 4) { setPath(p, hit.r, x, z); p.pathWait = null; pathQ.delete(p); return hit.r.reached; }
    if (p.role === 'soldier' || p.role === 'lord') { const br = borrowRoute(p, x, z); if (br) { setPath(p, br, x, z); p.pathWait = null; pathQ.delete(p); return br.reached; } }
    if (!force && pathBudget <= 0 && p.role === 'soldier') {
        // no effort left this step: he stands and his path comes in a later step
        p.path = [[p.x, p.z]]; p.pi = 0; p.pathCells = null; p.pathWait = [x, z]; pathQ.add(p);
        return true;
    }
    // soldiers search greedier (a near-best road found with far less effort): an army of them otherwise
    // searched the whole map each time it was ordered against a walled castle
    const sol = p.role === 'soldier' || p.role === 'lord';
    const r = W.findPath(p.x, p.z, x, z, passFor(p), sol ? 14000 : 42000, sol ? 2.2 : 1.05);
    pathBudget -= W.pathNodes;
    pathCache.set(key, { r, t: S.t, ver: pathVer });
    if (sol) keepRoute(p, x, z, r);
    if (pathCache.size > 600) { const old = pathCache.keys().next().value; pathCache.delete(old); }
    setPath(p, r, x, z); p.pathWait = null; pathQ.delete(p);
    return r.reached;
}
// can he walk straight from where he stands to (x, z)? water, buildings and walls in the way say no
function lineClear(p, x, z) {
    const pass = passFor(p), d = Math.hypot(x - p.x, z - p.z), n = Math.ceil(d / (W.CELL * 0.7));
    for (let s = 1; s < n; s++) {
        const [i, j] = W.cellOf(p.x + (x - p.x) * s / n, p.z + (z - p.z) * s / n);
        if (!W.inGrid(i, j)) return false;
        const c = pass(W.idx(i, j));
        if (c < 0 || c >= 2) return false;
    }
    return true;
}
let pathFrame = true;
function pathTick() {
    if (!pathFrame) return;   // the paths get one share of work per drawn frame, however many steps that frame runs
    pathFrame = false;
    pathBudget = PERF.lv >= 2 ? PATH_BUDGET * 0.6 : PERF.lv === 1 ? PATH_BUDGET * 0.8 : PATH_BUDGET;
    for (const p of pathQ) {
        if (pathBudget <= 0) break;
        pathQ.delete(p);
        if (p.dead || !p.pathWait) continue;
        const [x, z] = p.pathWait;
        walkTo(p, x, z, true);
    }
}
// a queue of small steps is how every working man is run: walk here, work so long, call this
const A = {
    walk: (x, z) => ({ do: 'walk', x, z }),
    work: (t, pose = 'work', fx = null, fz = null) => ({ do: 'work', t, pose, fx, fz }),
    call: (f) => ({ do: 'call', f }),
    until: (f, note) => ({ do: 'until', f, note })
};
function stepPerson(p, dt) {
    if (!p.act) {
        p.act = p.queue.shift() || null;
        if (!p.act) return false;
        if (p.act.do === 'walk') walkTo(p, p.act.x, p.act.z);
        if (p.act.do === 'work') p.act.left = p.act.t;
    }
    const a = p.act;
    if (a.do === 'walk') {
        if (moveAlong(p, dt)) { p.act = null; p.fig.walk = 0; }
    } else if (a.do === 'work') {
        p.fig.pose = a.pose; p.fig.walk = 0;
        p.fig.workT += dt;
        if (a.fx !== null) faceTo(p, a.fx, a.fz, dt);
        a.left -= dt * crewMul(p);
        if (a.pose === 'work' && Math.floor((a.left + dt) * 1.75) !== Math.floor(a.left * 1.75)) workSound(p);
        if (a.left <= 0) { p.act = null; p.fig.pose = 'stand'; }
    } else if (a.do === 'call') {
        p.act = null;
        const ok = a.f(p);
        if (ok === false) { p.queue.length = 0; }
    } else if (a.do === 'until') {
        p.fig.pose = 'stand'; p.fig.walk = 0;
        a.wait = (a.wait || 0) - dt;
        if (a.wait <= 0) {
            a.wait = 0.8;
            if (a.f(p)) p.act = null; else if (p.home) p.home.note = a.note || '';
        }
    }
    return true;
}
function faceTo(p, x, z, dt) {
    const want = Math.atan2(x - p.x, z - p.z);
    const d = Math.atan2(Math.sin(want - p.rot), Math.cos(want - p.rot));
    p.rot += d * Math.min(1, dt * 8);
}
// a straight line between two points crosses only open ground
function clearWay(p, x0, z0, x1, z1) {
    const pass = p._pass || (p._pass = passFor(p));
    const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 0.8);
    for (let i = 1; i < n; i++) {
        const [ci, cj] = W.cellOf(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n);
        if (!W.inGrid(ci, cj)) return false;
        const c = pass(W.idx(ci, cj));
        if (c < 0 || c > 1) return false;
    }
    return true;
}
// a cell this man may not simply walk into: water, a building, or the enemy's wall until it is broken
function solidFor(p, x, z) {
    const [i, j] = W.cellOf(x, z);
    if (!W.inGrid(i, j)) return true;
    const k = W.idx(i, j), bid = W.occ[k];
    if (bid < 0) return false;
    const b = byId.get(bid);
    if (!b || !b.alive || !/wall|gate|tower/.test(b.kind)) return false;
    if (b.climb && b.climb[p.side]) return false;
    return !(b.def.gate && sameTeam(b.side, p.side) && b.gateMode !== 'shut');
}
function moveAlong(p, dt) {
    if (!p.path || p.pi >= p.path.length) return true;
    // skip the next corner when the one after it can be reached in a straight line
    if (p.pi + 1 < p.path.length && (p.smoothT = (p.smoothT || 0) - dt) <= 0) {
        p.smoothT = 0.25;
        const [nx, nz] = p.path[p.pi + 1];
        if (Math.hypot(nx - p.x, nz - p.z) < 14 && clearWay(p, p.x, p.z, nx, nz)) p.pi++;
    }
    const [tx, tz] = p.path[p.pi];
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    const ck = W.idx(...W.cellOf(p.x, p.z)), cb = W.occ[ck] >= 0 ? byId.get(W.occ[ck]) : null;
    let step = p.speed * dt * (W.flags[ck] & W.F_FORD ? 0.6 : 1) * (cb && cb.def.moat ? 0.35 : 1);
    if (p.march) { step = marchStep(p, step, dt); if (Math.hypot(p.x - p.march.g.x, p.z - p.march.g.z) < 12) p.march = null; }
    const nx = d <= step ? tx : p.x + dx / d * step, nz = d <= step ? tz : p.z + dz / d * step;
    // never through a wall: a short cut that runs into one becomes a proper path (through the gate or the breach)
    if ((p.role === 'soldier' || p.role === 'lord') && !p.climb && (W.cellOf(nx, nz)[0] !== W.cellOf(p.x, p.z)[0] || W.cellOf(nx, nz)[1] !== W.cellOf(p.x, p.z)[1]) && solidFor(p, nx, nz) && !solidFor(p, p.x, p.z)) {
        const cellOnPath = p.pathCells && p.pathCells[p.pi] === W.idx(...W.cellOf(nx, nz));
        if (!cellOnPath) { if ((p.repath || 0) <= 0) { const last = p.path[p.path.length - 1]; walkTo(p, last[0], last[1]); p.repath = 1; } p.fig.walk = 0; return false; }
        p.fig.walk = 0; return false;   // the wall on the path: he stands and breaks it (soldierTick does the striking)
    }
    const lastStep = p.pi === p.path.length - 1;
    if (d <= step || (lastStep && d < 0.9 && (p.role === 'soldier' || p.role === 'lord'))) { if (d <= step) { p.x = tx; p.z = tz; } p.pi++; }
    else { p.x = nx; p.z = nz; }
    p.y = W.groundHeight(p.x, p.z);
    if (p.y < W.WATER_Y) p.y = W.WATER_Y - 0.35;   // wading the ford
    // on a bridge: up on its deck
    { const [ci, cj] = W.cellOf(p.x, p.z), ob = W.inGrid(ci, cj) ? byId.get(W.occ[W.idx(ci, cj)]) : null; if (ob && ob.alive && ob.def.bridge && ob.rise >= 1) p.y = ob.y + 0.42; }
    // over a wall by a ladder or a siege tower: up on the wall walk
    { const [ci, cj] = W.cellOf(p.x, p.z), ob = W.inGrid(ci, cj) ? byId.get(W.occ[W.idx(ci, cj)]) : null; if (ob && ob.climb && ob.climb[p.side] && WALL_TOP[ob.kind]) p.y = ob.y + WALL_TOP[ob.kind]; }
    faceTo(p, tx, tz, dt);
    p.fig.walk = 1;
    p.fig.phase += step / 0.95 * Math.PI;
    if (p.fig.pose !== 'stand') p.fig.pose = 'stand';
    return p.pi >= p.path.length;
}

// ---------------------------------------------------------------- jobs
function releaseWorker(p) {
    p.role = 'peasant'; p.home = null; p.queue.length = 0; p.act = null; p.carry = null;
    setFig(p, 'peasant');
    if (p.claim) { p.claim.claimed = null; p.claim = null; }
}
function assignWorkers(side) {
    const sd = S.sides[side];
    const wanting = S.buildings.filter(b => b.side === side && b.alive && b.rise >= 1 && b.def.job && !b.worker);
    if (!wanting.length) return;
    const idle = S.people.filter(p => p.side === side && p.role === 'peasant' && !p.dead && !p.reserved);
    // a new workshop of his never stands empty for want of hands: a villager comes for it
    if (side === 0 && !S.qb && idle.length < wanting.length) {
        const fire = sd.fire || sd.keep || W.SEATS[0];
        for (let n = idle.length; n < Math.min(wanting.length, idle.length + 2); n++) idle.push(addPerson(0, 'peasant', fire.x + (Math.random() - 0.5) * 3, fire.z + (Math.random() - 0.5) * 3));
    }
    for (const b of wanting) {
        if (!idle.length) { b.note = L('nNoWorker'); continue; }
        idle.sort((a, c) => Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z));
        const p = idle.shift();
        p.role = 'worker'; p.home = b; b.worker = p; b.note = L('nComing');
        p.queue.length = 0; p.act = null;
        const [dx, dz] = doorOf(b);
        p.queue.push(A.walk(dx, dz), A.call(() => { setFig(p, b.def.job); b.note = ''; }));
    }
    void sd;
}
function storeTrip(p, res, n, kindOverride) {
    // carry n of res to the nearest store that keeps it; wait at the door when there is none
    const side = p.side, sk = kindOverride || STORE_OF[res];
    n = Math.round(n * crewMul(p));   // more of a kind of workshop: each brings more as well as working faster
    let store = null;
    p.queue.push(A.until(() => { store = nearestStore(side, sk, p.x, p.z); return !!store; }, L('nNoStore', bn(sk))));
    p.queue.push(A.call(() => { if (!store || !store.alive) store = nearestStore(side, sk, p.x, p.z); if (!store) return false; const [dx, dz] = doorOf(store); p.queue.unshift(A.walk(dx, dz)); }));
    p.queue.push(A.call(() => {
        if (!store || !store.alive) return;
        S.sides[side].res[res] += n; p.carry = null;
        if (side === 0) floatText(store.x, store.y + 4, `+${n} ${rn(res)}`);
    }));
}
function fetchTrip(p, inp) {
    // go to the store that keeps the input and take it, waiting while there is none
    const side = p.side, [[res, n]] = Object.entries(inp);
    const sk = STORE_OF[res];
    let store = null;
    p.queue.push(A.until(() => { store = nearestStore(side, sk, p.x, p.z); return !!store; }, L('nNoStore', bn(sk))));
    p.queue.push(A.call(() => { if (!store || !store.alive) store = nearestStore(side, sk, p.x, p.z); if (!store) return false; const [dx, dz] = doorOf(store); p.queue.unshift(A.walk(dx, dz)); }));
    p.queue.push(A.until(() => {
        if (S.sides[side].res[res] >= n) { S.sides[side].res[res] -= n; p.carry = res === 'wheat' ? 'wheat' : res; return true; }
        return false;
    }, L('nWaitFor', rn(res))));
}
function planJob(p) {
    const b = p.home;
    if (!b || !b.alive) { releaseWorker(p); return; }
    const k = b.kind, def = b.def;
    const [hx, hz] = doorOf(b);
    b.note = '';
    if (k === 'woodcutter') {
        const t = nearestTree(b.x, b.z, 48);
        if (!t) { b.note = L('nNoTrees'); p.queue.push(A.walk(hx, hz), A.work(3, 'stand')); return; }
        t.claimed = p; p.claim = t;
        const a = Math.atan2(p.x - t.x, p.z - t.z);
        p.queue.push(A.walk(t.x + Math.sin(a) * 1.1, t.z + Math.cos(a) * 1.1), A.work(7, 'work', t.x, t.z),
            A.call(() => { t.alive = false; forest.userData.fell(t); W.flags[t.k] &= ~W.F_TREE; t.claimed = null; p.claim = null; p.carry = 'wood'; thud(t.x, t.z); }),
            A.walk(hx, hz), A.work(2.5, 'work', b.x, b.z), A.call(() => { p.carry = 'wood'; }));
        storeTrip(p, 'wood', 6);
        return;
    }
    if (k === 'claypit' || k === 'mine') {
        const a = Math.random() * 6.28;
        const sx = b.x + Math.cos(a) * 1.2, sz = b.z + Math.sin(a) * 1.2;
        p.queue.push(A.walk(sx, sz), A.work(k === 'mine' ? 9 : 7, 'work', b.x, b.z), A.call(() => { p.carry = def.out === 'clay' ? 'clay' : 'iron'; }));
        storeTrip(p, def.out, k === 'mine' ? 2 : 3);
        return;
    }
    if (k === 'garden') {
        if (b.grow < 1) {
            // weed and water between the rows while the plants come on
            for (const [ox, oz] of [[-2, -2], [0.2, -1.2], [2, 0.4], [-1, 1.6]]) p.queue.push(A.walk(b.x + ox, b.z + oz), A.work(3, 'work', b.x + ox, b.z + oz + 1));
            return;
        }
        // the harvest: pick along the rows into the basket
        for (const [ox, oz] of [[-2, -1.6], [0, 0], [2, 1.6]]) p.queue.push(A.walk(b.x + ox, b.z + oz), A.work(2.2, 'work', b.x + ox, b.z + oz + 0.6));
        p.queue.push(A.call(() => { b.grow = 0; p.carry = 'veg'; }));
        storeTrip(p, 'veg', 6);
        return;
    }
    if (k === 'farm') {
        if (b.grow < 1) {
            // tend the field: walk the rows with the hoe while the wheat comes up
            const pts = [[-2.6, -2.6], [2.6, -2.6], [2.6, 2.4], [-2.6, 2.4]];
            for (const [ox, oz] of pts) p.queue.push(A.walk(b.x + ox, b.z + oz), A.work(3.5, 'work', b.x + ox, b.z + oz + 1));
            return;
        }
        p.queue.push(A.walk(b.x, b.z + 1), A.work(6, 'work', b.x, b.z), A.call(() => { b.grow = 0; p.carry = 'wheat'; }));
        storeTrip(p, 'wheat', 6);
        return;
    }
    if (k === 'hunter') {
        const d = nearestDeer(b.x, b.z, 70);
        if (!d) { b.note = L('nNoGame'); p.queue.push(A.walk(hx, hz), A.work(4, 'stand')); return; }
        d.hunted = p;
        p.queue.push(A.call(() => {
            const a = Math.atan2(p.x - d.x, p.z - d.z);
            p.queue.unshift(A.walk(d.x + Math.sin(a) * 9, d.z + Math.cos(a) * 9));
        }), A.call(() => { p.queue.unshift(A.work(1.6, 'aim', d.x, d.z)); }),
        A.call(() => { shoot(p, null, d); }), A.work(0.9, 'aim', d.x, d.z),
        A.call(() => { p.queue.unshift(A.walk(d.x + 0.9, d.z)); }), A.work(3, 'work', d.x, d.z),
        A.call(() => { d.gone = true; d.dead = true; p.carry = 'meat'; }));
        storeTrip(p, 'meat', 5);
        return;
    }
    if (k === 'dock') {
        // he waits on the jetty while the boat is out, then carries the catch home
        p.queue.push(A.walk(hx, hz), A.until(() => b.boat && b.boat.catch > 0, L('nBoatOut')), A.call(() => { b.boat.catch = 0; p.carry = 'fish'; }));
        storeTrip(p, 'fish', 8);
        return;
    }
    if (k === 'sheepfold') {
        if (b.grow < 1) { for (const [ox, oz] of [[-2, 1], [2, 0], [0, -1.5]]) p.queue.push(A.walk(b.x + ox, b.z + oz), A.work(4, 'stand', b.x, b.z)); return; }
        p.queue.push(A.walk(b.x + 1.5, b.z + 1), A.work(4, 'work', b.x, b.z), A.call(() => { b.grow = 0; p.carry = 'meat'; }));
        storeTrip(p, 'meat', 5);
        return;
    }
    if (k === 'fisher') {
        const spot = b.fishSpot || (b.fishSpot = shoreSpot(b));
        if (!spot) { b.note = L('nNoWater'); return; }
        p.queue.push(A.walk(spot[0], spot[1]), A.work(11, 'fish', spot[2], spot[3]), A.call(() => { p.carry = 'fish'; }));
        storeTrip(p, 'fish', 3);
        return;
    }
    if (def.inp) {
        fetchTrip(p, def.inp);
        p.queue.push(A.walk(hx, hz), A.call(() => { b.busy = def.time * workMul(b.side); p.carry = null; }), A.work(def.time * workMul(b.side), 'work', b.x, b.z),
            A.call(() => { p.carry = def.out; }));
        storeTrip(p, def.out, def.outN);
        return;
    }
}
function nearestTree(x, z, r) {
    // trees he marked for cutting come first, wherever they are on his side of the map
    let mk = null, md = 90;
    for (const t of W.trees) if (t.mark && t.alive && !t.claimed) { const d = Math.hypot(t.x - x, t.z - z); if (d < md) { md = d; mk = t; } }
    if (mk) return mk;
    let best = null, bd = r;
    for (const t of W.trees) {
        if (!t.alive || t.claimed) continue;
        const d = Math.hypot(t.x - x, t.z - z);
        if (d < bd) { bd = d; best = t; }
    }
    return best;
}
function nearestDeer(x, z, r) {
    let best = null, bd = r;
    for (const d of S.deer) {
        if (d.dead || d.hunted) continue;
        const dd = Math.hypot(d.x - x, d.z - z);
        if (dd < bd) { bd = dd; best = d; }
    }
    return best;
}
function shoreSpot(b) {
    let best = null, bd = 1e9;
    const [ci, cj] = W.cellOf(b.x, b.z);
    for (let j = cj - 8; j <= cj + 8; j++) for (let i = ci - 8; i <= ci + 8; i++) {
        if (!W.inGrid(i, j)) continue;
        const k = W.idx(i, j);
        if (!(W.flags[k] & W.F_SHORE) || W.occ[k] >= 0) continue;
        const [x, z] = W.cellCenter(i, j);
        const d = Math.hypot(x - b.x, z - b.z);
        if (d < bd) {
            // face the open water next to it
            for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (W.inGrid(i + a, j + c) && (W.flags[W.idx(i + a, j + c)] & W.F_WATER)) {
                const [wx, wz] = W.cellCenter(i + a, j + c);
                best = [x, z, wx, wz]; bd = d;
            }
        }
    }
    return best;
}

// ---------------------------------------------------------------- deer
function placeBoatHome(b) {
    // the boat's mooring: the first deep water off the end of the jetty
    const a = b.mesh.rotation.y - Math.PI;
    for (let r = 3; r < 14; r += 0.5) { const px = b.x + Math.sin(a) * r, pz = b.z + Math.cos(a) * r; if (W.groundHeight(px, pz) < W.WATER_Y - 0.4) { b.boat.home = [px, pz]; break; } }
    if (!b.boat.home) b.boat.home = [b.x, b.z];
    b.boat.x = b.boat.home[0]; b.boat.z = b.boat.home[1];
}
// ---- the transport ship: the men chosen board at the shipyard, it sails a way through the water, they land on the far shore
// the ship's berth is on the big water (the river or the sea), never in a pond that happens to be nearer
function onBigWater(x, z) { const [i, j] = W.cellOf(x, z); return W.inGrid(i, j) && !!bigWater()[W.idx(i, j)]; }
function placeShipHome(b) {
    for (let r = 3; r < 22 && !b.ship.home; r += 0.75) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, px = b.x + Math.sin(a) * r, pz = b.z + Math.cos(a) * r; if (W.groundHeight(px, pz) < W.WATER_Y - 0.2 && onBigWater(px, pz)) { b.ship.home = [px, pz]; break; } }
    if (!b.ship.home) for (let r = 3; r < 22 && !b.ship.home; r += 0.75) for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, px = b.x + Math.sin(a) * r, pz = b.z + Math.cos(a) * r; if (W.groundHeight(px, pz) < W.WATER_Y - 0.2) { b.ship.home = [px, pz]; break; } }
    if (!b.ship.home) b.ship.home = [b.x, b.z];
    b.ship.x = b.ship.home[0]; b.ship.z = b.ship.home[1];
}
const deep = (x, z) => W.groundHeight(x, z) < W.WATER_Y - 0.12;   // any real water floats the boat; rivers here are shallow
function ringFind(x, z, rMax, test) { for (let r = 0.5; r <= rMax; r += 0.75) for (let k = 0; k < 20; k++) { const a = k / 20 * Math.PI * 2, px = x + Math.sin(a) * r, pz = z + Math.cos(a) * r; if (test(px, pz)) return [px, pz]; } return null; }
// the ship's way over the water: searched on the land's own cells, so every channel that joins the water
// (the same that makes it "big water") is a way through, however narrow or shallow; when the goal cannot be
// reached it goes as near to it as this water allows
const wetCell = (i, j) => W.inGrid(i, j) && !!(W.flags[W.idx(i, j)] & (W.F_WATER | W.F_FORD));
function waterPath(x0, z0, x1, z1) {
    const N = W.N, prev = new Int32Array(N * N).fill(-2), q = new Int32Array(N * N);
    const near = (x, z) => { const [ci, cj] = W.cellOf(x, z); if (wetCell(ci, cj)) return [ci, cj]; for (let r = 1; r < 6; r++) for (let a = -r; a <= r; a++) for (const [i, j] of [[ci + a, cj - r], [ci + a, cj + r], [ci - r, cj + a], [ci + r, cj + a]]) if (wetCell(i, j)) return [i, j]; return null; };
    const s0 = near(x0, z0); if (!s0) return null;
    const [gi, gj] = W.cellOf(x1, z1);
    let h = 0, t = 0; const sk = W.idx(s0[0], s0[1]); q[t++] = sk; prev[sk] = -1;
    let best = sk, bestD = 1e9, hit = -1;
    while (h < t) {
        const c = q[h++], i = c % N, j = (c / N) | 0;
        const d = Math.abs(i - gi) + Math.abs(j - gj);
        if (d < bestD) { bestD = d; best = c; }
        if (d <= 1) { hit = c; break; }
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
            if (!di && !dj) continue; const ni = i + di, nj = j + dj;
            if (!wetCell(ni, nj) || (di && dj && !(wetCell(i + di, j) && wetCell(i, j + dj)))) continue;
            const k = W.idx(ni, nj); if (prev[k] !== -2) continue;
            prev[k] = c; q[t++] = k;
        }
    }
    const end = hit >= 0 ? hit : best;
    if (end === sk && hit < 0) return null;
    const pts = []; let k = end; while (k >= 0) { pts.push(W.cellCenter(k % N, (k / N) | 0)); k = prev[k]; }
    pts.reverse(); pts.unshift([x0, z0]);
    if (hit >= 0 && W.isWater(x1, z1)) pts.push([x1, z1]);
    // straighten: from each point, on to the farthest one in a clear line over water
    const clear = (a, b2) => { const n = Math.ceil(Math.hypot(b2[0] - a[0], b2[1] - a[1])); for (let s2 = 1; s2 < n; s2++) { const [ci, cj] = W.cellOf(a[0] + (b2[0] - a[0]) * s2 / n, a[1] + (b2[1] - a[1]) * s2 / n); if (!wetCell(ci, cj)) return false; } return true; };
    const out = [pts[0]]; let a2 = 0;
    while (a2 < pts.length - 1) { let b2 = Math.min(pts.length - 1, a2 + 60); while (b2 > a2 + 1 && !clear(pts[a2], pts[b2])) b2--; out.push(pts[b2]); a2 = b2; }
    if (out.length < 2) return null;
    if (hit < 0) out.partial = true;
    return out;
}
let ferryPick = false, shipSteer = null;
// ---- the troop ship: no limit on the men; it loads at its yard, then he sends it anywhere on the water
// (a tap on water: it sails there and waits; a tap on land: it sails to the nearest beach and lands them),
// he can land one kind of soldier at a time, and send it home. A tap on the ship or the yard opens its panel.
function shipOf(yard) { return yard && yard.ship; }
function boardPoint(sh) {
    const free = (a, b) => { if (W.isWater(a, b)) return false; const [i, j] = W.cellOf(a, b); return W.occ[W.idx(i, j)] < 0; };
    return ringFind(sh.x, sh.z, 18, free);
}
function shoreNear(x, z, r = 10) { return ringFind(x, z, r, (a, b) => !W.isWater(a, b) && !solidAt(a, b)); }
function solidAt(x, z) { const [i, j] = W.cellOf(x, z); if (!W.inGrid(i, j)) return true; const id = W.occ[W.idx(i, j)]; const ob = id >= 0 ? byId.get(id) : null; return !!(ob && ob.alive && /wall|tower|keep/.test(ob.kind)); }
function loadShip(yard, men) {
    const sh = shipOf(yard); if (!sh) return;
    if (sh.state === 'sail') { toast(L('ferryBusy'), true); return; }
    const bp = boardPoint(sh);
    const all = men.filter(p => !TROOPS[p.troop].siege && p.role === 'soldier' && !p.dead && !p.boarded);
    if (!bp || !all.length) { toast(L(all.length ? 'ferryNoShore' : 'aNone'), true); return; }
    sh.aboard = sh.aboard || [];
    sh.loading = { men: all, bp, t: 0 };
    sh.state = 'load';
    for (const p of all) { leaveWall(p); p.order = 'ferry'; p.held = true; p.march = null; walkTo(p, bp[0], bp[1]); }
    toast(L('shipLoading', menN(all.length)));
}
function sailShip(yard, x, z, unload, then) {
    const sh = shipOf(yard); if (!sh) return false;
    let wx = x, wz = z, land = null;
    if (!W.isWater(x, z)) {
        // to land: the nearest water next to that shore, and the beach where they step off
        const wl = ringFind(x, z, 30, deep); if (!wl) { toast(L('ferryNoShore'), true); return false; }
        wx = wl[0]; wz = wl[1]; land = shoreNear(wl[0], wl[1], 8) || [x, z];
    } else if (!deep(x, z)) { const wl = ringFind(x, z, 8, deep); if (wl) { wx = wl[0]; wz = wl[1]; } }
    const path = waterPath(sh.x, sh.z, wx, wz);
    if (!path) { toast(L('ferryNoWay'), true); return false; }
    sh.way = path; sh.wi = 1; sh.state = 'sail';
    sh.dest = { x, z, land, unload: unload && !!land, then: then || null };
    if (!W.isWater(x, z)) marker(x, z, '#6fb7e0');
    toast(L(path.partial ? 'shipPartial' : 'shipSails'), !!path.partial);
    return true;
}
function steerShip(yard, x, z) {
    const sh = shipOf(yard); if (!sh) return;
    if (!sailShip(yard, x, z, true)) shipSteer = yard;
}
// men step off: all, or only one kind; they need a beach close by
function stopLoading(yard) {
    const sh = shipOf(yard); if (!sh || sh.state !== 'load' || !sh.loading) return;
    for (const p of sh.loading.men) if (!p.boarded) { p.order = null; p.held = false; p.path = null; }
    sh.loading = null; sh.state = 'dock';
    if (sh.aboard.length) { shipSteer = yard; toast(L('shipReady'), true); }
}
function unloadShip(yard, troop, goto, anyway = false) {
    const sh = shipOf(yard); if (!sh || !sh.aboard || !sh.aboard.length) return 0;
    if (sh.state === 'load') stopLoading(yard);
    if (sh.state === 'sail') { sh.state = 'dock'; sh.dest = null; }
    let land = (sh.dest && sh.dest.land && Math.hypot(sh.dest.land[0] - sh.x, sh.dest.land[1] - sh.z) < 25 ? sh.dest.land : null) || shoreNear(sh.x, sh.z, 16);
    if (!land && Math.hypot(sh.x - sh.home[0], sh.z - sh.home[1]) < 15) land = boardPoint(sh) || shoreNear(yard.x, yard.z, 20);
    if (!land && anyway) land = shoreNear(yard.x, yard.z, 24) || [yard.x, yard.z + 4];   // an order for them: they come back by the yard
    if (!land) { toast(L('shipNoBeach'), true); return 0; }
    const off = sh.aboard.filter(p => !p.dead && (!troop || p.troop === troop));
    off.forEach((p, i) => { const a = i * 2.4, r = 1 + Math.sqrt(i) * 0.9; p.x = land[0] + Math.cos(a) * r; p.z = land[1] + Math.sin(a) * r; p.y = W.groundHeight(p.x, p.z); p.boarded = null; p.fig.visible = true; p.order = null; p.path = null; });
    sh.aboard = sh.aboard.filter(p => !off.includes(p) && !p.dead);
    if (off.length) { if (goto) order(0, 'move', goto[0], goto[1], null, off); toast(L('ferryLand', menN(off.length))); }
    return off.length;
}
function startFerry(men, x, z) {
    // the army's ⛵ order in one go: load at the nearest yard, sail, land them where he tapped, come home
    const yard = S.buildings.filter(b => b.side === 0 && b.alive && b.ship && b.rise >= 1).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    if (!yard) { toast(L('ferryNoYard'), true); return; }
    if (W.isWater(x, z)) { toast(L('ferryPickLand'), true); return; }
    const sh = yard.ship;
    if (sh.state === 'sail' || sh.state === 'load') { toast(L('ferryBusy'), true); return; }
    loadShip(yard, men);
    if (sh.loading) sh.loading.auto = { x, z };
}
function ferryTick(dt) {
    for (const b of S.buildings) {
        const sh = b.ship; if (!sh) continue;
        const m = sh.mesh;
        sh.aboard = (sh.aboard || []).filter(p => !p.dead);
        if (sh.state === 'load' && sh.loading) {
            const ld = sh.loading; ld.t += dt;
            ld.men = ld.men.filter(p => !p.dead && p.order === 'ferry');
            for (const p of ld.men) if (!p.boarded && (Math.hypot(p.x - ld.bp[0], p.z - ld.bp[1]) < 10 || (!(p.path && p.pi < p.path.length) && Math.hypot(p.x - ld.bp[0], p.z - ld.bp[1]) < 18))) { p.boarded = sh; p.fig.visible = false; sh.aboard.push(p); }
            const waiting = ld.men.filter(p => !p.boarded);
            if (!waiting.length || ld.t > 45) {
                for (const p of waiting) { p.order = null; p.held = false; }
                sh.loading = null;
                sh.state = 'dock';
                if (!(ld.auto && sh.aboard.length && sailShip(b, ld.auto.x, ld.auto.z, true, 'home')) && sh.aboard.length) { shipSteer = b; toast(L('shipReady'), true); }
            }
        } else if (sh.state === 'sail') {
            const w = sh.way[sh.wi]; const dx = w[0] - sh.x, dz = w[1] - sh.z, d = Math.hypot(dx, dz), stp = 6 * dt;
            if (d <= stp) { sh.x = w[0]; sh.z = w[1]; sh.wi++; }
            else { sh.x += dx / d * stp; sh.z += dz / d * stp; const want = Math.atan2(dx, dz); m.rotation.y += Math.atan2(Math.sin(want - m.rotation.y), Math.cos(want - m.rotation.y)) * Math.min(1, dt * 2); }
            if (sh.wi >= sh.way.length) {
                sh.state = 'dock';
                const ds = sh.dest || {};
                if (ds.unload) unloadShip(b, null, [ds.x, ds.z]);
                if (ds.then === 'home') { sh.dest = null; sailShip(b, sh.home[0], sh.home[1], false); }
            }
        }
        for (const p of sh.aboard) { p.x = sh.x; p.z = sh.z; }
        const going = sh.state === 'sail';
        sh.sailK = (sh.sailK || 0) + ((going ? 1 : 0) - (sh.sailK || 0)) * Math.min(1, dt * 1.2);
        if (m.userData.setSail) { m.userData.setSail(sh.sailK); m.userData.row(S.t, going); }
        m.position.set(sh.x, W.WATER_Y - 0.15 + Math.sin(S.t * 0.9 + b.id) * 0.08, sh.z);
        m.rotation.z = Math.sin(S.t * 0.7 + b.id) * (going ? 0.05 : 0.025);
    }
}
function waterLine(x0, z0, x1, z1) {
    const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 1.5);
    for (let i = 1; i <= n; i++) if (W.groundHeight(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n) > W.WATER_Y - 0.1) return false;
    return true;
}
function boatsTick(dt) {
    for (const b of S.buildings) {
        const bt = b.boat; if (!bt) continue;
        const m = bt.mesh;
        if (bt.state === 'home') {
            if (b.worker && b.rise >= 1 && bt.catch === 0 && (bt.t -= dt) <= 0) {
                // look for open water a way off that can be reached in a straight run
                for (let k = 0; k < 30; k++) {
                    const a = Math.random() * 6.283, r = 12 + Math.random() * 30, tx = bt.home[0] + Math.cos(a) * r, tz = bt.home[1] + Math.sin(a) * r;
                    if (W.groundHeight(tx, tz) < W.WATER_Y - 0.6 && waterLine(bt.home[0], bt.home[1], tx, tz)) { bt.target = [tx, tz]; bt.state = 'out'; break; }
                }
                bt.t = 3;
            }
        } else if (bt.state === 'out' || bt.state === 'back') {
            const [tx, tz] = bt.state === 'out' ? bt.target : bt.home;
            const dx = tx - bt.x, dz = tz - bt.z, d = Math.hypot(dx, dz), st = 2.6 * dt;
            if (d <= st) { bt.x = tx; bt.z = tz; if (bt.state === 'out') { bt.state = 'fishing'; bt.t = 14; } else { bt.state = 'home'; bt.catch = 8; bt.t = 6; } }
            else { bt.x += dx / d * st; bt.z += dz / d * st; const want = Math.atan2(dx, dz); m.rotation.y += Math.atan2(Math.sin(want - m.rotation.y), Math.cos(want - m.rotation.y)) * Math.min(1, dt * 2); }
        } else if (bt.state === 'fishing') {
            bt.t -= dt;
            m.rotation.y += dt * 0.15;
            if (Math.random() < dt * 0.6) puff(bt.x + (Math.random() - 0.5) * 2, W.WATER_Y + 0.2, bt.z + (Math.random() - 0.5) * 2, 0.5, 0.8, 0.4, 0);
            if (bt.t <= 0) bt.state = 'back';
        }
        // rowing out and back; at the fishing ground the oars rest and the net is cast and hauled in
        const u = m.userData, moving = bt.state === 'out' || bt.state === 'back';
        if (u.oars) u.oars.forEach((o, k) => { const r = moving ? clock * 3.2 : 0; o.rotation.x = Math.sin(r) * 0.55; o.rotation.z = (k ? -1 : 1) * (moving ? 0.15 + Math.cos(r) * 0.18 : 0.35); });
        if (u.net) {
            if (bt.state === 'fishing') { const c = (clock * 0.35 + b.id) % 1, out = c < 0.25 ? c / 0.25 : c < 0.75 ? 1 : 1 - (c - 0.75) / 0.25; u.net.position.set(1.0 + out * 1.4, 0.45 - out * 0.55, -0.3); u.net.scale.set(1 + out * 2.2, 0.4 - out * 0.3, 1 + out * 2.2); if (c > 0.24 && c < 0.27 && Math.random() < 0.5) puff(bt.x + 2, W.WATER_Y + 0.1, bt.z, 0.6, 0.8, 0.5, 0); }
            else { u.net.position.set(0, 0.45, -0.3); u.net.scale.set(1, 0.4, 1); }
        }
        m.position.set(bt.x, W.WATER_Y - 0.12 + Math.sin(clock * 1.6 + b.id) * 0.05, bt.z);
        m.rotation.z = Math.sin(clock * 1.3 + b.id) * 0.04;
        if (m.userData.sail) m.userData.sail.visible = bt.state === 'out' || bt.state === 'back';
    }
}
// flocks and caravans of camels in the dry country, and by the Ayyubid keep
function spawnAnimals() {
    const spots = [[-140, 60], [140, -60], [-60, -140], [60, 140], [-150, -130]];
    for (const [hx, hz] of spots) {
        if (W.isWater(hx, hz)) continue;
        for (let i = 0; i < 4; i++) camels.push({ hx, hz, x: hx + (Math.random() - 0.5) * 8, z: hz + (Math.random() - 0.5) * 8, y: 0, rot: Math.random() * 6, tx: hx, tz: hz, t: Math.random() * 5, walk: 0, phase: 0, range: 12, speed: 0.9, size: 0.95 + Math.random() * 0.1 });
    }
    for (const sd of S.sides) if (sd && sd.style === 'ay' && sd.keep) {
        const hx = sd.keep.x + (sd.id === 0 ? -16 : 16), hz = sd.keep.z + (sd.id === 0 ? -8 : 8);
        for (let i = 0; i < 3; i++) camels.push({ hx, hz, x: hx + i * 2.4, z: hz, y: 0, rot: 1, tx: hx, tz: hz, t: 9, walk: 0, phase: 0, range: 3, speed: 0.6, size: 1 });
    }
}
// ---------------------------------------------------------------- caravans
// with a caravanserai built, every while a trader comes in from the edge of the land leading three
// camels loaded with goods. The enemy sometimes rides out to rob it: guard the road, or lose the load.
const GOODS = [{ wood: 40 }, { iron: 8 }, { bricks: 30 }, { bread: 30 }, { veg: 20 }, { meat: 20 }, { horse: 3 }, { clay: 24 }];
const caravans = [];
function caravanTick(dt) {
    if (S.qb || !S.sides[0]) return;
    const khan = S.buildings.find(b => b.side === 0 && b.kind === 'khan' && b.alive && b.rise >= 1);
    if (khan && (S.caravanT = (S.caravanT === undefined ? 40 : S.caravanT) - dt) <= 0) { S.caravanT = 100 + Math.random() * 40; sendCaravan(khan); }
    for (let i = caravans.length - 1; i >= 0; i--) {
        const c = caravans[i], p = c.p;
        // the camels walk in a line behind the trader
        c.camels.forEach((a, k) => {
            const ox = Math.sin(p.rot) * (2.6 + k * 2.4), oz = Math.cos(p.rot) * (2.6 + k * 2.4);
            a.tx = p.x - ox; a.tz = p.z - oz; a.hx = a.tx; a.hz = a.tz; a.t = 99; a.speed = 3.2;
        });
        if (p.dead && !c.done) {
            c.done = true;
            toast(L('carRobbed'), true);
            for (const a of c.camels) a.gone = true;
        }
        if (c.done) { for (const a of c.camels) { const j = camels.indexOf(a); if (j >= 0) camels.splice(j, 1); } caravans.splice(i, 1); }
    }
}
function sendCaravan(khan) {
    const s0 = seatOf(0), s1 = seatOf(1);
    let dx = s0.x - s1.x, dz = s0.z - s1.z; const dl = Math.hypot(dx, dz); dx /= dl; dz /= dl;
    let x = s0.x + dx * 200, z = s0.z + dz * 200;
    const E = W.HALF - 20; x = Math.max(-E, Math.min(E, x)); z = Math.max(-E, Math.min(E, z));
    for (let t = 0; t < 40 && W.isWater(x, z); t++) { x += (Math.random() - 0.5) * 10; z += (Math.random() - 0.5) * 10; }
    const p = addPerson(0, 'trader', x, z, 'peasant');
    p.speed = 2.6; p.hp = p.maxHp = 60;
    const [kx, kz] = doorOf(khan);
    walkTo(p, kx, kz);
    const goods = {}; for (let k = 0; k < 2; k++) Object.assign(goods, GOODS[Math.random() * GOODS.length | 0]);
    const c = { p, khan, goods, camels: [], done: false };
    for (let k = 0; k < 3; k++) { const a = { hx: x, hz: z, x: x - 2 * (k + 1), z, y: 0, rot: 0, tx: x, tz: z, t: 99, walk: 0, phase: 0, range: 0, speed: 3.2, size: 1, load: true }; camels.push(a); c.camels.push(a); }
    caravans.push(c);
    toast(L('carComing', costText(goods)));
    // the enemy may ride out to rob it
    const sd1 = S.sides[1];
    if (sd1 && Math.random() < 0.35) {
        const raiders = soldiersOf(1).filter(r => !r.order && !TROOPS[r.troop].siege).slice(0, 4);
        if (raiders.length) {
            const mx = x + (kx - x) * 0.55, mz = z + (kz - z) * 0.55;
            for (const r of raiders) { r.order = 'move'; r.post = null; walkTo(r, mx + (Math.random() - 0.5) * 4, mz + (Math.random() - 0.5) * 4); }
            setTimeout(() => toast(L('carRaid', menN(raiders.length)), true), 3000);
        }
    }
}
function traderTick(p, dt) {
    const c = caravans.find(c => c.p === p);
    if (p.path && p.pi < p.path.length) { moveAlong(p, dt); p.fig.walk = 1; return; }
    p.fig.walk = 0;
    if (!c || c.done) { p.dead = true; p.gone = true; p.deadT = 13; return; }
    if (!c.khan.alive) { c.done = true; p.dead = true; p.gone = true; p.deadT = 13; return; }
    // at the khan: the goods go to the stores
    const sd = S.sides[0];
    for (const [k, v] of Object.entries(c.goods)) sd.res[k] = (sd.res[k] || 0) + v;
    toast('🐪 ' + L('carIn', costText(c.goods)));
    dust(c.khan.x, c.khan.y + 1, c.khan.z, 4, 1.5);
    c.done = true; p.dead = true; p.gone = true; p.deadT = 13;
    refreshBar();
}
function spawnDeer() {
    if (!camels.length) spawnAnimals();
    const herds = [[-74, 14], [-8, 70], [-80, -14], [74, -14], [8, -70], [80, 14], [-2, 40], [2, -40], [-130, -40], [130, 40], [-60, 125], [60, -125]];
    for (const [hx, hz] of herds) for (let i = 0; i < 4; i++) {
        const x = hx + (Math.random() - 0.5) * 8, z = hz + (Math.random() - 0.5) * 8;
        if (W.isWater(x, z)) continue;
        S.deer.push({ x, z, y: W.groundHeight(x, z), rot: Math.random() * 6, hx, hz, tx: x, tz: z, walk: 0, phase: 0, t: Math.random() * 5, dead: false, gone: false, hunted: null });
    }
}
function tickDeer(dt) {
    for (const d of S.deer) {
        if (d.dead) continue;
        d.t -= dt;
        // startled: anyone walking close sends the deer bounding away, then they settle again
        d.look = (d.look || Math.random() * 0.6) - dt;
        if (d.look <= 0 && !d.hunted) {
            d.look = 0.6;
            let near = null, nd = 7;
            for (const p of S.people) { if (p.dead) continue; const k = Math.abs(p.x - d.x) + Math.abs(p.z - d.z); if (k < nd) { nd = k; near = p; } }
            if (near) {
                const ax = d.x - near.x, az = d.z - near.z, al = Math.hypot(ax, az) || 1;
                const tx = d.x + ax / al * 14, tz = d.z + az / al * 14;
                if (!W.isWater(tx, tz) && Math.abs(tx) < W.HALF - 18 && Math.abs(tz) < W.HALF - 18) { d.tx = tx; d.tz = tz; d.flee = 2.5; d.t = 5; }
            }
        }
        if (d.flee > 0) d.flee -= dt;
        if (d.t <= 0) {
            d.t = 3 + Math.random() * 6;
            const a = Math.random() * 6.28, r = Math.random() * 10;
            const tx = d.hx + Math.cos(a) * r, tz = d.hz + Math.sin(a) * r;
            if (!W.isWater(tx, tz)) { d.tx = tx; d.tz = tz; }
        }
        const dx = d.tx - d.x, dz = d.tz - d.z, dd = Math.hypot(dx, dz);
        if (dd > 0.3) {
            const s = Math.min(dd, (d.flee > 0 ? 5.5 : 1.2) * dt);
            d.x += dx / dd * s; d.z += dz / dd * s; d.walk = 1; d.phase += s * (d.flee > 0 ? 2.2 : 3.5);
            if (d.flee <= 0 && dd < 4 && Math.hypot(d.x - d.hx, d.z - d.hz) > 16) { d.hx = d.x; d.hz = d.z; }
            d.rot = Math.atan2(dx, dz);
        } else d.walk = 0;
        d.y = W.groundHeight(d.x, d.z);
    }
    // a herd that has been hunted out slowly comes back
    if (Math.random() < dt * 0.02) {
        const gone = S.deer.filter(d => d.gone);
        if (gone.length) { const d = gone[0]; Object.assign(d, { dead: false, gone: false, hunted: null, x: d.hx, z: d.hz }); }
    }
}

// ---------------------------------------------------------------- arrows
const arrowGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.8, 4); arrowGeo.rotateX(Math.PI / 2);
const arrowMesh = new THREE.InstancedMesh(arrowGeo, new THREE.MeshStandardMaterial({ color: '#5a4630' }), 300);
arrowMesh.count = 0; arrowMesh.frustumCulled = false; scene.add(arrowMesh);
const stoneMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.3, 1), new THREE.MeshStandardMaterial({ color: '#7e786c', roughness: 1, flatShading: true }), 40);
stoneMesh.count = 0; stoneMesh.frustumCulled = false; stoneMesh.castShadow = true; scene.add(stoneMesh);
const fireMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.3, 1), new THREE.MeshBasicMaterial({ color: '#ffa030' }), 40);
fireMesh.count = 0; fireMesh.frustumCulled = false; scene.add(fireMesh);
const boltGeo = new THREE.CylinderGeometry(0.04, 0.04, 2.0, 5); boltGeo.rotateX(Math.PI / 2);
const boltMesh = new THREE.InstancedMesh(boltGeo, new THREE.MeshStandardMaterial({ color: '#4a3622' }), 40);
boltMesh.count = 0; boltMesh.frustumCulled = false; scene.add(boltMesh);
function fireLands(a) {
    for (let i = 0; i < 6; i++) puff(a.tx + (Math.random() - 0.5) * 2, (a.ty || 0) + 0.4, a.tz + (Math.random() - 0.5) * 2, 1.4, 2.5, 1.4, 1);
    if (actx) SND.crackle(a.tx, a.tz, 10);
    if (a.targetB && a.targetB.alive) hurt(a.targetB, a.dmg * 1.5, a.side);
    for (const o of S.people) if (!o.dead && o.side !== a.side && !o.down && Math.hypot(o.x - a.tx, o.z - a.tz) < 2.4) { hurt(o, a.dmg * 0.6, a.side); o.burn = 4; o.burnBy = a.side; }
}
function stoneLands(a) {
    if (a.targetB && a.targetB.alive) hurt(a.targetB, a.dmg, a.side);
    dust(a.tx, (a.ty || 0) + 0.3, a.tz, 16, 3);
    if (actx) fx('crash', a.tx, a.tz, 0.9, () => SND.crash(a.tx, a.tz));
    if (Math.hypot(a.tx - cam.tx, a.tz - cam.tz) < 30) shake(0.35);
    for (const o of S.people) if (!o.dead && o.side !== a.side && !o.down && Math.hypot(o.x - a.tx, o.z - a.tz) < 3.2) hurt(o, a.dmg * (1 - Math.hypot(o.x - a.tx, o.z - a.tz) / 4.5), a.side);
}
function shoot(from, target, deer = null, fromY = 1.5, dmg = null) {
    const tx = deer ? deer.x : target.x, tz = deer ? deer.z : target.z;
    const d = Math.hypot(tx - from.x, tz - from.z);
    S.arrows.push({ x0: from.x, y0: (from.y || 0) + fromY, z0: from.z, target, deer, tx, tz, ty: (deer ? deer.y + 0.9 : (target.y || 0) + 1.1),
        t: 0, dur: Math.max(0.35, d / 26), arc: d * 0.12, side: from.side, dmg: dmg ?? (from.troop ? TROOPS[from.troop].dmg : 8) });
    snd('arrow', from.x, from.z);
}
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _up = new THREE.Vector3(0, 0, 1);
function tickArrows(dt) {
    let n = 0, ns = 0, nb = 0, nf = 0;
    S.arrows = S.arrows.filter(a => {
        a.t += dt;
        if (a.t < 0) return true;   // the stone is still in the cup while the arm swings
        const k = Math.min(1, a.t / a.dur);
        if (a.target && !a.target.dead) { a.tx = a.target.x; a.tz = a.target.z; }
        const x = a.x0 + (a.tx - a.x0) * k, z = a.z0 + (a.tz - a.z0) * k, y = a.y0 + (a.ty - a.y0) * k + Math.sin(k * Math.PI) * a.arc;
        const k2 = Math.min(1, k + 0.02);
        _v2.set(a.x0 + (a.tx - a.x0) * k2 - x, a.y0 + (a.ty - a.y0) * k2 + Math.sin(k2 * Math.PI) * a.arc - y, a.z0 + (a.tz - a.z0) * k2 - z).normalize();
        _q.setFromUnitVectors(_up, _v2);
        if (a.heavy === 'fire') { if (nf < 40) { _m.compose(_v.set(x, y, z), _q.identity(), _s.set(0.6, 0.6, 0.6)); fireMesh.setMatrixAt(nf++, _m); _s.set(1, 1, 1); if (Math.random() < 0.4) puff(x, y, z, 0.5, 0.8, 0.3, 1); } }
        else if (a.heavy === 'pebble') { if (ns < 40) { _m.compose(_v.set(x, y, z), _q.identity(), _s.set(0.25, 0.25, 0.25)); stoneMesh.setMatrixAt(ns++, _m); _s.set(1, 1, 1); } }
        else if (a.heavy === 'stone') { if (ns < 40) { _q.setFromAxisAngle(_v2.set(1, 0.3, 0).normalize(), a.t * 8); _m.compose(_v.set(x, y, z), _q, _s); stoneMesh.setMatrixAt(ns++, _m); } }
        else if (a.heavy === 'bolt') { if (nb < 40) { _m.compose(_v.set(x, y, z), _q, _s); boltMesh.setMatrixAt(nb++, _m); } }
        else if (n < 300) { _m.compose(_v.set(x, y, z), _q, _s); arrowMesh.setMatrixAt(n++, _m); }
        if (k >= 1) {
            if (a.heavy === 'stone') { stoneLands(a); return false; }
            if (a.heavy === 'fire') { fireLands(a); return false; }
            if (a.deer) { a.deer.dead = true; }
            else if (a.target && !a.target.dead && a.target.hp !== undefined) hurt(a.target, a.dmg, a.side);
            return false;
        }
        return true;
    });
    arrowMesh.count = n; arrowMesh.instanceMatrix.needsUpdate = true;
    stoneMesh.count = ns; stoneMesh.instanceMatrix.needsUpdate = true;
    fireMesh.count = nf; fireMesh.instanceMatrix.needsUpdate = true;
    boltMesh.count = nb; boltMesh.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- smoke and dust
const SMOKE_MAX = 700;
const smokeGeo = new THREE.BufferGeometry();
const sPos = new Float32Array(SMOKE_MAX * 3), sSize = new Float32Array(SMOKE_MAX), sAlpha = new Float32Array(SMOKE_MAX), sTint = new Float32Array(SMOKE_MAX);
smokeGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
smokeGeo.setAttribute('aSize', new THREE.BufferAttribute(sSize, 1));
smokeGeo.setAttribute('aAlpha', new THREE.BufferAttribute(sAlpha, 1));
smokeGeo.setAttribute('aTint', new THREE.BufferAttribute(sTint, 1));
const puffTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,0.8)'); g.addColorStop(0.5, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const smokeMat = new THREE.ShaderMaterial({
    uniforms: { uTex: { value: puffTex }, uH: { value: innerHeight } },
    vertexShader: `attribute float aSize; attribute float aAlpha; attribute float aTint; varying float vA; varying float vT;
        uniform float uH; void main(){ vA=aAlpha; vT=aTint; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=aSize*uH/max(0.001,-mv.z); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `uniform sampler2D uTex; varying float vA; varying float vT; void main(){ vec4 t=texture2D(uTex,gl_PointCoord); if(t.a*vA<0.004) discard; vec3 c=mix(vec3(0.55,0.52,0.48),vec3(0.78,0.68,0.52),vT); gl_FragColor=vec4(c,t.a*vA); }`,
    transparent: true, depthWrite: false
});
const smokePts = new THREE.Points(smokeGeo, smokeMat); smokePts.frustumCulled = false; smokePts.renderOrder = 4; scene.add(smokePts);
const puffs = [];
function puff(x, y, z, size, life, vy, tint = 0, vx = 0, vz = 0) {
    if (puffs.length >= SMOKE_MAX) puffs.shift();
    puffs.push({ x, y, z, size, life, age: 0, vy, vx, vz, tint });
}
function dust(x, y, z, n, s) { for (let i = 0; i < n; i++) puff(x + (Math.random() - 0.5) * s * 2, y + Math.random() * s * 0.5, z + (Math.random() - 0.5) * s * 2, 0.9 + Math.random() * 1.2, 1.8, 0.35, 1, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8); }
function tickSmoke(dt) {
    let n = 0;
    for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i];
        p.age += dt;
        if (p.age >= p.life) { puffs.splice(i, 1); continue; }
        p.x += (p.vx + 0.35) * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    }
    for (const p of puffs) {
        const k = p.age / p.life;
        sPos[n * 3] = p.x; sPos[n * 3 + 1] = p.y; sPos[n * 3 + 2] = p.z;
        sSize[n] = p.size * (0.5 + k * 1.4); sAlpha[n] = Math.sin(Math.min(1, k * 3) * Math.PI / 2) * (1 - k) * (p.tint > 0.5 ? 0.32 : 0.42); sTint[n] = p.tint;
        n++;
    }
    smokeGeo.setDrawRange(0, n);
    for (const a of ['position', 'aSize', 'aAlpha', 'aTint']) smokeGeo.attributes[a].needsUpdate = true;
}

// ---------------------------------------------------------------- floating text
const labels = $('labels');
const floaters = [];
function floatText(x, y, z, text, cls = '') {
    if (floaters.length > 12) { const o = floaters.shift(); o.el.remove(); }
    const el = document.createElement('span'); el.textContent = text; if (cls) el.className = cls;
    labels.appendChild(el);
    floaters.push({ el, x, y, z, t: 0 });
}
function tickFloaters(dt) {
    for (let i = floaters.length - 1; i >= 0; i--) {
        const f = floaters[i];
        f.t += dt;
        if (f.t > 1.8) { f.el.remove(); floaters.splice(i, 1); continue; }
        _v.set(f.x, f.y + f.t * 1.2, f.z).project(camera);
        if (_v.z > 1) { f.el.style.opacity = 0; continue; }
        f.el.style.transform = `translate(${(_v.x * 0.5 + 0.5) * innerWidth}px, ${(-_v.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-50%)`;
        f.el.style.opacity = String(Math.min(1, (1.8 - f.t) * 2));
    }
}

// ---------------------------------------------------------------- sound
let actx = null; const sfxBuf = {};
function audio() {
    if (actx) return actx;
    try {
        actx = new (window.AudioContext || window.webkitAudioContext)();
        const load = (name, file) => fetch('sfx/' + file).then(r => r.arrayBuffer()).then(b => actx.decodeAudioData(b)).then(buf => { (sfxBuf[name] = sfxBuf[name] || []).push(buf); }).catch(() => {});
        for (let i = 1; i <= 3; i++) load('arrow', `arrow_flight_0${i}.ogg`);
        for (let i = 1; i <= 6; i++) load('clash', `clash_${i}.ogg`);
        for (let i = 1; i <= 3; i++) load('sword', `sword_attack_${i}.ogg`);
        // recorded sounds (CC0, see the licence files in sfx/): where one is missing the made-up one plays
        load('chop', 'chop_1.ogg');
        for (let i = 1; i <= 3; i++) { load('creak', `creak_${i}.ogg`); load('anvil', `anvil_${i}.ogg`); load('draw', `draw_${i}.ogg`); load('crash', `crash_${i}.ogg`); }
        for (let i = 1; i <= 6; i++) load('step', `step_${i}.ogg`);
        for (let i = 1; i <= 2; i++) load('whoosh', `whoosh_${i}.ogg`);
        load('ratchet', 'ratchet_1.ogg');
        load('takbir_film', 'takbir_film.ogg?v=b52'); load('takbir_short', 'takbir_short.ogg?v=b52'); load('fall_roar', 'fall_roar.ogg?v=b52');   // the owner's own recording of the army's takbir
        SND.start(actx);
    } catch (e) { actx = null; }
    return actx;
}
let muted = false;
// each kind of sound waits a little before it plays again, so a battle is a rhythm and not a rattle
const SND_GAP = { clash: 0.45, sword: 0.5, arrow: 0.3, anvil: 1.4, chop: 0.5, step: 0.18, crash: 0.25, creak: 1.5, draw: 0.6, whoosh: 0.4, ratchet: 0.8 };
const sndLast = {};
function snd(name, x, z, gain = 0.5) {
    if (muted || !actx || !sfxBuf[name]) return;
    const d = Math.hypot(x - cam.tx, z - cam.tz);
    if (d > 55) return;
    const now = actx.currentTime;
    if (now - (sndLast[name] || -9) < (SND_GAP[name] || 0.15)) return;
    sndLast[name] = now;
    const list = sfxBuf[name];
    const src = actx.createBufferSource(); src.buffer = list[(Math.random() * list.length) | 0];
    const g = actx.createGain(); g.gain.value = gain * Math.pow(Math.max(0, 1 - d / 55), 1.4) * Math.min(1, 40 / Math.max(25, cam.dist)) * 0.4;
    src.playbackRate.value = 0.9 + Math.random() * 0.18;
    // far away: dull and soft, as a sound across a field really is
    const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200 - Math.min(1, (d + cam.dist * 0.4) / 70) * 4300;
    src.connect(lp).connect(g).connect(SND.bus || actx.destination); src.start();
}
// a sound heard over the whole field (the army's takbir in a victory), not from one spot
let takbirAt = -99;
function voiceOver(name, gain = 0.9) {
    if (muted || !actx || !sfxBuf[name]) return false;
    const src = actx.createBufferSource(); src.buffer = sfxBuf[name][0];
    const g = actx.createGain(); g.gain.value = gain;
    src.connect(g).connect(SND.bus || actx.destination); src.start();
    if (/takbir/.test(name)) takbirAt = actx.currentTime + src.buffer.duration;
    return true;
}
// a recorded sound when there is one, the made-up one when not
function fx(name, x, z, gain, made) { if (sfxBuf[name]) snd(name, x, z, gain); else if (made) made(); }
// a chop or a hammer blow: a short knock made on the spot
function workSound(p) {
    if (!actx) return;
    const k = p.home ? p.home.kind : '';
    if (k === 'smith') fx('anvil', p.x, p.z, 0.5, () => SND.anvil(p.x, p.z));
    else if (k === 'mine') fx('chop', p.x, p.z, 0.35, () => SND.knock(p.x, p.z, true));
    else if (k === 'farm') SND.swish(p.x, p.z);
    else if (k === 'bakery') SND.thump(p.x, p.z);
    else if (k === 'woodcutter') fx('chop', p.x, p.z, 0.6, () => SND.knock(p.x, p.z, false));
    else fx('chop', p.x, p.z, 0.3, () => SND.knock(p.x, p.z, false));
}
// ---- the sounds of the place: what is near the camera is heard, the rest is not
let soundT = 0;
function soundTick(dt) {
    SND.listen(cam.tx, cam.tz, cam.yaw, cam.dist);
    soundT -= dt;
    if (soundT > 0 || !actx || !S.sides[0]) return;
    soundT = 0.25;
    const ch = p => Math.random() < p * 0.12;
    for (const b of S.buildings) {
        if (!b.alive || b.rise < 1) continue;
        if (Math.abs(b.x - cam.tx) > 50 || Math.abs(b.z - cam.tz) > 50) continue;
        const busy = b.busy > 0;
        switch (b.kind) {
            case 'kiln': if (busy && ch(0.8)) SND.crackle(b.x, b.z, 8); break;
            case 'bakery': if (busy && ch(0.5)) SND.crackle(b.x, b.z, 5); break;
            case 'smith': if (busy && ch(0.2)) fx('anvil', b.x, b.z, 0.25, () => SND.anvil(b.x, b.z)); break;
            case 'spearmaker': case 'bowyer': if (busy && ch(0.3)) fx('chop', b.x, b.z, 0.3, () => SND.knock(b.x, b.z)); break;
            case 'mill': if (busy && ch(0.45)) fx('creak', b.x, b.z, 0.5, () => SND.creak(b.x, b.z)); break;
            case 'campfire': if (ch(0.6)) SND.crackle(b.x, b.z, 4); break;
            case 'keep': case 'barracks': if (ch(0.06)) SND.hooves(b.x + 4, b.z + 4); break;
            case 'fisher': if (b.worker && ch(0.2)) SND.splash(b.x, b.z + 4); break;
        }
    }
    // marching feet
    const marching = S.people.filter(p => !p.dead && p.role === 'soldier' && p.fig.walk > 0.5 && Math.abs(p.x - cam.tx) < 30 && Math.abs(p.z - cam.tz) < 30);
    if (marching.length && ch(Math.min(5, marching.length * 0.6))) { const p = marching[Math.random() * marching.length | 0]; snd('step', p.x, p.z, 0.35); }
    // the fight: men shout, the hurt groan, horses take fright
    const fighting = S.people.filter(p => !p.dead && (p.role === 'soldier' || p.role === 'lord') && p.target && !p.target.dead && Math.abs(p.x - cam.tx) < 50 && Math.abs(p.z - cam.tz) < 50);
    if (fighting.length) {
        if (ch(Math.min(1.5, fighting.length * 0.08))) { const p = fighting[Math.random() * fighting.length | 0]; snd(Math.random() < 0.5 ? 'clash' : 'sword', p.x, p.z, 0.22); }
    }
    // the beds: the shore, the trees and the far battle, from what lies round the middle of the view
    let wat = 0, tr = 0;
    for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, r = 6 + (k % 4) * 7, x = cam.tx + Math.cos(a) * r, z = cam.tz + Math.sin(a) * r; if (W.isWater(x, z)) wat++; }
    for (const t of W.trees) if (t.alive && Math.abs(t.x - cam.tx) < 22 && Math.abs(t.z - cam.tz) < 22) { tr++; if (tr > 30) break; }
    const near = Math.max(0, 1 - (cam.dist - 20) / 120);
    const coast = wat > 0 && wat < 16 ? 1 : wat ? 0.4 : 0;
    SND.ambience(coast * near, Math.min(1, tr / 20) * near, Math.min(1, fighting.length / 25) * Math.max(0.35, near));
    if (cam.dist < 70 && ch(0.12)) { const t = W.trees[Math.random() * W.trees.length | 0]; if (t && t.alive && Math.abs(t.x - cam.tx) < 30 && Math.abs(t.z - cam.tz) < 30) SND.bird(t.x, t.z); }
}
function thud(x, z) { snd('clash', x, z, 0.0); }

// ---------------------------------------------------------------- combat
function hurt(target, dmg, bySide) {
    if (target.dead || !target.alive && target.kind) return;
    // man against man the fight lasts longer (blows land at two thirds), so he has time to see it and join it
    const pace = !target.kind && (target.role === 'soldier' || target.role === 'lord') ? 0.65 : 1;
    target.hp -= target.kind ? dmg : dmg * pace * buffArmor(target) * (target.role === 'soldier' ? armorMul(target.side) / (isFoe(target.side) ? D().hp : 1) : 1);
    if (!target.kind && S.battle && !S.battle.clashed && target.role === 'soldier' && Math.hypot(target.x - cam.tx, target.z - cam.tz) < 45) { S.battle.clashed = true; slowMo(1.3); shake(0.25); }
    if (!target.kind && target.fig && dmg > 0) target.fig.hitT = 0.35;   // he staggers under the blow
    if (target.kind) {   // a building
        if (Math.random() < 0.3) dust(target.x, target.y + 2, target.z, 2, 1.5);
        if (target.side === 0 && S.t - (S.lastAttackNote || -99) > 20) { S.lastAttackNote = S.t; toast(L('tUnderAttack'), true); }
        if (target.hp <= 0) {
            if (target.kind === 'keep' && !S.qb) { castleFalls(target.side); return; }
            if (/wall|gate|tower/.test(target.kind)) removeBuilding(target, true);
            else target.hp = 1;   // sacked and burning, but standing: it mends after the battle
        }
        return;
    }
    if (target.hp <= 0 && target.role === 'lord') { lordDown(target); return; }
    if (target.hp <= 0) kill(target);
    else if (target.role === 'peasant' || target.role === 'worker') { /* he runs for the fire */ }
    void bySide;
}
// a lord is never killed: struck down, he is carried back to his keep, and his side loses the battle
function lordDown(p) {
    if (p.down) return;
    p.down = true; p.downAt = S.t; p.hp = 1; p.target = null; p.targetB = null; p.order = null;
    const k = S.sides[p.side].keep;
    walkTo(p, k.x + 2, k.z + 8 * (p.side === 0 ? 1 : -1));
    if (p.side === 0) toast(L('lordDown'), true);
}
function kill(p) {
    if (p.dead) return;
    if (S.battle && p.side === 1 && (p.role === 'soldier')) {
        S.battle.kills++;
        const k = S.battle.kills;
        if (k === 1 || k === 5 || k === 10 || k % 10 === 0) floatBig(L('killN', menN(k)));
    }
    p.dead = true; p.deadT = 0; p.queue.length = 0; p.act = null; p.carry = null;
    p.fig.walk = 0; p.fig.pose = 'stand';
    if (p.home) { p.home.worker = null; p.home = null; }
    if (p.claim) { p.claim.claimed = null; p.claim = null; }
    if (p.role === 'lord') defeat(p.side);
    snd('clash', p.x, p.z, 0.4);
}
// sides on one team do not fight; with no teams set every side is on its own
function sameTeam(a, b) { if (a === b) return true; const A = S.sides[a], B = S.sides[b]; return !!(A && B && A.team !== undefined && A.team === B.team); }
function enemiesOf(side) { return S.people.filter(o => !o.dead && !sameTeam(o.side, side)); }
// ---------------------------------------------------------------- siege: rams, ladders, towers
// the ram goes for the gate (or a wall, or any building) and batters it; ladders and the tower go to
// the nearest stretch of wall, and once set against it the side's men climb over there
function breachTarget(p, tr) {
    let best = null, bd = 1e9;
    for (const b of S.buildings) {
        if (!b.alive || b.hp <= 1 || sameTeam(b.side, p.side) || b.kind === 'campfire' || b.def.moat) continue;
        let d = Math.hypot(b.x - p.x, b.z - p.z);
        if (tr.breach === 'ram') { if (b.def.gate) d -= 30; else if (/wall|tower/.test(b.kind)) d -= 8; }
        else { if (!/wall|tower/.test(b.kind) || b.def.gate || (b.climb && b.climb[p.side])) continue; }
        if (d < bd) { bd = d; best = b; }
    }
    return best;
}
function breachTick(p, dt, tr, foes) {
    p.cool -= dt; p.repath -= dt;
    if (p.docked) {
        if (!p.docked.alive) { p.docked = null; return true; }
        p.fig.walk = 0; p.fig.pose = 'stand';
        if (tr.breach === 'tower' && p.cool <= 0) {
            let t = null, td = tr.range;
            for (const o of foes) { if (o.down) continue; const d = Math.hypot(o.x - p.x, o.z - p.z); if (d < td) { td = d; t = o; } }
            if (t) { p.cool = tr.cd; p.fireT = 1; p.aimRot = Math.atan2(t.x - p.x, t.z - p.z); fireHeavy(p, t, 'volley', dmgOf(p), false); }
        }
        return true;
    }
    let b = p.siegeB;
    if (!b || !b.alive || b.hp <= 1 || (tr.breach !== 'ram' && b.climb && b.climb[p.side])) b = null;
    if (!b && (p.thinkT = (p.thinkT || 0) - dt) <= 0) { p.thinkT = 1.2; b = p.siegeB = breachTarget(p, tr); if (b) { walkTo(p, b.x, b.z); p.repath = 5; } }
    if (!b) {
        if (tr.breach === 'tower') return false;     // nothing to climb: the tower fights as an archer platform
        if (p.path && p.pi < p.path.length) moveAlong(p, dt); else { p.fig.walk = 0; p.fig.pose = 'stand'; }
        return true;
    }
    const reach = Math.max(b.def.w, b.def.d) * W.CELL / 2 + 2.8, d = Math.hypot(b.x - p.x, b.z - p.z);
    if (d <= reach) {
        faceTo(p, b.x, b.z, dt); p.fig.walk = 0;
        if (tr.breach === 'ram') {
            p.fig.pose = 'work'; p.fig.workT += dt;
            if (p.cool <= 0) {
                p.cool = tr.cd; p.ramT = 1;
                hurt(b, tr.bdmg * hpMul(p.side, p.troop, 0.15) * buffDmg(p), p.side);
                dust(b.x, b.y + 1, b.z, 3, 1.5);
                fx('crash', b.x, b.z, 0.3, () => SND.crash(b.x, b.z));
            }
        } else {
            b.climb = b.climb || {}; b.climb[p.side] = true; p.docked = b;
            // everyone on this side who is attacking looks for the new way over
            for (const o of S.people) if (o.side === p.side && !o.dead && o.order === 'attack') o.repath = 0;
            if (b.side === 0) toast(L(tr.breach === 'tower' ? 'tTowerOn' : 'tLadderOn'), true);
            else if (p.side === 0) toast(L(tr.breach === 'tower' ? 'tTowerOk' : 'tLadderOk'));
        }
        return true;
    }
    if (!p.path || p.pi >= p.path.length || p.repath <= 0) { walkTo(p, b.x, b.z); p.repath = 5; }
    moveAlong(p, dt);
    return true;
}
// a blow starts the swing the figure plays: a thrust for spear and lance, a cut for sword and dagger
function swing(p) { p.fig.swingT = 0; p.fig.thrust = p.troop === 'spear' || p.troop === 'cav'; }
function soldierTick(p, dt, foes) {
    const tr = TROOPS[p.troop];
    if (p.boarded) { p.fig.walk = 0; return; }                         // aboard the ship: carried, not fighting
    if (p.order === 'ferry') { if (p.path && p.pi < p.path.length) moveAlong(p, dt); else { p.fig.walk = 0; p.fig.pose = 'stand'; } return; }
    if (p.down) { if (p.path && p.pi < p.path.length) moveAlong(p, dt); else { p.fig.walk = 0; p.fig.pose = 'stand'; } return; }
    if (p.cheerT > 0) { p.cheerT -= dt; p.fig.walk = 0; p.fig.pose = 'cheer'; return; }   // the joy of the victory
    if (wallTick(p, dt)) return;
    if (tr.breach) {
        if ((p.order === 'attack' || p.docked) && breachTick(p, dt, tr, foes)) return;
        if (tr.breach !== 'tower') { if (p.path && p.pi < p.path.length) moveAlong(p, dt); else { p.fig.walk = 0; p.fig.pose = 'stand'; } return; }
    }
    const dm = dmgOf(p);
    p.cool -= dt; p.thinkT -= dt; p.repath -= dt;
    // pick the nearest foe within reach of sight; soldiers before peasants
    if (p.thinkT <= 0) {
        p.thinkT = 0.5 + Math.random() * 0.3;
        const sight = (p.onWall ? (tr.ranged ? 26 : 3) : tr.siege ? tr.range : p.order === 'attack' ? 22 : (tr.ranged ? 20 : 14)) * (tr.ranged && !tr.siege ? viewK() : 1);
        let best = null, bd = sight;
        for (const o of foes) {
            if (o.down) continue;
            if (o.onWall && !tr.ranged) continue;   // a man on the wall-walk is out of reach of a blade
            const d = Math.hypot(o.x - p.x, o.z - p.z) + (o.role === 'soldier' || o.role === 'lord' ? 0 : 6);
            if (d < bd) { bd = d; best = o; }
        }
        // a guard does not chase a man across the map: only those near his post
        if (best && p.order !== 'attack' && p.post && Math.hypot(best.x - p.post[0], best.z - p.post[1]) > 30) best = null;
        // men at home go out to meet anyone who comes near the castle
        if (!best && p.order !== 'attack' && p.role === 'soldier') {
            const rl = S.sides[p.side].rally, home = S.qb && rl ? { x: rl[0], z: rl[1] } : seatOf(p.side) || { x: p.x, z: p.z };
            let bd2 = 1e9;
            for (const o of foes) {
                if (o.role !== 'soldier' && o.role !== 'lord') continue;
                if (Math.hypot(o.x - home.x, o.z - home.z) > 42) continue;
                const d = Math.hypot(o.x - p.x, o.z - p.z);
                if (d < bd2) { bd2 = d; best = o; }
            }
        }
        p.target = best;
        if (!best && p.order === 'attack') {
            // the enemy's buildings, the keep last
            const t = p.goalB && p.goalB.alive ? p.goalB : null;
            p.targetB = t;
        } else p.targetB = null;
    }
    const t = p.target && !p.target.dead && !p.target.down ? p.target : null;
    if (t) {
        const d = Math.hypot(t.x - p.x, t.z - p.z);
        // a little slack on the reach, so two men who meet strike instead of shuffling round each other
        // each weapon fights at its own length: the spearman holds the foe at the point of his spear, the
        // swordsman closes in to blade's reach, the rider strikes from the saddle
        const reach = (p.onWall ? (tr.ranged ? tr.range + 8 : 2.8) : tr.range + (tr.ranged ? 0 : 0.25)) * (tr.ranged && !tr.siege ? viewK() : 1);
        if (p.onWall && d > reach) { p.fig.walk = 0; p.fig.pose = 'guard'; faceTo(p, t.x, t.z, dt); return; }
        // getting no nearer (others in the way)? take another foe, or hold and wait for a gap
        if (d > reach && !tr.ranged) {
            p.chaseT = (p.chaseT || 0) + dt;
            if (p.chaseT > 1.2) {
                if (p.chaseD !== undefined && p.chaseD - d < 0.35 && d < 9) {
                    let alt = null, ad = 9;
                    for (const o of foes) { if (o === t || o.down || o.dead) continue; const od = Math.hypot(o.x - p.x, o.z - p.z); if (od < ad) { ad = od; alt = o; } }
                    if (alt) { p.target = alt; p.thinkT = 1.5; }
                    else { p.holdT = 1.2; }
                }
                p.chaseT = 0; p.chaseD = d;
            }
            if (p.holdT > 0) { p.holdT -= dt; p.fig.walk = 0; p.fig.pose = 'guard'; faceTo(p, t.x, t.z, dt); return; }
        } else { p.chaseT = 0; p.chaseD = undefined; }
        if (d > reach) {
            if (d < 7 || !p.path || p.repath <= 0) {
                // open ground between them: straight at him, no search needed
                if (d < 7 || (d < 34 && lineClear(p, t.x, t.z))) { p.path = [[t.x, t.z]]; p.pi = 0; p.pathCells = null; p.repath = 0.4; }
                else { walkTo(p, t.x, t.z); p.repath = 1.4 + Math.random() * 0.6; }
            }
            moveAlong(p, dt);
            p.fig.pose = 'stand';
        } else {
            p.fig.walk = 0; faceTo(p, t.x, t.z, dt);
            p.fig.pose = tr.ranged ? 'aim' : 'strike'; p.fig.workT += dt;
            // the blow lands only when he faces the man he strikes at; a melee man too close steps back to his reach
            const want = Math.atan2(t.x - p.x, t.z - p.z), off = Math.abs(Math.atan2(Math.sin(want - p.rot), Math.cos(want - p.rot)));
            if (!tr.ranged && !tr.siege && d < tr.range * 0.55 && !p.onWall) { p.x -= Math.sin(want) * dt * 1.2; p.z -= Math.cos(want) * dt * 1.2; }
            if (p.cool <= 0 && off < 0.45) {
                p.cool = tr.cd * (0.85 + Math.random() * 0.3);
                if (tr.heavy) { if (d >= (tr.minR || 0)) { p.fireT = 1; p.aimRot = Math.atan2(t.x - p.x, t.z - p.z); fireHeavy(p, t, tr.heavy, dm); } }
                else if (tr.shot === 'pebble') { shoot(p, t, null, 1.5, dm); S.arrows[S.arrows.length - 1].heavy = 'pebble'; }
                else if (tr.ranged) shoot(p, t, null, 1.5, dm);
                else { swing(p); hurt(t, dm * (0.8 + Math.random() * 0.4), p.side); snd(Math.random() < 0.5 ? 'clash' : 'sword', p.x, p.z, 0.35); }
            }
        }
        return;
    }
    // no man to fight: march, or break what is in the way, or stand
    if (p.order === 'patrol') {
        if (p.path && p.pi < p.path.length) { moveAlong(p, dt * 0.55); p.fig.pose = 'stand'; return; }   // a steady marching pace
        patrolNext(p); p.fig.walk = 0; p.fig.pose = 'guard'; return;
    }
    if (p.order === 'attack' || p.order === 'move') {
        // the wall or gate on the next step of the path is the target now
        if (p.path && p.pi < p.path.length && p.pathCells) {
            const k = p.pathCells[p.pi];
            const bid = k !== undefined ? W.occ[k] : -1;
            const b = bid >= 0 ? byId.get(bid) : null;
            if (b && b.alive && !b.def.moat && b.side !== p.side && !(b.def.gate && b.side === p.side)) {
                const [cx, cz] = W.cellCenter(k % W.N, (k / W.N) | 0);
                const d = Math.hypot(cx - p.x, cz - p.z);
                if (d < 3.3) {
                    p.fig.walk = 0; faceTo(p, cx, cz, dt); p.fig.pose = 'strike'; p.fig.workT += dt;
                    if (p.cool <= 0) { p.cool = tr.cd; if (tr.heavy) { p.fireT = 1; fireHeavy(p, b, tr.heavy, dm * 2.5, true); } else { swing(p); hurt(b, dm * (tr.ranged ? 0.3 : 1), p.side); } if (Math.random() < 0.4) snd('clash', p.x, p.z, 0.25); }
                    return;
                }
            }
        }
        if (p.targetB && p.targetB.alive && p.targetB.hp > 1) {
            const b = p.targetB;
            const hw = b.def.w * W.CELL / 2 + (tr.ranged ? tr.range - 2 : 1.2), hd = b.def.d * W.CELL / 2 + (tr.ranged ? tr.range - 2 : 1.2);
            if (Math.abs(p.x - b.x) <= hw && Math.abs(p.z - b.z) <= hd) {
                p.fig.walk = 0; faceTo(p, b.x, b.z, dt); p.fig.pose = tr.ranged ? 'aim' : 'strike'; p.fig.workT += dt;
                if (p.cool <= 0) { p.cool = tr.cd; if (tr.heavy) { p.fireT = 1; p.aimRot = Math.atan2(b.x - p.x, b.z - p.z); fireHeavy(p, b, tr.heavy, dm * 2.5, true); } else if (tr.ranged) shoot(p, b, null, 1.5, dm * 0.5); else { swing(p); hurt(b, dm, p.side); } }
                return;
            }
            if (!p.path || p.pi >= p.path.length || p.repath <= 0) { walkTo(p, b.x, b.z); p.repath = 4; }
        }
        if (p.path && p.pi < p.path.length) { moveAlong(p, dt); return; }
        if (p.order === 'move') { p.order = null; p.post = [p.x, p.z]; p.idleT = 0; }
        else if (p.order === 'attack' && !(p.targetB && p.targetB.alive && p.targetB.hp > 1)) {
            const nb = nextTargetB(p);
            if (nb) { p.goalB = nb; p.targetB = nb; walkTo(p, nb.x, nb.z); }
            else p.order = null;
        }
    }
    if (p.onWall && wallPace(p, dt)) return;
    p.fig.walk = 0; p.fig.pose = 'guard';
}
// ---------------------------------------------------------------- the watch
// men with nothing to do keep watch: archers pace the wall-walk, the rest march round the castle in small
// columns. Any order of his ends it; an enemy near is fought, then the round goes on.
function patrolRing() {
    // inside his walls, a few steps in from them; round the keep when there are no walls yet
    const k = S.sides[0].keep; let R = 0;
    for (const b of S.buildings) if (b.side === 0 && b.alive && (b.kind === 'wall' || b.kind === 'gate' || b.kind === 'tower')) R = Math.max(R, Math.hypot(b.x - k.x, b.z - k.z));
    return R ? Math.max(11, Math.min(R - 5, 50)) : 18;
}
function patrolNext(p) {
    const k = S.sides[0].keep, pt = p.patrol; if (!k || !pt) { p.order = null; return; }
    pt.wp = (pt.wp + pt.dir + 12) % 12;
    const R = patrolRing() + pt.side, a = pt.wp / 12 * Math.PI * 2 - pt.back * 0.035 * pt.dir;
    let x = k.x + Math.cos(a) * R, z = k.z + Math.sin(a) * R;
    if (W.isWater(x, z)) { x = k.x + Math.cos(a) * (R - 8); z = k.z + Math.sin(a) * (R - 8); }
    walkTo(p, x, z);
}
// ---------------------------------------------------------------- the steady output
// besides what the workers carry, every manned workshop adds its goods straight to the store at a steady
// rate, so each extra woodcutter, pit or forge shows at once in the numbers up top (raw goods faster,
// made goods slower and only while their material is there)
let prodT = 0;
function prodTick(dt) {
    prodT -= dt; if (prodT > 0) return; prodT = 4;
    const sd = S.sides[0]; if (!sd || S.qb) return;
    for (const b of S.buildings) {
        if (b.side !== 0 || !b.alive || b.rise < 1 || !b.worker || !b.def.out) continue;
        const out = b.def.out, inp = b.def.inp ? Object.entries(b.def.inp)[0] : null;
        const rate = (inp ? 0.45 : 1) * (b.kind === 'mine' ? 0.6 : 1);
        b.prodAcc = (b.prodAcc || 0) + rate;
        while (b.prodAcc >= 1) {
            if (inp && (sd.res[inp[0]] || 0) < inp[1]) { b.prodAcc = 0.99; break; }
            if (inp) sd.res[inp[0]] -= inp[1];
            sd.res[out] = (sd.res[out] || 0) + 1; b.prodAcc -= 1;
        }
    }
}
let patrolT = 0;
function patrolTick(dt) {
    patrolT -= dt; if (patrolT > 0) return; patrolT = 3;
    const sd = S.sides[0]; if (!sd || !sd.keep || S.qb || S.raid || coachOn || S.battle) return;
    const idle = [];
    for (const p of soldiersOf(0)) {
        const tr = TROOPS[p.troop];
        const free = !p.order && !p.held && !p.onWall && !p.climb && !p.pinned && !p.boarded && !p.escort && !tr.siege && !tr.breach && !(p.path && p.pi < p.path.length) && !(armySel && chosenMen().includes(p));
        p.idleT = free ? (p.idleT || 0) + 3 : 0;
        if (free && p.idleT >= 3) idle.push(p);
    }
    if (!idle.length) return;
    // archers up onto the walls, where they walk the wall-walk
    const walls = S.buildings.some(b => b.side === 0 && b.alive && b.kind === 'wall');
    const archers = walls ? idle.filter(p => TROOPS[p.troop].ranged) : [];
    if (archers.length) { manWalls(archers); for (const p of archers) p.idleT = 0; }
    // the rest in columns of four, each column on its own stretch of the round, every other one the other way
    const foot = idle.filter(p => !archers.includes(p) && !p.climb && !p.onWall);
    const cols = Math.ceil(foot.length / 4), taken = S.people.filter(o => o.order === 'patrol' && !o.dead).length;
    for (let c = 0; c < cols; c++) {
        const g = Math.floor(taken / 4) + c, start = (g * 5) % 12, dir = g % 2 ? -1 : 1;
        foot.slice(c * 4, c * 4 + 4).forEach((p, n) => {
            p.order = 'patrol'; p.post = null; p.idleT = 0;
            p.patrol = { wp: start, dir, back: n, side: (n % 2) * 1.2 };
            patrolNext(p);
        });
    }
}
// an archer on the wall-walk steps along to the next piece of wall now and then, in peace time
function wallPace(p, dt) {
    if (S.battle || p.target) { p.paceTo = null; return false; }
    if (p.paceTo) {
        const b = p.paceTo, d = Math.hypot(b.x - p.x, b.z - p.z);
        if (!b.alive) { p.paceTo = null; return false; }
        if (d < 0.15) { p.onWall = b; p.paceTo = null; p.post = [p.x, p.z]; return false; }
        const st = Math.min(d, dt * 1.1);
        p.x += (b.x - p.x) / d * st; p.z += (b.z - p.z) / d * st;
        p.fig.walk = 0.55; p.fig.phase += dt * 6; p.fig.pose = 'stand'; faceTo(p, b.x, b.z, dt);
        return true;
    }
    p.paceT = (p.paceT === undefined ? 3 + Math.random() * 6 : p.paceT) - dt;
    if (p.paceT > 0 || p.onWall.kind !== 'wall') return false;
    p.paceT = 5 + Math.random() * 7;
    const here = p.onWall, busy = new Set(S.people.filter(o => o !== p && !o.dead && (o.onWall || o.paceTo)).map(o => o.paceTo || o.onWall));
    const nbs = S.buildings.filter(b => b.side === 0 && b.alive && b.kind === 'wall' && b !== here && !busy.has(b) && Math.hypot(b.x - here.x, b.z - here.z) < W.CELL * 1.6);
    if (!nbs.length) return false;
    p.paceTo = nbs[Math.floor(Math.random() * nbs.length)];
    return true;
}
function nextTargetB(p) {
    // what an attacking army goes for: towers and the keep first, then anything of the enemy's
    let best = null, bd = 1e9;
    for (const b of S.buildings) {
        if (sameTeam(b.side, p.side) || !b.alive || b.hp <= 1 || b.kind === 'campfire' || b.kind === 'wall' || b.def.moat) continue;
        let d = Math.hypot(b.x - p.x, b.z - p.z);
        if (b.kind === 'keep') d -= 25;
        if (d < bd) { bd = d; best = b; }
    }
    return best;
}
function towerTick(b, dt, foesBySide) {
    b.cool = (b.cool || 0) - dt;
    if (b.cool > 0 || b.rise < 1) return;
    let best = null, bd = b.def.range;
    for (const o of foesBySide[b.side]) { if (o.down) continue; const d = Math.hypot(o.x - b.x, o.z - b.z); if (d < bd) { bd = d; best = o; } }
    if (best) { b.cool = b.def.cd; shoot({ x: b.x, z: b.z, y: b.y, side: b.side }, best, null, 8, b.def.dmg * hpMul(b.side, b.kind === 'keep' ? 'keep' : 'walls', 0.2)); }
}

// the mangonel throws a stone into the thick of them; the ballista sends a great bolt at one man
// the gate: «auto» lifts the portcullis for its own men and drops it when the enemy is near, «open» keeps
// it up, «shut» keeps it down for everyone
function gateTick(b, dt, foesBySide) {
    const port = b.mesh.userData.port; if (!port || !b.alive) return;
    let want = 0;
    if (b.gateMode === 'open') want = 1;
    else if (b.gateMode !== 'shut') {
        const foeNear = foesBySide[b.side].some(o => !o.down && Math.abs(o.x - b.x) < 10 && Math.abs(o.z - b.z) < 10);
        const ownNear = !foeNear && S.people.some(o => o.side === b.side && !o.dead && Math.abs(o.x - b.x) < 5 && Math.abs(o.z - b.z) < 5);
        want = ownNear ? 1 : 0;
    }
    b.gateK = (b.gateK || 0) + (want - (b.gateK || 0)) * Math.min(1, dt * 1.6);
    port.position.y = b.gateK * 3.4;
    if (b.mesh.userData.doors) b.mesh.userData.doors.visible = b.gateK < 0.6;
}
const GATE_ENGINES = ['mangonel', 'ballista', 'springald'].filter(k => DEF[k] && DEF[k].heavy);
function mountEngine(b, kind) {
    if (b.engineMesh) { b.mesh.remove(b.engineMesh); b.engineMesh = null; }
    b.engine = kind || null;
    if (!kind) return;
    const m = makeBuilding(kind, S.sides[b.side].style); m.position.set(0, 6.45, 0); m.scale.setScalar(0.85);
    b.mesh.add(m); b.engineMesh = m;
}
function heavyTick(b, dt, foesBySide) {
    b.cool = (b.cool || 0) - dt;
    if (b.cool > 0 || b.rise < 1) return;
    const ED = b.engine ? DEF[b.engine] : b.def;   // a gate with an engine on its roof fights as that engine
    const R = ED.range, minR = ED.heavy === 'stone' ? 7 : 3;
    let best = null, bs = -1;
    for (const o of foesBySide[b.side]) {
        if (o.down) continue;
        const d = Math.hypot(o.x - b.x, o.z - b.z);
        if (d > R || d < minR) continue;
        // a stone is worth most where men stand thick
        let s = 1;
        if (ED.heavy === 'stone') for (const o2 of foesBySide[b.side]) if (Math.abs(o2.x - o.x) < 3 && Math.abs(o2.z - o.z) < 3) s++;
        else s = 100 - d;
        if (s > bs) { bs = s; best = o; }
    }
    if (!best) return;
    b.cool = ED.cd;
    b.fireT = 1;
    b.aimRot = Math.atan2(best.x - b.x, best.z - b.z);
    fireHeavy({ x: b.x, y: b.y + (b.engine ? 6.6 : (b.def.lift || b.lift || 0)), z: b.z, side: b.side }, best, ED.heavy, ED.dmg * hpMul(b.side, 'walls', 0.2));
}

// ---------------------------------------------------------------- siege engines in the field
// the engine is a model of its own that rolls in front of its crewman, who pushes it
function addMachine(p) {
    const m = makeBuilding(TROOPS[p.troop].model, S.sides[p.side].style);
    try { mergeStatic(m); } catch (e) { /* stays in its parts */ }   // an engine was ~30 separate draws; its moving parts are kept apart
    m.position.set(p.x, p.y, p.z);
    scene.add(m);
    p.machine = m;
}
function syncMachines(dt) {
    for (const p of S.people) {
        const m = p.machine; if (!m) continue;
        const fx = Math.sin(p.rot), fz = Math.cos(p.rot);
        const x = p.x + fx * 1.9, z = p.z + fz * 1.9;
        const moved = Math.hypot(x - m.position.x, z - m.position.z);
        m.position.set(x, W.groundHeight(x, z), z);
        const want = (p.aimRot !== undefined && p.fig.walk < 0.5 ? p.aimRot : p.rot) + (TROOPS[p.troop].heavy === 'stone' ? Math.PI : 0);
        const dd = Math.atan2(Math.sin(want - m.rotation.y), Math.cos(want - m.rotation.y)); m.rotation.y += dd * Math.min(1, dt * 3);
        const u = m.userData;
        if (u.wheels) for (const w of u.wheels) w.rotation.x += moved / 0.42;
        if (u.arm) { p.fireT = Math.max(0, (p.fireT || 0) - dt * 0.7); const f = p.fireT; u.arm.rotation.x = f > 0.75 ? -0.55 + (1 - f) * 4 * 1.75 : -0.55 + f / 0.75 * 1.75; u.ammo.visible = !(f > 0.1 && f < 0.95); }
        else if (u.ammo) { p.fireT = Math.max(0, (p.fireT || 0) - dt); u.ammo.visible = p.fireT < 0.5; }
        if (u.log) { p.ramT = Math.max(0, (p.ramT || 0) - dt * 1.6); u.log.position.z = p.ramT > 0 ? Math.sin((1 - p.ramT) * Math.PI * 2) * 0.7 : 0; }
        if (u.ladder) u.ladder.rotation.x += ((p.docked ? -1.2 : 0) - u.ladder.rotation.x) * Math.min(1, dt * 3);
        if (u.bridge) u.bridge.rotation.x += ((p.docked ? 1.45 : 0) - u.bridge.rotation.x) * Math.min(1, dt * 2);
        if (p.dead) { m.rotation.z = Math.min(0.5, (p.deadT || 0) * 0.5); }
    }
}
// a stone, a great bolt or a flight of arrows, from a platform or a cart
function fireHeavy(from, target, kind, dmg, isB = false) {
    const tx = target.x, tz = target.z, d = Math.hypot(tx - from.x, tz - from.z);
    if (kind === 'stone') {
        S.arrows.push({ x0: from.x, y0: (from.y || 0) + 3.2, z0: from.z, target: null, targetB: isB ? target : null, tx: tx + (isB ? 0 : (Math.random() - 0.5) * 2), tz: tz + (isB ? 0 : (Math.random() - 0.5) * 2), ty: target.y || 0,
            t: -0.45, dur: Math.max(1.2, d / 17), arc: d * 0.4 + 4, side: from.side, dmg, heavy: 'stone' });
        if (actx) { fx('ratchet', from.x, from.z, 0.5, () => SND.launch(from.x, from.z)); setTimeout(() => fx('whoosh', from.x, from.z, 0.6), 420); }
    } else if (kind === 'bolt') {
        S.arrows.push({ x0: from.x, y0: (from.y || 0) + 1.5, z0: from.z, target, tx, tz, ty: (target.y || 0) + 1.1, t: 0, dur: Math.max(0.25, d / 42), arc: d * 0.03, side: from.side, dmg: isB ? dmg * 0.6 : dmg, heavy: 'bolt' });
    } else if (kind === 'fire') {   // a pot of burning naphtha, thrown in an arc
        S.arrows.push({ x0: from.x, y0: (from.y || 0) + 1.7, z0: from.z, target: null, targetB: isB ? target : null, tx: tx + (Math.random() - 0.5) * 1.2, tz: tz + (Math.random() - 0.5) * 1.2, ty: target.y || 0,
            t: 0, dur: Math.max(0.7, d / 14), arc: d * 0.35 + 1.5, side: from.side, dmg, heavy: 'fire' });
        if (actx) fx('whoosh', from.x, from.z, 0.35);
    } else {   // a volley: a dozen arrows on the spot and round it
        for (let i = 0; i < 12; i++) {
            const ox = (Math.random() - 0.5) * 6, oz = (Math.random() - 0.5) * 6;
            const near = isB ? null : S.people.find(o => !o.dead && o.side !== from.side && Math.hypot(o.x - tx - ox, o.z - tz - oz) < 1.2);
            S.arrows.push({ x0: from.x + (Math.random() - 0.5) * 0.8, y0: (from.y || 0) + 1.6, z0: from.z, target: near || (i === 0 ? target : null), tx: tx + ox, tz: tz + oz, ty: (target.y || 0) + 0.4,
                t: -Math.random() * 0.15, dur: Math.max(0.5, d / 24), arc: d * 0.18, side: from.side, dmg: isB ? dmg * 0.4 : dmg });
        }
        if (actx) snd('arrow', from.x, from.z, 0.4);
    }
}

// ---------------------------------------------------------------- the walls manned
// soldiers sent up onto the walls stand on the wall-walk: archers shoot further from there, and
// men below can only reach them with arrows; spearmen up there strike whoever breaks at the wall
const WALL_TOP = { wall: 4.6, gate: 5.2, tower: 8.1 };
function manWalls(only) {
    const sd = S.sides[0], k = sd.keep;
    const spots = S.buildings.filter(b => b.side === 0 && b.alive && WALL_TOP[b.kind] && b.rise >= 1 && Math.hypot(b.x - k.x, b.z - k.z) < 75);
    // room on each piece: one man on a wall stretch, two on a gate, four on a tower, minus those already there
    const room = new Map(spots.map(b => [b, b.kind === 'tower' ? 4 : b.kind === 'gate' ? 2 : 1]));
    for (const p of S.people) { const b = p.onWall || p.climb; if (b && room.has(b)) room.set(b, room.get(b) - 1); }
    // only men who shoot go up onto the walls: archers, slingers, fire throwers; horsemen and blades stay below
    const men = (only || soldiersOf(0)).filter(p => TROOPS[p.troop].ranged && !TROOPS[p.troop].siege && !p.onWall && !p.climb && !p.dead);
    // the free places go round the castle, so the men spread along the whole wall instead of crowding one corner
    const slots = [];
    for (const [b, n] of room) for (let i = 0; i < n; i++) slots.push(b);
    slots.sort((a, c) => Math.atan2(a.z - k.z, a.x - k.x) - Math.atan2(c.z - k.z, c.x - k.x));
    const pick = [];
    if (men.length >= slots.length) pick.push(...slots);
    else for (let i = 0; i < men.length; i++) pick.push(slots[Math.floor(i * slots.length / men.length)]);
    let n = 0;
    // archers take the places that face the enemy first; everyone else the nearest place left
    const k1 = S.sides[1] && S.sides[1].keep;
    if (k1) pick.sort((a, c) => Math.hypot(a.x - k1.x, a.z - k1.z) - Math.hypot(c.x - k1.x, c.z - k1.z));
    men.sort((a, c) => (TROOPS[c.troop].ranged ? 1 : 0) - (TROOPS[a.troop].ranged ? 1 : 0));
    for (const p of men) {
        if (!pick.length) break;
        let bi = 0;
        if (!TROOPS[p.troop].ranged) { let bd = 1e9; pick.forEach((b, i) => { const d = Math.hypot(b.x - p.x, b.z - p.z); if (d < bd) { bd = d; bi = i; } }); }
        const best = pick.splice(bi, 1)[0];
        p.order = null; p.climb = best; p.post = null;
        walkTo(p, best.x, best.z);
        n++;
    }
    return n;
}
function leaveWall(p) {
    if (!p.onWall && !p.climb) return;
    if (p.onWall) { const b = p.onWall; p.onWall = null; const [x, z] = doorOf(b); p.x = x; p.z = z; p.y = W.groundHeight(x, z); }
    p.climb = null;
}
function wallTick(p, dt) {
    if (p.climb) {
        const b = p.climb;
        if (!b.alive) { p.climb = null; return false; }
        if (Math.hypot(b.x - p.x, b.z - p.z) < 1.3 || (!p.path || p.pi >= p.path.length)) {
            p.onWall = b; p.climb = null; p.path = null;
            const here = S.people.filter(o => o !== p && o.onWall === b).length, a = here * Math.PI / 2 + 0.6;
            const r = b.kind === 'wall' ? 0.15 : 0.95;
            p.x = b.x + Math.cos(a) * r; p.z = b.z + Math.sin(a) * r;
            p.post = [p.x, p.z];
        } else { moveAlong(p, dt); return true; }
    }
    if (p.onWall) {
        const b = p.onWall;
        if (!b.alive) { p.onWall = null; p.y = W.groundHeight(p.x, p.z); hurt(p, 15, 1 - p.side); return false; }
        p.y = b.y + WALL_TOP[b.kind];
    }
    return false;
}

// ---------------------------------------------------------------- army orders
function soldiersOf(side) { return S.people.filter(p => p.side === side && !p.dead && (p.role === 'soldier')); }
// before an assault his army gathers in one place on the way, in its ranks, and only then sets off together
let rally = null;
function gatherFirst(men, targetB) {
    const foot = men.filter(p => !TROOPS[p.troop].siege);
    if (foot.length < 4) return false;
    let cx = 0, cz = 0; for (const p of foot) { cx += p.x; cz += p.z; } cx /= foot.length; cz /= foot.length;
    const far = foot.filter(p => Math.hypot(p.x - cx, p.z - cz) > 14).length;
    if (far < foot.length * 0.2) return false;
    const dx = targetB.x - cx, dz = targetB.z - cz, dl = Math.hypot(dx, dz) || 1, k = Math.min(15, dl * 0.3);
    const spot = ringFind(cx + dx / dl * k, cz + dz / dl * k, 20, (a, b) => !W.isWater(a, b) && !solidAt(a, b));
    if (!spot) return false;
    const was = formation; formation = 'line';
    const spots = formationSpots(men, spot[0], spot[1]);
    formation = was;
    let lead = 0;
    for (const p of men.slice().sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz))) { const [gx, gz] = spots.get(p); p.order = 'move'; p.goalB = null; p.targetB = null; p.target = null; p.held = true; p.march = null; let f = false; if (lead < 10 && !borrowRoute(p, gx, gz)) { f = true; lead++; } walkTo(p, gx, gz, f); p.post = [gx, gz]; }
    rally = { men: men.slice(), targetB, x: spot[0], z: spot[1], t: 0 };
    toast(L('aGather'));
    return true;
}
function rallyTick(dt) {
    if (!rally) return;
    const R = rally; R.t += dt;
    const live = R.men.filter(p => !p.dead && !p.boarded);
    if (!live.length || !R.targetB.alive) { rally = null; return; }
    const there = live.filter(p => !(p.path && p.pi < p.path.length) || Math.hypot(p.x - R.x, p.z - R.z) < 9).length;
    if (there >= live.length * 0.85 || R.t > 16) { rally = null; order(0, 'attack', R.targetB.x, R.targetB.z, R.targetB, live, true); toast(L('aCharge')); }
}
function order(side, kind, x, z, targetB = null, list = null, gathered = false) {
    let men = list || (side === 0 ? freeMen() : soldiersOf(side));
    // men aboard a ship that is not under sail are put ashore first, so the order reaches the whole army
    // (they used to stay hidden on board, and only part of the army answered)
    if (side === 0) for (const b of S.buildings) if (b.ship && b.ship.aboard && b.ship.aboard.length && b.ship.state !== 'sail' && b.ship.aboard.some(p => men.includes(p))) unloadShip(b, null, null, true);
    men = men.filter(p => !p.boarded);
    for (const p of men) leaveWall(p);
    if (kind === 'attack' && targetB && targetB.side !== side && men.length) startBattle(side, men);
    if (side === 0 && kind === 'attack' && targetB && !gathered && gatherFirst(men, targetB)) return men.length;
    if (side === 0 && kind !== 'attack') rally = null;
    const spots = side === 0 && kind === 'move' && formation !== 'spread' ? formationSpots(men, x, z) : null;
    // the men nearest the middle of the army find the road first and the rest share it; a few roads are found
    // at once even past this step's share of path work, so a big army sets off together on the first tap
    if (men.length > 8) { let cx = 0, cz = 0; for (const p of men) { cx += p.x; cz += p.z; } cx /= men.length; cz /= men.length; men = men.slice().sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz)); }
    let lead = 0;
    men.forEach((p, i) => {
        const a = (i / Math.max(1, men.length)) * Math.PI * 2, r = 1.2 + Math.sqrt(i) * 0.9;
        const [gx, gz] = spots ? spots.get(p) : [x + Math.cos(a) * r, z + Math.sin(a) * r];
        p.order = kind; p.goalB = targetB; p.targetB = targetB; p.target = null; p.thinkT = 0;
        const tx = kind === 'attack' && targetB ? targetB.x : gx, tz = kind === 'attack' && targetB ? targetB.z : gz;
        let force = false;
        if (side === 0 && lead < 10 && !borrowRoute(p, tx, tz)) { force = true; lead++; }
        walkTo(p, tx, tz, force);
        p.post = [gx, gz];
    });
    // an army sent out marches as one body: at the pace of its slowest foot (engines go at their own),
    // and whoever gets ahead slows until the rest catch up; the charge itself is at full speed
    for (const p of men) p.held = side === 0 && kind === 'move' && !S.battle;
    const walkers = men.filter(p => !TROOPS[p.troop].siege);
    if ((kind === 'attack' || kind === 'move') && walkers.length > 1) {
        const g = { men: walkers, avg: 0, t: -1, x: kind === 'attack' && targetB ? targetB.x : x, z: kind === 'attack' && targetB ? targetB.z : z };
        const v = Math.min(...walkers.map(p => p.speed));
        for (const p of walkers) p.march = { g, v };
    } else for (const p of men) p.march = null;
    return men.length;
}
function marchStep(p, step, dt) {
    const m = p.march;
    if (!m || p.target) return step;
    const g = m.g;
    if (g.t !== S.t) {
        g.t = S.t; let n = 0, sum = 0;
        for (const o of g.men) if (!o.dead && o.march && o.march.g === g) { sum += Math.hypot(o.x - g.x, o.z - g.z); n++; }
        g.avg = n ? sum / n : 0;
    }
    let v = Math.min(p.speed, m.v);
    const mine = Math.hypot(p.x - g.x, p.z - g.z);
    if (mine < g.avg - 5) v *= 0.3;   // ahead of the body: wait for them
    return Math.min(step, v * dt);
}
// ---- formations: the chosen men take their places when they move (the spread is the old crowd)
let formation = 'spread';
const FORMS = ['spread', 'line', 'ring'], FORM_IC = { spread: '✳️', line: '▤', ring: '⭕' };
function formationSpots(men, x, z) {
    const out = new Map(), n = men.length;
    let cx = 0, cz = 0; for (const p of men) { cx += p.x; cz += p.z; } cx /= n; cz /= n;
    let dx = x - cx, dz = z - cz; const dl = Math.hypot(dx, dz); if (dl < 0.5) { dx = 0; dz = 1; } else { dx /= dl; dz /= dl; }
    const rx = dz, rz = -dx, gap = 1.35;
    const kindOf = p => { const t = TROOPS[p.troop]; return t.siege ? 'siege' : p.troop === 'cav' ? 'cav' : t.ranged ? 'ranged' : 'melee'; };
    const by = { melee: [], ranged: [], cav: [], siege: [] }; for (const p of men) by[kindOf(p)].push(p);
    const put = (p, lat, dep) => out.set(p, [x + dx * dep + rx * lat, z + dz * dep + rz * lat]);
    if (formation === 'line') {
        // the foot in front, the archers in rows behind them, the horse on both wings, engines at the back
        const wide = Math.max(6, Math.ceil(Math.sqrt(n) * 1.6));
        const rows = (list, d0) => { list.forEach((p, i) => { const row = Math.floor(i / wide), w = Math.min(wide, list.length - row * wide); put(p, ((i % wide) - (w - 1) / 2) * gap, d0 - row * gap); }); return d0 - Math.ceil(list.length / wide) * gap; };
        let d = rows(by.melee, 0);
        d = rows(by.ranged, by.melee.length ? d - 0.8 : 0);
        const half = Math.min(wide, Math.max(by.melee.length, by.ranged.length, 1)) * gap / 2 + 2;
        by.cav.forEach((p, i) => { const s = i % 2 ? 1 : -1, k = Math.floor(i / 2); put(p, s * (half + (k % 3) * gap), -Math.floor(k / 3) * gap); });
        by.siege.forEach((p, i) => put(p, (i - (by.siege.length - 1) / 2) * 3, d - 3));
    } else {
        // a ring: the foot outside facing out, archers inside, the horse and the engines in the middle
        const ring = (list, r0) => { list.forEach((p, i) => { const a = i / Math.max(1, list.length) * Math.PI * 2; put(p, Math.cos(a) * r0, Math.sin(a) * r0); }); };
        const R1 = Math.max(3, by.melee.length * gap / (Math.PI * 2));
        ring(by.melee, R1); ring(by.ranged, Math.max(1.4, R1 - 1.8)); ring([...by.cav, ...by.siege], Math.max(0.6, R1 - 3.4));
    }
    return out;
}
function train(side, troop) {
    const sd = S.sides[side], tr = TROOPS[troop];
    const bar = storesOf(side, 'barracks')[0];
    if (!bar) return L('tNeedBarracks');
    if (tr.cost) { if (!canAfford(side, tr.cost)) return L('tNeedCost', costText(tr.cost)); }
    else if (sd.res[tr.weapon] < 1) return L('tNoWeapon', rn(tr.weapon));
    if (tr.gold && sd.res.gold < tr.gold) return L('tNoGold');
    let idle = S.people.filter(p => p.side === side && p.role === 'peasant' && !p.dead && !p.reserved && !p.leaving);
    if (!idle.length && side === 0) {
        // no one idle: a worker leaves his job for the barracks (the job is filled again later); if there is
        // nobody at all, a volunteer comes to the barracks. Nobody is ever stuck for lack of men.
        const w = S.people.filter(p => p.side === 0 && p.role === 'worker' && !p.dead && !p.reserved)
            .sort((a, b) => Math.hypot(a.x - bar.x, a.z - bar.z) - Math.hypot(b.x - bar.x, b.z - bar.z))[0];
        if (w) { if (w.home && w.home.worker === w) { w.home.worker = null; w.home.note = L('nNoWorker'); } releaseWorker(w); idle = [w]; }
        else { const [dx, dz] = doorOf(bar); idle = [addPerson(0, 'peasant', dx + 1, dz + 1)]; }
    }
    if (!idle.length) return L('tNoPeasants2', sd.pop || 0, sd.cap || 0);
    if (tr.cost) pay(side, tr.cost); else sd.res[tr.weapon]--;
    sd.res.gold -= tr.gold || 0;
    idle.sort((a, b) => Math.hypot(a.x - bar.x, a.z - bar.z) - Math.hypot(b.x - bar.x, b.z - bar.z));
    const p = idle[0];
    p.reserved = true; p.queue.length = 0; p.act = null;
    const [dx, dz] = doorOf(bar);
    p.queue.push(A.walk(dx, dz), A.work(2, 'stand'), A.call(() => {
        p.reserved = false; p.role = 'soldier'; p.troop = troop; p.hp = p.maxHp = Math.round(tr.hp * hpMul(side, troop, 0.15)); p.speed = tr.speed * drillMul(side);
        setFig(p, figFor(side, troop));
        if (tr.siege) {
            addMachine(p);
            // two men walk with every engine to guard its crew
            for (let k = 0; k < 2; k++) {
                const q = S.people.find(o => o.side === side && o.role === 'peasant' && !o.dead && !o.reserved);
                if (!q) break;
                q.queue.length = 0; q.act = null;
                q.role = 'soldier'; q.troop = 'spear'; q.hp = q.maxHp = Math.round(TROOPS.spear.hp * hpMul(side, 'spear', 0.15)); q.speed = TROOPS.spear.speed;
                setFig(q, TROOPS.spear.fig[sd.style]);
                q.escort = p;
            }
        }
        const r = sd.rally || [sd.keep.x + 10, sd.keep.z + 12];
        const n = soldiersOf(side).length;
        const gx = r[0] + (n % 6) * 1.3 - 3, gz = r[1] + Math.floor(n / 6) * 1.3;
        p.post = [gx, gz]; p.order = 'move'; walkTo(p, gx, gz);
        if (side === 0) toast(L('tJoined', tn(troop), menN(1)));
    }));
    return null;
}

// ---------------------------------------------------------------- the economy clock
function economyTick(side, dt) {
    const sd = S.sides[side];
    if (sd.lost) return;
    // the treasury: a little gold every moment from the market at the keep
    // damage mends when this side is not under attack
    if (!S.battle || S.battle.att === side) for (const b of S.buildings) if (b.side === side && b.alive && b.hp < b.maxHp) b.hp = Math.min(b.maxHp, b.hp + b.maxHp * 0.012 * dt);
    const pop = S.people.filter(p => p.side === side && !p.dead && (p.role === 'peasant' || p.role === 'worker')).length;
    const cap = S.buildings.filter(b => b.side === side && b.alive && b.def.pop && b.rise >= 1).reduce((s, b) => s + b.def.pop + (b.kind === 'keep' ? 4 * (lvOf(side, 'keep') - 1) : 0), 0);
    sd.pop = pop; sd.cap = cap;
    sd.foodT += dt;
    if (sd.foodT >= 20) {
        sd.foodT = 0;
        // everyone eats: one ration for every four mouths, taken from whatever food there is
        let need = Math.ceil(pop / 4), kinds = 0;
        for (const f of FOODS) if (sd.res[f] > 0) kinds++;
        for (let guard = 0; need > 0 && guard < 50; guard++) {
            const have = FOODS.filter(f => sd.res[f] > 0);
            if (!have.length) break;
            const f = have[guard % have.length]; sd.res[f]--; need--;
        }
        let delta = TAX[sd.tax].pop;
        if (need > 0) { delta -= 8; if (side === 0) toast(L('tHungry'), true); }
        else delta += 1 + Math.max(0, kinds - 1) * 2;
        if (cap <= pop) delta -= 1;
        // a house of prayer gladdens the people; a feast does for a while
        delta += Math.min(2, S.buildings.filter(b => b.side === side && b.kind === 'worship' && b.alive && b.rise >= 1).length) * 2;
        if (sd.feastT > 0) delta += 3;
        sd.popularity = Math.max(0, Math.min(100, sd.popularity + delta));
        sd.res.gold += Math.round(pop * TAX[sd.tax].gold * (side === 1 ? 1.2 : 1));
    }
    // people come when the castle is liked and there is room; they leave when it is hated
    if (sd.feastT > 0) sd.feastT -= dt;
    sd.arriveT = (sd.arriveT || 0) + dt;
    sd.leaveT = (sd.leaveT || 0) + dt;
    const houses = S.buildings.filter(b => b.side === side && b.kind === 'house' && b.alive && b.rise >= 1).length;
    if (sd.arriveT > Math.max(1.2, (sd.popularity >= 70 ? 4 : 6) - houses * 0.35)) {
        sd.arriveT = 0;
        if (sd.popularity >= 25 && pop < cap) {
            const fire = sd.fire || sd.keep || W.SEATS[side];
            const EB = W.HALF - 6; const ex = Math.max(-EB, Math.min(EB, fire.x + (fire.x < 0 ? -40 : 40))), ez = Math.max(-EB, Math.min(EB, fire.z + (fire.z < 0 ? 40 : -40)));
            const p = addPerson(side, 'peasant', ex, ez);
            p.queue.push(A.walk(fire.x + (Math.random() - 0.5) * 5, fire.z + (Math.random() - 0.5) * 5));
        } else if (sd.popularity < 35 && sd.leaveT > 25) {
            sd.leaveT = 0;
            const idle = S.people.find(p => p.side === side && p.role === 'peasant' && !p.dead && !p.reserved);
            if (idle) { idle.leaving = true; idle.queue.length = 0; idle.act = null; idle.queue.push(A.walk(idle.x < 0 ? -(W.HALF - 4) : W.HALF - 4, idle.z < 0 ? -(W.HALF - 4) : W.HALF - 4), A.call(() => { idle.dead = true; idle.gone = true; })); if (side === 0) toast(L('tLeft')); }
        }
    }
    assignWorkers(side);
}
function peasantTick(p, dt) {
    if (p.queue.length || p.act) { stepPerson(p, dt); return; }
    // idle round the fire: sit, stand, wander a step
    const fire = S.sides[p.side].fire || S.sides[p.side].keep || W.SEATS[p.side];
    p.idleT = (p.idleT || 0) - dt;
    if (p.idleT <= 0) {
        p.idleT = 4 + Math.random() * 8;
        const a = Math.random() * 6.28, r = 2.6 + Math.random() * 3.5;
        p.queue.push(A.walk(fire.x + Math.cos(a) * r, fire.z + Math.sin(a) * r), A.call(() => { faceTo(p, fire.x, fire.z, 1); }));
    }
    p.fig.walk = 0;
}

// ---------------------------------------------------------------- the computer lord
// He builds from a list, each thing near his keep where the land allows it, at a pace set by
// what he can pay for. Then walls, then an army, then attacks at intervals that shorten.
const AI_PLAN = [
    ['woodcutter', -14, 6], ['woodcutter', 14, 8], ['farm', -16, -12], ['hunter', 12, -14], ['house', -8, 14], ['claypit', 0, 0],
    ['granary', 9, 0], ['kiln', -6, 18], ['farm', 18, -16], ['mill', -20, 0], ['bakery', -12, -4], ['house', 6, 16], ['fisher', 0, 0],
    ['woodcutter', -20, 14], ['armory', 0, -10], ['spearmaker', 16, 2], ['bowyer', 18, -4], ['barracks', -10, -18], ['house', -16, 18],
    ['mine', 0, 0], ['smith', 10, 12], ['house', 2, -18], ['WALLS', 0, 0], ['tower', 0, 0], ['tower', 0, 0], ['mangonel', 0, 0], ['ballista', 0, 0], ['farm', -24, -20], ['house', 22, 10],
    ['bakery', -22, 6], ['spearmaker', 20, 12], ['tower', 0, 0], ['house', -2, 22]
];
function findSpot(side, kind, nx, nz, maxR = 40) {
    const def = DEF[kind];
    const [ci, cj] = W.cellOf(nx, nz);
    for (let r = 0; r <= maxR / W.CELL; r++) {
        for (let a = -r; a <= r; a++) for (const [di, dj] of [[a, -r], [a, r], [-r, a], [r, a]]) {
            const i0 = ci + di - Math.floor(def.w / 2), j0 = cj + dj - Math.floor(def.d / 2);
            if (!placeProblem(side, kind, i0, j0)) {
                // keep a lane free in front of every door
                const [x, z] = centreOf(i0, j0, def.w, def.d);
                const [fi, fj] = W.cellOf(x, z + def.d * W.CELL / 2 + 1);
                if (W.occ[W.idx(fi, fj)] >= 0) continue;
                return [i0, j0];
            }
        }
    }
    return null;
}
function nearestFlag(x, z, flag) {
    let best = null, bd = 1e9;
    for (let j = 0; j < W.N; j++) for (let i = 0; i < W.N; i++) {
        if (!(W.flags[W.idx(i, j)] & flag)) continue;
        const [cx, cz] = W.cellCenter(i, j);
        const d = Math.hypot(cx - x, cz - z);
        if (d < bd) { bd = d; best = [cx, cz]; }
    }
    return best;
}
function aiTick(side, dt) {
    const sd = S.sides[side];
    if (sd.lost) return;
    // a small allowance so the computer keeps pace on its own ground
    sd.res.wood += dt * 0.12; sd.res.gold += dt * 0.25; sd.res.bricks += dt * 0.05;
    sd.buildT -= dt;
    if (sd.buildT <= 0 && sd.plan < AI_PLAN.length) {
        sd.buildT = 9;
        const [kind, dx, dz] = AI_PLAN[sd.plan];
        const k = sd.keep;
        if (kind === 'WALLS') { aiWalls(side); sd.plan++; }
        else if (canAfford(side, DEF[kind].cost)) {
            let nx = k.x + dx * (side === 1 ? 1 : -1), nz = k.z + dz * (side === 1 ? 1 : -1);
            if (DEF[kind].need === 'clay') [nx, nz] = nearestFlag(k.x, k.z, W.F_CLAY) || [nx, nz];
            if (DEF[kind].need === 'iron') [nx, nz] = nearestFlag(k.x, k.z, W.F_IRON) || [nx, nz];
            if (DEF[kind].need === 'shore') [nx, nz] = nearestFlag(k.x, k.z, W.F_SHORE) || [nx, nz];
            if (/tower|mangonel|ballista/.test(kind)) { const ring = sd.ring || []; const pick = ring[(sd.towerN = (sd.towerN || 0) + 1) * 7 % Math.max(1, ring.length)]; if (pick) [nx, nz] = pick; }
            const spot = findSpot(side, kind, nx, nz, /tower|mangonel|ballista/.test(kind) ? 10 : 40);
            if (spot) { pay(side, DEF[kind].cost); addBuilding(side, kind, spot[0], spot[1]); }
            sd.plan++;
        }
    }
    // the army: train whenever there are arms, gold and hands
    sd.armyT -= dt;
    if (sd.armyT <= 0) {
        sd.armyT = 6;
        // a trickle of arms on top of his own workshops, growing with the game
        const m = S.t / 60;
        const A = D().arms;
        if (m > 3) { sd.res.spear += (0.22 + m * 0.012) * A; sd.res.bow += (0.14 + m * 0.008) * A; if (m > 9) sd.res.sword += (0.08 + m * 0.006) * A; }
        const cap = Math.min(160, Math.round((6 + Math.floor(m * 2.2)) * D().cap));
        for (const tr of ['sword', 'spear', 'archer']) if (soldiersOf(side).length < cap && !train(side, tr)) break;
        if (m > 7 && Math.random() < 0.35) { const t = ['cav', 'slinger', 'naft', 'assassin'][Math.random() * 4 | 0]; for (const [r, n] of Object.entries(TROOPS[t].cost)) sd.res[r] = (sd.res[r] || 0) + n; train(side, t); }
        if (m > 11 && Math.random() < 0.25) { sd.res.iron += 4; sd.res.wood += 30; train(side, Math.random() < 0.5 ? 'mangonel' : 'springald'); }
        if (m > 6 && S.buildings.some(b => b.side === 0 && b.alive && /wall|gate/.test(b.kind)) && Math.random() < 0.4) {
            const t = ['ladder', 'ladder', 'ram', 'siegetower'][Math.random() * 4 | 0];
            for (const [r, n] of Object.entries(TROOPS[t].cost)) sd.res[r] = (sd.res[r] || 0) + n; train(side, t);
        }
    }
    // waves: the first after about eight minutes, then every four, each a little larger
    // (none in training, and the clock waits while the coach is still teaching the first castle)
    if (side === 1 && (PEACE || coachOn)) return;
    sd.waveT += dt;
    const first = q.has('fast') ? 60 : D().first;
    const men = soldiersOf(side);
    const due = sd.waves ? D().gap : first;
    if (side === 1 && !sd.warned && sd.waveT > due - 45 && men.length >= 6) { sd.warned = true; toast(L('tGather', sideName(sd)), true); }
    if (sd.waveT > due && men.length >= 6) {
        sd.waveT = 0; sd.waves = (sd.waves || 0) + 1; sd.warned = false;
        if (side === 1) { S.speed = 1; $('speed').textContent = L('speed', 1); }
        const foe = S.sides[1 - side].keep;
        // the first waves are a test of the walls, the later ones are the war
        const size = Math.max(2, Math.round((3 + sd.waves * 3) * D().size));
        const keepHome = men.slice(0, Math.max(3, men.length - size));
        const go = men.filter(p => !keepHome.includes(p));
        for (const p of go) { p.order = 'attack'; p.goalB = foe; p.targetB = foe; walkTo(p, foe.x, foe.z); }
        startBattle(side, go);
        if (side === 1) { toast(L('tWave', sideName(sd), menN(go.length)), true); }
    }
}
function aiWalls(side) {
    // a square ring of brick round the keep's yard, a gate on the side that faces the enemy
    const sd = S.sides[side], k = sd.keep;
    const R = 13;
    const [ci, cj] = W.cellOf(k.x, k.z);
    sd.ring = [];
    const cells = [];
    for (let t = -R; t <= R; t++) cells.push([ci + t, cj - R], [ci + t, cj + R], [ci - R, cj + t], [ci + R, cj + t]);
    const foe = S.sides[1 - side].keep;
    const gateDir = [Math.sign(foe.x - k.x), Math.sign(foe.z - k.z)];
    const gi = ci + (gateDir[0] > 0 ? R : -R), gj = cj;
    for (const [i, j] of cells) {
        if (!W.inGrid(i, j)) continue;
        if (Math.abs(i - gi) <= 1 && Math.abs(j - gj) <= 1) continue;
        if (placeProblem(side, 'wall', i, j)) continue;
        addBuilding(side, 'wall', i, j);
        const [x, z] = W.cellCenter(i, j); sd.ring.push([x, z]);
    }
    if (!placeProblem(side, 'gate', gi - (gateDir[0] > 0 ? 0 : 1), gj)) addBuilding(side, 'gate', gi - (gateDir[0] > 0 ? 0 : 1), gj);
}

// ---------------------------------------------------------------- start and end
function setupSide(side, style, ai) {
    const sd = newSide(side, style, ai);
    S.sides[side] = sd;
    const seat = W.SEATS[side];
    const [ci, cj] = W.cellOf(seat.x, seat.z);
    sd.keep = addBuilding(side, 'keep', ci - 3, cj - 3, true);
    const dir = side === 0 ? 1 : -1;
    sd.fire = addBuilding(side, 'campfire', ci - 1 + 8 * dir, cj - 1 + 2 * dir, true);
    addBuilding(side, 'stockpile', ci - 1 - 6 * dir, cj - 1 + 6 * dir, true);
    addBuilding(side, 'granary', ci - 1 + 1 * dir, cj - 1 + 8 * dir, true);
    sd.rally = [sd.keep.x + 10 * dir, sd.keep.z + 12 * dir];
    for (let i = 0; i < 10; i++) {
        const a = i / 10 * 6.28;
        const p = addPerson(side, 'peasant', sd.fire.x + Math.cos(a) * 3.5, sd.fire.z + Math.sin(a) * 3.5);
        p.rot = Math.atan2(-Math.cos(a), -Math.sin(a));
    }
    const lord = addPerson(side, 'lord', sd.keep.x, sd.keep.z + 7.5 * dir, TROOPS.lord.fig[style]);
    lord.troop = 'lord'; lord.hp = lord.maxHp = Math.round(TROOPS.lord.hp * hpMul(side, 'lord', 0.2)); lord.speed = TROOPS.lord.speed; lord.post = [lord.x, lord.z];
    sd.lord = lord;
    // a small guard from the first minute: four spearmen and two archers at the gate
    ['spear', 'spear', 'spear', 'spear', 'archer', 'archer'].forEach((t, n) => {
        const gx = sd.rally[0] + (n % 3) * 1.4 * dir - 1.4 * dir, gz = sd.rally[1] + Math.floor(n / 3) * 1.4 * dir;
        addSoldier(side, t, gx, gz);
    });
    if (q.has('rich') && side === 0) S.glory = 10;
    if (q.has('rich')) Object.assign(sd.res, { gold: 3000, wood: 600, bricks: 400, clay: 50, iron: 30, bow: 10, spear: 10, sword: 6 });
}
// the keep is down: the victors pour in and pull down everything inside, then the war is over
function castleFalls(side) {
    if (S.fallen !== undefined || S.over) return;
    S.fallen = side;
    const k = S.sides[side].keep;
    banner(side === 0 ? L('fallH0') : L('fallH1'), side === 0 ? L('fallP0', sideName(S.sides[1])) : L('fallP1', sideName(S.sides[1])));
    if (side === 1) {
        if (voiceOver('fall_roar', 0.95)) setTimeout(() => cheer(0, 9), 3600);   // the roar first, the takbir as it dies
        else cheer(0, 9);
        for (const p of S.people) if (p.side === 0 && !p.dead && (p.role === 'soldier' || p.role === 'lord')) { p.cheerT = 13; p.path = null; }
    }
    cam.goal = [k.x, k.z, 70];
    const list = S.buildings.filter(b => b.side === side && b.alive).sort((a, b) => Math.hypot(a.x - k.x, a.z - k.z) - Math.hypot(b.x - k.x, b.z - k.z));
    // the defenders who are left throw down their arms and run
    for (const p of S.people) if (p.side === side && !p.dead && p.role !== 'lord') { if (Math.random() < 0.6) kill(p); else { p.order = 'move'; walkTo(p, p.x + (Math.random() - 0.5) * 80, p.z + (Math.random() - 0.5) * 80); } }
    let i = 0;
    const step = () => {
        for (let n = 0; n < 3 && i < list.length; n++, i++) {
            const b = list[i]; if (!b.alive) continue;
            dust(b.x, b.y + 1.5, b.z, 6, 2.5);
            for (let f = 0; f < 4; f++) puff(b.x + (Math.random() - 0.5) * 3, b.y + 2, b.z + (Math.random() - 0.5) * 3, 1.4, 2.5, 1.2, 0);
            removeBuilding(b, true);
        }
        if (i % 9 === 0) fx('crash', k.x, k.z, 0.4, () => SND.crash(k.x, k.z));
        if (i < list.length) setTimeout(step, 260);
        else if (side === 1 && liberates()) setTimeout(liberate, 1200);
        else if (side === 1) setTimeout(victoryFilm, 1200);
        else setTimeout(() => defeat(side, true), 1800);
    };
    setTimeout(step, 900);
}
// the victors cheer: arms and weapons up, little jumps, and the cry of the army rolling over the field
function cheer(side, secs) {
    const men = S.people.filter(p => p.side === side && !p.dead && !p.down && (p.role === 'soldier' || p.role === 'lord'));
    for (const p of men) { p.cheerT = secs * (0.8 + Math.random() * 0.4); p.path = null; }
    if (!actx || !men.length) return;
    if (side === 0 && actx.currentTime > takbirAt - 0.5 && voiceOver('takbir_short', 0.85)) { /* the recorded cry leads; the made-up ones fill in softly */ }
    if (sfxBuf.takbir_short && side === 0) secs = Math.min(secs, 4);
    const waves = Math.round(secs / 1.6);
    for (let w = 0; w < waves; w++) for (let n = 0; n < 5; n++) setTimeout(() => {
        const p = men[Math.random() * men.length | 0]; if (!p.dead) SND.shout(p.x, p.z);
    }, w * 1600 + n * 110 + Math.random() * 300);
}
// Jerusalem taken by the Ayyubids is the liberation of al-Aqsa: its own scene, its own victory
function liberates() { return W.MAP === 'jerusalem' && S.sides[0] && S.sides[0].style === 'ay' && !!cityObj; }
let endPic = '';
// ---------------------------------------------------------------- the online raid
// The other player's castle (his saved side, uploaded to the server) stands where his castle stood; the
// computer runs it and its garrison. Our army, taken from our own saved game, comes in from the far seat.
// Taking the castle (as in a war) wins; losing every man, or eight minutes, loses. Our save is never touched.
function raidBegin(r) {
    const d = typeof r.data === 'string' ? JSON.parse(r.data) : r.data;
    const myStyle = r.style === 'cr' ? 'cr' : 'ay', foeStyle = (d.side && d.side.style) || (r.def.style === 'cr' ? 'cr' : 'ay');
    S.raid = { def: r.def, t0: S.t, sent: false };
    S.diff = 'normal';
    S.sides[0] = newSide(0, myStyle, false); S.sides[1] = newSide(1, foeStyle, true);
    S.sides[0].leader = r.leader || (myStyle === 'cr' ? 'richard' : 'saladin'); S.sides[0].col = LDR[S.sides[0].leader] ? LDR[S.sides[0].leader].col : null;
    const fl = LDR[r.def.leader] ? r.def.leader : (foeStyle === 'cr' ? 'richard' : 'saladin');
    S.sides[1].leader = fl; S.sides[1].col = LDR[fl].col;
    if (d.side && d.side.res) Object.assign(S.sides[1].res, d.side.res);
    S.sides[1].waveT = -1e9;   // it defends; it sends no waves of its own
    const shift = (W.N - (d.n || W.N)) / 2;
    if (!shift && d.felled && d.treeV === W.TREE_LAYOUT) for (const id of d.felled) { const t = W.trees[id]; if (t && t.alive) { t.alive = false; forest.userData.fell(t); W.flags[t.k] &= ~W.F_TREE; } }
    for (let [, kind, i0, j0, hp, rise] of d.buildings || []) {
        i0 += shift; j0 += shift;
        if (!DEF[kind] || placeProblem(1, kind, i0, j0) === L('pBuilding')) continue;
        const b = addBuilding(1, kind, i0, j0, true);
        b.hp = Math.max(1, hp || b.maxHp); b.rise = rise === undefined ? 1 : rise; if (b.rise < 1) b.mesh.scale.y = 0.02 + b.rise * 0.98;
        if (kind === 'keep') S.sides[1].keep = b;
        if (kind === 'campfire') S.sides[1].fire = b;
    }
    for (const b of S.buildings) if (b.kind === 'wall') b.mesh.rotation.y = wallTurn(b.i0, b.j0); else if (b.kind === 'gate') b.mesh.rotation.y = gateTurn(b.i0, b.j0, b.def.w, b.def.d);
    if (!S.sides[1].keep) { const s = W.SEATS[0]; const [ci, cj] = W.cellOf(s.x, s.z); S.sides[1].keep = addBuilding(1, 'keep', ci - 3, cj - 3, true); }
    const k1 = S.sides[1].keep;
    if (r.def.ai) aiCastle(r.def.lvl || 1, k1);
    else ON.raidStart(r.def.id).catch(() => { /* an older server: the defender just learns of it afterwards */ });
    S.sides[1].rally = [k1.x, k1.z + 10];
    for (const [, role, troop, x, z, hp, post] of d.people || []) {
        if (role === 'soldier' && TROOPS[troop]) { const p = addSoldier(1, troop, x, z); p.hp = Math.min(p.maxHp, hp || p.maxHp); p.post = post || [x, z]; if (TROOPS[troop].siege) addMachine(p); }
        else if (role === 'lord') { const p = addPerson(1, 'lord', x, z, TROOPS.lord.fig[foeStyle]); p.troop = 'lord'; p.maxHp = TROOPS.lord.hp; p.hp = p.maxHp; p.speed = TROOPS.lord.speed; p.post = [x, z]; S.sides[1].lord = p; }
    }
    if (!S.sides[1].lord) { const p = addPerson(1, 'lord', k1.x, k1.z + 7, TROOPS.lord.fig[foeStyle]); p.troop = 'lord'; p.maxHp = p.hp = TROOPS.lord.hp; p.speed = TROOPS.lord.speed; p.post = [p.x, p.z]; S.sides[1].lord = p; }
    for (let i = 0; i < 8; i++) addPerson(1, 'peasant', k1.x + (Math.random() - 0.5) * 10, k1.z + 8 + Math.random() * 6);
    // our camp: a stand-in keep (nothing to defend) at the far seat, the army in ranks before it
    const s0 = W.SEATS[1];
    S.sides[0].keep = { x: s0.x, z: s0.z, y: W.groundHeight(s0.x, s0.z), alive: false, side: 0, kind: 'keep', def: DEF.keep, hp: 1, maxHp: 1 };
    const dx = k1.x - s0.x, dz = k1.z - s0.z, dl = Math.hypot(dx, dz) || 1, ux = dx / dl, uz = dz / dl;
    S.sides[0].rally = [s0.x + ux * 12, s0.z + uz * 12];
    const army = (r.army && r.army.length ? r.army : ['spear', 'spear', 'spear', 'spear', 'sword', 'sword', 'sword', 'archer', 'archer', 'archer', 'archer', 'cav', 'cav', 'slinger', 'spear', 'sword', 'archer', 'cav', 'spear', 'archer']).slice(0, 60);
    army.forEach((t, n) => {
        if (!TROOPS[t]) return;
        const row = Math.floor(n / 10), col = n % 10 - 4.5;
        let x = S.sides[0].rally[0] - uz * col * 1.6 - ux * row * 1.6, z = S.sides[0].rally[1] + ux * col * 1.6 - uz * row * 1.6;
        if (W.isWater(x, z)) { x = S.sides[0].rally[0]; z = S.sides[0].rally[1]; }
        const p = addSoldier(0, t, x, z); p.rot = Math.atan2(ux, uz);
        if (TROOPS[t].siege) addMachine(p);
    });
    spawnDeer();
    $('start').classList.remove('on');
    S.paused = false;
    fillTabs(); fillMenu(); refreshBar();
    $('mapwrap').classList.add('on');
    cam.tx = S.sides[0].rally[0] + ux * 10; cam.tz = S.sides[0].rally[1] + uz * 10; cam.dist = 70;
    banner(L('raidH', r.def.name || '?'), L('raidP'));
    document.body.classList.add('raidmode');
}
function raidTick() {
    if (!S.raid || S.over || S.fallen !== undefined) return;
    const alive = S.people.some(p => p.side === 0 && !p.dead && p.role === 'soldier');
    if (!alive || S.t - S.raid.t0 > 480) defeat(0);
}
// ---- commanders played by the computer: the same names all day, stronger as his trophies grow
const AI_NAMES = {
    ay: ['الأمير ركن الدين', 'القائد أسد الدين', 'الأمير عز الدين', 'حسام الدين لؤلؤ', 'الأمير بهاء الدين', 'القائد سيف الدين', 'الأمير شمس الدين'],
    cr: ['البارون جوسلين', 'الكونت ريمون', 'السير جيرار', 'البارون رينو', 'الكونت هنري', 'السير باليان', 'البارون أمالريك']
};
function aiRivals(trophies, myStyle) {
    const foeStyle = myStyle === 'cr' ? 'ay' : 'cr', day = Math.floor(Date.now() / 864e5);
    const names = AI_NAMES[foeStyle], leaders = LEADERS.filter(l => l.style === foeStyle).map(l => l.id), maps = W.MAP_LIST;
    return [0, 1, 2, 3, 4].map(n => {
        const k = (day * 7 + n * 3) % names.length, lvl = 1 + ((day + n) % 3);
        return { id: 'ai-' + day + '-' + n, ai: true, lvl, name: names[k], leader: leaders[(day + n) % leaders.length], style: foeStyle,
            trophies: Math.max(0, Math.round(trophies + (lvl - 2) * 40 + (n - 2) * 7)), power: 30 + lvl * 35 + n * 4, map: maps[(day + n) % maps.length] };
    });
}
// his castle: a ring of walls with towers and a gate, a catapult tower at the higher levels, and a garrison
function aiCastle(lvl, k1) {
    const [ci, cj] = W.cellOf(k1.x, k1.z), R = 6 + lvl;
    const put = (kind, i, j) => { if (!DEF[kind] || placeProblem(1, kind, i, j)) return null; const b = addBuilding(1, kind, i, j, true); b.rise = 1; b.mesh.scale.y = 1; return b; };
    for (let a = -R; a <= R; a++) for (const [i, j] of [[ci + a, cj - R], [ci + a, cj + R], [ci - R, cj + a], [ci + R, cj + a]]) {
        if (Math.abs(a) === R) continue;
        if (a === 0 && j === cj + R) continue;                   // the gate's place
        put('wall', i, j);
    }
    put('gate', ci - 1, cj + R - 1);
    for (const [i, j] of [[ci - R - 1, cj - R - 1], [ci + R, cj - R - 1], [ci - R - 1, cj + R], [ci + R, cj + R]]) put('tower', i, j);
    if (lvl >= 2) put('mangtower', ci - 1, cj - R + 2);
    if (lvl >= 3) { put('ballista', ci + R - 4, cj); put('mangonel', ci - R + 2, cj); }
    for (const b of S.buildings) if (b.side === 1 && b.kind === 'wall') b.mesh.rotation.y = wallTurn(b.i0, b.j0); else if (b.side === 1 && b.kind === 'gate') b.mesh.rotation.y = gateTurn(b.i0, b.j0, b.def.w, b.def.d);
    const men = ['spear', 'spear', 'sword', 'archer', 'archer', 'archer', 'spear', 'sword', 'cav', 'archer'];
    for (let n = 0; n < 8 + lvl * 8; n++) { const t = men[n % men.length], a = n / (8 + lvl * 8) * Math.PI * 2, rr = 4 + (n % 3) * 1.5; const p = addSoldier(1, t, k1.x + Math.cos(a) * rr, k1.z + 6 + Math.sin(a) * rr); p.post = [p.x, p.z]; }
    if (lvl >= 2) manWallsFor(1);
}
function manWallsFor(side) {
    const spots = S.buildings.filter(b => b.side === side && b.alive && WALL_TOP[b.kind]);
    let i = 0; for (const p of soldiersOf(side)) { if (!TROOPS[p.troop].ranged || TROOPS[p.troop].siege || !spots.length) continue; const b = spots[i++ % spots.length]; p.climb = b; walkTo(p, b.x, b.z); }
}
function raidEnd(won) {
    const el = $('end');
    if (won && !S.raid.counted) { S.raid.counted = true; PR.event('raidWin'); }
    // a word to the defender: four quick lines under the result (real players only)
    const qw = $('end-words'); if (qw) qw.remove();
    if (!S.raid.def.ai) {
        const w = document.createElement('div'); w.id = 'end-words'; w.className = 'langs';
        w.innerHTML = (won ? [13, 2, 3, 8] : [1, 2, 4, 14]).map(i => `<button data-ln="${i}">${L('ln' + i)}</button>`).join('');
        w.onclick = async e => { const b = e.target.closest('button'); if (!b) return; w.remove(); try { await ON.sendLine(S.raid.def.id, +b.dataset.ln); toast(L('lineSent')); } catch (er) { toast(L('onOffline'), true); } };
        el.querySelector('p').after(w);
    }
    el.querySelector('h2').textContent = won ? L('won') : L('lost');
    el.querySelector('p').textContent = won ? L('raidWon', S.raid.def.name || '') : L('raidLost', S.raid.def.name || '');
    $('war-on').style.display = 'none'; $('end-new').style.display = 'none';
    $('again').style.display = ''; $('again').textContent = L('onBack');
    $('again').onclick = () => { try { sessionStorage.setItem('introSeen', '1'); sessionStorage.setItem('openOnline', '1'); } catch (e) { /* storage off */ } const u = new URL(location.href); u.search = ''; u.hash = ''; location.href = u.href; };
    const pic = $('end-pic'); pic.style.display = won && endPic ? '' : 'none'; if (won && endPic) pic.src = endPic;
    el.classList.add('on');
    setTimeout(() => adSpot('raid_end'), 1500);
    if (!S.raid.sent && S.raid.def.ai) {
        // a computer commander: no trophies on the server, glory at home instead
        S.raid.sent = true;
        if (won) { const gl = 10 * (S.raid.def.lvl || 1); try { const sv = JSON.parse(localStorage.getItem(ONLINE_SAVE) || 'null'); if (sv) { sv.glory = (sv.glory || 0) + gl; localStorage.setItem(ONLINE_SAVE, JSON.stringify(sv)); } } catch (e) { /* storage off */ } el.querySelector('p').textContent += '  ' + L('aiGlory', gl); }
    }
    if (!S.raid.sent) {
        S.raid.sent = true;
        ON.result(S.raid.def.id, won).then(r => { if (r) el.querySelector('p').textContent += '  ' + (r.wait ? L('raidWait') : L('raidTrophies', (r.delta > 0 ? '+' : '') + r.delta, r.trophies)); }).catch(() => { el.querySelector('p').textContent += '  ' + L('onOffline'); });
    }
}

// ---------------------------------------------------------------- the online panel
// his name, his trophies and rank, his castle sent up, castles to attack, the ranking, who attacked him
let onTab = 'foes', unreadN = 0;
const LINE_N = 16;
function pickLine(dest) {
    const el = document.createElement('div'); el.className = 'linepick';
    el.innerHTML = `<div class="lp">${Array.from({ length: LINE_N }, (_, i) => `<button data-ln="${i}">${L('ln' + i)}</button>`).join('')}<button class="x">✕</button></div>`;
    document.body.appendChild(el);
    el.onclick = async e => {
        const b = e.target.closest('button'); if (!b) return;
        el.remove(); if (b.classList.contains('x')) return;
        try { if (dest.ally) await ON.sendAllyLine(+b.dataset.ln); else await ON.sendLine(dest.to, +b.dataset.ln); toast(L('lineSent')); }
        catch (er) { toast(er.httpStatus === 429 ? L('lineSlow') : L('onOffline'), true); }
    };
}
function esc2(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
const privacyCopy = () => LANG === 'ar' ? {
    policy:'سياسة الخصوصية', remove:'حذف حسابي أونلاين', confirm:'حذف الحساب نهائيًا', web:'إنشاء كود حذف للويب',
    recovery:'إنشاء أو استبدال كود احتياطي', backup:'احفظ الكود خارج اللعبة. يظهر هنا مرة واحدة؛ لو أنشأت كود جديد، القديم يبطل. الكود للحذف فقط. ما تشاركوش مع أي شخص.', offer:'احفظ كود لحذف الحساب لو فقدت الموبايل',
    open:'فتح صفحة الحذف', cancel:'إلغاء', wait:'جاري التأكيد…', done:'حساب الأونلاين اتحذف. حفظ اللعب الفردي موجود.',
    info:'الحذف نهائي. الحساب والقلعة المرفوعة وسجلات الغارات المرتبطة بيك هتتحذف. حفظ اللعب الفردي وبيانات إعلانات جوجل مش هيتحذفوا.',
    code:'ادخل الكود في صفحة الحذف خلال ١٥ دقيقة. ما تشاركوش مع أي شخص.', fail:'الحذف مش مؤكّد. تأكد من الإنترنت وافتح الأونلاين تاني.'
} : {
    policy:'Privacy policy', remove:'Delete my online account', confirm:'Permanently delete account', web:'Create a web deletion code',
    recovery:'Create or replace backup code', backup:'Save this code outside the game. It is only shown here once. Creating a new code invalidates the old one. This code only authorizes deletion. Do not share it.', offer:'Save a deletion code in case you lose this device',
    open:'Open account deletion page', cancel:'Cancel', wait:'Waiting for confirmation…', done:'Online account deleted. Your single-player save is still on this device.',
    info:'This permanently removes your online account, uploaded castle, and related raid records. It does not remove your single-player save or Google ad data.',
    code:'Enter the code on the deletion page within 15 minutes. Do not share it with anyone.', fail:'Deletion was not confirmed. Check your connection and reopen Online.'
};
function openDeletePanel(backupOnly = false) {
    const text = privacyCopy();
    const dialog = $('delete-account');
    const q = sel => dialog.querySelector(sel);
    q('h2').textContent = text.remove;
    q('.delete-description').textContent = text.info;
    const yes = q('.delete-yes'), web = q('.delete-web'), recovery = q('.delete-recovery'), cancel = q('.delete-cancel'), output = q('.delete-output'), link = q('.delete-page'), code = q('.delete-code');
    yes.textContent = text.confirm; web.textContent = text.web; recovery.textContent = text.recovery; cancel.textContent = text.cancel;
    yes.hidden = web.hidden = backupOnly;
    yes.style.display = web.style.display = backupOnly ? 'none' : '';
    if (backupOnly) q('h2').textContent = text.offer;
    output.textContent = ''; link.hidden = true; code.hidden = true; code.value = '';
    cancel.onclick = () => dialog.close();
    dialog.onclose = () => { code.value = ''; };
    link.textContent = text.open;
    link.onclick = () => window.AndroidApp?.openPrivacyResource ? window.AndroidApp.openPrivacyResource('delete') : window.open(ON.DELETION_PAGE,'_blank','noopener,noreferrer');
    async function submit(mode) {
        yes.disabled = web.disabled = recovery.disabled = cancel.disabled = true;
        output.textContent = text.wait; code.hidden = link.hidden = true; code.value = '';
        try {
            const r = await (mode === 'recovery' ? ON.recoveryCode() : ON.deletionCode());
            if (mode === 'app') { await ON.confirmDeletion(r.code); dialog.close(); toast(text.done); await openOnline(); }
            else if (dialog.open) { code.value = r.code; code.hidden = link.hidden = false; output.textContent = mode === 'recovery' ? text.backup : text.code; code.focus(); code.select(); }
        } catch (_) { output.textContent = text.fail; }
        finally { yes.disabled = web.disabled = recovery.disabled = cancel.disabled = false; }
    }
    dialog.oncancel = e => { if (yes.disabled) e.preventDefault(); };
    yes.onclick = () => submit('app'); web.onclick = () => submit('web'); recovery.onclick = () => submit('recovery');
    dialog.showModal();
    cancel.focus();
}
async function openOnline() {
    $('start').classList.remove('on');
    $('online').classList.add('on');
    const box = $('on-body'), p = ON.profile(), sv = onlineSave();
    const myLeader = (sv && sv.sides && sv.sides[0].leader) || (sv && sv.sides && sv.sides[0].style === 'cr' ? 'richard' : 'saladin');
    const myStyle = (sv && sv.sides && sv.sides[0].style) || 'ay';
    if (!p && ON.googleReady()) {
        // sign in with his Google account: the same player on any phone; then the name the others will see
        box.innerHTML = `<p>${L('onGoogleHello')}</p><button class="go gbtn" id="on-google">${L('onGoogle')}</button><p class="note" id="on-msg"></p>`;
        $('on-google').onclick = async () => {
            $('on-msg').textContent = L('onWait');
            try {
                const r = await ON.signInGoogle(myLeader, myStyle);
                if (r.isNew) {
                    box.innerHTML = `<p>${L('onHello')}</p><input id="on-name" maxlength="24" value="${esc2(r.name)}"><button class="go" id="on-join">${L('onJoin')}</button><p class="note" id="on-msg"></p>`;
                    $('on-join').onclick = async () => { const n = ($('on-name').value || '').trim(); if (n) { try { await ON.setName(n); } catch (e) { /* the Google name stays */ } } openOnline(); };
                } else openOnline();
            } catch (e) { $('on-msg').textContent = /cancel/.test(e.message) ? L('onGoogleNo') : L('onOffline'); }
        };
        return;
    }
    if (!p) {
        box.innerHTML = `<p>${L('onHello')}</p><input id="on-name" maxlength="24" placeholder="${L('onNameHint')}"><button class="go" id="on-join">${L('onJoin')}</button><p class="note" id="on-msg"></p>`;
        $('on-join').onclick = async () => {
            const name = ($('on-name').value || '').trim(); if (!name) { $('on-msg').textContent = L('onNameHint'); return; }
            $('on-msg').textContent = L('onWait');
            try { await ON.register(name, myLeader, myStyle); openOnline(); openDeletePanel(true); } catch (e) { $('on-msg').textContent = L('onOffline'); }
        };
        return;
    }
    box.innerHTML = `<p id="on-me">${L('onWait')}</p>
        <div id="on-state"></div>
        <button class="go" id="on-up">${sv && sv.sides ? L('onMyCastle') : L('onBuildCastle')}</button>
        <button class="go2" id="on-ready" style="display:none"></button>
        <p class="note" id="on-ready-why"></p>
        <p class="note">${L('onAutoNote')}</p>
        <button type="button" id="on-delete">${privacyCopy().remove}</button>
        <div class="langs"><button data-ot="foes" class="${onTab === 'foes' ? 'on' : ''}">${L('onFoes')}</button><button data-ot="top" class="${onTab === 'top' ? 'on' : ''}">${L('onTop')}</button><button data-ot="att" class="${onTab === 'att' ? 'on' : ''}">${L('onAtt')}</button><button data-ot="msgs" class="${onTab === 'msgs' ? 'on' : ''}">${L('onMsgs')}${unreadN ? ` <i class="unread">${unreadN}</i>` : ''}</button><button data-ot="ally" class="${onTab === 'ally' ? 'on' : ''}">${L('onAlly')}</button></div>
        <div id="on-list"><p class="note">${L('onWait')}</p></div>`;
    $('on-delete').hidden = !!p.google;
    $('on-delete').onclick = () => openDeletePanel();
    box.querySelectorAll('[data-ot]').forEach(b => b.onclick = () => { onTab = b.dataset.ot; openOnline(); });
    // his castle in the online world is his own castle game: he goes in, builds and defends it; it is sent to the server by itself
    $('on-up').onclick = () => {
        try { sessionStorage.setItem('introSeen', '1'); } catch (e) { /* storage off */ }
        const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('oncastle', '1'); showLoading(); location.href = u.href;
    };
    try {
        const m = await ON.me();
        // build mode (protected) or in battles; an older server has no such switch
        const legacy = !m || m.ready === undefined, ready = !legacy && !!m.ready, shield = !legacy && m.shield_until > Date.now() ? m.shield_until : 0;
        if (!legacy) {
            $('on-state').innerHTML = `<p class="onstate ${ready ? 'war' : 'build'}">${ready ? L('onStateWar') : L('onStateBuild')}</p>${shield ? `<p class="note">${L('onShield', new Date(shield).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))}</p>` : ''}`;
            const rb = $('on-ready'); rb.style.display = ''; rb.textContent = ready ? L('onBackBuild') : L('onGoWar');
            rb.classList.toggle('war', ready);
            $('on-ready-why').textContent = ready ? L('onReadyWhyWar') : L('onReadyWhyBuild');
            rb.onclick = async () => {
                if (!ready && !(sv && sv.sides)) { toast(L('onBuildFirst'), true); return; }
                if (!ready && !confirm(L('onGoWarQ'))) return;
                rb.disabled = true;
                try { await ON.setReady(!ready); toast(ready ? L('onNowBuild') : L('onNowWar')); } catch (e) { toast(L('onOffline'), true); }
                openOnline();
            };
        }
        if (sv && sv.sides) ON.upload(sv, myLeader, myStyle).catch(() => { /* offline: next save tries again */ });
        $('on-me').textContent = m ? L('onMe', esc2(m.name || p.name), m.trophies, m.rank, m.wins, m.losses) : p.name;
        livePing().then(r => { if (r && r.online && $('on-me')) $('on-me').textContent += '  ·  ' + L('onOnlineN', r.online); });
        const list = $('on-list');
        if (onTab === 'foes' && !legacy && !ready) {
            list.innerHTML = `<p class="note">${L('onFoesLocked')}</p>`;
        } else if (onTab === 'foes') {
            const foes = await ON.opponents();
            // when few real players are in battles, commanders played by the computer fill the list (each with his own castle)
            if (foes.length < 5) foes.push(...aiRivals(m ? m.trophies : 1000, myStyle).slice(0, 5 - foes.length));
            foes.sort((a, b) => (b.online ? 1 : 0) - (a.online ? 1 : 0));
            list.innerHTML = foes.length ? foes.map(f => `<div class="onrow"><span class="ldot" style="--c:${(LDR[f.leader] || {}).col || '#999'}"></span><b>${f.online ? '🟢 ' : ''}${esc2(f.name)}${f.ai ? ` <i class="aitag">🤖 ${L('onAiTag')}</i>` : ''}</b><small>${LDR[f.leader] ? ldrName(f.leader) : ''} · 🏆 ${f.trophies} · 💪 ${f.power} · ${L('mp_' + (f.map || 'green'))}</small>${f.ai ? '' : `<button data-line="${esc2(f.id)}" class="mini">✉️</button>`}<button data-raid="${esc2(f.id)}">${L('onAttack')}</button></div>`).join('') : `<p class="note">${L('onNoFoes')}</p>`;
            list.querySelectorAll('[data-line]').forEach(b => b.onclick = () => pickLine({ to: b.dataset.line }));
            list.querySelectorAll('[data-raid]').forEach(b => b.onclick = async () => {
                b.disabled = true; b.textContent = L('onWait');
                try {
                    const c = b.dataset.raid.startsWith('ai-') ? aiRivals(m ? m.trophies : 1000, myStyle).find(x => x.id === b.dataset.raid) : await ON.castle(b.dataset.raid);
                    const army = sv && sv.people ? sv.people.filter(q2 => q2[0] === 0 && q2[1] === 'soldier').map(q2 => q2[2]) : [];
                    sessionStorage.setItem('raid', JSON.stringify({ def: { id: c.id, name: c.name, leader: c.leader, style: c.style, trophies: c.trophies, ai: !!c.ai, lvl: c.lvl }, data: c.data || {}, army, leader: myLeader, style: myStyle }));
                    const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('mode', 'raid'); u.searchParams.set('map', c.map || 'green');
                    showLoading(); location.href = u.href;
                } catch (e) { b.textContent = L('onOffline'); b.disabled = false; }
            });
        } else if (onTab === 'msgs') {
            const box = await ON.inbox(0);
            try { localStorage.setItem('saladin-inbox-seen', String(box.length ? box[0].at : Date.now())); } catch (e) { /* storage off */ }
            unreadN = 0;
            list.innerHTML = box.length ? box.map(mg => `<div class="onrow"><b>${mg.ally ? '🤝 ' : '✉️ '}${esc2(mg.name)}</b><small>«${L('ln' + mg.line)}» · ${new Date(mg.at).toLocaleString()}</small><button data-reply="${esc2(mg.sender)}" data-rally="${mg.ally ? 1 : 0}">${L('onReply')}</button></div>`).join('') : `<p class="note">${L('onNoMsgs')}</p>`;
            list.querySelectorAll('[data-reply]').forEach(b => b.onclick = () => pickLine(b.dataset.rally === '1' ? { ally: true } : { to: b.dataset.reply }));
        } else if (onTab === 'ally') {
            const a = await ON.allyMe();
            if (a.alliance) {
                list.innerHTML = `<p class="onstate build">🤝 ${esc2(a.alliance.name)} · ${a.members.length}/20</p>` + a.members.map(x => `<div class="onrow"><b>${x.online ? '🟢 ' : ''}${x.id === a.alliance.leader ? '👑 ' : ''}${esc2(x.name)}</b><small>🏆 ${x.trophies}</small></div>`).join('') +
                    `<p class="note">${L('allyNote')}</p><button class="go2" id="al-say">${L('allySay')}</button> <button id="al-leave">${L('allyLeave')}</button>`;
                $('al-say').onclick = () => pickLine({ ally: true });
                $('al-leave').onclick = async () => { if (!confirm(L('allyLeaveQ'))) return; try { await ON.allyLeave(); } catch (e) { toast(L('onOffline'), true); } openOnline(); };
            } else {
                const all = await ON.allyList();
                list.innerHTML = `<p class="note">${L('allyWhy')}</p><button class="go2" id="al-new">${L('allyNew')}</button>` +
                    (all.length ? all.map(x => `<div class="onrow"><b>🤝 ${esc2(x.name)}</b><small>${x.members}/20 · 🏆 ${x.trophies}</small><button data-join="${esc2(x.id)}" ${x.members >= 20 ? 'disabled' : ''}>${L('allyJoin')}</button></div>`).join('') : `<p class="note">${L('allyNone')}</p>`);
                $('al-new').onclick = async () => { const n = (prompt(L('allyNameQ')) || '').trim(); if (!n) return; try { await ON.allyCreate(n); toast(L('allyMade', n)); } catch (e) { toast(L('onOffline'), true); } openOnline(); };
                list.querySelectorAll('[data-join]').forEach(b => b.onclick = async () => { try { await ON.allyJoin(b.dataset.join); toast(L('allyJoined')); } catch (e) { toast(e.message === 'alliance full' ? L('allyFull') : L('onOffline'), true); } openOnline(); });
            }
        } else if (onTab === 'top') {
            const t = await ON.top();
            list.innerHTML = t.map((r, i) => `<div class="onrow"><b>${i + 1}. ${esc2(r.name)}</b><small>${LDR[r.leader] ? ldrName(r.leader) : ''} · 🏆 ${r.trophies} · ${r.wins}/${r.losses}</small></div>`).join('') || `<p class="note">—</p>`;
        } else {
            list.innerHTML = m && m.attacks && m.attacks.length ? m.attacks.map(a => `<div class="onrow"><b>${esc2(a.name)}</b><small>${a.won ? L('onBeatMe') : L('onHeld')} · ${new Date(a.at).toLocaleString()}</small></div>`).join('') : `<p class="note">${L('onNoAtt')}</p>`;
        }
    } catch (e) {
        if (e.httpStatus === 404 && e.message === 'no such player') { ON.forgetDeleted(p.id); return openOnline(); }
        if ($('on-list')) $('on-list').innerHTML = `<p class="note">${L('onOffline')}</p>`;
    }
}
$('mm-online').onclick = () => { audio(); openOnline(); };
$('on-back').onclick = () => { $('online').classList.remove('on'); showMenu('main'); };

// ---------------------------------------------------------------- the victory film
// Like the opening: the screen goes wide, the camera flies over the fallen castle, swoops down to the army
// cheering among the ruins and circles it while the cries roll, lines of text come up, then it pulls away.
// The camera keys are times in seconds with a place, a distance, a height angle and a turn.
let FILM = null;
const smooth = t => t * t * (3 - 2 * t);
function playFilm(keys, lines, onEnd) {
    FILM = { t: 0, keys, lines, onEnd, shown: -1, shot: false };
    adBanner(false);
    voiceOver('takbir_film', 0.95);   // the army's takbir runs under the whole film
    cam.goal = null;
    document.body.classList.add('libmode');
    $('lib-date').textContent = ''; $('lib-h').textContent = ''; $('lib-p').textContent = '';
    $('lib').classList.add('on');
}
function filmTick(dt) {
    if (!FILM) return false;
    const F = FILM; F.t += Math.min(dt, 0.05);
    const K = F.keys; let i = 0; while (i < K.length - 2 && F.t > K[i + 1].at) i++;
    const a = K[i], b = K[i + 1], u = smooth(Math.max(0, Math.min(1, (F.t - a.at) / (b.at - a.at))));
    cam.tx = a.x + (b.x - a.x) * u; cam.tz = a.z + (b.z - a.z) * u; cam.dist = a.d + (b.d - a.d) * u;
    cam.pitch = a.p + (b.p - a.p) * u; cam.yaw = a.y + (b.y - a.y) * u;
    // the words come up on their cue; a cue can also call something (the banners change hands, a new cry)
    for (let n = F.shown + 1; n < F.lines.length && F.t >= F.lines[n].at; n++) {
        const ln = F.lines[n]; F.shown = n;
        const lt = document.querySelector('#lib .lt'); lt.style.opacity = '0';
        setTimeout(() => { if (ln.date !== undefined) $('lib-date').textContent = ln.date; if (ln.h !== undefined) $('lib-h').textContent = ln.h; if (ln.p !== undefined) $('lib-p').textContent = ln.p; lt.style.opacity = ''; }, 350);
        if (ln.call) ln.call();
    }
    // a picture of the best moment for the victory card
    if (!F.shot && F.t >= (F.shotAt || K[K.length - 1].at * 0.62)) {
        F.shot = true;
        try { placeCamera(); renderer.render(scene, camera); endPic = renderer.domElement.toDataURL('image/jpeg', 0.82); } catch (e) { endPic = ''; }
    }
    if (F.t >= K[K.length - 1].at) {
        FILM = null;
        $('lib').classList.remove('on'); document.body.classList.remove('libmode');
        F.onEnd && F.onEnd();
    }
    return true;
}
// the army's middle, where the film comes down to the men
function armyMid(side) {
    const men = S.people.filter(p => p.side === side && !p.dead && (p.role === 'soldier' || p.role === 'lord'));
    if (!men.length) { const k = S.sides[side].keep || W.SEATS[side]; return { x: k.x, z: k.z }; }
    let x = 0, z = 0; for (const p of men) { x += p.x; z += p.z; } return { x: x / men.length, z: z / men.length };
}
function victoryFilm() {
    const K = S.sides[1].keep, A = armyMid(0), y0 = cam.yaw;
    const me = sideName(S.sides[0]), foe = sideName(S.sides[1]);
    for (const p of S.people) if (p.side === 0 && !p.dead) p.rot = Math.atan2(K.x - p.x, K.z - p.z);
    setTimeout(() => cheer(0, 14), 0);
    playFilm([
        { at: 0, x: K.x, z: K.z, d: 105, p: 1.0, y: y0 },
        { at: 3.5, x: A.x, z: A.z, d: 42, p: 0.55, y: y0 + 0.8 },
        { at: 7.5, x: A.x, z: A.z, d: 34, p: 0.45, y: y0 + 2.0 },
        { at: 11.5, x: (A.x + K.x) / 2, z: (A.z + K.z) / 2, d: 95, p: 0.95, y: y0 + 2.6 }
    ], [
        { at: 0.3, date: '', h: L('filmFell', foe), p: '' },
        { at: 3.4, date: '', h: L('filmWin'), p: L('filmWinP', me), call: () => cheer(0, 9) },
        { at: 7.6, p: L('filmEnd', me) }
    ], () => defeat(1, true));
}
function liberate() {
    if (S.over) return;
    const c = W.CFG.cityAt, col = S.sides[0].col || '#2f7a3a', fk = S.sides[1].keep, A = fk ? { x: fk.x, z: fk.z } : armyMid(0), y0 = 0.35;
    for (const p of S.people) if (p.side === 0 && !p.dead) p.rot = Math.atan2(c.x - p.x, c.z - p.z);
    setTimeout(() => cheer(0, 16), 0);
    PR.event('castleWin');
    playFilm([
        { at: 0, x: A.x, z: A.z, d: 50, p: 0.55, y: y0 - 0.6 },
        { at: 3.5, x: c.x, z: c.z + 30, d: 85, p: 0.7, y: y0 },
        { at: 8, x: c.x + 2, z: c.z + 4, d: 52, p: 0.62, y: y0 + 1.3 },
        { at: 12.5, x: c.x, z: c.z + 10, d: 110, p: 0.95, y: y0 + 2.0 }
    ], [
        { at: 0.3, date: L('libDate'), h: '', p: '' },
        { at: 3.4, h: L('libH'), p: L('libP', sideName(S.sides[0])), call: () => { if (cityObj.userData.setOwner) cityObj.userData.setOwner(col); cheer(0, 10); } },
        { at: 8.2, p: L('libEndP') }
    ], () => defeat(1, true));
    FILM.shotAt = 7.2;
}
function defeat(side) {
    if (S.over) return;
    S.sides[side].lost = true;
    S.over = true;
    if (S.raid) { raidEnd(side === 1); return; }
    try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* storage may be off */ }
    const won = side === 1;
    const el = $('end');
    el.querySelector('h2').textContent = won ? L('won') : L('lost');
    el.querySelector('p').textContent = S.fallen !== undefined ? (won ? L('fallWon', sideName(S.sides[1])) : L('fallLost', sideName(S.sides[1]))) : won ? L('wonText2', sideName(S.sides[1])) : L('lostText2', sideName(S.sides[1]));
    const lib = won && liberates();
    if (lib) { el.querySelector('h2').textContent = L('libEndH'); el.querySelector('p').textContent = L('libEndP'); }
    const pic = $('end-pic'); pic.style.display = won && endPic ? '' : 'none'; if (won && endPic) pic.src = endPic;
    if (won) PR.event('castleWin');
    setTimeout(() => adSpot('war_end'), 1500);
    // won: carry the war on against a new lord with the same castle and army, or start again; lost: play again
    $('war-on').style.display = won && !S.qb ? '' : 'none';
    $('end-new').style.display = won && !S.qb ? '' : 'none';
    $('again').style.display = won && !S.qb ? 'none' : '';
    el.classList.add('on');
}
// a new enemy where the fallen castle stood: his own castle, army and stores are kept, the new lord starts a
// castle of his own on the ruins, a little stronger with every war won
// somewhere new for the next lord's castle: open dry ground far from his castle and from the ruins
function newSeat(oldKeep) {
    const home = S.sides[0].keep || W.SEATS[0], lim = W.HALF - 40;
    let best = null, bs = -1e9;
    for (let x = -lim; x <= lim; x += 12) for (let z = -lim; z <= lim; z += 12) {
        const dh = Math.hypot(x - home.x, z - home.z), dold = oldKeep ? Math.hypot(x - oldKeep.x, z - oldKeep.z) : 999;
        if (dh < 130 || dold < 60) continue;
        let bad = false, trees = 0, hmin = 1e9, hmax = -1e9;
        for (let a = 0; a < 16 && !bad; a++) for (const rr of [0, 10, 20]) {
            const px = x + Math.cos(a / 16 * 6.283) * rr, pz = z + Math.sin(a / 16 * 6.283) * rr;
            const [i, j] = W.cellOf(px, pz);
            if (!W.inGrid(i, j) || W.isWater(px, pz) || (W.flags[W.idx(i, j)] & (W.F_EDGE | W.F_WATER)) || W.occ[W.idx(i, j)] >= 0) { bad = true; break; }
            if (W.flags[W.idx(i, j)] & W.F_TREE) trees++;
            const h = W.groundHeight(px, pz); hmin = Math.min(hmin, h); hmax = Math.max(hmax, h);
        }
        if (bad || hmax - hmin > 3.5) continue;
        const s = -trees * 2 - (hmax - hmin) * 6 - Math.abs(dh - 190) * 0.15 + Math.min(dold, 150) * 0.1;
        if (s > bs) { bs = s; best = { x, z }; }
    }
    if (best) for (const t of W.trees) if (t.alive && Math.hypot(t.x - best.x, t.z - best.z) < 26) { forest.userData.clear(t); W.flags[t.k] &= ~W.F_TREE; }
    return best;
}
function continueWar() {
    const old = S.sides[1];
    S.warN = (S.warN || 1) + 1;
    for (const p of S.people) if (p.side === 1) { p.dead = true; p.remove = true; }
    for (const b of S.buildings.slice()) if (b.side === 1) { if (b.alive) removeBuilding(b); else if (b.mesh) scene.remove(b.mesh); }
    S.buildings = S.buildings.filter(b => b.side !== 1);
    const me = S.sides[0].leader || (S.sides[0].style === 'cr' ? 'richard' : 'saladin');
    const pool = LEADERS.filter(l => l.id !== me && l.id !== old.leader);
    // a lord who looks different: the other dress from the fallen one where there is one
    // the war is always Muslims against Crusaders: the next lord is of the other side from his, not the one just beaten
    const opp = pool.filter(l => l.style !== LDR[me].style), list = opp.length ? opp : pool;
    const foe = list[Math.floor(Math.random() * list.length)].id;
    const seat = newSeat(old.keep);
    if (seat) { W.SEATS[1].x = seat.x; W.SEATS[1].z = seat.z; }
    setupSide(1, LDR[foe].style, true);
    S.sides[1].leader = foe; S.sides[1].col = LDR[foe].col;
    const extra = 1 + 0.3 * (S.warN - 1);   // each new lord brings more stores
    for (const k of Object.keys(S.sides[1].res)) S.sides[1].res[k] = Math.round(S.sides[1].res[k] * extra);
    // his men come home from the ruins
    const r = S.sides[0].rally;
    let n = 0;
    for (const p of S.people) if (p.side === 0 && !p.dead && (p.role === 'soldier' || p.role === 'lord')) {
        // back at home at once, in ranks by the rally point
        const x = r[0] + (n % 8) * 1.5 - 5, z = r[1] + Math.floor(n / 8) * 1.5; n++;
        const ok = !W.isWater(x, z);
        p.x = ok ? x : r[0]; p.z = ok ? z : r[1]; p.y = W.groundHeight(p.x, p.z);
        p.order = null; p.goalB = null; p.targetB = null; p.target = null; p.path = null; p.pi = 0; p.cheerT = 0; p.onWall = null; p.climb = null; p.post = [p.x, p.z];
        if (p.role === 'lord') p.down = false;
    }
    S.fallen = undefined; S.over = false; S.battle = null; S.sides[0].lost = false;
    $('end').classList.remove('on');
    pathVer++;
    fillTabs(); fillMenu(); refreshBar();
    const k = S.sides[0].keep; if (k) cam.goal = [k.x, k.z, 60];
    banner(L('warNew', S.warN), L('warNewP', sideName(S.sides[1])));
    saveGame();
}
$('war-on').onclick = () => continueWar();
$('end-new').onclick = () => { $('end').classList.remove('on'); showMenu('new'); };

// ---------------------------------------------------------------- the camera
function seatOf(side) { const k = S.sides[side] && S.sides[side].keep; return k ? { x: k.x, z: k.z } : W.SEATS[side]; }
const cam = { tx: W.SEATS[0].x + 6, tz: W.SEATS[0].z + 6, dist: 52, yaw: 0.55, pitch: 0.92, vx: 0, vz: 0 };
let camMoving = 0, FOG_FAR = 1;
function placeCamera() {
    const CB = W.HALF - 8; cam.tx = Math.max(-CB, Math.min(CB, cam.tx)); cam.tz = Math.max(-CB, Math.min(CB, cam.tz));
    cam.dist = Math.max(14, Math.min(200, cam.dist));
    scene.fog.near = (cam.dist + 70) * FOG_FAR * (1 - 0.85 * stormK); scene.fog.far = (cam.dist + 320) * FOG_FAR * (1 - 0.7 * stormK);
    // the height the camera looks at glides over hills and banks instead of jumping with every bump
    const ty0 = Math.max(0, W.groundHeight(cam.tx, cam.tz));
    cam.ty = cam.ty === undefined ? ty0 : cam.ty + (ty0 - cam.ty) * 0.12;
    const ty = cam.ty;
    const h = Math.sin(cam.pitch) * cam.dist, r = Math.cos(cam.pitch) * cam.dist;
    const px = cam.tx + Math.sin(cam.yaw) * r, py = ty + h, pz = cam.tz + Math.cos(cam.yaw) * r;
    if (Math.abs(px - camera.position.x) + Math.abs(py - camera.position.y) + Math.abs(pz - camera.position.z) > 0.002) camMoving = 3;
    camera.position.set(px, py, pz);
    camera.lookAt(cam.tx, ty, cam.tz);
    // the sun's shadow box follows what is on screen, its size in steps and its centre snapped to whole
    // shadow pixels, so the shadows do not crawl and shimmer while the view moves or zooms
    const reach = Math.min(90, Math.round((26 + cam.dist * 0.55) / 6) * 6);
    if (sc.right !== reach) { sc.left = -reach; sc.right = reach; sc.top = reach; sc.bottom = -reach; sc.updateProjectionMatrix(); }
    const texel = reach * 2 / (sun.shadow.mapSize.x || 1024);
    sun.target.position.set(Math.round(cam.tx / texel) * texel, ty, Math.round(cam.tz / texel) * texel);
    sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, 110);
    sky.position.copy(camera.position);
}

// ---------------------------------------------------------------- input
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function groundAt(cx, cy) {
    ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(terrain, false)[0];
    return hit ? hit.point : null;
}
const touches = new Map();
let gesture = null;
const cv = renderer.domElement;
cv.addEventListener('contextmenu', e => e.preventDefault());
let lastMouse = false;
cv.addEventListener('pointerdown', (e) => {
    audio(); lastMouse = e.pointerType === 'mouse';
    try { cv.setPointerCapture(e.pointerId); } catch (er) { /* a synthetic or lost pointer */ }
    $('selbox').style.display = 'none';
    cam.goal = null;
    if (cine) { cine = false; $('cinebar').classList.remove('on'); }
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now(), btn: e.button, touch: e.pointerType !== 'mouse' });
    if (touches.size === 1 && placing && e.pointerType !== 'mouse' && e.button === 0 && placing.ghosts.length && (!DEF[placing.kind].line || placing.wallStart)) {
        // a finger that lands on the building picks it up
        const v = ghostAim.clone().project(camera);
        const sx = (v.x + 1) / 2 * innerWidth, sy = (1 - v.y) / 2 * innerHeight;
        const reach = 70 + DEF[placing.kind].w * 8 * 36 / Math.max(20, cam.dist);
        if (Math.hypot(sx - e.clientX, sy - e.clientY) < reach) { gesture = { multi: false, moved: 0, drag: true, dx: sx - e.clientX, dy: sy - e.clientY }; return; }
    }
    if (touches.size === 1 && placing && DEF[placing.kind].line && !placing.wallStart && e.pointerType !== 'mouse' && e.button === 0) {
        // draw a wall with one stroke: it starts where the finger lands, ends where it lifts
        const p = groundAt(e.clientX, e.clientY);
        if (p) {
            const [i, j] = W.cellOf(p.x, p.z);
            placing.wallStart = [i, j]; placing.i0 = i; placing.j0 = j; placing.pinned = false;
            $('place-hint').textContent = L('pWallEnd'); refreshGhost();
            gesture = { multi: false, moved: 0, wallDraw: true }; return;
        }
    }
    if (touches.size === 2) {
        const [a, b] = [...touches.values()];
        gesture = { d: Math.hypot(a.x - b.x, a.y - b.y), ang: Math.atan2(b.y - a.y, b.x - a.x), dist: cam.dist, yaw: cam.yaw, multi: true };
    } else {
        gesture = { multi: false, moved: 0 };
        if (touches.size === 1 && !placing && S.sides[0] && e.button === 0) {
            const g0 = gesture, x0 = e.clientX, y0 = e.clientY;
            g0.lp = setTimeout(() => {
                if (gesture !== g0 || g0.moved > 10 || touches.size !== 1) return;
                g0.box = { x0, y0, x1: x0, y1: y0 };
                const bx = $('selbox'); bx.style.display = 'block'; drawBox(g0.box);
                try { navigator.vibrate && navigator.vibrate(25); } catch (er) { /* no vibration */ }
            }, 450);
        }
    }
    if (touches.size > 1 && gesture && gesture.lp) clearTimeout(gesture.lp);
});
function drawBox(b) {
    const bx = $('selbox'), l = Math.min(b.x0, b.x1), t = Math.min(b.y0, b.y1);
    bx.style.left = l + 'px'; bx.style.top = t + 'px'; bx.style.width = Math.abs(b.x1 - b.x0) + 'px'; bx.style.height = Math.abs(b.y1 - b.y0) + 'px';
}
function finishBox(b) {
    $('selbox').style.display = 'none';
    const l = Math.min(b.x0, b.x1), r = Math.max(b.x0, b.x1), t = Math.min(b.y0, b.y1), bt = Math.max(b.y0, b.y1);
    if (r - l < 12 || bt - t < 12) return;
    const v = new THREE.Vector3(), ids = new Set();
    for (const p of soldiersOf(0)) {
        v.set(p.x, p.y + 1, p.z).project(camera);
        if (v.z > 1) continue;
        const sx = (v.x + 1) / 2 * innerWidth, sy = (1 - v.y) / 2 * innerHeight;
        if (sx >= l && sx <= r && sy >= t && sy <= bt) ids.add(p.id);
    }
    if (!ids.size) { toast(L('selNone'), true); return; }
    selectArmy(false); selTypes.clear(); boxSel = ids; selectArmy(true, true);
    toast(L('selBoxed', menN(ids.size)));
}
let dragAt = null;
cv.addEventListener('pointermove', (e) => {
    const t = touches.get(e.pointerId);
    if (!t) {
        // a mouse with no button down carries the building along
        if (placing && e.pointerType === 'mouse' && !placing.pinned && (!DEF[placing.kind].line || placing.wallStart)) { const p = groundAt(e.clientX, e.clientY); if (p) aimAt(p); }
        return;
    }
    const dx = e.clientX - t.x, dy = e.clientY - t.y;
    t.x = e.clientX; t.y = e.clientY;
    if (touches.size >= 2 && gesture && gesture.multi) {
        const [a, b] = [...touches.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y), ang = Math.atan2(b.y - a.y, b.x - a.x);
        cam.dist = gesture.dist * gesture.d / Math.max(10, d);
        cam.yaw = gesture.yaw - (ang - gesture.ang);
        return;
    }
    if (!gesture) return;
    if (gesture.box) { gesture.box.x1 = e.clientX; gesture.box.y1 = e.clientY; drawBox(gesture.box); return; }
    if (gesture.wallDraw && placing) { const p = groundAt(e.clientX, e.clientY); if (p) aimAt(p); return; }
    gesture.moved += Math.hypot(dx, dy);
    if (gesture.drag && placing) {
        // the building keeps the same place under the finger, a little above it on a phone so it is not hidden
        const lift = t.touch ? 34 : 0;
        const p = groundAt(e.clientX + gesture.dx * 0.6, e.clientY + gesture.dy * 0.6 - lift);
        if (p) aimAt(p);
        placing.pinned = true;
        dragAt = [e.clientX, e.clientY];
        return;
    }
    if (t.btn === 2) { cam.yaw -= dx * 0.008; cam.pitch = Math.max(0.5, Math.min(1.35, cam.pitch + dy * 0.005)); return; }
    if (gesture.moved > 6) {
        // drag the ground under the finger
        const k = cam.dist * 0.0021 * (900 / Math.max(500, innerHeight));
        const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
        cam.tx -= (dx * cy + dy * sy) * k * 1.0;
        cam.tz -= (-dx * sy + dy * cy) * k * 1.25;
    }
});
function endPointer(e) {
    const t = touches.get(e.pointerId);
    touches.delete(e.pointerId);
    if (!t) return;
    if (gesture && gesture.lp) clearTimeout(gesture.lp);
    if (gesture && gesture.box) { finishBox(gesture.box); gesture = null; return; }
    if (gesture && gesture.drag) { dragAt = null; if (touches.size === 0) gesture = null; return; }
    if (gesture && gesture.wallDraw) {
        if (placing) { const p = groundAt(e.clientX, e.clientY); if (p) aimAt(p); placing.pinned = true; $('place-hint').textContent = L('pWallOk'); }
        if (touches.size === 0) gesture = null;
        return;
    }
    if (gesture && !gesture.multi && gesture.moved < 8 && performance.now() - t.t0 < 600 && t.btn !== 2) tap(e.clientX, e.clientY, !t.touch);
    // on a computer: left-click gives the order, right-click lets the men go
    else if (gesture && !gesture.multi && gesture.moved < 8 && t.btn === 2 && armySel) { selectArmy(false); toast(L('selCleared')); }
    if (touches.size === 0) gesture = null;
}
cv.addEventListener('pointerup', endPointer);
cv.addEventListener('pointercancel', (e) => { touches.delete(e.pointerId); if (gesture && gesture.box) finishBox(gesture.box); else $('selbox').style.display = 'none'; gesture = null; });
// a finger lifted off the canvas (over a button, outside the window, or a cancelled touch) still ends the box
for (const ev of ['pointerup', 'pointercancel', 'touchend', 'touchcancel']) addEventListener(ev, () => {
    if (gesture && gesture.box) { const b = gesture.box; gesture = null; touches.clear(); finishBox(b); }
    else if ($('selbox').style.display === 'block' && !(gesture && gesture.box)) $('selbox').style.display = 'none';
}, true);
cv.addEventListener('wheel', (e) => { cam.dist *= Math.exp(e.deltaY * 0.0012); e.preventDefault(); }, { passive: false });
addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase(), s = 4;
    if (k === 'w' || k === 'arrowup') cam.tz -= s; if (k === 's' || k === 'arrowdown') cam.tz += s;
    if (k === 'a' || k === 'arrowleft') cam.tx -= s; if (k === 'd' || k === 'arrowright') cam.tx += s;
    if (k === 'q') cam.yaw += 0.1; if (k === 'e') cam.yaw -= 0.1;
    if (k === 'escape') cancelPlace();
    if (k === 'p' || k === ' ') { e.preventDefault(); pause(!S.paused); }
});

// ---------------------------------------------------------------- placing buildings

// ---------------------------------------------------------------- the best ground for each building
// When a building is chosen the land lights up: a soft gold over every cell it may stand on when it
// needs special ground (clay, the iron hill, the shore), and three bright beacons on the best spots.
function glowTex() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 8, 64, 64, 63);
    gr.addColorStop(0, 'rgba(255,226,140,0.6)'); gr.addColorStop(0.55, 'rgba(255,200,90,0.3)'); gr.addColorStop(1, 'rgba(255,190,80,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    x.strokeStyle = 'rgba(255,240,190,0.95)'; x.lineWidth = 5; x.strokeRect(6, 6, 116, 116);
    return new THREE.CanvasTexture(c);
}
const beaconMat = new THREE.MeshBasicMaterial({ map: glowTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
const beamMat = new THREE.MeshBasicMaterial({ color: '#ffd77a', transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
const beacons = [];
for (let n = 0; n < 3; n++) {
    const g = new THREE.Group();
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), beaconMat); pad.rotation.x = -Math.PI / 2; pad.renderOrder = 4;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 1.1, 9, 16, 1, true), beamMat); beam.position.y = 4.5;
    g.add(pad, beam); g.userData.pad = pad; g.userData.beam = beam; g.visible = false; scene.add(g); beacons.push(g);
}
const zoneMat = new THREE.MeshBasicMaterial({ color: '#ffd36a', transparent: true, opacity: 0.2, depthWrite: false });
const zoneGeo = new THREE.PlaneGeometry(W.CELL * 0.94, W.CELL * 0.94); zoneGeo.rotateX(-Math.PI / 2);
const zone = new THREE.InstancedMesh(zoneGeo, zoneMat, W.N * W.N);
zone.count = 0; zone.frustumCulled = false; zone.renderOrder = 3; scene.add(zone);
let bestSpots = [];
function spotScore(kind, x, z) {
    const sd = S.sides[0], k = sd.keep;
    const dk = Math.hypot(x - k.x, z - k.z);
    const near = (kinds, r = 60) => { let b = r; for (const o of S.buildings) if (o.side === 0 && o.alive && kinds.includes(o.kind)) b = Math.min(b, Math.hypot(o.x - x, o.z - z)); return b; };
    switch (kind) {
        case 'woodcutter': {
            let n = 0; for (const t of W.trees) if (t.alive && Math.abs(t.x - x) < 12 && Math.abs(t.z - z) < 12) n++;
            return Math.min(n, 30) * 2 - dk * 0.25 - near(['woodcutter'], 20) * -0.3;
        }
        case 'hunter': { let n = 0; for (const d of S.deer) if (!d.dead && Math.hypot(d.x - x, d.z - z) < 30) n++; return n * 6 - dk * 0.2; }
        case 'claypit': case 'mine': case 'fisher': return -dk - near([kind], 30) * -0.4;
        case 'kiln': return -near(['claypit']) * 1.2 - dk * 0.3;
        case 'mill': return -near(['farm', 'stockpile']) - dk * 0.2;
        case 'bakery': return -near(['mill', 'granary']) - dk * 0.2;
        case 'bowyer': case 'spearmaker': case 'smith': return -near(['armory', 'stockpile']) - dk * 0.3;
        case 'farm': return -Math.abs(dk - 26) - near(['farm'], 16) * -0.3;
        case 'house': return -Math.abs(dk - 16);
        case 'tower': case 'gate': return -Math.abs(dk - 24);
        case 'barracks': return -Math.abs(dk - 18) - near(['armory']) * 0.5;
        default: return -Math.abs(dk - 14);
    }
}
function suggest(kind) {
    const def = DEF[kind];
    bestSpots = [];
    zone.count = 0;
    for (const b of beacons) b.visible = false;
    if (def.line) return;
    const cand = [];
    const special = !!def.need;
    const m = new THREE.Matrix4();
    for (let j0 = 1; j0 < W.N - def.d; j0++) for (let i0 = 1; i0 < W.N - def.w; i0++) {
        if (placeProblem(0, kind, i0, j0)) continue;
        const [x, z] = centreOf(i0, j0, def.w, def.d);
        cand.push([spotScore(kind, x, z), i0, j0, x, z]);
        if (special) for (let a = 0; a < def.w; a++) for (let c = 0; c < def.d; c++) {
            if (zone.count >= W.N * W.N) continue;
            const [cx, cz] = W.cellCenter(i0 + a, j0 + c);
            m.makeTranslation(cx, W.groundHeight(cx, cz) + 0.09, cz);
            zone.setMatrixAt(zone.count++, m);
        }
    }
    zone.instanceMatrix.needsUpdate = true;
    cand.sort((a, b) => b[0] - a[0]);
    for (const c of cand) {
        if (bestSpots.every(s => Math.hypot(s[3] - c[3], s[4] - c[4]) > 10)) bestSpots.push(c);
        if (bestSpots.length === 3) break;
    }
    bestSpots.forEach((s, n) => {
        const b = beacons[n];
        b.position.set(s[3], W.groundHeight(s[3], s[4]) + 0.1, s[4]);
        b.userData.pad.scale.set(def.w * W.CELL + 1.2, def.d * W.CELL + 1.2, 1);
        b.visible = true;
    });
}
function clearSuggest() { zone.count = 0; for (const b of beacons) b.visible = false; bestSpots = []; }
let placing = null;   // { kind, i0, j0, ghost, a: [i,j] for walls, b }
const ghostMat = new THREE.MeshStandardMaterial({ color: '#7fd07f', transparent: true, opacity: 0.55, depthWrite: false });
const badMat = new THREE.MeshStandardMaterial({ color: '#e06a5a', transparent: true, opacity: 0.55, depthWrite: false });
function ghostOf(kind) {
    const g = makeBuilding(kind, S.sides[0].style);
    g.traverse(o => { if (o.isMesh) { o.material = ghostMat; o.castShadow = false; } });
    return g;
}
function startPlace(kind) {
    cancelPlace();
    const def = DEF[kind];
    placing = { kind, ghosts: [], cells: [] };
    // start where the camera looks
    const [i, j] = W.cellOf(cam.tx, cam.tz);
    placing.i0 = i - Math.floor(def.w / 2); placing.j0 = j - Math.floor(def.d / 2);
    suggest(kind);
    if (bestSpots.length) {
        // the building starts on the best spot; the view goes there if it is off to one side
        const s = bestSpots[0];
        placing.i0 = s[1]; placing.j0 = s[2];
        if (Math.hypot(s[3] - cam.tx, s[4] - cam.tz) > cam.dist * 0.45) cam.goal = [s[3], s[4]];
    }
    $('place').classList.add('on');
    $('place-name').textContent = bn(kind);
    $('place-cost').textContent = costText(def.cost) + (def.line ? L('perPiece') : '');
    $('place-info').textContent = infoOf(kind);
    $('place-hint').textContent = def.line ? L('pWallStart') : L('pDrag');
    arrow.visible = true; foot.visible = true;
    if (def.line) placing.wallStart = null;
    $('wallpad').style.display = def.line && !def.bridge ? '' : 'none';
    if (def.line && !def.bridge) wallDefault();
    if (def.bridge) $('place-hint').textContent = L('pBridgeHint');
    hidePanels();
    refreshGhost();
}
// a wall is laid out at once: it carries on from the last piece he built (or starts where he is looking),
// six pieces long, and the arrows shift it, stretch it, shorten it or turn it until it sits right
function wallDefault() {
    const lw = S.lastLine && S.lastLine[placing.kind], free = (i, j) => W.inGrid(i, j) && !placeProblem(0, placing.kind, i, j);
    let a = null, dir = null;
    if (lw) {
        const [ei, ej] = lw.end;
        // straight on first, then turning left or right
        for (const d of [lw.dir, [lw.dir[1], -lw.dir[0]], [-lw.dir[1], lw.dir[0]]]) if (free(ei + d[0], ej + d[1])) { a = [ei + d[0], ej + d[1]]; dir = d; break; }
    }
    if (!a) { const [ci, cj] = W.cellOf(cam.tx, cam.tz); a = [ci, cj]; const r = screenDir('right'); dir = r; }
    placing.wallStart = a; placing.i0 = a[0] + dir[0] * 5; placing.j0 = a[1] + dir[1] * 5; placing.pinned = true;
    $('place-hint').textContent = L(lw ? 'pWallCont' : 'pWallPad');
}
// the grid direction that looks like up/down/left/right on the screen from where the camera stands
function screenDir(which) {
    const fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw);
    let [x, z] = which === 'up' ? [fx, fz] : which === 'down' ? [-fx, -fz] : which === 'right' ? [-fz, fx] : [fz, -fx];
    return Math.abs(x) >= Math.abs(z) ? [Math.sign(x), 0] : [0, Math.sign(z)];
}
function wallNudge(cmd) {
    if (!placing || !DEF[placing.kind].line) return;
    if (!placing.wallStart) wallDefault();
    const a = placing.wallStart, b = [placing.i0, placing.j0];
    const len = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
    const dir = len ? [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])] : screenDir('right');
    if (['up', 'down', 'left', 'right'].includes(cmd)) {
        const [di, dj] = screenDir(cmd);
        a[0] += di; a[1] += dj; placing.i0 += di; placing.j0 += dj;
    } else if (cmd === 'longer' && len < 40) { placing.i0 += dir[0]; placing.j0 += dir[1]; }
    else if (cmd === 'shorter' && len > 0) { placing.i0 -= dir[0]; placing.j0 -= dir[1]; }
    else if (cmd === 'turn') { const nd = [-dir[1], dir[0]]; placing.i0 = a[0] + nd[0] * len; placing.j0 = a[1] + nd[1] * len; }
    placing.pinned = true;
    refreshGhost();
    const [mx, mz] = W.cellCenter((a[0] + placing.i0) >> 1, (a[1] + placing.j0) >> 1);
    if (Math.hypot(mx - cam.tx, mz - cam.tz) > cam.dist * 0.4) cam.goal = [mx, mz];
}
document.querySelectorAll('#wallpad [data-wn]').forEach(b => b.onclick = () => wallNudge(b.dataset.wn));
function cancelPlace() {
    if (!placing) return;
    if (placing.moving && !placing.moved) for (const [i, j] of placing.moving.cells) W.occ[W.idx(i, j)] = placing.moving.id;
    for (const g of placing.ghosts) killGhost(g);
    placing = null;
    arrow.visible = false; foot.visible = false;
    clearSuggest();
    $('place').classList.remove('on');
}
// the golden arrow and the footprint that follow the building being placed
const arrow = new THREE.Group();
{
    const gold = new THREE.MeshStandardMaterial({ color: '#f2c94c', emissive: '#7a5410', roughness: 0.4, metalness: 0.3 });
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.3, 16), gold); head.rotation.x = Math.PI; head.position.y = 0.65;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.5, 12), gold); shaft.position.y = 2.0;
    arrow.add(head, shaft); arrow.visible = false; scene.add(arrow);
}
const footMat = new THREE.MeshBasicMaterial({ color: '#7fe07f', transparent: true, opacity: 0.32, depthWrite: false });
const foot = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), footMat);
foot.rotation.x = -Math.PI / 2; foot.visible = false; foot.renderOrder = 3; scene.add(foot);
const ghostAim = new THREE.Vector3();
let ghostTop = 4;
// ghosts are throwaway: free their GPU buffers when they leave the scene, or a long wall drag
// exhausts the context (white screen). Ghost geometries are made fresh per ghost; materials are shared.
function killGhost(g) { scene.remove(g); g.traverse(o => { if (o.isMesh && o.geometry) o.geometry.dispose(); }); }
function refreshGhost() {
    if (!placing) return;
    const def = DEF[placing.kind];
    if (!def.line) {
        // one building: keep the same ghost and let it glide to the new cell
        const prob = placeProblem(0, placing.kind, placing.i0, placing.j0);
        if (!placing.ghosts.length) {
            const g = ghostOf(placing.kind);
            const [x, z] = centreOf(placing.i0, placing.j0, def.w, def.d);
            g.position.set(x, W.groundHeight(x, z) + 0.05, z);
            scene.add(g); placing.ghosts.push(g);
            const box = new THREE.Box3().setFromObject(g); ghostTop = Math.max(2.5, box.max.y - box.min.y);
        }
        const g = placing.ghosts[0];
        g.traverse(o => { if (o.isMesh) o.material = prob ? badMat : ghostMat; });
        if (placing.kind === 'gate') g.rotation.y = gateTurn(placing.i0, placing.j0, def.w, def.d);
        const [x, z] = centreOf(placing.i0, placing.j0, def.w, def.d);
        ghostAim.set(x, W.groundHeight(x, z) + 0.05, z);
        placing.spots = [[placing.i0, placing.j0]];
        foot.scale.set(def.w * W.CELL, def.d * W.CELL, 1);
        footMat.color.set(prob ? '#ff6a50' : '#7fe07f');
        const afford = placing.moving ? true : canAfford(0, def.cost, 1);
        $('place-ok').disabled = !!prob || !afford;
        $('place-why').textContent = !afford ? L('pNoRes') : (prob || '');
        return;
    }
    for (const g of placing.ghosts) killGhost(g);
    placing.ghosts = [];
    let spots = [];
    if (def.line) {
        if (!placing.wallStart) { spots = [[placing.i0, placing.j0]]; }
        else spots = lineCells(placing.wallStart, [placing.i0, placing.j0]);
    } else spots = [[placing.i0, placing.j0]];
    placing.spots = spots;
    let okAll = true, why = '';
    for (const [i, j] of spots) {
        const prob = placeProblem(0, placing.kind, i, j);
        const g = ghostOf(placing.kind);
        const [x, z] = centreOf(i, j, def.w, def.d);
        g.position.set(x, W.groundHeight(x, z) + 0.05, z);
        if (prob) { okAll = false; why = prob; g.traverse(o => { if (o.isMesh) o.material = badMat; }); }
        scene.add(g); placing.ghosts.push(g);
    }
    const last = placing.ghosts[placing.ghosts.length - 1];
    if (last) { ghostAim.copy(last.position); ghostTop = 4.5; }
    foot.scale.set(0.001, 0.001, 1);
    const n = spots.filter(([i, j]) => !placeProblem(0, placing.kind, i, j)).length;
    const afford = canAfford(0, def.cost, Math.max(1, n));
    $('place-ok').disabled = !(n > 0 && afford) || (def.line && !placing.wallStart);
    $('place-why').textContent = !afford ? L('pNoRes') : (okAll ? (def.line && placing.wallStart ? L('pPieces', n) : '') : why);
}
function lineCells(a, b) {
    const out = [];
    const [i0, j0] = a, [i1, j1] = b;
    // walls run straight: along the longer axis, then the short leg
    const di = Math.sign(i1 - i0), dj = Math.sign(j1 - j0);
    if (Math.abs(i1 - i0) >= Math.abs(j1 - j0)) { for (let i = i0; i !== i1 + di; i += di || 1) { out.push([i, j0]); if (!di) break; } for (let j = j0 + dj; dj && j !== j1 + dj; j += dj) out.push([i1, j]); }
    else { for (let j = j0; j !== j1 + dj; j += dj || 1) { out.push([i0, j]); if (!dj) break; } for (let i = i0 + di; di && i !== i1 + di; i += di) out.push([i, j1]); }
    return out.slice(0, 60);
}
// moving a building of his to another spot, free of charge
function startMove(b) {
    hidePanels();
    for (const [i, j] of b.cells) W.occ[W.idx(i, j)] = -1;   // its own ground is free while it is being moved
    startPlace(b.kind);
    placing.moving = b;
    $('place-name').textContent = L('moveT', bn(b.kind));
    $('place-cost').textContent = L('free');
    $('place-hint').textContent = L('moveHint');
    refreshGhost();
}
function relocate(b, i0, j0) {
    const def = b.def;
    const [x, z] = centreOf(i0, j0, def.w, def.d);
    const cells = footprintCells(i0, j0, def.w, def.d);
    let sum = 0;
    for (const [i, j] of cells) { const [cx, cz] = W.cellCenter(i, j); sum += W.groundHeight(cx, cz); }
    const y = b.kind === 'mine' ? W.groundHeight(x, z) : Math.max(W.WATER_Y + 0.15, sum / cells.length);
    if (b.kind !== 'mine') { W.levelGround(x - def.w, z - def.d, x + def.w, z + def.d, y); W.refreshTerrain(terrain, x - def.w, z - def.d, x + def.w, z + def.d); }
    dust(b.x, b.y + 1, b.z, 8, 2);
    Object.assign(b, { i0, j0, x, z, y, cells });
    b.mesh.position.set(x, y, z);
    for (const [i, j] of cells) W.occ[W.idx(i, j)] = b.id;
    b.fishSpot = null;
    if (b.kind === 'campfire') for (const p of S.people) if (p.side === 0 && p.role === 'peasant' && !p.dead) walkTo(p, x + (Math.random() - 0.5) * 6, z + (Math.random() - 0.5) * 6);
    if (b.worker) { const p = b.worker; p.queue.length = 0; p.act = null; p.carry = null; }
    for (const p of S.people) if (Math.abs(p.x - x) < def.w + 2 && Math.abs(p.z - z) < def.d + 2) p.y = W.groundHeight(p.x, p.z);
    dust(x, y + 1, z, 8, 2);
}
function commitPlace() {
    if (!placing) return;
    const def = DEF[placing.kind];
    if (placing.moving) {
        const b = placing.moving, [i0, j0] = placing.spots[0];
        if (placeProblem(0, b.kind, i0, j0)) return;
        relocate(b, i0, j0);
        placing.moved = true;
        cancelPlace();
        toast(L('moved', bn(b.kind)));
        return;
    }
    let built = 0;
    for (const [i, j] of placing.spots) {
        if (placeProblem(0, placing.kind, i, j)) continue;
        if (!canAfford(0, def.cost)) { toast(L('pRanOut'), true); break; }
        pay(0, def.cost);
        addBuilding(0, placing.kind, i, j); PR.event('built');
        built++;
    }
    if (built) dust(...centreOf(placing.spots[0][0], placing.spots[0][1], def.w, def.d).flatMap((v, i) => i === 0 ? [v, 0.5] : [v]), 6, 2);
    const kind = placing.kind;
    if (def.line && built && placing.spots.length) {
        const sp = placing.spots, e = sp[sp.length - 1], p2 = sp[sp.length - 2] || placing.wallStart || e;
        const d = [Math.sign(e[0] - p2[0]), Math.sign(e[1] - p2[1])];
        (S.lastLine = S.lastLine || {})[kind] = { end: e.slice(), dir: d[0] || d[1] ? d : [1, 0] };
    }
    cancelPlace();
    if (def.line) startPlace(kind);   // keep drawing walls until he says stop
    refreshBar();
    fillMenu();   // the count on its button goes up at once (1, 2, 3…), not only after another tab is opened
}
function aimAt(p) {
    if (!placing) return;
    const def = DEF[placing.kind];
    const [i, j] = W.cellOf(p.x, p.z);
    const i0 = def.line ? i : i - Math.floor(def.w / 2) + (def.w % 2 ? 0 : (p.x - W.cellCenter(i, j)[0] > 0 ? 1 : 0));
    const j0 = def.line ? j : j - Math.floor(def.d / 2) + (def.d % 2 ? 0 : (p.z - W.cellCenter(i, j)[1] > 0 ? 1 : 0));
    if (i0 === placing.i0 && j0 === placing.j0) return;
    placing.i0 = i0; placing.j0 = j0;
    if (!def.line || placing.wallStart) refreshGhost();
}
let orderClick = false;
function tap(cx, cy, mouse = false) {
    const p = groundAt(cx, cy);
    if (!p) return;
    // in the battle view a tap on any fighter follows him
    if (cine && !placing && !ferryPick) {
        const f = S.people.find(o => !o.dead && (o.role === 'soldier' || o.role === 'lord') && Math.hypot(o.x - p.x, o.z - p.z) < 2.6);
        if (f) { cineFollow = f; toast(L('cineFollow', f.side === 0 ? tn(f.troop) : L('cineFoe'))); return; }
    }
    if (placing) {
        const def = DEF[placing.kind];
        const [i, j] = W.cellOf(p.x, p.z);
        const build = () => { if (!$('place-ok').disabled) commitPlace(); else toast($('place-why').textContent || L('pNoRes'), true); };
        if (def.line) {
            if (!placing.wallStart) { placing.wallStart = [i, j]; placing.i0 = i; placing.j0 = j; placing.pinned = false; $('place-hint').textContent = L('pWallEnd'); refreshGhost(); return; }
            // a tap on the far side of the castle (the wall would cut through the keep or other buildings to get
            // there) moves the whole wall to that spot instead, same length and direction
            {
                const thru = lineCells(placing.wallStart, [i, j]).some(([ci, cj]) => { const id = W.occ[W.idx(ci, cj)]; const ob = id >= 0 ? byId.get(id) : null; return ob && ob.alive && ob.kind !== 'wall' && ob.kind !== 'tower' && ob.kind !== 'gate'; });
                if (thru) {
                    const a0 = placing.wallStart, len = Math.max(Math.abs(placing.i0 - a0[0]), Math.abs(placing.j0 - a0[1]));
                    const dir = len ? [Math.sign(placing.i0 - a0[0]), Math.sign(placing.j0 - a0[1])] : screenDir('right');
                    placing.wallStart = [i, j]; placing.i0 = i + dir[0] * len; placing.j0 = j + dir[1] * len; placing.pinned = true;
                    refreshGhost(); return;
                }
            }
            // the end of the wall: a mouse builds at once, a finger taps the same end again to build
            const same = placing.pinned && i === placing.i0 && j === placing.j0;
            placing.i0 = i; placing.j0 = j; refreshGhost();
            if (mouse || same) { build(); return; }
            placing.pinned = true; $('place-hint').textContent = L('pWallOk');
            return;
        }
        // one click fixes the building in place; a second click on it builds it
        const onIt = placing.pinned && i >= placing.i0 && i < placing.i0 + def.w && j >= placing.j0 && j < placing.j0 + def.d;
        if (onIt) { build(); return; }
        placing.i0 = i - Math.floor(def.w / 2) + (def.w % 2 ? 0 : (p.x - W.cellCenter(i, j)[0] > 0 ? 1 : 0));
        placing.j0 = j - Math.floor(def.d / 2) + (def.d % 2 ? 0 : (p.z - W.cellCenter(i, j)[1] > 0 ? 1 : 0));
        placing.pinned = true;
        $('place-hint').textContent = L('pPinned');
        refreshGhost();
        return;
    }
    if (ferryPick) { ferryPick = false; startFerry(chosenMen(), p.x, p.z); return; }
    if (shipSteer && shipSteer.ship && shipSteer.ship.state === 'dock') { const y = shipSteer; shipSteer = null; steerShip(y, p.x, p.z); return; }
    // a tap on a ship opens its yard's panel
    { const sy = S.buildings.find(o => o.side === 0 && o.alive && o.ship && Math.hypot(o.ship.x - p.x, o.ship.z - p.z) < 8); if (sy && !armySel) { showInfo(sy); return; } }
    // a soldier of ours under the finger: select the army
    const near = S.people.find(o => o.side === 0 && !o.dead && (o.role === 'soldier') && Math.hypot(o.x - p.x, o.z - p.z) < 1.8);
    if (near) { selectArmy(true); return; }
    const [i, j] = W.cellOf(p.x, p.z);
    const bid = W.occ[W.idx(i, j)];
    const b = bid >= 0 ? byId.get(bid) : null;
    orderClick = false;
    if (armySel) {
        const men = chosenMen();
        if (b && !sameTeam(b.side, 0)) { order(0, 'attack', b.x, b.z, b, men); toast(L('aGoing')); marker(b.x, b.z, '#e05a40'); }
        else {
            const foe = S.people.find(o => !sameTeam(o.side, 0) && !o.dead && Math.hypot(o.x - p.x, o.z - p.z) < 2.5);
            if (foe) { order(0, 'attack', foe.x, foe.z, nextTargetB({ x: foe.x, z: foe.z, side: 0 }), men); marker(foe.x, foe.z, '#e05a40'); }
            else { order(0, 'move', p.x, p.z, null, men); marker(p.x, p.z, '#f2d27a'); }
        }
        return;
    }
    if (b) { showInfo(b); return; }
    const tr = treeNear(p.x, p.z);
    if (tr) { showTree(tr); return; }
    hidePanels();
}
function treeNear(x, z) {
    let best = null, bd = 2.2;
    for (const t of W.trees) { if (!t.alive) continue; const d = Math.hypot(t.x - x, t.z - z); if (d < bd) { bd = d; best = t; } }
    return best;
}
// a tree he taps: cut this one, or clear the patch round it (to make room for a wall, say)
function showTree(t) {
    openInfo = null;
    const el = $('info'); el.classList.add('on');
    const around = W.trees.filter(o => o.alive && Math.hypot(o.x - t.x, o.z - t.z) < 7).length;
    el.innerHTML = `<h4>🌳 ${L('treeTitle')}</h4><p>${L(t.mark ? 'treeMarked' : 'treeInfo')}</p>
        <div class="chop"><button data-chop="1">🪓 ${L('treeCut')}</button><button data-chop="7">🪓 ${L('treeCutArea', around)}</button></div>
        <div class="row"><button id="info-x">✖</button></div>`;
    el.querySelectorAll('[data-chop]').forEach(btn => btn.onclick = () => {
        const r = +btn.dataset.chop; let n = 0;
        for (const o of W.trees) if (o.alive && !o.mark && Math.hypot(o.x - t.x, o.z - t.z) < (r === 1 ? 0.01 : r)) { o.mark = true; n++; }
        if (!t.mark) { t.mark = true; n++; }
        toast(L('treeSent', n)); marker(t.x, t.z, '#c98a3a'); hidePanels();
    });
    $('info-x').onclick = hidePanels;
}
// marked trees are cut by idle villagers too, so it happens even before there is a woodcutter
let chopT = 0;
function chopTick(dt) {
    chopT -= dt; if (chopT > 0) return; chopT = 1.5;
    const sd = S.sides[0]; if (!sd) return;
    const marked = W.trees.filter(t => t.mark && t.alive && !t.claimed);
    if (!marked.length) return;
    const idle = S.people.filter(p => p.side === 0 && p.role === 'peasant' && !p.dead && !p.reserved && !p.leaving && !p.queue.length);
    for (const p of idle.slice(0, Math.min(3, marked.length))) {
        const t = marked.sort((a, c) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(c.x - p.x, c.z - p.z)).shift();
        if (!t) break;
        t.claimed = p; p.reserved = true; p.queue.length = 0; p.act = null;
        const a = Math.atan2(p.x - t.x, p.z - t.z);
        setFig(p, 'woodcutter');
        p.queue.push(A.walk(t.x + Math.sin(a) * 1.1, t.z + Math.cos(a) * 1.1), A.work(5, 'work', t.x, t.z),
            A.call(() => { if (t.alive) { t.alive = false; forest.userData.fell(t); W.flags[t.k] &= ~W.F_TREE; thud(t.x, t.z); sd.res.wood += 3; } t.claimed = null; t.mark = false; p.reserved = false; setFig(p, 'peasant'); }));
    }
}
const markerMesh = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.25, 24), new THREE.MeshBasicMaterial({ color: '#f2d27a', transparent: true, depthWrite: false }));
markerMesh.rotation.x = -Math.PI / 2; markerMesh.visible = false; scene.add(markerMesh);
let markerT = 0;
function marker(x, z, color) { markerMesh.material.color.set(color); markerMesh.position.set(x, W.groundHeight(x, z) + 0.08, z); markerMesh.visible = true; markerT = 1.2; }

// ---------------------------------------------------------------- the interface
const bar = $('bar'), tabs = $('tabs'), menu = $('menu');
let tab = 'castle', armySel = false;
// which of the army is chosen: by kind (spears, swords, horse…) and/or by a box drawn on the ground
let selTypes = new Set(), boxSel = null;
function freeMen() { return soldiersOf(0).filter(p => !p.pinned); }
function chosenMen() {
    let m = freeMen();
    if (selTypes.size) m = m.filter(p => selTypes.has(p.troop));
    if (boxSel) m = m.filter(p => boxSel.has(p.id));
    return m;
}
function fillSelBar() {
    const el = $('selbar');
    document.body.classList.toggle('selon', armySel);
    if (!armySel) { el.classList.remove('on'); return; }
    const all = boxSel ? freeMen().filter(p => boxSel.has(p.id)) : freeMen();
    const by = {}; for (const p of all) by[p.troop] = (by[p.troop] || 0) + 1;
    const icon = t => SICON[t] || (TROOPS[t].weapon ? RES[TROOPS[t].weapon].icon : '⚔️');
    const num = t => SIEGE.includes(t) || BREACH.includes(t) ? by[t] : menN(by[t]);
    const html = `<button data-st="*" class="${selTypes.size ? '' : 'on'}">${L('selAll')} <b>${menN(all.length)}</b></button>` +
        Object.keys(by).map(t => `<button data-st="${t}" title="${tn(t)}" class="${selTypes.has(t) ? 'on' : ''}">${troopPortrait(t) ? `<img class="pt" src="${troopPortrait(t)}" alt="">` : icon(t)}<span class="nm"> ${tn(t)}</span> <b>${num(t)}</b></button>`).join('') +
        `<button data-st="form" class="form" title="${L('aForm')}">${FORM_IC[formation]}<span class="nm"> ${L('form_' + formation)}</span></button>` +
        `<button data-st="x" class="x">✖</button><small>${boxSel ? L('selBoxHint') : L('selHint')}</small>`;
    if (el.dataset.sig === html) return;
    el.dataset.sig = html; el.innerHTML = html; el.classList.add('on');
    el.querySelectorAll('[data-st]').forEach(b => b.onclick = () => {
        const t = b.dataset.st;
        if (t === 'x') { selectArmy(false); return; }
        // the formation lives with the chosen men now, not in the crowded army row
        if (t === 'form') { formation = FORMS[(FORMS.indexOf(formation) + 1) % FORMS.length]; toast(L('formOk', L('form_' + formation))); fillSelBar(); return; }
        if (t === '*') selTypes.clear(); else if (selTypes.has(t)) selTypes.delete(t); else selTypes.add(t);
        fillSelBar(); fillMenu();
    });
}
let barPrev = null;
function refreshBar() {
    const sd = S.sides[0];
    if (!sd) return;
    const r = sd.res;
    const food = FOODS.reduce((s, f) => s + r[f], 0);
    const idleN = S.people.filter(p => p.side === 0 && p.role === 'peasant' && !p.dead && !p.reserved && !p.leaving).length;
    const arms = WEAPONS.reduce((s, f) => s + r[f], 0);
    // every count with its name under it, and a green flash when it goes up
    const items = [
        ['wood', '🪵', rn('wood'), r.wood], ['clay', '🟫', rn('clay'), r.clay], ['bricks', '🧱', rn('bricks'), r.bricks], ['iron', '⛓️', rn('iron'), r.iron],
        ['army', '🛡️', L('c_army'), menN(soldiersOf(0).length)], ['food', '🍞', L('c_food'), food], ['arms', '⚔️', L('c_arms'), arms], ['idle', '👷', L('idleShort'), idleN],
        ['pop', '👥', L('popShort'), `${sd.pop || 0}/${sd.cap || 0}`], ['mood', sd.popularity >= 60 ? '😊' : sd.popularity >= 45 ? '😐' : '😠', L('moodShort'), Math.round(sd.popularity)],
        ['glory', '⭐', rankOf(), S.glory]];
    barPrev = barPrev || {};
    bar.innerHTML = items.map(([k, ic, name, v]) => {
        const n = typeof v === 'number' ? Math.floor(v) : v;
        const up = typeof v === 'number' && barPrev[k] !== undefined && n > barPrev[k];
        const low = (k === 'idle' && !n) || (k === 'mood' && sd.popularity < 50) || (k === 'food' && n < 5);
        barPrev[k] = n;
        return `<span data-r="${k}" class="${up ? 'up' : ''} ${low ? 'low' : ''}"><i>${ic}</i><b>${n}</b><small>${esc(name)}</small></span>`;
    }).join('');
    if ($('stock').classList.contains('on')) fillStock();
    if (openInfo) showInfo(openInfo, true);
    if ((tab === 'army' || tab === 'siege') && menu.dataset.tab === tab) fillMenu();
    fillSelBar();
}
function fillStock() {
    const r = S.sides[0].res;
    const sd0 = S.sides[0], idle = S.people.filter(p => p.side === 0 && p.role === 'peasant' && !p.dead && !p.reserved).length;
    $('stock-list').innerHTML = `<p class="wide">${L('idleLine', idle, sd0.pop || 0, sd0.cap || 0)}</p>` + Object.entries(RES).filter(([k]) => k !== 'gold').map(([k, v]) => `<div><span>${v.icon} ${rn(k)}</span><b>${Math.floor(r[k])}</b></div>`).join('');
}
bar.addEventListener('click', () => { $('stock').classList.toggle('on'); fillStock(); });
$('stock').addEventListener('click', () => $('stock').classList.remove('on'));
function fillTabs() {
    const min = $('dock').classList.contains('min');
    tabs.innerHTML = [...CATS.flatMap(c => c.id === 'army' ? [c, { id: 'siege' }] : [c]), { id: 'up' }].map(c => `<button data-c="${c.id}" class="${c.id === tab && !min ? 'on' : ''}">${L('c_' + c.id)}</button>`).join('') + `<button class="fold" data-fold>${min ? '▲' : '▼'}</button>`;
    tabs.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { tab = b.dataset.c; $('dock').classList.remove('min'); fillTabs(); fillMenu(); });
    tabs.querySelector('[data-fold]').onclick = () => { $('dock').classList.toggle('min'); fillTabs(); };
}
// the row of buttons scrolls sideways with the mouse wheel and by dragging it
{
    menu.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) { menu.scrollBy({ left: e.deltaY * (document.documentElement.dir === 'rtl' ? -1 : 1) }); e.preventDefault(); } }, { passive: false });
    let down = null, dragged = false;
    menu.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { down = { x: e.clientX, s: menu.scrollLeft }; dragged = false; } });
    addEventListener('pointermove', e => { if (!down) return; const dx = e.clientX - down.x; if (Math.abs(dx) > 6) dragged = true; if (dragged) menu.scrollLeft = down.s - dx; });
    addEventListener('pointerup', () => { down = null; setTimeout(() => { dragged = false; }, 0); });
    menu.addEventListener('click', e => { if (dragged) { e.stopPropagation(); e.preventDefault(); } }, true);
}
function peekMenu() {
    const items = [...menu.children].filter(e => e.classList && e.classList.contains('item') && e.style.display !== 'none');
    for (const e of items) e.style.width = '';
    if (items.length < 2 || tab === 'army' || tab === 'siege') return;   // orders and troops have their own widths
    const cw = menu.clientWidth, cs = getComputedStyle(menu), gap = parseFloat(cs.columnGap) || 4, pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const w0 = items[0].getBoundingClientRect().width, inner = cw - pad;
    if (menu.scrollWidth <= cw + 2) return;
    // whole buttons that fit, then shrink them a little so the next one sticks out by about a third
    let fit = Math.floor((inner + gap) / (w0 + gap));
    let w = (inner - gap * fit) / (fit + 0.38);
    if (w < w0 * 0.82) { fit -= 1; w = (inner - gap * fit) / (fit + 0.38); }
    if (fit < 1) return;
    for (const e of items) e.style.width = w.toFixed(1) + 'px';
}
addEventListener('resize', () => setTimeout(peekMenu, 50));
function fillMenu() {
    if (tab !== 'army' && tab !== 'siege') menu.dataset.sig = '';
    menu.dataset.tab = tab;
    if (tab === 'up') {
        menu.innerHTML = UPS.map(([k, ic, ex, req]) => {
            const lv = S.lv[k] || 1, c = upCost(lv), max = lv >= MAXLV;
            if (req && (S.lv[req] || 1) < 2) return `<button class="item up poor locked" data-up="${k}"><i>${ic}</i><span>${L('u_' + k)}</span><small>🔒 ${L('upReq', L('u_' + req))}</small><small class="ex">${L(ex)}</small></button>`;
            const can = !max && S.glory >= c.glory && canAfford(0, c.res);
            return `<button class="item up ${can ? '' : 'poor'} ${req ? 'adv' : ''}" data-up="${k}"><i>${ic}</i><span>${L('u_' + k)}</span><small>${max ? L('lvlMax') : L('lvl', lv, MAXLV)}</small><small>${max ? '' : `⭐${c.glory} · ${costText(c.res)}`}</small><small class="ex">${L(ex)}</small></button>`;
        }).join('');
        peekMenu();
        menu.querySelectorAll('[data-up]').forEach(b => b.onclick = () => upgrade(b.dataset.up));
        return;
    }
    if (tab === 'army' || tab === 'siege') {
        const sd = S.sides[0], heavyTab = tab === 'siege', isHeavy = t => SIEGE.includes(t) || BREACH.includes(t);
        const men = soldiersOf(0);
        const count = (t) => men.filter(p => p.troop === t).length;
        // the orders come first: the leader's power, pick the army, to the walls, home, attack
        const cmds = `${(() => { const id = leaderOf(0), a = ABIL[id], left = Math.ceil(abilityLeft(0)); return a ? `<button class="item cmd ${left ? 'poor' : 'gold'}" data-cmd="ability"><i>${a.ic}</i><span>${L('ab_' + id)}</span><small>${left ? '⏳ ' + left : L('abReady')}</small></button>` : ''; })()}
            <button class="item cmd tr ${armySel ? 'on' : ''}" data-cmd="sel"><i>🎯</i><span>${armySel ? L('aSelected') : L('aSelect')}</span><small>${armySel ? menN(chosenMen().length) : L('aCount', menN(men.length))}</small></button>
            ${S.qb ? `<button class="item cmd danger" data-cmd="charge"><i>⚔️</i><span>${L('qbCharge')}</span><small>${L('qbChargeSub')}</small></button>
            <button class="item cmd ${S.qb.hold ? 'on' : ''}" data-cmd="hold"><i>🛡️</i><span>${L('qbHold')}</span><small>${L('qbHoldSub')}</small></button>
            <button class="item cmd ${qbMany > 1 ? 'on' : ''}" data-cmd="many"><i>✖️</i><span>${L('qbMany')}</span><small>×${qbMany}</small></button>
            ${S.qb.reinf ? '' : `<button class="item cmd gold" data-cmd="reinf"><i>📺</i><span>${L('qbReinf')}</span><small>${L('qbReinfSub')}</small></button>`}` : `<button class="item cmd danger" data-cmd="attack"><i>⚔️</i><span>${L('aAttack')}</span><small>${L('aAttackSub', sideName(S.sides[1]))}</small></button>
            <button class="item cmd" data-cmd="home"><i>🏰</i><span>${L('aHome')}</span><small>${L('aHomeSub')}</small></button>
            <button class="item cmd" data-cmd="walls"><i>🧱</i><span>${L('aWalls')}</span><small>${L('aWallsSub')}</small></button>
            ${(() => { const pinned = soldiersOf(0).filter(p => p.pinned).length, up = soldiersOf(0).filter(p => (p.onWall || p.climb) && !p.pinned).length;
                return (up ? `<button class="item cmd" data-cmd="pin"><i>📌</i><span>${L('aPin')}</span><small>${L('aPinSub', menN(up))}</small></button>` : '') +
                    (pinned ? `<button class="item cmd on" data-cmd="unpin"><i>🔓</i><span>${L('aUnpin')}</span><small>${L('aUnpinSub', menN(pinned))}</small></button>` : ''); })()}
            ${S.buildings.some(b => b.side === 0 && b.alive && b.ship && b.rise >= 1) ? `<button class="item cmd" data-cmd="ferry"><i>⛵</i><span>${L('aFerry')}</span><small>${L('aFerrySub')}</small></button>` : ''}
            ${S.raid && !S.raid.reinf ? `<button class="item cmd gold" data-cmd="rreinf"><i>📺</i><span>${L('qbReinf')}</span><small>${L('qbReinfSub')}</small></button>` : ''}`}`;
        const sep = '<span class="msep"></span>';
        const qbBtns = S.qb ? Object.keys(QB_COST).filter(t => isHeavy(t) === heavyTab).map(t => {
            const c = QB_COST[t] * qbMany, can = S.qb.sup[0] >= QB_COST[t], n = Math.floor(S.qb.sup[0] / QB_COST[t]);
            return `<button class="item tr ${can ? '' : 'poor'}" data-raise="${t}">${troopPic(t)}<span>${tn(t)}</span><small>📦 ${c}</small><em class="can ${n ? '' : 'zero'}">${n}</em></button>`;
        }).join('') : '';
        // every troop says plainly what it needs and what is missing, and where that comes from
        const idleN = S.people.filter(p => p.side === 0 && p.role === 'peasant' && !p.dead && !p.reserved).length;
        const hasBar = storesOf(0, 'barracks').length > 0;
        const why = (need) => {
            if (!hasBar) return `<small class="miss">${L('needBarracks')}</small>`;
            const miss = Object.entries(need).filter(([k, v]) => (sd.res[k] || 0) < v);
            if (miss.length) { const [k] = miss[0]; const from = OUT_OF[k]; return `<small class="miss">${L('missing', RES[k] ? RES[k].icon + ' ' + rn(k) : rn(k))}${from ? ' ← ' + bn(from) : ''}</small>`; }
            if (!idleN) return `<small class="miss">${L('noIdle')}</small>`;
            return '';
        };
        const canN = need => !hasBar ? 0 : Math.max(0, Math.min(idleN, ...Object.entries(need).map(([k, v]) => Math.floor((sd.res[k] || 0) / v))));
        const troops = S.qb ? [] : ['spear', 'archer', 'sword', ...NEWT, ...SIEGE, ...BREACH].filter(t => isHeavy(t) === heavyTab).map(t => {
            const tr = TROOPS[t], need = tr.cost || { [tr.weapon]: 1 };
            const ok = hasBar && idleN > 0 && canAfford(0, need);
            const ic = tr.cost ? SICON[t] : RES[tr.weapon].icon;
            const n = canN(need);
            return `<button class="item tr ${ok ? '' : 'poor'}" data-train="${t}">${troopPic(t)}<span>${tn(t)}</span><small>${costText(need)}</small>${why(need)}<em class="can ${n ? '' : 'zero'}">${n}</em></button>`;
        }).join('');
        const html = cmds + sep + qbBtns + troops;
        // the same buttons are left alone, so a finger on one is not lost when the bar refreshes
        if (menu.dataset.sig === html) return;
        menu.dataset.sig = html;
        menu.innerHTML = html;
        peekMenu();
        menu.querySelectorAll('[data-raise]').forEach(b => b.onclick = () => {
            let n = 0; for (let i = 0; i < qbMany; i++) if (qbRaise(0, b.dataset.raise)) n++;
            if (!n) toast(L('qbNoSup'), true); else SND.knock && 0;
            menu.dataset.sig = ''; fillMenu();
        });
        menu.querySelectorAll('[data-train]').forEach(b => b.onclick = () => { const why = train(0, b.dataset.train); if (why) { toast(why, true); if (!coachOn) setTimeout(() => guideFor(b.dataset.train), 900); } else if (coachOn) { tut.trained = (tut.trained || 0) + 1; tut.tr[b.dataset.train] = (tut.tr[b.dataset.train] || 0) + 1; setTimeout(tickGoal, 30); } refreshBar(); fillMenu(); });
        menu.querySelectorAll('[data-cmd]').forEach(b => b.onclick = () => {
            const c = b.dataset.cmd, sd0 = S.sides[0];
            if (c === 'sel') selectArmy(!armySel);
            if (c === 'ability') { if (!useAbility(0)) toast(L('abWait', Math.ceil(abilityLeft(0))), true); }
            if (c === 'charge') { S.qb.hold = false; const m = armySel ? chosenMen() : soldiersOf(0); m.forEach(qbSend); toast(L('aSent', menN(m.length))); }
            if (c === 'many') qbMany = qbMany === 1 ? 5 : 1;
            // a rewarded ad, once per battle: eight more men at the rally point
            // the same offer in an online raid: eight more men, once per raid
            if (c === 'rreinf' && S.raid && !S.raid.reinf) showAd('raid', () => { S.raid.reinf = true; const r = S.sides[0].rally; const k = S.sides[1].keep; ['spear', 'spear', 'sword', 'sword', 'archer', 'archer', 'cav', 'cav'].forEach((t, n) => { const p = addSoldier(0, t, r[0] + (n % 4) * 1.5 - 2, r[1] + Math.floor(n / 4) * 1.5); if (k) { p.order = 'attack'; p.goalB = p.targetB = k; walkTo(p, k.x, k.z); } }); toast(L('adOk')); fillMenu(); });
            if (c === 'reinf' && !S.qb.reinf) showAd('qb', () => { S.qb.reinf = true; const r = S.sides[0].rally || [S.sides[0].keep.x, S.sides[0].keep.z]; ['spear', 'spear', 'sword', 'sword', 'archer', 'archer', 'cav', 'cav'].forEach((t, n) => { const p = addSoldier(0, t, r[0] + (n % 4) * 1.5 - 2, r[1] + Math.floor(n / 4) * 1.5); if (!S.qb.hold) qbSend(p); }); toast(L('adOk')); fillMenu(); });
            if (c === 'hold') { S.qb.hold = !S.qb.hold; if (S.qb.hold) { const [rx, rz] = S.sides[0].rally; (armySel ? chosenMen() : soldiersOf(0)).forEach((p, i) => { p.order = 'move'; p.goalB = p.targetB = null; walkTo(p, rx + 14 + (i % 4) * 1.5, rz - 10 + (i * 1.3) % 20); }); } else soldiersOf(0).forEach(qbSend); }
            if (c === 'ferry') { if (!armySel) selectArmy(true); ferryPick = true; toast(L('ferryPick')); }
            if (c === 'pin') { let n = 0; for (const p of soldiersOf(0)) if ((p.onWall || p.climb) && !p.pinned) { p.pinned = true; n++; } toast(L('pinOk', menN(n))); if (coachOn && n) { tut.pinned = true; setTimeout(tickGoal, 50); } }
            if (c === 'unpin') { let n = 0; for (const p of soldiersOf(0)) if (p.pinned) { p.pinned = false; n++; } toast(L('unpinOk', menN(n))); if (coachOn && n) { tut.unpinned = true; setTimeout(tickGoal, 50); } }
            if (c === 'form') { formation = FORMS[(FORMS.indexOf(formation) + 1) % FORMS.length]; toast(L('formOk', L('form_' + formation))); }
            if (c === 'walls') { const n = manWalls(armySel ? chosenMen() : null); selectArmy(false); toast(n ? L('aWallsOk', menN(n)) : L('aWallsNone'), !n); if (coachOn) { if (tut.def) tut.walled = true; else tut.climbed = true; setTimeout(tickGoal, 50); } }
            if (c === 'home') { const hm = armySel ? chosenMen() : null; order(0, 'move', sd0.rally[0], sd0.rally[1], null, hm); for (const p of hm || freeMen()) p.held = false; selectArmy(false); toast(L('aGoingHome')); }
            if (c === 'attack') { const n = order(0, 'attack', S.sides[1].keep.x, S.sides[1].keep.z, S.sides[1].keep, armySel ? chosenMen() : null); selectArmy(false); toast(n ? L('aSent', menN(n)) : L('aNone'), !n); if (n && coachOn) { tut.sent = true; setTimeout(tickGoal, 50); } if (n) setTimeout(cineOn, 600); }
            fillMenu();
        });
        return;
    }
    menu.innerHTML = Object.entries(DEF).filter(([, d]) => d.cat === tab).map(([k, d]) =>
        `<button class="item ${canAfford(0, d.cost) ? '' : 'poor'}" data-k="${k}"><i>${ICON[k] || '🏠'}</i><span>${bn(k)}</span><small>${costText(d.cost)}</small>${count(k) && !d.line ? `<em>${count(k)}</em>` : ''}</button>`).join('');
    peekMenu();
    menu.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
        const k = b.dataset.k;
        if (ONE_IS_ENOUGH.includes(k) && count(k) >= 1) toast(L('dupWarn', bn(k), count(k)), true);
        startPlace(k);
    });
}
// the build and upgrade cards light up (or grey out) by themselves when wood, bricks… come back or run out,
// without leaving the tab: only the 'poor' look changes, so a finger on a card is never lost
setInterval(() => {
    try {
        if (!menu || !S || !S.sides || !S.sides[0] || tab === 'army' || tab === 'siege') return;
        menu.querySelectorAll('[data-k]').forEach(b => { const d = DEF[b.dataset.k]; if (d) b.classList.toggle('poor', !canAfford(0, d.cost)); });
        menu.querySelectorAll('[data-up]:not(.locked)').forEach(b => {
            const lv = S.lv[b.dataset.up] || 1, c = upCost(lv);
            b.classList.toggle('poor', !(lv < MAXLV && S.glory >= c.glory && canAfford(0, c.res)));
        });
    } catch (e) { /* still loading */ }
}, 600);
// ---------------------------------------------------------------- missions and medals
PR.listen(m => { floatBig(m.ic + ' ' + L(m.id)); toast(L('medalNew', L(m.id))); }, m => toast('✅ ' + L('dDone', L('d_' + m.id, m.goal))));
function openMedals() {
    const draw = () => {
        const ds = PR.daily(), md = PR.medals();
        $('md-daily').innerHTML = ds.map((m, i) => `<div class="mrow ${m.claimed ? 'done' : ''}"><span>${L('d_' + m.id, m.goal)}</span><div class="mbar"><i style="width:${Math.round(m.have / m.goal * 100)}%"></i></div>
            ${m.claimed ? '<b>✔</b>' : m.have >= m.goal ? `<button data-claim="${i}">⭐ 3</button><button data-claim2="${i}" class="gold">📺 ⭐ 6</button>` : `<small>${m.have}/${m.goal}</small>`}</div>`).join('') + (PR.bank() ? `<p class="note">${L('bankWait', PR.bank())}</p>` : '');
        const st = PR.streak();
        $('md-daily').insertAdjacentHTML('afterbegin', `<div class="streak">${L('streakT', st.streak)}<div class="sdays">${st.gifts.map((gf, k) => `<span class="${k < st.day ? 'got' : ''}">${L('streakD', k + 1)}<b>⭐${gf}</b></span>`).join('')}</div></div>`);
        $('md-medals').innerHTML = PR.MEDALS.map(m => `<div class="medal ${md[m.id] ? 'on' : ''}"><i>${m.ic}</i><b>${L(m.id)}</b><small>${L(m.id + 'i')}</small></div>`).join('');
        $('md-daily').querySelectorAll('[data-claim]').forEach(b => b.onclick = () => { const gl = PR.claim(+b.dataset.claim); if (gl) toast(L('bankAdd', gl)); draw(); medalDot(); });
        // double it for a short ad
        $('md-daily').querySelectorAll('[data-claim2]').forEach(b => b.onclick = () => showAd('daily', () => { const gl = PR.claim(+b.dataset.claim2, 2); if (gl) toast(L('bankAdd', gl)); draw(); medalDot(); }));
    };
    draw();
    $('medals').classList.add('on');
}
$('md-close').onclick = () => $('medals').classList.remove('on');
// a red dot on the medal buttons while a finished mission waits
function medalDot() { const on = PR.ready(); for (const id of ['medalbtn', 'start-medals', 'mm-medals']) { const b = $(id); if (b) b.classList.toggle('dot', on); } }
setInterval(medalDot, 3000); setTimeout(medalDot, 1500);
// the daily check-in, once a day when the game opens
setTimeout(() => { const ci = PR.checkIn(); if (ci) { floatBig('📅'); toast(L('streakGot', ci.day, ci.gift)); medalDot(); } }, 3500);
$('start-medals').onclick = openMedals;
$('medalbtn').onclick = openMedals;
const ONE_IS_ENOUGH = ['stockpile', 'granary', 'armory', 'barracks', 'khan'];
// which building makes each good, to tell the player where a missing one comes from
const OUT_OF = Object.fromEntries(Object.entries(DEF).filter(([, d]) => d.out).reverse().map(([k, d]) => [d.out, k]));
const SICON = { ram: '🐏', ladder: '🪜', siegetower: '🗼', mangonel: '🪨', springald: '🏹', ballista: '🎯', cav: '🐎', slinger: '🪨', naft: '🔥', assassin: '🗡️' };
const ICON = { bridge: '🌉', shipyard: '⚓', mangtower: '🏯', khan: '🐪', dock: '⛵', sheepfold: '🐑', stable: '🐎', potter: '🏺', garden: '🍅', worship: '🕌', mangonel: '🪨', ballista: '🎯', moat: '〰️', stockpile: '📦', granary: '🏺', armory: '🛡️', house: '🏠', wall: '🧱', tower: '🗼', gate: '🚪', woodcutter: '🪓', claypit: '🟫', kiln: '🔥', mine: '⛏️',
    farm: '🌾', mill: '🌬️', bakery: '🍞', hunter: '🦌', fisher: '🎣', bowyer: '🏹', spearmaker: '🔱', smith: '⚒️', barracks: '⚔️' };
function selectArmy(on, quiet = false) {
    armySel = on;
    if (!on) { selTypes.clear(); boxSel = null; }
    for (const p of soldiersOf(0)) p.fig.scale = on ? 1.08 : 1;
    if (on) { tab = 'army'; fillTabs(); fillMenu(); if (!quiet) toast(L(lastMouse ? 'aSelHintPC' : 'aSelHint')); }
    else if (tab === 'army' || tab === 'siege') fillMenu();
    $('selbar').dataset.sig = ''; fillSelBar();
}
let openInfo = null;
function showInfo(b, quiet = false) {
    openInfo = b;
    const el = $('info');
    el.classList.add('on');
    const sd = S.sides[b.side];
    let body = '';
    if (b.side !== 0) body = `<p>${L('iEnemy')}</p>`;
    else if (b.kind === 'keep') {
        body = `<p>${L('iPop', sd.pop, sd.cap, Math.round(sd.popularity))}</p>
            <p class="dim">${L('i_keep')}</p>`;
    } else if (b.kind === 'barracks') {
        body = `<p>${L('iBarracks')}</p><div class="row">${['spear', 'archer', 'sword'].map(t => `<button data-train="${t}">${tn(t)} (${Math.floor(sd.res[TROOPS[t].weapon])})</button>`).join('')}</div>`;
    } else {
        const st = b.rise < 1 ? L('iBuilding') : b.def.job ? (b.worker ? (b.note || L('iWorking')) : (b.note || L('iWaitWorker'))) : infoOf(b.kind);
        body = `<p>${st}</p>${infoOf(b.kind) && b.def.job ? `<p class="dim">${infoOf(b.kind)}</p>` : ''}`;
        if (b.kind === 'stockpile' || b.kind === 'granary' || b.kind === 'armory') {
            const list = Object.entries(STORE_OF).filter(([, s]) => s === b.kind).map(([r]) => `${RES[r].icon} ${Math.floor(sd.res[r])}`).join(' · ');
            body += `<p>${list}</p>`;
        }
    }
    if (b.kind === 'keep' && b.side === 0) body += `<div class="row"><button data-feast>🎉 ${L('feast')}</button></div><p class="dim">${sd.feastT > 0 ? L('feastOn', Math.ceil(sd.feastT)) : L('feastHint')}</p><p class="dim">${moodWhy(sd)}</p>`;
    if (b.kind === 'granary' && b.side === 0) body += marketHtml();
    if (b.kind === 'gate' && b.side === 0 && b.rise >= 1) {
        const md = b.gateMode || 'auto';
        body += `<div class="row">${['auto', 'open', 'shut'].map(m => `<button data-gmode="${m}" class="${md === m ? 'on' : ''}">${L('gate_' + m)}</button>`).join('')}</div>`;
        body += b.engine ? `<p>${L('gateHas', bn(b.engine))}</p><div class="row"><button data-geng="">✖ ${L('gateDrop')}</button></div>`
            : `<p class="dim">${L('gateTopHint')}</p><div class="row">${GATE_ENGINES.map(k => `<button data-geng="${k}" class="${canAfford(0, DEF[k].cost) ? '' : 'poor'}">${bn(k)} · ${costText(DEF[k].cost)}</button>`).join('')}</div>`;
    }
    if (b.kind === 'shipyard' && b.side === 0 && b.ship && b.rise >= 1) {
        const sh = b.ship, st = sh.state, ab = (sh.aboard || []).filter(p => !p.dead);
        const atHome = Math.hypot(sh.x - sh.home[0], sh.z - sh.home[1]) < 15;
        const by = {}; for (const p of ab) by[p.troop] = (by[p.troop] || 0) + 1;
        body += `<p>${st === 'load' ? L('shipBoarding', menN(ab.length)) : st === 'sail' ? L('shipAway') : ab.length ? L('shipReadyN', menN(ab.length)) : L('shipHome')}</p>`;
        if (st === 'load') body += `<div class="row"><button data-shipstop>⛔ ${L('shipStopLoad')}</button></div>`;
        if (ab.length) body += `<div class="row">${Object.entries(by).map(([t, n]) => `<button data-unl="${t}">⬇️ ${tn(t)} ${menN(n)}</button>`).join('')}<button data-unl="*">⬇️ ${L('shipUnloadAll')}</button></div>`;
        if (st === 'dock' || st === 'load') {
            let row = '';
            if (atHome) row += `<button data-shipload>⛵ ${L('shipLoad')}</button>`;
            if (st === 'dock') row += `<button data-shipgo>🧭 ${L('shipSteer')}</button>`;
            if (st === 'dock' && !atHome) row += `<button data-shiphome>🏠 ${L('shipBack')}</button>`;
            body += `<div class="row">${row}</div>`;
            if (atHome) body += `<p class="dim">${L(armySel ? 'shipLoadSel' : 'shipLoadAll')}</p>`;
        }
    }
    const hp = b.maxHp ? `<div class="hp"><i style="width:${Math.max(0, b.hp / b.maxHp * 100)}%"></i></div>` : '';
    const html = `<h3>${bn(b.kind)}</h3>${hp}${body}<div class="row end">${b.side === 0 && !/keep|wall/.test(b.kind) && b.rise >= 1 ? `<button data-move>↔ ${L('move')}</button>` : ''}${b.side === 0 && !/keep|campfire/.test(b.kind) ? `<button class="danger" data-del>${L('demolish')}</button>` : ''}<button data-close>${L('close')}</button></div>`;
    if (quiet && el.dataset.sig === html) return;
    el.dataset.sig = html;
    el.innerHTML = html;
    const fe = el.querySelector('[data-feast]'); if (fe) fe.onclick = () => feast();
    el.querySelectorAll('[data-gmode]').forEach(x => x.onclick = () => { b.gateMode = x.dataset.gmode === 'auto' ? null : x.dataset.gmode; pathVer++; toast(L('gate_' + x.dataset.gmode + 'T')); showInfo(b); });
    el.querySelectorAll('[data-geng]').forEach(x => x.onclick = () => {
        const k = x.dataset.geng;
        if (k && !canAfford(0, DEF[k].cost)) { toast(L('pNoRes'), true); return; }
        if (k) { pay(0, DEF[k].cost); refreshBar(); }
        mountEngine(b, k || null); toast(k ? L('gateMounted', bn(k)) : L('gateDropped')); showInfo(b);
    });
    const sl = el.querySelector('[data-shipload]'); if (sl) sl.onclick = () => { loadShip(b, armySel ? chosenMen() : freeMen()); selectArmy(false); showInfo(b); };
    const sg = el.querySelector('[data-shipgo]'); if (sg) sg.onclick = () => { shipSteer = b; hidePanels(); toast(L('shipWhere'), true); cam.goal = [b.ship.x, b.ship.z, 70]; };
    const shb = el.querySelector('[data-shiphome]'); if (shb) shb.onclick = () => { sailShip(b, b.ship.home[0], b.ship.home[1], false); hidePanels(); };
    el.querySelectorAll('[data-unl]').forEach(x => x.onclick = () => { unloadShip(b, x.dataset.unl === '*' ? null : x.dataset.unl); showInfo(b); });
    const sst = el.querySelector('[data-shipstop]'); if (sst) sst.onclick = () => { stopLoading(b); showInfo(b); };
    el.querySelectorAll('[data-buy]').forEach(x => x.onclick = () => { trade(x.dataset.buy, x.dataset.pay); showInfo(b, true); });
    el.querySelectorAll('[data-pay]').forEach(x => { if (!x.dataset.buy) x.onclick = () => { marketPay = x.dataset.pay; showInfo(b, true); }; });
    el.querySelectorAll('[data-tax]').forEach(x => x.onclick = () => { sd.tax = +x.dataset.tax; showInfo(b); });
    el.querySelectorAll('[data-train]').forEach(x => x.onclick = () => { const why = train(0, x.dataset.train); if (why) toast(why, true); showInfo(b); });
    // touch: act on pointerdown - the synthetic click comes ~300ms late and the panel may have re-rendered by then
    const press = (elm, fn) => { if (!elm) return; elm.onpointerdown = (e) => { e.preventDefault(); fn(); }; };
    press(el.querySelector('[data-move]'), () => startMove(b));
    press(el.querySelector('[data-del]'), () => { removeBuilding(b); hidePanels(); });
    press(el.querySelector('[data-close]'), hidePanels);
    if (!quiet) cancelPlace();
}
// ---------------------------------------------------------------- the people's mood: why, and how to mend it
function moodWhy(sd) {
    const why = [];
    if (FOODS.every(f => (sd.res[f] || 0) < 1)) why.push(L('whyNoFood'));
    else if (FOODS.filter(f => sd.res[f] >= 1).length < 2) why.push(L('whyOneFood'));
    if ((sd.cap || 0) <= (sd.pop || 0)) why.push(L('whyCrowded'));
    if (!S.buildings.some(b => b.side === 0 && b.kind === 'worship' && b.alive)) why.push(L('whyNoWorship'));
    return why.length ? L('whyLabel') + ' ' + why.join(' · ') : L('whyHappy');
}
function feast() {
    const sd = S.sides[0];
    if (sd.feastT > 0) return;
    // a feast costs twenty rations of whatever food there is
    let need = 20;
    const have = FOODS.reduce((s, f) => s + Math.floor(sd.res[f] || 0), 0);
    if (have < need) { toast(L('feastNo'), true); return; }
    for (let guard = 0; need > 0 && guard < 200; guard++) { const f = FOODS.filter(x => sd.res[x] >= 1)[guard % 4] || FOODS.find(x => sd.res[x] >= 1); if (!f) break; sd.res[f]--; need--; }
    sd.popularity = Math.min(100, sd.popularity + 12); sd.feastT = 120;
    toast(L('feastDone'));
    const fire = sd.fire; if (fire) for (let i = 0; i < 6; i++) puff(fire.x + (Math.random() - 0.5) * 3, fire.y + 1.5, fire.z + (Math.random() - 0.5) * 3, 1.2, 3, 1.2, 1);
    refreshBar();
}
// ---------------------------------------------------------------- the market at the granary: barter, goods for goods
const PRICE = { wood: 1, clay: 1, bricks: 2, iron: 6, wheat: 1.5, flour: 2.5, bread: 3, meat: 3, fish: 3, veg: 2.5, bow: 8, spear: 6, sword: 14, horse: 12, firepot: 4 };
let marketPay = 'wood';
const LOT = 5;
function lotCost(buy, pay) { return Math.ceil(PRICE[buy] * LOT * 1.25 / PRICE[pay]); }   // the merchant keeps a quarter
function marketHtml() {
    const r = S.sides[0].res;
    const pays = Object.keys(PRICE).filter(k => r[k] >= 1);
    if (!pays.includes(marketPay)) marketPay = pays[0] || 'wood';
    return `<h4 class="mk">🏪 ${L('market')}</h4><p class="dim">${L('marketHint')}</p>
        <div class="row">${pays.map(k => `<button data-pay="${k}" class="${k === marketPay ? 'on' : ''}">${RES[k].icon} ${Math.floor(r[k])}</button>`).join('')}</div>
        <div class="row">${Object.keys(PRICE).filter(k => k !== marketPay).map(k => { const c = lotCost(k, marketPay); return `<button data-buy="${k}" data-pay="${marketPay}" class="${r[marketPay] >= c ? '' : 'poor'}">+${LOT} ${RES[k].icon} ← ${c} ${RES[marketPay].icon}</button>`; }).join('')}</div>`;
}
function trade(buy, pay) {
    const r = S.sides[0].res, c = lotCost(buy, pay);
    if (r[pay] < c) { toast(L('pNoRes'), true); return; }
    r[pay] -= c; r[buy] += LOT;
    toast(L('traded', LOT, rn(buy), c, rn(pay)));
    refreshBar();
}
function hidePanels() { openInfo = null; $('info').classList.remove('on'); }
let toastT = 0;
function toast(text, bad = false) {
    const el = $('toast');
    el.textContent = text; el.className = 'on' + (bad ? ' bad' : '');
    toastT = 3.2;
}
$('place-ok').onclick = commitPlace;
$('place-no').onclick = () => { if (coachOn && placing && !placing.moving) { coachSkip.add(placing.kind); setTimeout(tickGoal, 30); } cancelPlace(); };
$('speed').onclick = () => { S.speed = S.speed === 1 ? 2 : S.speed === 2 ? 4 : 1; $('speed').textContent = L('speed', S.speed); };
$('mute').onclick = () => { muted = !muted; SND.setMuted(muted); setPref('muted', muted ? '1' : ''); $('mute').textContent = muted ? '🔇' : '🔊'; };
$('end-menu').onclick = () => { try { sessionStorage.setItem('introSeen', '1'); } catch (e) { /* storage off */ } const u = new URL(location.href); u.search = ''; u.hash = ''; location.href = u.href; };
$('again').onclick = () => { try { sessionStorage.setItem('introSeen', '1'); } catch (e) { /* storage off */ } location.reload(); };

// the start screen: language, then side
paint();
document.title = L('title') + ': ' + L('modeCastle');
$('speed').textContent = L('speed', 1);
// ---------------------------------------------------------------- settings
// the language follows the phone's own unless he picks another here; sound, picture quality, button size
const pref = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
const setPref = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage may be off */ } };
function applyQuality() {
    const low = pref('quality', 'high') === 'low';
    renderer.setPixelRatio(low ? 1 : Math.min(devicePixelRatio || 1, 1.75));
    renderer.shadowMap.enabled = !low;
    scene.traverse(o => { if (o.material) { const m = Array.isArray(o.material) ? o.material : [o.material]; m.forEach(x => { x.needsUpdate = true; }); } });
    renderer.setSize(innerWidth, innerHeight);
}
function applyLogo() {
    const src = (typeof LANG !== 'undefined' ? LANG : document.documentElement.lang) === 'ar' ? 'img/logo-ar.jpg' : 'img/logo-en.jpg';
    for (const id of ['menu-logo', 'intro-logo']) { const el = document.getElementById(id); if (el && !el.src.endsWith(src)) el.src = src; }
}
// the resource bar starts where the buttons end, however many buttons there are
function fitBar() {
    const t = $('tools'); if (!t) return;
    const r = t.getBoundingClientRect();
    $('bar').style.left = Math.round(r.right + 8) + 'px';
}
addEventListener('resize', () => setTimeout(fitBar, 60));
function applyUi() {
    setTimeout(() => { fitBar(); applyLogo(); }, 0);
    const ui = pref('ui', 'auto');
    document.body.classList.toggle('compact', ui === 'small' || ui === 'tiny' || (ui === 'auto' && Math.min(innerWidth, innerHeight) < 560));
    document.body.classList.toggle('tiny', ui === 'tiny');
    document.body.classList.toggle('portrait', innerHeight > innerWidth);
}
addEventListener('resize', () => applyUi());
// how the phone is held: landscape, portrait, or turn with the phone
function applyOrient() {
    const v = pref('orient', 'landscape');
    try { window.AndroidApp && window.AndroidApp.setOrientation(v); } catch (e) { /* no bridge in the browser */ }
    try { if (screen.orientation && screen.orientation.lock && v !== 'auto') screen.orientation.lock(v).catch(() => {}); } catch (e) { /* not allowed outside fullscreen */ }
}
applyOrient();
function fillSettings() {
    const opt = (box, items, cur, fn) => {
        $(box).innerHTML = items.map(([v, label]) => `<button data-v="${v}" class="${v === cur ? 'on' : ''}">${label}</button>`).join('');
        $(box).querySelectorAll('[data-v]').forEach(b => b.onclick = () => { fn(b.dataset.v); fillSettings(); });
    };
    opt('langs', LANGS.map(l => [l.id, l.name]), LANG, v => {
        if (v === LANG) return;
        setLang(v);
        // keep the game: save it, reload in the new language and carry on where he was
        if (S.sides[0] && !S.over) { saveGame(); try { sessionStorage.setItem('resume', '1'); } catch (e) { /* storage may be off */ } }
        const u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u.href);
    });
    opt('set-sound', [['on', L('on')], ['off', L('off')]], muted ? 'off' : 'on', v => { muted = v === 'off'; SND.setMuted(muted); $('mute').textContent = muted ? '🔇' : '🔊'; setPref('muted', v === 'off' ? '1' : ''); });
    opt('set-q', [['high', L('qHigh')], ['low', L('qLow')]], pref('quality', 'high'), v => { setPref('quality', v); applyQuality(); });
    opt('set-ui', [['auto', L('uiAuto')], ['tiny', L('uiTiny')], ['small', L('uiSmall')], ['large', L('uiLarge')]], pref('ui', 'auto'), v => { setPref('ui', v); applyUi(); });
    opt('set-orient', [['landscape', L('orLand')], ['portrait', L('orPort')], ['auto', L('orAuto')]], pref('orient', 'landscape'), v => { setPref('orient', v); applyOrient(); });
    opt('set-fps', [['30', L('fps30')], ['60', L('fps60')]], String(fpsCap), v => { fpsCap = +v; setPref('fps', v); });
}
let setWasPaused = false;
function openSettings() {
    const policy = $('policy-link');
    policy.textContent = privacyCopy().policy;
    policy.onclick = () => window.AndroidApp?.openPrivacyResource ? window.AndroidApp.openPrivacyResource('policy') : window.open('https://mohamed-mostafa94.github.io/saladin/privacy/','_blank','noopener,noreferrer');
    fillSettings(); setWasPaused = S.paused; S.paused = true; $('settings').classList.add('on'); }
$('setbtn').onclick = openSettings;
$('start-set').onclick = openSettings;
$('set-close').onclick = () => { $('settings').classList.remove('on'); S.paused = setWasPaused; };
if (pref('muted', '') === '1') { muted = true; $('mute').textContent = '🔇'; }
if (pref('quality', 'high') === 'low') applyQuality();
fpsCap = +pref('fps', matchMedia('(pointer: coarse)').matches ? '30' : '60');
// a phone gets a lighter shadow map; the shadows still show
if (matchMedia('(pointer: coarse)').matches) { sun.shadow.mapSize.set(1024, 1024); renderer.setPixelRatio(Math.min(devicePixelRatio || 1, pref('quality', 'high') === 'low' ? 1 : 1.35)); }
// the computer gets the full picture: sharper (up to 2× pixels), finer shadows, crisper ground far off,
// and a longer view; the phone keeps its own settings and drops quality by itself when it runs slow
else if (pref('quality', 'high') !== 'low') {
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    sun.shadow.mapSize.set(4096, 4096); sun.shadow.radius = 3;
    scene.traverse(o => { const m = o.material; if (m && m.map) { m.map.anisotropy = renderer.capabilities.getMaxAnisotropy(); m.map.needsUpdate = true; } });
    FOG_FAR = 1.35;
}
applyUi();
addEventListener('resize', applyUi);
let chosen = 'ay';
document.querySelectorAll('#start [data-side]').forEach(b => b.onclick = () => {
    chosen = b.dataset.side;
    document.querySelectorAll('#start [data-side]').forEach(x => x.classList.toggle('on', x === b));
});
$('go').onclick = () => {
    audio();
    if (QB) { openArmyPick(); return; }
    if (castleMap !== W.MAP || S.sides[0] || S.buildings.length) {
        try { sessionStorage.setItem('castlego', JSON.stringify({ me: castleMe, foe: castleFoe })); sessionStorage.setItem('introSeen', '1'); sessionStorage.setItem('mapgo', castleMap); } catch (e) { /* storage off */ }
        const u = new URL(location.href); u.hash = ''; u.searchParams.delete('mode');
        u.searchParams.set('map', castleMap);
        showLoading();
        location.replace(u.href); return;
    }
    begin(null, castleMe, castleFoe);
};
let castleMe = null, castleFoe = null, castleMap = W.MAP;
function begin(style, me, foe) {
    S.diff = diffPick;
    me = me || castleMe || (style === 'cr' ? 'richard' : 'saladin');
    foe = foe || castleFoe || (LDR[me].style === 'ay' ? 'richard' : 'saladin');
    setupSide(0, LDR[me].style, false);
    setupSide(1, LDR[foe].style, true);
    S.sides[0].leader = me; S.sides[1].leader = foe;
    S.sides[0].col = LDR[me].col; S.sides[1].col = LDR[foe].col;
    spawnDeer();
    $('start').classList.remove('on');
    S.paused = false;
    fillTabs(); fillMenu(); refreshBar();
    toast(L('beginHint', sideName(S.sides[1])));
    $('mapwrap').classList.add('on');
    let seen = false; try { seen = !!localStorage.getItem('lesson1'); } catch (e) { /* storage may be off */ }
    if (!q.has('auto')) startCoach(TRAIN);
    else if (!seen) openLesson();
}

// ---------------------------------------------------------------- the quick battle
// Two armies on open ground, no castle and no economy: he picks his men with a budget of points,
// the computer gets the same budget, and the fight is to the last man.
const QB = q.get('mode') === 'battle' || location.hash === '#battle';
const RAID = q.get('mode') === 'raid';   // an online attack on another player's castle
// ---------------------------------------------------------------- the main menu
// carry on the saved game, start a new castle, or set up a quick battle; missions, settings, the opening
function drawNewDiff() { $('diff-new').innerHTML = diffRow('dr-new'); wireDiff($('diff-new'), drawNewDiff); }
function drawNewPick() {
    if (!castleMe) { castleMe = chosen === 'cr' ? 'richard' : 'saladin'; castleFoe = LDR[castleMe].style === 'ay' ? 'richard' : 'saladin'; }
    const chip = (id, attr, on) => `<button class="ldr ${on ? 'on' : ''}" ${attr} style="--c:${LDR[id].col}"><i></i>${ldrName(id)}<small>${L(LDR[id].style === 'ay' ? 'sideAy' : 'sideCr')}</small></button>`;
    $('newpick').innerHTML = `<h4>${L('qbYou')}</h4><div class="ldrs">${LEADERS.map(l => chip(l.id, `data-nme="${l.id}"`, l.id === castleMe)).join('')}</div>
        <h4>${L('cFoe')}</h4><div class="ldrs">${LEADERS.filter(l => l.style !== LDR[castleMe].style).map(l => chip(l.id, `data-nfoe="${l.id}"`, l.id === castleFoe)).join('')}</div>
        <h4>${L('cLand')}</h4><div class="langs">${W.MAP_LIST.map(m => `<button data-nmap="${m}" class="${castleMap === m ? 'on' : ''}">${L('mp_' + m)}</button>`).join('')}</div><p class="note">${L('mpi_' + castleMap)}</p>`;
    $('newpick').querySelectorAll('[data-nme]').forEach(b => b.onclick = () => { castleMe = b.dataset.nme; if (castleFoe === castleMe || LDR[castleFoe].style === LDR[castleMe].style) castleFoe = LEADERS.find(l => l.style !== LDR[castleMe].style).id; drawNewPick(); });
    $('newpick').querySelectorAll('[data-nfoe]').forEach(b => b.onclick = () => { castleFoe = b.dataset.nfoe; drawNewPick(); });
    $('newpick').querySelectorAll('[data-nmap]').forEach(b => b.onclick = () => { castleMap = b.dataset.nmap; drawNewPick(); });
}
// the very first time the game is opened, it goes straight into the training lesson (once only); after that
// the main menu opens as always, and the lesson stays in «وضع التدريب»
function firstTimeTraining() {
    if (TRAIN || ONCASTLE || QB || RAID) return false;
    let first = false;
    try { first = !localStorage.getItem('saladin-tut-done') && !localStorage.getItem('saladin-save-1') && !localStorage.getItem('saladin-train-1') && !localStorage.getItem('saladin-first-train'); } catch (e) { return false; }
    if (!first) return false;
    try { localStorage.setItem('saladin-first-train', '1'); sessionStorage.setItem('introSeen', '1'); } catch (e) { /* storage off */ }
    const u = new URL(location.href); u.hash = ''; u.searchParams.delete('mode'); u.searchParams.set('train', '1');
    showLoading(); location.replace(u.href);
    return true;
}
function showMenu(view) {
    if (view === 'main' && firstTimeTraining()) return;
    { const sv = savedGame(); $('cont').style.display = sv && sv.sides ? '' : 'none'; }
    if (view === 'new') { drawNewDiff(); drawNewPick(); }
    $('mm').style.display = view === 'new' ? 'none' : '';
    $('newgame').style.display = view === 'new' ? '' : 'none';
    $('new-warn').style.display = view === 'new' && savedGame() ? '' : 'none';
    $('start').classList.add('on');
}
$('mm-new').onclick = () => { audio(); showMenu('new'); };
$('new-back').onclick = () => showMenu('main');
$('mm-qb').onclick = () => { audio(); openArmyPick(); };
$('qb-back').onclick = () => { $('qb').classList.remove('on'); showMenu('main'); };
$('mm-medals').onclick = () => openMedals();
$('mm-set').onclick = () => openSettings();
$('mm-intro').onclick = () => { try { sessionStorage.removeItem('introSeen'); } catch (e) { /* storage off */ } const u = new URL(location.href); u.search = ''; u.hash = ''; location.replace(u.href); };
const QB_COST = { spear: 4, archer: 6, sword: 9, slinger: 4, cav: 14, naft: 8, assassin: 10, mangonel: 24, springald: 20, ballista: 20, ram: 18, siegetower: 30 };
const QB_BUDGET = 300;
const qbPick = { spear: 10, archer: 10, sword: 6, slinger: 6, cav: 4, naft: 3, assassin: 2, mangonel: 0, springald: 1, ballista: 0 };
function qbSpent() { return Object.entries(qbPick).reduce((s, [k, n]) => s + n * QB_COST[k], 0); }
// the leaders, each with his own colour and his own way of raising an army
const LEADERS = [
    { id: 'saladin', style: 'ay', col: '#3f9a4e', plan: ['spear', 'archer', 'sword', 'cav', 'spear', 'archer', 'slinger', 'naft', 'sword', 'springald'] },
    { id: 'nuraldin', style: 'ay', col: '#2f7fae', plan: ['archer', 'spear', 'archer', 'slinger', 'sword', 'archer', 'cav', 'ballista'] },
    { id: 'baybars', style: 'ay', col: '#d4a52c', plan: ['cav', 'spear', 'cav', 'archer', 'sword', 'cav', 'naft', 'assassin'] },
    { id: 'qutuz', style: 'ay', col: '#8e44ad', plan: ['sword', 'spear', 'naft', 'archer', 'assassin', 'sword', 'cav', 'mangonel'] },
    { id: 'richard', style: 'cr', col: '#c0392b', plan: ['sword', 'cav', 'spear', 'archer', 'sword', 'cav', 'springald'] },
    { id: 'philip', style: 'cr', col: '#2d5bbf', plan: ['archer', 'spear', 'archer', 'springald', 'sword', 'slinger', 'archer', 'ballista'] },
    { id: 'barbarossa', style: 'cr', col: '#a8a8b0', plan: ['spear', 'spear', 'sword', 'archer', 'spear', 'cav', 'mangonel'] },
    { id: 'baldwin', style: 'cr', col: '#e0832a', plan: ['spear', 'archer', 'sword', 'slinger', 'cav', 'naft', 'assassin', 'springald'] }
];
const LDR = Object.fromEntries(LEADERS.map(l => [l.id, l]));
const ldrName = id => L('ld_' + id);
let qbMe = null, qbFoes = [], qbMap = W.MAP, qbAlly = 'ffa';
function openArmyPick() {
    $('start').classList.remove('on');
    if (!qbMe) {
        qbMe = chosen === 'cr' ? 'richard' : 'saladin';
        qbFoes = [chosen === 'cr' ? 'saladin' : 'richard'];
    }
    const draw = () => {
        const chip = (id, attr, on) => `<button class="ldr ${on ? 'on' : ''}" ${attr}="${id}" style="--c:${LDR[id].col}"><i></i>${ldrName(id)}<small>${L(LDR[id].style === 'ay' ? 'sideAy' : 'sideCr')}</small></button>`;
        $('qb-left').textContent = L('qbSetup');
        $('qb-list').innerHTML = `<h4>${L('qbYou')}</h4><div class="ldrs">${LEADERS.map(l => chip(l.id, 'data-me', l.id === qbMe)).join('')}</div>
            <h4>${L('qbField')}</h4><div class="langs">${W.MAP_LIST.map(m => `<button data-map="${m}" class="${qbMap === m ? 'on' : ''}">${L('mp_' + m)}</button>`).join('')}</div><p class="note">${L('mpi_' + qbMap)}</p>
            <h4>${L('dfTitle')}</h4>${diffRow('dr-qb')}
            <h4>${L('qbHowMany')}</h4><div class="langs">${[1, 2, 3].map(n => `<button data-n="${n}" class="${qbFoes.length === n ? 'on' : ''}">${n}</button>`).join('')}</div>
            <h4>${L('qbFoes')}</h4><div class="ldrs">${LEADERS.filter(l => l.id !== qbMe).map(l => chip(l.id, 'data-foe', qbFoes.includes(l.id))).join('')}</div>
            <p class="note">${L('qbFoePick')}</p>
            ${qbFoes.length > 1 ? `<h4>${L('qbTeams')}</h4><div class="langs">${['ffa', 'vsyou', 'ally'].map(m => `<button data-ally="${m}" class="${qbAlly === m ? 'on' : ''}">${L('al_' + m)}</button>`).join('')}</div><p class="note">${L('ali_' + qbAlly, ldrName(qbFoes[0]))}</p>` : ''}`;
        $('qb-list').querySelectorAll('[data-me]').forEach(b => b.onclick = () => { qbMe = b.dataset.me; qbFoes = qbFoes.map(f => f === qbMe ? LEADERS.find(l => l.id !== qbMe && !qbFoes.includes(l.id) && l.style !== LDR[qbMe].style).id : f); draw(); });
        $('qb-list').querySelectorAll('[data-map]').forEach(b => b.onclick = () => { qbMap = b.dataset.map; draw(); });
        wireDiff($('qb-list'), draw);
        $('qb-list').querySelectorAll('[data-ally]').forEach(b => b.onclick = () => { qbAlly = b.dataset.ally; draw(); });
        $('qb-list').querySelectorAll('[data-n]').forEach(b => b.onclick = () => {
            const n = +b.dataset.n;
            while (qbFoes.length < n) qbFoes.push(LEADERS.find(l => l.id !== qbMe && !qbFoes.includes(l.id) && l.style !== LDR[qbMe].style)?.id || LEADERS.find(l => l.id !== qbMe && !qbFoes.includes(l.id)).id);
            qbFoes.length = n; draw();
        });
        // tap a leader to put him on the field against you, tap again to take him off; at most three
        $('qb-list').querySelectorAll('[data-foe]').forEach(b => b.onclick = () => {
            const id = b.dataset.foe, k = qbFoes.indexOf(id);
            if (k >= 0) { if (qbFoes.length > 1) qbFoes.splice(k, 1); }
            else { if (qbFoes.length >= 3) qbFoes.shift(); qbFoes.push(id); }
            draw();
        });
    };
    draw();
    $('qb').classList.add('on');
}
$('qb-go').onclick = () => {
    $('qb').classList.remove('on');
    if (qbMap === W.MAP) { beginQuick(); return; }
    // another field: the land is made anew, so the page loads again on it and the battle starts at once
    try { sessionStorage.setItem('qbgo', JSON.stringify({ me: qbMe, foes: qbFoes, ally: qbAlly })); } catch (e) { /* storage off */ }
    const u = new URL(location.href); u.searchParams.set('mode', 'battle'); u.hash = '';
    if (qbMap === 'green') u.searchParams.delete('map'); else u.searchParams.set('map', qbMap);
    location.replace(u.href);
};
function enemyArmy() {
    // the same budget spent the way a general would: a front of spears, archers behind, swords, an engine
    const out = { spear: 0, archer: 0, sword: 0, slinger: 0, cav: 0, naft: 0, assassin: 0, mangonel: 0, springald: 0, ballista: 0 };
    let left = QB_BUDGET;
    const plan = ['springald', 'cav', 'sword', 'spear', 'spear', 'archer', 'slinger', 'naft', 'spear', 'archer', 'assassin', 'cav', 'sword', 'spear', 'slinger'];
    for (let i = 0; left >= 4; i++) { const k = plan[i % plan.length]; if (QB_COST[k] <= left && !(TROOPS[k].siege && out[k] >= 1)) { out[k]++; left -= QB_COST[k]; } if (i > 200) break; }
    return out;
}
// Quick battle: two camps of barracks face each other across an open field. Supplies come in at
// the same pace for both; every company he raises marches out of his barracks at the enemy camp.
// The side that raises men faster and better wins: burn all the enemy's barracks, or have more men
// on the field when the time runs out.
const QB_RATE = 6, QB_CAP = 600, QB_TIME = 360;
const QB_PLAN = ['spear', 'archer', 'spear', 'sword', 'slinger', 'cav', 'archer', 'spear', 'naft', 'sword', 'assassin', 'archer', 'springald', 'cav', 'spear', 'slinger'];
let qbMany = 1;
const QB_SPOTS = W.CFG.spots;
const QB_MID = W.CFG.mid;
function beginQuick() {
    const ids = [qbMe, ...qbFoes];
    ids.forEach((id, side) => {
        const ld = LDR[id];
        const sd = newSide(side, ld.style, side > 0);
        const c = QB_SPOTS[side];
        sd.keep = { x: c[0], z: c[1], y: 0, hp: 1e9, maxHp: 1e9, alive: false, side, kind: 'keep', def: DEF.keep };
        sd.rally = c.slice(); sd.leader = id; sd.col = ld.col; sd.plan = 0; sd.aiT = Math.random();
        S.sides[side] = sd;
    });
    // the field and the camps are cleared of trees
    const [cx0, cz0, cx1, cz1] = W.CFG.clear;
    for (const t of W.trees) if (t.alive && t.x > cx0 && t.x < cx1 && t.z > cz0 && t.z < cz1) { forest.userData.clear(t); W.flags[t.k] &= ~W.F_TREE; t.qbCleared = true; }
    S.diff = diffPick;
    S.qb = { t: 0, over: false, sup: ids.map(() => 90), raised: ids.map(() => 0), ally: ids.length > 2 ? qbAlly : 'ffa' };
    // the alliances: every man for himself, all of them against you, or the first of them at your side
    if (S.qb.ally === 'vsyou') for (let s = 1; s < ids.length; s++) S.sides[s].team = 1;
    if (S.qb.ally === 'ally') { S.sides[0].team = 0; S.sides[1].team = 0; for (let s = 2; s < ids.length; s++) S.sides[s].team = 1; S.qb.betrayT = 150 + Math.random() * 120; }
    for (let side = 0; side < ids.length; side++) {
        const [cx, cz] = S.sides[side].rally;
        // the barracks stand in a line across the way to the middle of the field
        const dx = QB_MID[0] - cx, dz = QB_MID[1] - cz, dl = Math.hypot(dx, dz), ux = dx / dl, uz = dz / dl;
        for (const k of [-1, 0, 1]) {
            const sp = findSpot(side, 'barracks', cx - ux * 6 + -uz * k * 12, cz - uz * 6 + ux * k * 12, 14);
            if (!sp) continue;
            const b = addBuilding(side, 'barracks', sp[0], sp[1], true);
            if (b) { b.maxHp = b.hp = 1600; plantFlag(b, S.sides[side].col); }
        }
        for (let i = 0; i < 4; i++) qbRaise(side, i < 3 ? 'spear' : 'archer', true);
    }
    S.paused = false;
    document.body.classList.add('qbmode');
    tab = 'army'; fillTabs(); fillMenu(); refreshBar();
    $('mapwrap').classList.add('on');
    cam.tx = ids.length > 2 ? QB_MID[0] : (QB_SPOTS[0][0] + QB_SPOTS[1][0]) / 2; cam.tz = ids.length > 2 ? QB_MID[1] : (QB_SPOTS[0][1] + QB_SPOTS[1][1]) / 2; cam.dist = ids.length > 2 ? 110 : 90; cam.yaw = 0;
    banner(L('mp_' + W.MAP), L('qbStart2'));
    if (W.CFG.wells) setTimeout(() => toast(L('thirstHint')), 6000);
    S.t = 528;   // a battle on the field starts on a summer morning
    S.battle = { n: 1, att: 1, men: soldiersOf(1), t: S.t, kills: 0 };
    $('qbhud').classList.add('on');
    try { sessionStorage.removeItem('qbgo'); } catch (e) { /* storage off */ }
}
// a banner in the leader's colour over each barracks, so the camps are told apart from far off
function plantFlag(b, col) {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 6, 6), new THREE.MeshStandardMaterial({ color: '#5a4028' }));
    pole.position.y = 3; g.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.3), new THREE.MeshStandardMaterial({ color: col, side: THREE.DoubleSide, roughness: 0.8 }));
    flag.position.set(1.1, 5.2, 0); g.add(flag);
    g.position.set(b.def.w * W.CELL / 2 - 0.4, 0, b.def.d * W.CELL / 2 - 0.4);
    b.mesh.add(g);
}
// a ring of the leader's colour under every man on the field
const RING_N = 1600;
const ringMesh = new THREE.InstancedMesh((() => { const r = new THREE.RingGeometry(0.42, 0.62, 16); r.rotateX(-Math.PI / 2); return r; })(), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.8, depthWrite: false }), RING_N);
ringMesh.count = 0; ringMesh.frustumCulled = false; ringMesh.renderOrder = 3; scene.add(ringMesh);
const ringCol = new THREE.Color(), ringM = new THREE.Matrix4();
function teamRingsTick() {
    if (!S.qb) return;
    let n = 0;
    for (const p of S.people) {
        if (p.dead || p.role !== 'soldier' || n >= RING_N) continue;
        const sc = TROOPS[p.troop].siege ? 2.2 : TROOPS[p.troop].mounted ? 1.5 : 1;
        ringM.makeScale(sc, 1, sc).setPosition(p.x, p.y + 0.06, p.z);
        ringMesh.setMatrixAt(n, ringM); ringMesh.setColorAt(n, ringCol.set(S.sides[p.side].col)); n++;
    }
    ringMesh.count = n;
    ringMesh.instanceMatrix.needsUpdate = true; if (ringMesh.instanceColor) ringMesh.instanceColor.needsUpdate = true;
}
function qbCamp(side) { return S.buildings.filter(b => b.side === side && b.kind === 'barracks' && b.alive && b.hp > 1); }
// one company comes out of a barracks and makes for the enemy camp
function qbRaise(side, k, free = false) {
    if (!S.qb || S.qb.over) return false;
    const cost = QB_COST[k];
    if (!free && S.qb.sup[side] < cost) return false;
    const camp = qbCamp(side); if (!camp.length) return false;
    const b = camp[Math.random() * camp.length | 0], face = side === 0 ? 1 : -1;
    let x = b.x + face * 4 + (Math.random() - 0.5) * 2, z = b.z + (Math.random() - 0.5) * 4;
    for (let t = 0; t < 10 && W.isWater(x, z); t++) x -= face;
    if (!free) S.qb.sup[side] -= cost;
    const p = addSoldier(side, k, x, z);
    p.rot = face > 0 ? Math.PI / 2 : -Math.PI / 2;
    if (TROOPS[k].siege) addMachine(p);
    S.qb.raised[side]++;
    if (side === 0 && !free) PR.event('raised');
    if (!S.qb.hold || side > 0) qbSend(p);
    else { p.order = 'move'; walkTo(p, S.sides[0].rally[0] + 14, S.sides[0].rally[1] + (Math.random() - 0.5) * 16); }
    return true;
}
function qbSend(p) {
    const foe = S.buildings.filter(b => !sameTeam(b.side, p.side) && b.kind === 'barracks' && b.alive && b.hp > 1);
    if (!foe.length) return;
    let best = foe[0], bd = 1e9;
    for (const b of foe) { const d = Math.hypot(b.x - p.x, b.z - p.z); if (d < bd) { bd = d; best = b; } }
    leaveWall(p);
    p.order = 'attack'; p.goalB = best; p.targetB = best; p.target = null; p.thinkT = 0; p.post = null;
    walkTo(p, best.x, best.z);
}
function qbTick(dt) {
    if (!S.qb || S.qb.over) return;
    const Q = S.qb, n = S.sides.length;
    Q.t += dt;
    if (W.CFG.wells && (Q.thirst = (Q.thirst || 0) - dt) <= 0) {
        Q.thirst = 1;
        for (const p of S.people) {
            if (p.dead || p.role !== 'soldier') continue;
            let d = 1e9; for (const w of W.PONDS) d = Math.min(d, Math.hypot(p.x - w.x, p.z - w.z) - w.r);
            if (d > 45) { hurt(p, 0.9, -1); p.thirsty = true; } else p.thirsty = false;
        }
    }
    for (let s = 0; s < n; s++) Q.sup[s] = Math.min(QB_CAP, Q.sup[s] + QB_RATE * dt * (isFoe(s) ? D().qb : 1));
    // an ally may turn on you when it suits him
    if (Q.ally === 'ally' && Q.betrayT !== undefined && (Q.betrayT -= dt) <= 0) {
        Q.betrayT = undefined;
        const al = S.sides[1];
        if (!al.out && Math.random() < 0.5) {
            al.team = 1;
            for (const p of soldiersOf(1)) { p.target = null; qbSend(p); }
            banner('⚠️ ' + L('betrayH'), L('betray', ldrName(al.leader)));
        } else toast('🤝 ' + L('loyal', ldrName(al.leader)));
    }
    // every computer leader raises men as fast as his supplies allow, in his own manner
    for (let s = 1; s < n; s++) {
        const sd = S.sides[s];
        if ((sd.aiT -= dt) > 0 || !qbCamp(s).length) continue;
        sd.aiT = 0.7 + Math.random() * 0.6;
        const plan = LDR[sd.leader].plan, k = plan[sd.plan % plan.length];
        if (qbRaise(s, k)) sd.plan++;
        else if (Q.sup[s] >= QB_COST[k] + 30) sd.plan++;
    }
    const men = S.sides.map((_, s) => soldiersOf(s).length), camps = S.sides.map((_, s) => qbCamp(s).length);
    const left = Math.max(0, QB_TIME - Q.t);
    if ((Q.hud = (Q.hud || 0) - dt) <= 0) {
        Q.hud = 0.25;
        $('qbhud').innerHTML = `<span class="sup">📦 ${Math.floor(Q.sup[0])}</span>` + S.sides.map((sd, s) =>
            `<span style="color:${sd.col}" class="${camps[s] ? '' : 'out'}">${s > 0 && sameTeam(s, 0) ? '🤝' : '●'} ${menN(men[s])}·🏚️${camps[s]}</span>`).join('') + `<span>⏱ ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}</span>`;
        fillMenu();
    }
    // every enemy barracks burnt counts toward the missions and medals
    const burnt = camps.slice(1).reduce((a, c) => a + c, 0);
    if (Q.lastBurnt !== undefined && burnt < Q.lastBurnt && camps[0]) PR.event('burnt', Q.lastBurnt - burnt);
    Q.lastBurnt = burnt;
    // a leader whose barracks are all down is out of the fight
    for (let s = 1; s < n; s++) if (!camps[s] && !S.sides[s].out) { S.sides[s].out = true; toast(L('qbOut', ldrName(S.sides[s].leader))); }
    let won = null;
    const foeSides = S.sides.map((_, s) => s).filter(s => !sameTeam(s, 0));
    if (foeSides.every(s => !camps[s])) won = true; else if (!camps[0]) won = false;
    else if (left <= 0) won = men[0] >= Math.max(...foeSides.map(s => men[s]));
    if (won !== null) {
        Q.over = true; S.battle = null;
        if (won) { const nf = foeSides.length; PR.event('qbWin'); PR.event('map', 1, W.MAP); if (nf > 1) PR.event('qbWinMulti'); if (nf > 2) PR.event('qbWin3'); }
        const best = foeSides.reduce((a, s) => men[s] > men[a] ? s : a, foeSides[0]);
        $('qbend-h').textContent = won ? L('qbWonH') : L('qbLostH');
        $('qbend-p').textContent = (won ? L('qbWon3', menN(men[0])) : L('qbLost3', ldrName(S.sides[best].leader), menN(men[best]))) + ' ' + L('qbRaised', menN(Q.raised[0]), menN(Q.raised.slice(1).reduce((a, b) => a + b, 0)));
        setTimeout(() => $('qbend').classList.add('on'), 1500);
        setTimeout(() => adSpot('qb_end'), 3200);
        // the joy of the victory here too: the roar with swords on shields, then the takbir
        if (won) { if (voiceOver('fall_roar', 0.95)) setTimeout(() => cheer(0, 8), 3600); else cheer(0, 8); for (const p of S.people) if (p.side === 0 && !p.dead && p.role === 'soldier') p.cheerT = 12; floatBig(L('filmWin')); }
    }
}
// an army advances: the men who fight close go all the way, the archers and engines stop at their range
function advance(men, cx, cz) {
    for (const p of men) {
        leaveWall(p);
        const tr = TROOPS[p.troop], stop = tr.ranged ? tr.range * 0.8 : 0, d = Math.hypot(cx - p.x, cz - p.z);
        if (d <= stop + 2) continue;
        p.order = 'move'; p.post = null;
        walkTo(p, p.x + (cx - p.x) * (1 - stop / d), p.z + (cz - p.z) * (1 - stop / d));
    }
}
$('qbend-again').onclick = () => location.reload();
$('qbend-menu').onclick = () => { const u = new URL(location.href); u.search = ''; u.hash = ''; location.href = u.href; };

// ---------------------------------------------------------------- what to do next
// one line under the buttons that walks him through the castle the first time, then steps aside
const tut = { def: 0, men: [], t: 0, walled: false, sent: false, tr: {} };
const TUT_TROOPS = ['archer', 'sword', 'slinger', 'cav', 'naft', 'assassin'], TUT_SIEGE = ['mangonel', 'ram'];   // the coach's own battle
const GOALS = [
    { key: 'g1', tab: 'res', kind: 'woodcutter', done: () => has('woodcutter') },
    { key: 'g2', tab: 'food', kinds: () => ['farm', 'hunter'], done: () => has('farm') || has('hunter') || has('fisher') },
    { key: 'g3', tab: 'res', kind: 'claypit', done: () => has('claypit') },
    { key: 'g4', tab: 'res', kind: 'kiln', done: () => has('kiln') },
    { key: 'g5', tab: 'castle', kind: 'house', done: () => count('house') >= 2 },
    // soldiers early: the spear workshop, the armoury and the barracks right after the houses
    { key: 'g7', tab: 'arms', kinds: () => [!(has('spearmaker') || has('bowyer')) && 'spearmaker', !has('armory') && 'armory'], done: () => (has('spearmaker') || has('bowyer')) && has('armory') },
    { key: 'g8', tab: () => has('barracks') ? 'army' : 'arms', kind: 'barracks', troops: () => ['spear'].filter(t => (tut.tr[t] || 0) < 2), done: () => has('barracks') && (coachOn ? (tut.tr.spear || 0) >= 2 : soldiersOf(0).length >= 3) },
    { key: 'g6', tab: 'food', kinds: () => [!has('mill') && 'mill', !has('bakery') && 'bakery'], done: () => has('bakery') },
    { key: 'g9', tab: 'castle', kinds: () => [count('wall') < 12 && 'wall', !has('tower') && 'tower'], done: () => count('wall') >= 12 && has('tower') },
    // every weapon workshop, the mosque, then every kind of soldier and the siege engines
    { key: 'g17', tab: 'arms', kinds: () => ['bowyer', 'smith', 'stable', 'potter'].filter(k => !has(k)), done: () => !coachOn || ['bowyer', 'smith', 'stable', 'potter'].every(k => has(k) || coachSkip.has(k)) },
    { key: 'g18', tab: 'castle', kind: 'worship', done: () => !coachOn || has('worship') },
    { key: 'g19', tab: 'army', swipe: true, done: () => !coachOn || tut.scrolled },
    { key: 'g20', tab: 'army', troops: () => TUT_TROOPS.filter(t => (tut.tr[t] || 0) < 2), done: () => !coachOn || !TUT_TROOPS.some(t => (tut.tr[t] || 0) < 2) },
    { key: 'g21', tab: 'siege', troops: () => TUT_SIEGE.filter(t => (tut.tr[t] || 0) < 1), done: () => !coachOn || !TUT_SIEGE.some(t => (tut.tr[t] || 0) < 1) },
    // up on the walls, pinned there, and let go again, before any enemy comes
    { key: 'g14', tab: 'army', cmd: 'walls', done: () => !coachOn || tut.climbed },
    { key: 'g15', tab: 'army', cmd: 'pin', done: () => !coachOn || tut.pinned },
    { key: 'g16', tab: 'army', cmd: 'unpin', done: () => !coachOn || tut.unpinned },
    // the coach's real battle: a small attack he defends with his men on the walls (only while the coach is on)
    { key: 'g11', tab: 'army', cmd: 'walls', done: () => !coachOn || tut.walled || tut.def >= 2 },
    { key: 'g12', tab: 'army', wait: true, done: () => !coachOn || tut.def >= 2 },
    { key: 'g13', tab: 'up', up: true, done: () => !coachOn || tut.upgraded },
    { key: 'g10b', tab: 'army', cmd: 'attack', done: () => S.record.attackWins > 0 || tut.sent }
];
const coachSkip = new Set();   // what he cancelled in the lesson is not asked again
const goTab = go => typeof go.tab === 'function' ? go.tab() : go.tab;
// a step with several things to build points at one he can already pay for first; the others wait their turn
const goKind = go => {
    if (go.kinds) { const left = go.kinds().filter(k => k && !coachSkip.has(k)); return left.find(k => S.sides[0] && canAfford(0, DEF[k].cost)) || left[0]; }
    return typeof go.kind === 'function' ? go.kind() : go.kind;
};
// a building step whose buildings he all cancelled is passed over
function coachSkipped(go) {
    if (go.kinds) return !go.kinds().filter(k => k && !coachSkip.has(k)).length;
    return !!go.kind && typeof go.kind === 'string' && coachSkip.has(go.kind) && !(go.troops && has('barracks'));
}
// a soldier he cannot train yet: say what to build for it, open that tab and light the card
function guideFor(troop) {
    const tr = TROOPS[troop], mine = k => S.buildings.some(b => b.side === 0 && b.kind === k && b.alive);
    let kind = null;
    if (!mine('barracks')) kind = 'barracks';
    else if (tr.weapon && S.sides[0].res[tr.weapon] < 1) {
        const maker = Object.keys(DEF).find(k => DEF[k].out === tr.weapon);
        if (maker && !mine(maker)) kind = maker;
        else if (!mine('armory')) kind = 'armory';
        else { toast(L('needWait', bn(maker), rn(tr.weapon))); return; }
    }
    if (!kind || !DEF[kind]) return;
    toast(L('needBuild', bn(kind)), true);
    tab = DEF[kind].cat; $('dock').classList.remove('min'); fillTabs(); fillMenu();
    const c = menu.querySelector(`[data-k="${kind}"]`);
    if (c) { c.classList.add('hint', 'flash'); c.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); setTimeout(() => c.classList.remove('flash'), 2400); }
}
function has(k) { return count(k) > 0; }
function count(k) { return S.buildings.filter(b => b.side === 0 && b.kind === k && b.alive).length; }
let goalI = 0;
function tickGoal() {
    const el = $('goal');
    const before = goalI;
    while (goalI < GOALS.length && (GOALS[goalI].done() || (coachOn && coachSkipped(GOALS[goalI])))) goalI++;
    if (coachOn && goalI > before && goalI < GOALS.length) { toast(L('cGood', goalI, GOALS.length)); floatBig('✅'); }
    if (goalI >= GOALS.length) { el.style.display = 'none'; if (coachOn) coachDone(); return; }
    if (coachOn && GOALS[goalI].key === 'g11' && !tut.def) tutWave();
    if (coachOn && !$('coach-why').textContent) $('coach-why').textContent = L(GOALS[goalI].key.replace(/^g/, 'gw'));
    el.style.display = '';
    el.innerHTML = `<b>${goalI + 1}/${GOALS.length}</b> ${L(GOALS[goalI].key)}`;
    // the tab and the button for the next step glow
    const go = GOALS[goalI], gt = goTab(go), gk = goKind(go);
    tabs.querySelectorAll('[data-c]').forEach(b => b.classList.toggle('hint', b.dataset.c === gt && tab !== gt));
    menu.querySelectorAll('[data-k]').forEach(b => b.classList.toggle('hint', b.dataset.k === gk));
    if (go.cmd) menu.querySelectorAll(`[data-cmd=${go.cmd}]`).forEach(b => b.classList.add('hint'));
}
$('goal').onclick = () => { const go = GOALS[goalI]; if (!go) return; tab = goTab(go); $('dock').classList.remove('min'); fillTabs(); fillMenu(); tickGoal(); };
// ---- the coach: the first castle step by step, with why each step matters; it closes itself at the end
let coachOn = false;
function tutDone() { try { return !!localStorage.getItem('saladin-tut-done'); } catch (e) { return true; } }
function startCoach(force) {
    if (S.qb || S.raid || (!force && tutDone())) return;
    coachOn = true; document.body.classList.add('coach');
    try { localStorage.setItem('lesson1', '1'); } catch (e) { /* storage off */ }
    $('coach-show').textContent = L('cShow'); $('coach-skip').textContent = L('cSkip');
    tickGoal();
    setTimeout(() => toast(L(TRAIN ? 'cHelloT' : 'cHello')), 900);
}
function stopCoach() {
    coachOn = false; document.body.classList.remove('coach'); coachAim(null);
    try { localStorage.setItem('saladin-tut-done', '1'); } catch (e) { /* storage off */ }
    if (!TRAIN && S.sides[1]) S.sides[1].waveT = 0;   // the enemy's clock starts now, not before
}
function coachDone() {
    stopCoach(); floatBig('🏆'); toast(L(TRAIN ? 'cDoneT' : 'cDone'));
}
$('coach-show').onclick = () => {
    $('goal').click();
    setTimeout(() => { const b = menu.querySelector('.item.hint'); if (b) b.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }, 60);
};
$('coach-skip').onclick = () => { stopCoach(); tickGoal(); toast(L('cSkipped')); };

// the coach lays out a straight line of twelve walls in front of the keep, where nothing is in the way
function coachWallLine() {
    const k = S.sides[0].keep, [ci, cj] = W.cellOf(k.x, k.z), k1 = S.sides[1] && S.sides[1].keep;
    const toward = k1 ? [Math.sign(k1.x - k.x), Math.sign(k1.z - k.z)] : [1, 0];
    let best = null;
    for (let r = 7; r <= 22 && !best; r++) for (const [dx, dz, ax] of [[toward[0], 0, 'j'], [0, toward[1], 'i'], [-toward[0], 0, 'j'], [0, -toward[1], 'i']]) {
        if (!dx && !dz) continue;
        for (const off of [0, -3, 3, -6, 6]) {
            const i0 = ci + dx * r + (ax === 'i' ? off - 6 : 0), j0 = cj + dz * r + (ax === 'j' ? off - 6 : 0);
            const cells = []; for (let t = 0; t < 12; t++) cells.push(ax === 'i' ? [i0 + t, j0] : [i0, j0 + t]);
            if (cells.every(([i, j]) => W.inGrid(i, j) && !placeProblem(0, 'wall', i, j))) { best = cells; break; }
        }
        if (best) break;
    }
    if (!best) return;
    const [a, b] = [best[0], best[11]];
    placing.wallStart = a; placing.i0 = b[0]; placing.j0 = b[1]; placing.pinned = true;
    $('place-hint').textContent = L('cWallSet');
    refreshGhost();
    const [mx, mz] = W.cellCenter((a[0] + b[0]) >> 1, (a[1] + b[1]) >> 1); cam.tx = mx; cam.tz = mz;
}
// the coach's battle: a handful of spearmen walk out of the enemy keep towards his castle
function tutWave() {
    const k1 = S.sides[1] && S.sides[1].keep, k0 = S.sides[0].keep;
    if (!k1 || !k0) { tut.def = 2; return; }
    tut.def = 1; tut.t = S.t; tut.men = [];
    const dx = k0.x - k1.x, dz = k0.z - k1.z, d = Math.hypot(dx, dz) || 1;
    let off = Math.min(d - 14, 46);
    while (off < d - 14 && W.isWater(k0.x - dx / d * off, k0.z - dz / d * off)) off += 4;   // never out of the water
    const sx = k0.x - dx / d * off, sz = k0.z - dz / d * off;
    for (let n = 0; n < 5; n++) {
        const p = addSoldier(1, n < 4 ? 'spear' : 'archer', sx + (n % 3) * 1.6 - 1.6, sz + Math.floor(n / 3) * 1.6);
        p.order = 'attack'; p.goalB = p.targetB = k0; walkTo(p, k0.x, k0.z); tut.men.push(p);
    }
    startBattle(1, tut.men.slice());
    setTimeout(cineOn, 400);
    S.speed = 1; $('speed').textContent = L('speed', 1);
    toast(L('tutFoe'), true);
}
function tutCheck() {
    if (tut.def !== 1) return;
    const left = tut.men.filter(p => !p.dead && p.hp > 0);
    // they are beaten, or it has gone on long enough: the lesson is learnt
    if (!left.length || S.t - tut.t > 240) {
        for (const p of left) { p.hp = 0; p.dead = true; if (p.fig) p.fig.visible = false; }
        tut.def = 2; toast(L('tutWon')); floatBig('🛡️'); tickGoal();
    }
}

// the big pointing hand: it finds the one thing to press next, says so, and nothing else works till then
const finger = document.createElement('div');
finger.id = 'cfinger'; finger.innerHTML = '<i></i><b></b>';
document.body.appendChild(finger);
let aimEl = null, coachOk = null;
function coachAim(el, text) {
    aimEl = el || null;
    if (!el) { finger.style.display = 'none'; return; }
    const r = el.getBoundingClientRect();
    if (!r.width) { finger.style.display = 'none'; return; }
    const low = r.top + r.height / 2 > innerHeight / 2;   // things low on the screen get the hand from above
    finger.style.display = 'flex';
    finger.className = low ? 'down' : 'up';
    finger.querySelector('i').textContent = low ? '👇' : '👆';
    finger.querySelector('b').textContent = text || L('cTap');
    // the hand sits exactly over the thing (never pushed onto its neighbour); only the words slide in from the edge
    const cx = Math.round(r.left + r.width / 2);
    finger.style.left = cx + 'px';
    const bub = finger.querySelector('b'), bw = bub.offsetWidth;
    bub.style.transform = `translateX(${Math.round(Math.min(0, innerWidth - 6 - (cx + bw / 2)) + Math.max(0, 6 - (cx - bw / 2)))}px)`;
    finger.style.top = Math.round(low ? r.top - 4 : r.bottom + 4) + 'px';
}
function coachTick() {
    if (!coachOn || goalI >= GOALS.length) { coachAim(null); return; }
    tutCheck();
    // the lesson castle never starves while he is learning
    { const r = S.sides[0].res; if (FOODS.reduce((t, f) => t + (r[f] || 0), 0) < 8) r.bread = (r.bread || 0) + 12; }
    const hidden = ['pause', 'result'].some(id => { const e = $(id); return e && e.classList.contains('on'); });
    if (hidden || S.raid || S.qb) { coachAim(null); return; }
    const go = GOALS[goalI], gt = goTab(go), gk = goKind(go);
    coachOk = null;
    const why = $('coach-why');
    // 1. he is placing a building: move it, then "build here"
    // enough walls: the endless wall drawing stops and the lesson moves on (to the tower)
    if (placing && !placing.moving && gk && placing.kind !== gk && (DEF[placing.kind].line || !placing.pinned)) { cancelPlace(); return; }
    if (placing) {
        const line = DEF[placing.kind] && DEF[placing.kind].line;
        if (line && !placing.coachTried) { placing.coachTried = true; coachWallLine(); }
        if (line && !placing.pinned) { coachAim($('place-hint'), L(placing.wallStart ? 'cWallEnd' : 'cWallStart')); return; }
        // the price of what he is placing comes up quickly too
        if ($('place-ok').disabled && (placing.cells || []).length !== -1) {
            const r = S.sides[0].res, n = Math.max(1, (placing.ghosts || []).length), c = DEF[placing.kind].cost;
            let short = false;
            for (const [k, v] of Object.entries(c)) if ((r[k] || 0) < v * n) { r[k] = Math.min(v * n, (r[k] || 0) + Math.max(1, Math.ceil(v * n / 12))); short = true; }
            if (short) { refreshBar(); refreshGhost(); }
        }
        coachAim($('place-ok'), L(line ? 'cTap' : 'cPlace')); return;
    }
    if (go.wait) {
        why.textContent = L('gw12');
        const ad = $('alert-def');
        if (ad && ad.offsetParent && !tut.allDef) { coachOk = ad; coachAim(ad, L('cDefAll')); return; }
        coachAim(null); return;
    }
    // 2. the right tab first
    if (tab !== gt || $('dock').classList.contains('min')) {
        const b = tabs.querySelector(`[data-c="${gt}"]`);
        if ($('dock').classList.contains('min')) { coachAim(tabs.querySelector('[data-fold]'), L('cTap')); return; }
        why.textContent = L(go.key.replace(/^g/, 'gw'));
        coachAim(b, L('cTap')); return;
    }
    // 3. the card: an order, a troop to train, or a building
    let card = null, need = null;
    if (go.cmd) card = menu.querySelector(`[data-cmd="${go.cmd}"]`);
    else if (go.up) {
        // the first upgrade he can learn; glory and materials come up quickly in the lesson
        card = menu.querySelector('[data-up]:not(.locked)');
        const key = card && card.dataset.up, c = key && upCost(S.lv[key] || 1);
        if (c && (S.glory < c.glory || !canAfford(0, c.res))) {
            S.glory = Math.min(c.glory, S.glory + Math.max(1, Math.ceil(c.glory / 8)));
            const r = S.sides[0].res; for (const [k, v] of Object.entries(c.res)) if ((r[k] || 0) < v) r[k] = Math.min(v, (r[k] || 0) + Math.max(1, Math.ceil(v / 8)));
            refreshBar(); menu.dataset.sig = ''; fillMenu(); card = menu.querySelector(`[data-up="${key}"]`);
            why.textContent = L('gw13'); coachOk = card;
            const g = bar.querySelector('[data-r="glory"]'); coachAim(g || card, L('cGlory')); return;
        }
    }
    else if (go.swipe) {
        // the row of soldiers is longer than the screen: show him it slides
        if (!tut.swipeT) tut.swipeT = S.t;
        if (S.t - tut.swipeT > 12) { tut.scrolled = true; setTimeout(tickGoal, 30); }
        why.textContent = L('gw19'); coachAim(menu, L('cSwipe')); return;
    }
    else if (go.troops && has('barracks') && go.troops().length) {
        const t = go.troops()[0], tr = TROOPS[t];
        card = menu.querySelector(`[data-train="${t}"]`);
        if (card && aimEl !== card) card.scrollIntoView({ block: 'nearest', inline: 'center' });
        need = card && card.classList.contains('poor') ? (tr.weapon ? { [tr.weapon]: 1 } : { ...(tr.cost || {}) }) : null;
        tut.troopWhy = L('cTroop', tn(t), L('ti_' + t), (tut.tr[t] || 0) + 1, t === 'spear' || TUT_TROOPS.includes(t) ? 2 : 1);
        const sd0 = S.sides[0], fire = sd0.fire || sd0.keep;
        if (!S.people.some(p => p.side === 0 && p.role === 'peasant' && !p.dead && !p.reserved && !p.leaving) && S.t - (tut.lastMan || -9) > 3) { tut.lastMan = S.t; addPerson(0, 'peasant', fire.x + 1, fire.z + 1); }
    }
    else if (gk) { card = menu.querySelector(`[data-k="${gk}"]`); if (card && card.classList.contains('poor')) need = DEF[gk].cost; }
    coachOk = card;
    if (!card && go.cmd === 'pin') { why.textContent = L('cClimbing'); coachAim($('coach-why'), L('cWaitClimb')); return; }
    if (!card) { coachAim(null); return; }
    if (need) {
        // not enough yet: show him the number up top that has to grow, and tell him to wait for it
        const r = S.sides[0].res;
        const miss = Object.entries(need).find(([k, v]) => (r[k] || 0) < v);
        if (miss) {
            const [k, v] = miss;
            const name = rn(k);
            // in the lesson nobody waits long: the number up top climbs to the price in about three seconds while he
            // watches it, and the coach says where it comes from: the workshop he built for it
            r[k] = Math.min(v, (r[k] || 0) + Math.max(1, Math.ceil(v / 12)));
            const from = OUT_OF[k] || Object.keys(DEF).find(d => DEF[d].out === k);
            why.textContent = L('cNoRes', name, v, Math.floor(r[k] || 0)) + (from && has(from) ? ' ' + L('cFrom', name, bn(from)) : '');
            refreshBar();
            const span = bar.querySelector(`[data-r="${k}"]`) || bar.querySelector('[data-r="arms"]');
            coachAim(span || card, L('cWaitRes', v)); return;
        }
    }
    why.textContent = go.troops && tut.troopWhy && has('barracks') ? tut.troopWhy : L(go.key.replace(/^g/, 'gw'));
    if (aimEl !== card) card.scrollIntoView({ block: 'nearest', inline: 'center' });
    coachAim(card, L('cTap'));
}
setInterval(coachTick, 250);
// while the coach teaches, the bottom bar and the top buttons only answer the one thing the hand points at
const COACH_LOCK = '#tabs, #menu, #tools, #goal, #lcol .row, #selbar';
function coachGate(e) {
    if (!coachOn || S.raid || S.qb) return;
    const t = e.target.closest && e.target.closest('button, .item');
    if (!t || !t.closest(COACH_LOCK)) return;
    if (aimEl && (t === aimEl || t.contains(aimEl) || aimEl.contains(t))) return;
    if (coachOk && coachOk.isConnected && (t === coachOk || coachOk.contains(t))) return;
    if (['mute', 'pausebtn', 'setbtn'].includes(t.id)) return;   // sound, pause (new training, leave) and settings always work
    if (menu.contains(t) && !tabs.contains(t) && e.type === 'pointerdown') return;   // let the row scroll
    e.stopPropagation(); e.preventDefault();
    if (e.type === 'click') { toast(L('cFollow'), true); finger.classList.remove('shake'); void finger.offsetWidth; finger.classList.add('shake'); }
}
addEventListener('click', coachGate, true);
menu.addEventListener('scroll', () => { if (coachOn && GOALS[goalI] && GOALS[goalI].swipe && tut.swipeT && S.t - tut.swipeT > 0.5) { tut.scrolled = true; setTimeout(tickGoal, 30); } }, { passive: true });
window.__coach = { aim: () => aimEl, step: () => GOALS[goalI] && GOALS[goalI].key, on: () => coachOn, tut };


// ---------------------------------------------------------------- battles
// Every wave, and every assault he sends, is a battle with a result. Nobody's game ends: the side
// that loses is looted, its keep left burning, and it rebuilds. Wins bring glory for upgrades.
function startBattle(side, men) {
    if (S.battle) return;
    S.battle = { n: ++S.battleN, att: side, men: men.slice(), t: S.t, kills: 0 };
    setTimeout(() => { try { saveGame(); } catch (e) { /* the save never stops a battle */ } }, 0);   // a save as each battle starts
    for (const sd of S.sides) { const l = sd && sd.lord; if (l && l.down) { l.down = false; l.hp = Math.max(l.hp, l.maxHp * 0.5); } }   // a new battle: both lords on their feet
    for (const b of S.buildings) if (b.side !== 0) dressBuilding(b);
    // the cry as they set out
    if (actx) for (let i = 0; i < 4; i++) { const p = men[i % men.length]; setTimeout(() => snd('draw', p.x, p.z, 0.6), i * 140); }
    banner(L('bStart', S.battleN), side === 0 ? L('bStartA', sideName(S.sides[1])) : L('bStartD', sideName(S.sides[1])));
    // when the castle is attacked, men from the villages around come in to be armed: more peasants to raise
    if (side !== 0 && S.sides[0] && !S.qb && !coachOn) {
        const n = Math.min(14, 5 + S.battleN * 2), fire = S.sides[0].fire || S.sides[0].keep;
        for (let i = 0; i < n; i++) setTimeout(() => {
            const a = Math.random() * 6.28, x = fire.x + Math.cos(a) * 30, z = fire.z + Math.sin(a) * 30;
            const p = addPerson(0, 'peasant', W.isWater(x, z) ? fire.x : x, W.isWater(x, z) ? fire.z : z);
            walkTo(p, fire.x + (Math.random() - 0.5) * 6, fire.z + (Math.random() - 0.5) * 6);
        }, i * 400);
        setTimeout(() => toast(L('levy', n)), 2500);
    }
}
let battleT = 0;
function battleTick(dt) {
    battleT -= dt;
    // a lord struck down outside a battle (a stray arrow, a tower) is back on his feet after a while
    if (!S.battle) for (const sd of S.sides) { const l = sd && sd.lord; if (l && l.down && S.t - (l.downAt || 0) > 25) { l.down = false; l.hp = Math.max(l.hp, l.maxHp * 0.5); } }
    const B = S.battle;
    if (!B || battleT > 0) return;
    battleT = 0.5;
    const def = 1 - B.att;
    const att = B.men.filter(p => !p.dead);
    const dk = S.sides[def].keep, dl = S.sides[def].lord, al = S.sides[B.att].lord;
    // his own assault: beating the castle (its keep broken, its lord down, or his men holding the keep with no
    // defender left near it) takes it, and the war is won
    if (B.att === 0 && att.length && !S.qb) {
        const near = (p) => dk && Math.hypot(p.x - dk.x, p.z - dk.z) < 26;
        const holding = att.filter(near).length, defenders = S.people.filter(p => p.side === def && !p.dead && !p.down && p.role === 'soldier' && near(p)).length;
        B.holdT = holding >= 4 && defenders === 0 ? (B.holdT || 0) + 0.5 : 0;
        // the keep must really be broken, or its lord struck down in THIS assault, by men who are at the castle
        const atCastle = att.some(near);
        const lordFell = dl && dl.down && (dl.downAt || 0) >= B.t;
        if (atCastle && ((dk && dk.hp <= 1) || lordFell || B.holdT >= 8)) { S.battle = null; castleFalls(def); return; }
    }
    if (!att.length) endBattle(def);
    else if ((dk && dk.hp <= 1) || (dl && dl.down && (dl.downAt || 0) >= B.t)) endBattle(B.att);
    else if (al && al.down) endBattle(def);
    else if (S.t - B.t > 420 || (!(rally && B.att === 0) && att.every(p => p.order !== 'attack' && Math.hypot(p.x - seatOf(B.att).x, p.z - seatOf(B.att).z) < 40))) endBattle(def);
}
const LOOT_KEYS = ['gold', 'wood', 'bricks', 'clay', 'iron', 'wheat', 'flour', 'bread', 'meat', 'fish', 'bow', 'spear', 'sword'];
function lootList(obj) { return Object.entries(obj).filter(([, v]) => v >= 1).map(([k, v]) => `${RES[k].icon} ${Math.floor(v)}`).join('  '); }
function endBattle(winner) {
    const B = S.battle; if (!B) return;
    S.battle = null;
    cine = false; $('cinebar').classList.remove('on');
    const loser = 1 - winner, won = winner === 0, attacking = B.att === 0;
    if (won) PR.event('castleWin');
    const W0 = S.sides[winner], L0 = S.sides[loser];
    // the winner of an assault carries off a third of the loser's stores
    const taken = {};
    if (winner === B.att) for (const k of LOOT_KEYS) { const v = Math.floor((L0.res[k] || 0) * 0.35); if (v > 0) { taken[k] = v; L0.res[k] -= v; W0.res[k] += v; } }
    // the attackers who are left go home, the beaten keep is patched up enough to stand
    for (const p of B.men) if (!p.dead) { p.order = 'move'; p.goalB = null; p.targetB = null; const r = S.sides[p.side].rally; walkTo(p, r[0] + (Math.random() - 0.5) * 6, r[1] + (Math.random() - 0.5) * 6); p.post = null; }
    for (const sd of S.sides) {
        if (sd.keep && sd.keep.hp < sd.keep.maxHp * 0.35) sd.keep.hp = sd.keep.maxHp * 0.35;
        if (sd.lord) { sd.lord.down = false; sd.lord.hp = Math.max(sd.lord.hp, sd.lord.maxHp * 0.5); sd.lord.post = [sd.lord.x, sd.lord.z]; }
    }
    // the record and the prize
    const reward = {};
    let gl = 0;
    if (won) {
        if (attacking && voiceOver('fall_roar', 0.9)) setTimeout(() => cheer(0, 7), 3600); else cheer(0, 7);
        S.record.won++; S.record.streak++;
        if (attacking) S.record.attackWins++;
        gl = (attacking ? 2 : 1) + Math.floor(B.n / 4) + (S.record.streak >= 3 ? 1 : 0);
        reward.iron = 4 + B.n; reward.wood = 40 + 10 * B.n;
        S.sides[0].res.iron += reward.iron; S.sides[0].res.wood += reward.wood;
        S.glory += gl;
    } else { S.record.lost++; S.record.streak = 0; }
    showResult(B, won, attacking, taken, reward, gl);
    saveGame();
}
// the card with the result
const pick = a => a[Math.floor(Math.random() * a.length)];
let resultAd = null;
function showResult(B, won, attacking, taken, reward, gl) {
    setTimeout(() => adSpot('castle_battle_end'), 1200);
    const foe = sideName(S.sides[1]);
    $('res-h').textContent = won ? L('bWon', B.n) : L('bLost', B.n);
    $('res-card').className = 'card ' + (won ? 'win' : 'loss');
    $('res-ic').textContent = won ? '🏆' : '🔥';
    $('res-p').textContent = won ? (attacking ? L('bAttWon', foe) : L('bDefWon', foe)) : (attacking ? L('bAttLost', foe) : L('bDefLost', foe));
    const lines = [];
    if (won) {
        const got = { ...reward }; if (attacking) for (const [k, v] of Object.entries(taken)) got[k] = (got[k] || 0) + v;
        lines.push(L('bGot', lootList(got) + `  ⭐ ${gl}`));
        if (S.record.streak >= 2) lines.push(L('bStreak', S.record.streak));
    } else if (Object.keys(taken).length) lines.push(L('bTaken', lootList(taken)));
    lines.push(L('bRecord', S.record.won, S.record.lost));
    $('res-lines').innerHTML = lines.map(t => `<li>${esc(t)}</li>`).join('');
    $('res-taunt').textContent = won ? L(pick(['boast1', 'boast2']), foe) : L(pick(['taunt1', 'taunt2', 'taunt3', 'taunt4']), foe);
    $('res-taunt').className = won ? 'boast' : 'taunt';
    // one ad offer: double the prize, or win back half the loot, or five soldiers
    const ads = $('res-ads');
    ads.innerHTML = '';
    const offer = (label, fn) => { const b = document.createElement('button'); b.className = 'ad'; b.textContent = label; b.onclick = () => showAd('battle', () => { fn(); b.remove(); toast(L('adOk')); refreshBar(); }); ads.appendChild(b); };
    if (won) offer(L('adDouble'), () => { const sd = S.sides[0]; sd.res.iron += reward.iron || 0; sd.res.wood += reward.wood || 0; S.glory += gl; if (attacking) for (const [k, v] of Object.entries(taken)) sd.res[k] += v; });
    else {
        if (!attacking && Object.keys(taken).length) offer(L('adBack'), () => { for (const [k, v] of Object.entries(taken)) { const h = Math.floor(v / 2); S.sides[0].res[k] += h; S.sides[1].res[k] = Math.max(0, S.sides[1].res[k] - h); } });
        offer(L('adArmy'), () => { const r = S.sides[0].rally; for (let n = 0; n < 5; n++) addSoldier(0, n < 3 ? 'spear' : 'archer', r[0] + (n % 3) * 1.4 - 1.4, r[1] + Math.floor(n / 3) * 1.4); });
    }
    resultWasPaused = S.paused; S.paused = true;
    $('result').classList.add('on');
}
let resultWasPaused = false;
$('res-go').onclick = () => { $('result').classList.remove('on'); S.paused = resultWasPaused; fillMenu(); refreshBar(); };
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

// ---------------------------------------------------------------- rewarded ads
// In the Android app the page calls AndroidAds.showRewarded(tag) and the app answers by calling
// window.onAdReward(tag, true/false). In a browser there is no ad: a short stand-in plays instead.
const pendingAds = {};
// ---- ad spots: the game names the moment, the app decides (caps, which ad unit). See android/ADS-PLAN.md.
//   interstitial breaks: castle_battle_end, war_end, qb_end, raid_end
//   banner: hidden during the opening film and the victory films, shown otherwise
function adSpot(name) { try { if (window.AndroidAds && typeof window.AndroidAds.spot === 'function') window.AndroidAds.spot(name); } catch (e) { /* no ads in this build */ } }
// the banner lives on the menus only: it goes away as soon as a game, the intro or a film is on screen
let bannerOn = null;
setInterval(() => { let on = false; try { on = !!($('start') && $('start').classList.contains('on')) && !intro && !FILM && !$('online').classList.contains('on'); } catch (e) { return; /* still loading */ } if (on !== bannerOn) { bannerOn = on; adBanner(on); } }, 700);
function adBanner(on) { try { if (window.AndroidAds && typeof window.AndroidAds.banner === 'function') window.AndroidAds.banner(!!on); } catch (e) { /* no ads */ } }
function showAd(tag, onReward) {
    if (window.AndroidAds && typeof window.AndroidAds.showRewarded === 'function') {
        pendingAds[tag] = onReward;
        try { window.AndroidAds.showRewarded(tag); } catch (e) { delete pendingAds[tag]; toast(L('adFail'), true); }
        return;
    }
    const el = $('adfake'); let n = 3;
    el.querySelector('b').textContent = L('adPlaying') + ' ' + n;
    el.classList.add('on');
    const iv = setInterval(() => { n--; el.querySelector('b').textContent = L('adPlaying') + ' ' + n; if (n <= 0) { clearInterval(iv); el.classList.remove('on'); onReward(); } }, 1000);
}
window.onAdReward = (tag, ok) => {
    const f = pendingAds[tag]; delete pendingAds[tag];
    if (ok && f) f(); else if (!ok) toast(L('adFail'), true);
};
$('gift').onclick = () => {
    if (S.giftT > 0) { const m = Math.floor(S.giftT / 60), s = Math.floor(S.giftT % 60); toast(L('adWait', `${m}:${String(s).padStart(2, '0')}`)); return; }
    showAd('gift', () => { const r = S.sides[0].res; r.iron += 6; r.wood += 60; r.bricks += 40; S.glory += 1; S.giftT = 240; toast(L('adOk')); refreshBar(); fillMenu(); });
};
$('gift').title = L('adGiftText');

// ---------------------------------------------------------------- the battle view
// the camera rides along with the fighting, low and close, slowly circling
const BH = { keep: 16, tower: 11, mangtower: 11, gate: 10, wall: 7, worship: 12, barracks: 7, armory: 7 };
let cineLift = 0;
let cine = false, cineShot = 0, cineShotT = 0, cineFollow = null, slowT = 0;
function slowMo(sec) { slowT = Math.max(slowT, sec); }
function cineOn() { if (!S.battle) return; cine = true; cam.goal = null; cineShot = 0; cineShotT = 0; cineFollow = null; $('cinebar').classList.add('on'); }
function cineTick(dt) {
    $('cinebtn').style.display = S.battle ? '' : 'none';
    if (!cine) return;
    const B = S.battle;
    if (!B) { cine = false; $('cinebar').classList.remove('on'); return; }
    // one camera for the whole battle: low behind his own men, looking the way they go (at the enemy, or
    // where they march), gliding after them; a man he taps is followed close until he falls
    const att = B.men.filter(p => !p.dead && !p.boarded);
    if (cineFollow && (cineFollow.dead || cineFollow.boarded)) cineFollow = null;
    let mine = B.att === 0 ? att : soldiersOf(0).filter(p => !p.boarded && att.some(o => Math.hypot(o.x - p.x, o.z - p.z) < 45));
    if (!mine.length) mine = soldiersOf(0).filter(p => !p.boarded);
    const foes = S.people.filter(p => !p.dead && p.side !== 0 && (p.role === 'soldier' || p.role === 'lord'));
    const pool = cineFollow ? [cineFollow] : mine.length ? mine : att;
    if (!pool.length) return;
    // the body of the army (the far stragglers do not drag the camera away)
    let mx = 0, mz = 0; for (const p of pool) { mx += p.x; mz += p.z; } mx /= pool.length; mz /= pool.length;
    if (pool.length > 4) { const near = pool.filter(p => Math.hypot(p.x - mx, p.z - mz) < 25); if (near.length) { mx = 0; mz = 0; for (const p of near) { mx += p.x; mz += p.z; } mx /= near.length; mz /= near.length; } }
    // which way they face: the nearest enemy body, else where they are marching
    let ax = null, az = null, bd = 1e9;
    for (const o of foes) { const d = Math.hypot(o.x - mx, o.z - mz); if (d < bd && d < 70) { bd = d; ax = o.x; az = o.z; } }
    if (ax === null || (rally && bd > 30)) {
        if (rally) { ax = rally.targetB.x; az = rally.targetB.z; }
        else { const gb = pool.find(p => p.goalB && p.goalB.alive), g = pool.find(p => p.march && p.march.g); if (gb) { ax = gb.goalB.x; az = gb.goalB.z; } else if (g) { ax = g.march.g.x; az = g.march.g.z; } else { const w = pool.find(p => p.path && p.pi < p.path.length); if (w) { const e = w.path[w.path.length - 1]; ax = e[0]; az = e[1]; } } }
    }
    const k = 1 - Math.exp(-dt * 1.2);
    let tx = mx, tz = mz;
    if (ax !== null) {
        const dx = ax - mx, dz = az - mz, dl = Math.hypot(dx, dz);
        if (dl > 1) {
            const ahead = Math.min(10, dl * 0.4); tx += dx / dl * ahead; tz += dz / dl * ahead;
            const want = Math.atan2(-dx, -dz); let d = want - cam.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
            cam.yaw += d * Math.min(1, dt * 0.9);
        }
    }
    cam.tx += (tx - cam.tx) * k; cam.tz += (tz - cam.tz) * k;
    const fightNear = bd < 18;
    let wantD = cineFollow ? 15 : fightNear ? 20 : 26, wantP = cineFollow ? 0.4 : fightNear ? 0.42 : 0.5;
    // a building between the camera and the men (the keep, a tower, the walls): rise over it instead
    {
        const cp = camera.position; let hid = false;
        for (let t = 0.15; t < 1 && !hid; t += 0.1) {
            const x = cam.tx + (cp.x - cam.tx) * t, z = cam.tz + (cp.z - cam.tz) * t, h = W.groundHeight(cam.tx, cam.tz) + (cp.y - W.groundHeight(cam.tx, cam.tz)) * t;
            const [i, j] = W.cellOf(x, z); if (!W.inGrid(i, j)) continue;
            const o = W.occ[W.idx(i, j)], ob = o >= 0 ? byId.get(o) : null;
            if (ob && ob.alive && !ob.def.moat && !ob.def.bridge && ob.kind !== 'farm' && ob.kind !== 'garden' && h < ob.y + (BH[ob.kind] || 5)) hid = true;
        }
        cineLift = Math.max(0, Math.min(1, cineLift + (hid ? dt * 1.5 : -dt * 0.4)));
        wantP += cineLift * 0.5; wantD += cineLift * 8;
    }
    cam.dist += (wantD - cam.dist) * k; cam.pitch += (wantP - cam.pitch) * k;
    const theirs = soldiersOf(1).filter(p => B.men.includes(p) || Math.hypot(p.x - mx, p.z - mz) < 40).length;
    $('cine-n').textContent = L('bVs', menN(soldiersOf(0).length), menN(theirs));
}
$('cinebtn').onclick = cineOn;
$('cine-x').onclick = () => { cine = false; cineFollow = null; $('cinebar').classList.remove('on'); };
$('alert-cine').onclick = cineOn;

// ---------------------------------------------------------------- upgrades
// the tree: the first row is open from the start, each of the second row opens when the one below it is level 2
const UPS = [['keep', '🏰', 'ux_keep'], ['walls', '🧱', 'ux_walls'], ['spear', '🔱', 'ux_troop'], ['archer', '🏹', 'ux_troop'], ['sword', '⚔️', 'ux_troop'], ['work', '⚒️', 'ux_work'], ['lord', '👑', 'ux_lord'],
    ['armor', '🛡️', 'ux_armor', 'sword'], ['horse', '🐎', 'ux_horse', 'spear'], ['fire', '🔥', 'ux_fire', 'archer'], ['siege', '🐏', 'ux_siege', 'walls'], ['drill', '🥁', 'ux_drill', 'keep']];
const UP_REQ = Object.fromEntries(UPS.filter(u => u[3]).map(u => [u[0], u[3]]));
const upCost = lv => ({ glory: lv, res: { iron: 3 * lv, bricks: 10 * lv } });
function upgrade(key) {
    const lv = S.lv[key] || 1;
    if (UP_REQ[key] && (S.lv[UP_REQ[key]] || 1) < 2) { toast(L('upReq', L('u_' + UP_REQ[key])), true); return; }
    if (lv >= MAXLV) return;
    const c = upCost(lv), sd = S.sides[0];
    if (S.glory < c.glory) { toast(L('upNeed'), true); return; }
    if (!canAfford(0, c.res)) { toast(L('pNoRes'), true); return; }
    S.glory -= c.glory; pay(0, c.res);
    if (coachOn) { tut.upgraded = true; setTimeout(tickGoal, 50); }
    const before = (k) => hpMul(0, k, k === 'lord' ? 0.2 : k === 'keep' || k === 'walls' ? 0.25 : 0.15);
    const m0 = before(key);
    S.lv[key] = lv + 1;
    const m1 = before(key), f = m1 / m0;
    // what stands and who lives now gets stronger too
    for (const b of S.buildings) if (b.side === 0 && b.alive && ((key === 'keep' && b.kind === 'keep') || (key === 'walls' && /wall|gate|tower/.test(b.kind)))) { b.maxHp = Math.round(b.maxHp * f); b.hp = Math.round(b.hp * f); }
    if (!['armor', 'drill', 'work'].includes(key)) for (const p of S.people) if (p.side === 0 && !p.dead && lvKey(troopKey(p)) === key) { p.maxHp = Math.round(p.maxHp * f); p.hp = Math.round(p.hp * f); }
    if (key === 'drill') for (const p of S.people) if (p.side === 0 && !p.dead && p.role === 'soldier') p.speed = TROOPS[p.troop].speed * drillMul(0);
    toast(L('upDone', L('u_' + key), lv + 1));
    // the change shows: the men get their new kit, the castle its banners
    refit(0);
    for (const b of S.buildings) if (b.side === 0) dressBuilding(b);
    if (lv + 1 === 3 || lv + 1 === 5) floatBig(lv + 1 === 5 ? L('eliteNow') : L('vetNow'));
    dust(S.sides[0].keep.x, S.sides[0].keep.y + 6, S.sides[0].keep.z, 10, 2);
    fillMenu(); refreshBar();
}
function rankOf() { const w = S.record.won; return L('rank' + (w >= 10 ? 4 : w >= 6 ? 3 : w >= 3 ? 2 : w >= 1 ? 1 : 0)); }


// ---------------------------------------------------------------- the drama: banners, shakes, rings
function banner(title, sub) {
    const el = $('banner');
    el.querySelector('b').textContent = title; el.querySelector('span').textContent = sub || '';
    el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
}
function floatBig(text) {
    const el = $('bigfloat');
    el.textContent = text; el.classList.remove('on'); void el.offsetWidth; el.classList.add('on');
}
let shakeA = 0;
function shake(a) { shakeA = Math.max(shakeA, a); }
function shakeTick(dt) {
    if (shakeA <= 0.001) return;
    camera.position.x += (Math.random() - 0.5) * shakeA; camera.position.y += (Math.random() - 0.5) * shakeA;
    shakeA *= Math.exp(-dt * 7);
}
// a ring under every chosen soldier, and a gold chevron above the lord
const ringGeo = new THREE.RingGeometry(0.5, 0.68, 20); ringGeo.rotateX(-Math.PI / 2);
const RINGS = 900;   // was 200: with a big army the rest (often the engines, made last) had no ring and looked left out
const rings = new THREE.InstancedMesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#7dff8a', transparent: true, opacity: 0.85, depthWrite: false }), RINGS);
rings.count = 0; rings.frustumCulled = false; rings.renderOrder = 5; scene.add(rings);
const chevGeo = new THREE.ConeGeometry(0.16, 0.3, 4); chevGeo.rotateX(Math.PI);
const chevs = new THREE.InstancedMesh(chevGeo, new THREE.MeshBasicMaterial({ color: '#7dff8a' }), RINGS);
chevs.count = 0; chevs.frustumCulled = false; scene.add(chevs);
function ringsTick() {
    let n = 0;
    if (armySel) {
        const pulse = 1 + Math.sin(clock * 6) * 0.08;
        for (const p of chosenMen()) {
            if (n >= RINGS) break;
            if (p.boarded) continue;
            const big = TROOPS[p.troop].siege ? 2.4 : 1;   // an engine gets a ring round the whole machine
            _m.compose(_v.set(p.x, p.y + 0.06, p.z), _q.identity(), _s.set(pulse * big, 1, pulse * big)); rings.setMatrixAt(n, _m);
            _m.compose(_v.set(p.x, p.y + 2.25 + Math.sin(clock * 4 + p.id) * 0.08, p.z), _q.identity(), _s.set(1, 1, 1)); chevs.setMatrixAt(n, _m);
            n++;
        }
        _s.set(1, 1, 1);
    }
    rings.count = n; chevs.count = n;
    rings.instanceMatrix.needsUpdate = true; chevs.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------- the map of the whole land
// north up: the ground drawn once from the cells, then buildings, men and the view on top
const mini = $('mini'), mctx = mini.getContext('2d');
const MS = 160;
mini.width = mini.height = MS;
const miniGround = document.createElement('canvas');
miniGround.width = miniGround.height = W.N;
{
    const c = miniGround.getContext('2d'), img = c.createImageData(W.N, W.N);
    for (let j = 0; j < W.N; j++) for (let i = 0; i < W.N; i++) {
        const f = W.flags[W.idx(i, j)], [x, z] = W.cellCenter(i, j), h = W.groundHeight(x, z);
        let col;
        if (f & W.F_WATER) col = [62, 104, 112];
        else if (f & W.F_TREE) col = [52, 78, 40];
        else if (f & W.F_IRON) col = [118, 112, 100];
        else if (f & W.F_CLAY) col = [160, 96, 62];
        else { const k = Math.max(0, Math.min(1, (h + 1) / 6)); col = [130 + k * 40, 128 + k * 26, 78 + k * 18]; }
        const o = (j * W.N + i) * 4; img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
    }
    c.putImageData(img, 0, 0);
}
const toMini = (x, z) => [(x + W.HALF) / (W.HALF * 2) * MS, (z + W.HALF) / (W.HALF * 2) * MS];
const SIDE_COL = { ay: '#3f8f4e', cr: '#c0392b' };
let miniT = 0;
function miniTick(dt) {
    miniT -= dt;
    if (miniT > 0 || !S.sides[0]) return;
    miniT = 0.25;
    mctx.imageSmoothingEnabled = true;
    mctx.drawImage(miniGround, 0, 0, MS, MS);
    for (const b of S.buildings) {
        if (!b.alive || b.kind === 'campfire') continue;
        const [x, y] = toMini(b.x, b.z), w = Math.max(2, b.def.w * W.CELL / (W.HALF * 2) * MS), h = Math.max(2, b.def.d * W.CELL / (W.HALF * 2) * MS);
        mctx.fillStyle = S.qb ? S.sides[b.side].col : b.side === 0 ? '#f2d27a' : SIDE_COL[S.sides[1].style];
        if (b.kind === 'keep') { mctx.fillStyle = b.side === 0 ? '#fff2b0' : '#ff7a6a'; }
        mctx.fillRect(x - w / 2, y - h / 2, w, h);
    }
    for (const p of S.people) {
        if (p.dead) continue;
        const [x, y] = toMini(p.x, p.z);
        const war = p.role === 'soldier' || p.role === 'lord';
        mctx.fillStyle = S.qb && war ? S.sides[p.side].col : p.side === 0 ? (war ? '#ffffff' : '#e9dfc0') : (war ? '#ff3b2f' : '#f0a090');
        const r = p.role === 'lord' ? 3 : war ? 1.8 : 1.1;
        mctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // the part of the land on the screen
    // only the part of the screen not covered by the bars, and where the rays really meet the land
    const barR = $('bar').getBoundingClientRect(), dockR = $('dock').getBoundingClientRect();
    const top = Math.min(innerHeight * 0.4, Math.max(0, barR.bottom)), bot = Math.max(innerHeight * 0.6, dockR.top > 0 ? dockR.top : innerHeight);
    const gy = Math.max(0, W.groundHeight(cam.tx, cam.tz));
    const pts = [[0, top], [innerWidth, top], [innerWidth, bot], [0, bot]].map(([cx, cy]) => {
        ndc.set(cx / innerWidth * 2 - 1, -(cy / innerHeight) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        // a plane at the height of the ground in view: as exact as the minimap needs, and no ray through
        // the whole terrain mesh (that cost a stutter four times a second)
        const d = ray.ray.direction, o = ray.ray.origin;
        const t = d.y < -0.01 ? Math.min(400, (o.y - gy) / -d.y) : 400;
        return toMini(o.x + d.x * t, o.z + d.z * t);
    });
    mctx.strokeStyle = 'rgba(255,255,255,0.9)'; mctx.lineWidth = 1.5;
    mctx.beginPath(); pts.forEach(([x, y], i) => i ? mctx.lineTo(x, y) : mctx.moveTo(x, y)); mctx.closePath(); mctx.stroke();
    // the attackers, ringed in red so they are seen from anywhere
    if (attackers.length) {
        mctx.strokeStyle = '#ff3b2f'; mctx.lineWidth = 2;
        const [x, y] = toMini(attackC[0], attackC[1]);
        mctx.beginPath(); mctx.arc(x, y, 9 + Math.sin(clock * 6) * 2, 0, 6.29); mctx.stroke();
    }
}
function miniGo(e) {
    const r = mini.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * W.HALF * 2 - W.HALF, z = (e.clientY - r.top) / r.height * W.HALF * 2 - W.HALF;
    cam.goal = [x, z];
}
mini.addEventListener('pointerdown', e => { e.stopPropagation(); mini.setPointerCapture(e.pointerId); miniGo(e); mini.dataset.down = '1'; });
mini.addEventListener('pointermove', e => { if (mini.dataset.down) { cam.goal = null; const r = mini.getBoundingClientRect(); cam.tx = (e.clientX - r.left) / r.width * W.HALF * 2 - W.HALF; cam.tz = (e.clientY - r.top) / r.height * W.HALF * 2 - W.HALF; } });
mini.addEventListener('pointerup', () => { delete mini.dataset.down; });
$('see-home').onclick = () => { const k = S.sides[0].keep; cam.goal = [k.x + 4, k.z + 4, 52]; };
$('see-foe').onclick = () => { const k = S.sides[1].keep; cam.goal = [k.x, k.z, 60]; toast(L('tWatch', sideName(S.sides[1]))); };

// ---------------------------------------------------------------- the alarm
// while enemy soldiers are near the castle a red bar says how many, with a way to look and to answer
let attackers = [], attackC = [0, 0], alertT = 0;
function alertTick(dt) {
    alertT -= dt;
    if (alertT > 0 || !S.sides[1]) return;
    alertT = 0.5;
    const home = seatOf(0);
    attackers = S.people.filter(p => p.side === 1 && !p.dead && p.role === 'soldier' && (Math.hypot(p.x - home.x, p.z - home.z) < 55 || p.order === 'attack'));
    if (attackers.length) {
        attackC = [attackers.reduce((a, p) => a + p.x, 0) / attackers.length, attackers.reduce((a, p) => a + p.z, 0) / attackers.length];
        $('alert-text').textContent = L('alertTitle', menN(attackers.length));
    }
    $('alert').classList.toggle('on', attackers.length > 0 && !S.over);
}
$('alert-see').onclick = () => { if (attackers.length) cam.goal = [attackC[0], attackC[1], 46]; };
$('alert-def').onclick = () => {
    tut.allDef = true;
    if (!attackers.length) return;
    const n = order(0, 'move', attackC[0], attackC[1]);
    toast(n ? L('aSent', menN(n)) : L('aNone'), !n);
    cam.goal = [attackC[0], attackC[1], 46];
    if (n) setTimeout(cineOn, 700);   // into the battle view at once; «✕» leaves it, the fight goes on
};

// ---------------------------------------------------------------- saving
// The game is written to the browser's storage: every minute, when he pauses, and when the app
// goes to the background. Men at work come back as peasants and find their jobs again.
// training mode: its own save, no enemy waves, and a way to carry the castle into the real game
const TRAIN = q.has('train');
// the online castle: built in peace (no waves), it is the castle the other players see and attack
const ONCASTLE = q.has('oncastle');
const ONLINE_SAVE = 'saladin-oncastle-1';
const SAVE_KEY = TRAIN ? 'saladin-train-1' : ONCASTLE ? ONLINE_SAVE : 'saladin-save-1';
const PEACE = TRAIN || ONCASTLE;
function onlineSave() { try { return JSON.parse(localStorage.getItem(ONLINE_SAVE) || 'null'); } catch (e) { return null; } }
let lastSync = 0;
let wiping = false;   // a fresh training castle: nothing may save the old one on the way out
function saveGame(quiet = true) {
    if (wiping) return false;
    if (!S.sides[0] || S.over || S.qb || S.raid) return false;
    const data = {
        v: 1, n: W.N, map: W.MAP, warN: S.warN || 1, t: S.t, diff: S.diff, goalI, lang: LANG, glory: S.glory, record: S.record, lv: S.lv, battleN: S.battleN, giftT: S.giftT,
        sides: S.sides.map(sd => ({ leader: sd.leader, col: sd.col, style: sd.style, ai: sd.ai, res: sd.res, popularity: sd.popularity, tax: sd.tax, foodT: sd.foodT, armyT: sd.armyT, waveT: sd.waveT,
            plan: sd.plan, buildT: sd.buildT, waves: sd.waves || 0, towerN: sd.towerN || 0, rally: sd.rally, ring: sd.ring || null, lost: sd.lost })),
        buildings: S.buildings.filter(b => b.alive).map(b => [b.side, b.kind, b.i0, b.j0, Math.round(b.hp), +b.rise.toFixed(3), +(b.grow || 0).toFixed(3), b.engine || 0, b.gateMode || 0, b.wallUp ? 1 : 0]),
        people: S.people.filter(p => !p.dead && !p.reserved && p.role !== 'trader').map(p => [p.side, p.role === 'worker' ? 'peasant' : p.role, p.troop, +p.x.toFixed(2), +p.z.toFixed(2), Math.round(p.hp), p.post ? p.post.map(v => +v.toFixed(1)) : null]),
        felled: W.trees.filter(t => !t.alive).map(t => t.id), treeV: W.TREE_LAYOUT
    };
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(data)); } catch (e) { return false; }
    if (!quiet) toast(L('saved'));
    // signed in to the online game: the world sees his castle as it is now (at most every 3 minutes, or at once on a hand save)
    if (ONCASTLE && ON.profile() && S.sides[0] && (!quiet || Date.now() - lastSync > 180e3)) { lastSync = Date.now(); ON.upload(data, S.sides[0].leader || (S.sides[0].style === 'cr' ? 'richard' : 'saladin'), S.sides[0].style || 'ay').catch(() => { lastSync = 0; }); }
    return true;
}
function savedGame() { try { const s = localStorage.getItem(SAVE_KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
function loadGame(data) {
    S.t = data.t;
    S.diff = data.diff || 'normal';
    S.warN = data.warN || 1;
    if (data.lv) { S.glory = data.glory; S.record = data.record; S.lv = data.lv; S.battleN = data.battleN; S.giftT = data.giftT || 0; }
    data.sides.forEach((o, side) => {
        const sd = newSide(side, o.style, o.ai);
        for (const k of Object.keys(RES)) if (typeof o.res[k] !== 'number' || !isFinite(o.res[k])) o.res[k] = 0;
        Object.assign(sd, { res: o.res, popularity: o.popularity, tax: o.tax, foodT: o.foodT, armyT: o.armyT, waveT: o.waveT, plan: o.plan, buildT: o.buildT,
            waves: o.waves, towerN: o.towerN, rally: o.rally, ring: o.ring, lost: o.lost, leader: o.leader, col: o.col });
        S.sides[side] = sd;
    });
    const shift = (W.N - (data.n || 96)) / 2, mapShift = shift * W.CELL;
    if (!shift && data.felled && data.treeV === W.TREE_LAYOUT) for (const id of data.felled) { const t = W.trees[id]; if (t && t.alive) { t.alive = false; forest.userData.fell(t); W.flags[t.k] &= ~W.F_TREE; } }
    for (let [side, kind, i0, j0, hp, rise, grow, engine, gmode, wup] of data.buildings) {
        i0 += shift; j0 += shift;
        if (placeProblem(side, kind, i0, j0) === L('pBuilding')) continue;
        const b = addBuilding(side, kind, i0, j0, true);
        b.hp = hp; b.rise = rise; b.grow = grow;
        if (engine && DEF[engine]) mountEngine(b, engine);
        if (gmode) b.gateMode = gmode;
        if (wup) raiseOnWall(b);
        if (rise < 1) b.mesh.scale.y = 0.02 + rise * 0.98;
        if (kind === 'keep') S.sides[side].keep = b;
        if (kind === 'campfire') S.sides[side].fire = b;
    }
    for (const b of S.buildings) if (b.kind === 'wall') b.mesh.rotation.y = wallTurn(b.i0, b.j0); else if (b.kind === 'gate') b.mesh.rotation.y = gateTurn(b.i0, b.j0, b.def.w, b.def.d);
    for (const sd of S.sides) if (!sd.keep) {   // the keep had fallen: a stand-in so the AI and the camera still have a centre
        const [x, z] = [W.SEATS[sd.id].x, W.SEATS[sd.id].z]; sd.keep = { x, z, y: 0, alive: false, side: sd.id, kind: 'keep', def: DEF.keep };
    }
    for (const [side, role, troop, x, z, hp, post] of data.people) {
        const sd = S.sides[side];
        if (role === 'soldier') { const p = addSoldier(side, troop, x, z); p.hp = hp; if (post) p.post = post; if (TROOPS[troop].siege) addMachine(p); }
        else if (role === 'lord') {
            const p = addPerson(side, 'lord', x, z, TROOPS.lord.fig[sd.style]);
            p.troop = 'lord'; p.maxHp = Math.round(TROOPS.lord.hp * hpMul(side, 'lord', 0.2)); p.hp = hp; p.speed = TROOPS.lord.speed; p.post = post || [x, z]; sd.lord = p;
        } else addPerson(side, 'peasant', x, z);
    }
    spawnDeer();
    goalI = data.goalI || 0;
    $('start').classList.remove('on');
    S.paused = false;
    fillTabs(); fillMenu(); refreshBar();
    $('mapwrap').classList.add('on');
    const k = S.sides[0].keep; cam.tx = k.x + 6; cam.tz = k.z + 6;
}
let autoT = 60;
// leaving the game (home button, another app, screen off) silences it and stops it; coming back carries on.
// A game that was running is paused, so nothing happens while he is away.
let awayPaused = false;
function goAway() {
    try { if (actx && actx.state === 'running') actx.suspend(); } catch (e) { /* no sound */ }
    if (S.sides[0] && !S.over && !S.paused) { awayPaused = true; S.paused = true; }
    saveGame();
}
function comeBack() {
    try { if (actx && actx.state !== 'running' && !document.hidden) actx.resume(); } catch (e) { /* no sound */ }
    if (awayPaused) { awayPaused = false; pause(true); }   // he finds the pause card and carries on when he likes
}
addEventListener('visibilitychange', () => { if (document.hidden) goAway(); else comeBack(); });
addEventListener('blur', () => { if (document.hidden) goAway(); });
window.__appPause = goAway; window.__appResume = comeBack;
// the phone's back button: close what is open, pause a running game, or step back to the main menu;
// false means there is nothing left to close and the app goes to the background
window.__appBack = () => {
    const open = (id) => { const el = document.getElementById(id); return el && el.classList.contains('on') ? el : null; };
    if (S.sides[0] && !S.over) { pause(!S.paused); return true; }
    if (open('qb')) { $('qb').classList.remove('on'); showMenu('main'); return true; }
    if ($('newgame') && $('newgame').style.display !== 'none' && open('start')) { showMenu('main'); return true; }
    if (open('intro')) { const s = $('intro-skip'); if (s) s.click(); return true; }
    return false;
};
addEventListener('pagehide', () => saveGame());
// the pause card
// the dark «preparing the land» card: shown over a heavy step so the screen never goes blank or white
let arriving = false;
try { arriving = !!(sessionStorage.getItem('castlego') || sessionStorage.getItem('loadsave')) || RAID; } catch (e) { /* storage off */ }
function showLoading() { const el = $('loading'); if (el) el.style.display = ''; }
function hideLoading() { const el = $('loading'); if (el) el.style.display = 'none'; }
let loadingHeld = false;   // a castle is opening behind the card: it lifts the card itself
function withLoading(fn) {
    loadingHeld = true;
    showLoading();
    requestAnimationFrame(() => requestAnimationFrame(() => {   // let the card paint first
        try { fn(); } finally { requestAnimationFrame(() => requestAnimationFrame(hideLoading)); }
    }));
}
function pause(on) {
    if (!S.sides[0] || S.over) return;
    S.paused = on;
    $('pause').classList.toggle('on', on);
    if (on) saveGame();
}
$('pausebtn').onclick = () => pause(!S.paused);
// a stopped game must always show why: if it is paused with no card, menu, lesson or ad on the screen
// (a card closed over another one, the lesson opened from the pause card…), it carries on by itself
setInterval(() => {
    if (!S.paused || !S.sides[0] || S.over || document.hidden) return;
    const shown = ['pause', 'result', 'settings', 'tut', 'adfake'].some(id => { const e = $(id); return e && (e.classList.contains('on') || (id === 'adfake' && e.style.display && e.style.display !== 'none')); });
    if (shown || Object.keys(pendingAds).length) return;
    if (awayPaused) { awayPaused = false; pause(true); return; }
    S.paused = false;
}, 700);
$('p-resume').onclick = () => pause(false);
$('p-save').onclick = () => { saveGame(false); };
$('p-move').onclick = () => {
    if (!saveGame()) return;
    let real = null; try { real = localStorage.getItem('saladin-save-1'); } catch (e) { /* storage off */ }
    if (real && !confirm(L('trMoveQ'))) return;
    try {
        const d = JSON.parse(localStorage.getItem('saladin-train-1'));
        d.sides[1].waveT = 0; d.sides[1].waves = 0;
        localStorage.setItem('saladin-save-1', JSON.stringify(d));
        sessionStorage.setItem('loadsave', '1'); sessionStorage.setItem('introSeen', '1');
    } catch (e) { return; }
    toast(L('trMoved'));
    const u = new URL(location.href); u.search = ''; u.hash = ''; setTimeout(() => location.replace(u.href), 700);
};
$('p-moveon').onclick = () => {
    if (!saveGame()) return;
    if (onlineSave() && !confirm(L('trMoveOnQ'))) return;
    try { const d = JSON.parse(localStorage.getItem('saladin-train-1')); localStorage.setItem(ONLINE_SAVE, JSON.stringify(d)); sessionStorage.setItem('introSeen', '1'); } catch (e) { return; }
    toast(L('trMovedOn'));
    const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('oncastle', '1'); setTimeout(() => location.replace(u.href), 700);
};
$('p-trnew').onclick = () => { if (!confirm(L('trNewQ'))) return; wiping = true; try { localStorage.removeItem('saladin-train-1'); sessionStorage.setItem('introSeen', '1'); } catch (e) { /* storage off */ } location.reload(); };
$('p-exit').onclick = () => { if (!S.qb && !S.over) saveGame(); try { sessionStorage.setItem('introSeen', '1'); } catch (e) { /* storage off */ } const u = new URL(location.href); u.search = ''; u.hash = ''; location.href = u.href; };
$('p-help').onclick = () => { $('pause').classList.remove('on'); openLesson(); lessonWasPaused = false; };
{
    const sv = savedGame();
    if (sv && sv.sides) {
        $('cont').style.display = '';
        $('cont-sub').textContent = L('savedAt', Math.max(1, Math.round(sv.t / 60)));
        $('cont').onclick = () => {
            audio();
            // the save as it is now (a war won or lost since the page opened has removed it)
            const sv = savedGame();
            if (!sv || !sv.sides) { $('cont').style.display = 'none'; return; }
            const m = sv.map || 'green';
            if (m !== W.MAP || S.sides[0] || S.buildings.length) {   // another land, or a game already on this page: a clean page first, then the save
                try { sessionStorage.setItem('loadsave', '1'); sessionStorage.setItem('introSeen', '1'); sessionStorage.setItem('mapgo', m); } catch (e) { /* storage off */ }
                const u = new URL(location.href); u.hash = ''; u.searchParams.delete('mode');
                u.searchParams.set('map', m);
                showLoading(); location.replace(u.href); return;
            }
            $('start').classList.remove('on');
            withLoading(() => loadGame(sv));
        };
        try { if (sessionStorage.getItem('loadsave')) { sessionStorage.removeItem('loadsave'); if ((sv.map || 'green') === W.MAP) { arriving = true; $('start').classList.remove('on'); withLoading(() => loadGame(sv)); } } } catch (e) { /* storage off */ }
    }
}

// ---------------------------------------------------------------- the lesson
const LESSON = [['h1t', 'h1', '👑'], ['h2t', 'h2', '🗺️'], ['h3t', 'h3', '🏗️'], ['h4t', 'h4', '📦'], ['h5t', 'h5', '🍞'], ['h6t', 'h6', '⚔️'], ['h7t', 'h7', '🛡️']];
let lessonI = 0, lessonWasPaused = false;
function showLesson(i) {
    lessonI = i;
    const [t, b, ic] = LESSON[i];
    $('tut-ic').textContent = ic;
    $('tut-h').textContent = L(t);
    $('tut-p').textContent = L(b);
    $('tut-dots').innerHTML = LESSON.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('');
    $('tut-next').textContent = i === LESSON.length - 1 ? L('letsGo') : L('next');
    $('tut-skip').textContent = L('skip');
    $('tut').classList.add('on');
}
function openLesson() { lessonWasPaused = S.paused; S.paused = true; showLesson(0); }
function closeLesson() { $('tut').classList.remove('on'); S.paused = lessonWasPaused; try { localStorage.setItem('lesson1', '1'); } catch (e) { /* storage may be off */ } }
$('tut-next').onclick = () => lessonI < LESSON.length - 1 ? showLesson(lessonI + 1) : closeLesson();
$('tut-skip').onclick = closeLesson;
$('help').onclick = openLesson;

// ---------------------------------------------------------------- camera buttons
// for when fingers and the wheel will not do: closer, farther, turn, and back to a steady view
function camStep(k) {
    cam.goal = null;
    if (k === 'in') cam.dist = Math.max(14, cam.dist * 0.8);
    if (k === 'out') cam.dist = Math.min(200, cam.dist * 1.25);
    if (k === 'left') cam.yaw += 0.35;
    if (k === 'right') cam.yaw -= 0.35;
    if (k === 'reset') { const kp = S.sides[0] && S.sides[0].keep; cam.yaw = 0.55; cam.pitch = 0.92; cam.goal = kp ? [kp.x + 6, kp.z + 6, 52] : [cam.tx, cam.tz, 52]; }
}
// the trees: all hidden with one press (and back again); otherwise the ones in the way of a close view step aside
let treesOff = false, seeT = 0;
$('treebtn').title = L('treeBtn');
$('treebtn').onclick = () => { treesOff = !treesOff; forest.visible = !treesOff; $('treebtn').classList.toggle('off', treesOff); toast(L(treesOff ? 'treesOff' : 'treesOn')); };
function seeTick(dt) {
    seeT -= dt; if (seeT > 0) return; seeT = 0.3;
    forest.userData.see(cam.tx, cam.tz, camera.position.x, camera.position.z, !treesOff && (cine || (!!S.battle && cam.dist < 42)));
}
document.querySelectorAll('#camctl [data-cam]').forEach(b => {
    let hold = null;
    const go = () => camStep(b.dataset.cam);
    b.addEventListener('pointerdown', e => { e.preventDefault(); go(); if (b.dataset.cam !== 'reset') hold = setInterval(go, 140); });
    const stop = () => { clearInterval(hold); hold = null; };
    b.addEventListener('pointerup', stop); b.addEventListener('pointerleave', stop); b.addEventListener('pointercancel', stop);
});

// ---------------------------------------------------------------- the main loop
let last = performance.now(), barT = 0, ecoT = 0;
const FIXED = 1 / 30;
let simN = 0;
let acc = 0;
// Smoothness: the sun's shadow is redrawn every other frame, and if the phone still cannot keep up the
// picture steps down by itself (sharper shadows less often, then fewer pixels, then no shadows), never back up
// in the same session, so it does not flicker between levels.
renderer.shadowMap.autoUpdate = false;
const PERF = { lv: 0, ema: 0, slowT: 0, n: 0, every: 2 };
function perfTick(dtMs) {
    PERF.n++;
    // shadows are refreshed every frame while the view moves (else they lag and jump), every few frames when it is still
    if (camMoving > 0) camMoving--;
    if (renderer.shadowMap.enabled && ((camMoving > 0 && !PERF.lazyShadow) || PERF.n % PERF.every === 0)) renderer.shadowMap.needsUpdate = true;
    // a very slow frame counts too (it was skipped as a hiccup over 400 ms, so a phone at 1–2 frames a second
    // never stepped its quality down); only a gap of seconds (the app in the background) is left out
    if (!S.sides[0] || S.paused || document.hidden || dtMs > 4000) return;
    dtMs = Math.min(dtMs, 1000);
    const target = 1000 / fpsCap;
    PERF.ema = PERF.ema ? PERF.ema * 0.95 + dtMs * 0.05 : dtMs;
    PERF.slowT = PERF.ema > target * 1.3 ? PERF.slowT + dtMs / 1000 : Math.max(0, PERF.slowT - dtMs / 2000);
    PERF.fastT = PERF.ema < target * 1.05 ? (PERF.fastT || 0) + dtMs / 1000 : 0;
    if (PERF.fastT > 25 && PERF.lv > 0 && !S.battle && (PERF.ups || 0) < 2) { PERF.fastT = 0; PERF.ups = (PERF.ups || 0) + 1; perfUp(); return; }
    if (PERF.slowT < (S.battle ? 2.5 : 4) || PERF.lv >= 4) return;
    PERF.lv++; PERF.slowT = 0; PERF.ema = 0;
    if (PERF.ratio0 === undefined) { PERF.ratio0 = renderer.getPixelRatio(); PERF.shadow0 = sun.shadow.mapSize.x; }
    if (PERF.lv === 1) { PERF.every = 3; renderer.setPixelRatio(Math.min(renderer.getPixelRatio(), 1.15)); }
    else if (PERF.lv === 2) { renderer.setPixelRatio(1); sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } PERF.every = 4; }
    else if (PERF.lv === 4) renderer.setPixelRatio(0.75);   // the last step: a slightly softer picture, drawn much faster
    // level 3: the shadows are no longer switched off (that rebuilt every material's shader at once and froze a
    // weak phone for seconds in the middle of a battle); they are drawn small and refreshed only now and then
    else { PERF.every = 30; PERF.lazyShadow = true; sun.shadow.mapSize.set(512, 512); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    renderer.setSize(innerWidth, innerHeight);
}
// a long smooth spell (and no battle on) gives one level of the detail back
function perfUp() {
    const lv = PERF.lv; PERF.lv--; PERF.slowT = 0; PERF.ema = 0;
    if (lv === 4) renderer.setPixelRatio(1);
    else if (lv === 3) { PERF.lazyShadow = false; PERF.every = 4; sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    else if (lv === 2) { renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.15)); sun.shadow.mapSize.set(PERF.shadow0 || 2048, PERF.shadow0 || 2048); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } PERF.every = 3; }
    else { renderer.setPixelRatio(PERF.ratio0 || renderer.getPixelRatio()); PERF.every = 2; }
    renderer.setSize(innerWidth, innerHeight);
}
// every building model is drawn once into the shader cache while the land is being prepared, so the first
// house or wall he builds does not freeze the game for a moment while the phone compiles its shaders
function warmShaders() {
    const g = new THREE.Group();
    for (const st of ['ay', 'cr']) for (const k of Object.keys(DEF)) { try { const m = makeBuilding(k, st); m.position.set(cam.tx, -50, cam.tz); g.add(m); } catch (e) { /* a kind with no model */ } }
    scene.add(g);
    const done = () => { scene.remove(g); };
    try { if (renderer.compileAsync) return renderer.compileAsync(scene, camera).then(done, done); renderer.compile(scene, camera); done(); } catch (e) { done(); }
    return Promise.resolve();
}
function frame(now) {
    if (now - last < 1000 / fpsCap - 2) { requestAnimationFrame(frame); return; }
    perfTick(now - last);
    const real = Math.min(0.1, (now - last) / 1000), wall = Math.min(1, (now - last) / 1000);   // wall: the clock on the wall, for the messages
    last = now;
    if (!S.paused && !S.over) {
        acc += real * S.speed;
        let steps = 0;
        // a slow phone runs at most four steps a frame and lets the rest go, instead of falling further behind
        const maxSteps = 4 + Math.ceil(S.speed * 1.2);
        // one fault in a step must never stop the whole game (it used to freeze the screen): note it and go on
        pathFrame = true;
        while (acc >= FIXED && steps < maxSteps) { try { simulate(FIXED); } catch (e) { softErr(e); } acc -= FIXED; steps++; }
        if (steps >= maxSteps) acc = 0;
    }
    try { animate(real); placeCamera(); shakeTick(real); } catch (e) { softErr(e); }
    // nothing to draw anew while a full-screen ad is up; with the game paused and the view still, a few frames
    // a second are enough (the phone's graphics rest under the result card and the menus)
    const idle = S.paused && camMoving <= 0 && !intro && !FILM && !placing;
    if (!adHold && (!idle || PERF.n % 8 === 0)) renderer.render(scene, camera);
    // tell the brand screen the opening film is on screen (two frames drawn), so it can step aside
    if (!window.__introDrawn) { const io = document.getElementById('intro'); if (!io || io.classList.contains('on') || S.sides[0]) { introFrames++; if (introFrames >= 2) window.__introDrawn = true; } }
    barT -= real;
    if (barT <= 0 && S.sides[0]) { barT = 0.5; fitBar(); refreshBar(); tickGoal(); if (!S.qb && PR.bank() > 0) { const gl = PR.takeBank(); S.glory += gl; toast(L('bankIn', gl)); } }
    if (!S.paused && !S.over && S.sides[0]) { autoT -= real; if (autoT <= 0) { autoT = 30; saveGame(); } }
    toastT -= wall; if (toastT <= 0) $('toast').className = '';
    requestAnimationFrame(frame);
}
let adHold = false;
let adHoldT = 0;
window.__adHold = (on) => { adHold = !!on; clearTimeout(adHoldT); if (adHold) adHoldT = setTimeout(() => { adHold = false; }, 90000); };   // never stuck dark if the ad's close is missed
const softSeen = new Set();
function softErr(e) { const k = String(e && e.message); if (softSeen.has(k)) return; softSeen.add(k); console.error(e); try { if (window.__crash) window.__crash(e); } catch (_) {} }
function simulate(dt) {
    S.t += dt; simN++;
    raidTick();
    pathTick();
    abilityAI(dt);
    if (!S.qb) battleTick(dt);
    if (S.giftT > 0) S.giftT -= dt;
    ecoT += dt;
    if (ecoT >= 0.25) { if (!S.qb) { for (let s = 0; s < 2; s++) economyTick(s, ecoT); aiTick(1, ecoT); } ecoT = 0; }
    qbTick(dt);
    // buildings rise, crops grow, workshops burn
    for (const b of S.buildings) {
        if (b.rise < 1) {
            b.rise = Math.min(1, b.rise + dt / (b.kind === 'wall' ? 1.2 : 3.5));
            b.mesh.scale.y = 0.02 + b.rise * 0.98;
            if (Math.random() < dt * 6) dust(b.x + (Math.random() - 0.5) * b.def.w * 2, b.y + 0.3, b.z + (Math.random() - 0.5) * b.def.d * 2, 1, 0.5);
        }
        if (b.kind === 'sheepfold' && b.worker && b.grow < 1) b.grow = Math.min(1, b.grow + dt / 30);
        if ((b.kind === 'farm' || b.kind === 'garden') && b.worker && b.worker.fig.name === 'farmer' && b.grow < 1) b.grow = Math.min(1, b.grow + dt / (b.kind === 'garden' ? 26 : 32));
        if (b.busy > 0) b.busy -= dt;
    }
    const foes = S.sides.map((_, i) => enemiesOf(i));
    for (const b of S.buildings) { if (b.kind === 'tower' || b.kind === 'keep') towerTick(b, dt, foes); else if (b.def.heavy || b.engine) heavyTick(b, dt, foes); if (b.def.gate) gateTick(b, dt, foes); }
    for (let sdI = 0; sdI < S.sides.length; sdI++) {
        const lord = S.sides[sdI].lord;
        if (!lord || lord.dead) continue;
        const close = foes[sdI].some(o => Math.hypot(o.x - lord.x, o.z - lord.z) < 11);
        if (!close) lord.hp = Math.min(lord.maxHp, lord.hp + 6 * dt);
        if (sdI === 0 && lord.hp < lord.maxHp * 0.4 && S.t - (S.lordNote || -99) > 25) { S.lordNote = S.t; toast(L('lordLow'), true); }
    }
    const lodOn = S.speed >= 2 || S.people.length > 160, dt0 = dt, lodR = cam.dist * 1.5 + 45;
    for (const p of S.people) {
        let dt = dt0;
        if (lodOn && !p.dead && !p.target && !p.onWall && !p.boarded && Math.abs(p.x - cam.tx) + Math.abs(p.z - cam.tz) > lodR) {
            p.lodAcc = (p.lodAcc || 0) + dt0;
            if (p.lodK === undefined) p.lodK = Math.random() < 0.5 ? 0 : 1;
            if ((simN + p.lodK) % 2) continue;
            dt = Math.min(p.lodAcc, 0.12); p.lodAcc = 0;
        } else if (p.lodAcc) { dt = dt0 + Math.min(p.lodAcc, 0.1); p.lodAcc = 0; }
        if (p.dead) {
            p.deadT += dt;
            p.fig.fallen = Math.min(1, p.deadT * 2);
            if (p.gone || p.deadT > 12) p.remove = true;
            continue;
        }
        if (p.burn > 0) { p.burn -= dt; hurt(p, 5 * dt, p.burnBy); if (Math.random() < dt * 6) puff(p.x, p.y + 1.2, p.z, 0.6, 1, 0.6, 1); if (p.dead) continue; }
        if (p.role === 'soldier' || p.role === 'lord') soldierTick(p, dt, foes[p.side]);
        else if (p.role === 'worker') {
            if (!stepPerson(p, dt)) {
                if (p.fig.name === 'peasant' && p.home) setFig(p, p.home.def.job);
                planJob(p);
            }
            // a worker caught by an enemy runs for home
            fleeCheck(p, foes[p.side], dt);
        } else if (p.role === 'trader') traderTick(p, dt);
        else { peasantTick(p, dt); fleeCheck(p, foes[p.side], dt); }
    }
    if (S.people.some(p => p.remove)) {
        for (const p of S.people) if (p.remove) { crowd.remove(p.fig); if (p.machine) scene.remove(p.machine); }
        S.people = S.people.filter(p => !p.remove);
    }
    // at high speed or with a great crowd the men are kept apart every other step (with a firmer push)
    const sepHalf = S.speed >= 2 || S.people.length > 200;
    if (!sepHalf || simN % 2 === 0) separate(sepHalf ? 1.5 : 1);
    tickDeer(dt);
    tickArrows(dt);
}
function fleeCheck(p, foes, dt) {
    p.fleeT = (p.fleeT || 0) - dt;
    if (p.fleeT > 0) return;
    p.fleeT = 1;
    for (const o of foes) {
        if (o.role !== 'soldier') continue;
        if (Math.hypot(o.x - p.x, o.z - p.z) < 6) {
            const k = S.sides[p.side].keep;
            p.queue.unshift(A.walk(k.x + (Math.random() - 0.5) * 6, k.z + 8 * (p.side ? -1 : 1)));
            p.act = null;
            return;
        }
    }
}
// men do not stand inside each other
function separate(kp = 1) {
    const list = S.people.filter(p => !p.dead && !p.onWall && !p.climb && (p.role === 'soldier' || p.role === 'lord'));
    // men are sorted into metre squares and only neighbours are compared (all pairs grew with the square of the army)
    const grid = new Map(), key = (x, z) => ((x + 512) | 0) * 4096 + ((z + 512) | 0);
    for (const p of list) { const k = key(p.x, p.z); const c = grid.get(k); if (c) c.push(p); else grid.set(k, [p]); const [ci, cj] = W.cellOf(p.x, p.z); p._wade = W.inGrid(ci, cj) && !!(W.flags[W.idx(ci, cj)] & (W.F_FORD | W.F_WATER)); }
    const pairs = [];
    for (const a of list) {
        const ax0 = (a.x + 512) | 0, az0 = (a.z + 512) | 0;
        for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) {
            const c = grid.get((ax0 + u) * 4096 + az0 + v); if (!c) continue;
            for (const b of c) if (b.id > a.id) pairs.push(a, b);
        }
    }
    for (let q = 0; q < pairs.length; q += 2) {
        const a = pairs[q], b = pairs[q + 1];
        // men wading a ford or crossing a bridge file through close together instead of shoving each other
        // sideways into the deep water (that was the jostling at every crossing)
        if ((a._wade || b._wade) && a.side === b.side) continue;
        const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
        if (d > 0.001 && d < 0.75) {
            // two men on the move slip past each other sideways instead of shoving to a stop
            const am = a.fig.walk > 0.5, bm = b.fig.walk > 0.5;
            const push = Math.min(0.3, (0.75 - d) * (am && bm ? 0.18 : 0.4) * kp);
            let nx = dx / d, nz = dz / d;
            // only two men walking head-on into each other step aside; men going the same way just keep apart
            const headOn = Math.cos(a.rot - b.rot) < -0.4;
            if (am && bm && a.side === b.side && headOn) { const sx = -Math.cos(a.rot), sz = Math.sin(a.rot); const s = Math.sign(nx * sx + nz * sz) || 1; nx = sx * s; nz = sz * s; }
            const wa = am && !bm ? 0.3 : 1, wb = bm && !am ? 0.3 : 1;
            const ax = a.x - nx * push * wa, az = a.z - nz * push * wa, bx = b.x + nx * push * wb, bz = b.z + nz * push * wb;
            if (!solidFor(a, ax, az) || solidFor(a, a.x, a.z)) { a.x = ax; a.z = az; }
            if (!solidFor(b, bx, bz) || solidFor(b, b.x, b.z)) { b.x = bx; b.z = bz; }
        }
    }
}
let clock = 0, stockT = 0, regrowT = 6, wetNow = 0, coverNow = 0.4, wasNight = false, wasWet = false;
function animate(dt) {
    clock += dt;
    water.userData.tick(clock);
    forest.userData.tick(dt * (S.paused ? 0 : S.speed));
    seeTick(dt);
    if (S.sides[0] && !S.paused && !S.qb) { chopTick(dt * S.speed); patrolTick(dt * S.speed); prodTick(dt * S.speed); }
    regrowT -= dt * (S.paused ? 0 : S.speed);
    if (regrowT <= 0) {
        regrowT = 6;
        for (const t of W.trees) {
            if (t.alive || t.grow !== undefined || t.claimed) continue;
            t.downT = (t.downT || 0) + 6;
            if (t.downT < 200 || Math.random() > 0.15) continue;
            if (W.occ[t.k] >= 0) continue;   // a building stands there now
            t.downT = 0; forest.userData.regrow(t);
        }
        // a sapling that has grown past half becomes wood again for the woodcutters
        for (const t of forest.userData.growing) if (!t.alive && t.grow > 0.6) { t.alive = true; W.flags[t.k] |= W.F_TREE; }
    }
    seasonTick(dt);
    for (const p of S.people) {
        const f = p.fig;
        f.x = p.x; f.y = p.y; f.z = p.z; f.rot = p.rot; f.carry = p.carry;
    }
    syncMachines(dt);
    crowd.update(camera);
    heroes.enabled = pref('quality', 'high') !== 'low';
    heroes.tick(crowd, { x: cam.tx, z: cam.tz }, cam.dist);
    beasts.deer(S.deer, dt);
    if (slowT > 0) slowT -= dt;
    const sdt = dt * (S.paused ? 0 : S.speed) * (slowT > 0 ? 0.3 : 1);
    graze(sheep, sdt, W); graze(camels, sdt, W);
    beasts.sheep(sheep, dt); beasts.camel(camels, dt);
    fishes.tick(sdt, (x, z) => { if (Math.abs(x - cam.tx) < 40 && Math.abs(z - cam.tz) < 40) { for (let i = 0; i < 4; i++) puff(x, W.WATER_Y + 0.15, z, 0.35, 0.7, 0.8, 0); if (actx && Math.random() < 0.4) SND.splash(x, z); } });
    boatsTick(sdt);
    ferryTick(sdt); rallyTick(sdt);
    caravanTick(sdt);
    for (let i = 0; i < harbour.length; i++) { harbour[i].position.y = W.WATER_Y - 0.3 + Math.sin(clock * 0.9 + i) * 0.12; harbour[i].rotation.z = Math.sin(clock * 0.7 + i * 2) * 0.03; }
    // the weather follows the season: clear summers, rain in the winter
    const season = Math.floor(S.t / 300) % 4;
    const wetWant = W.CFG.dust ? 0 : season === 3 ? 0.85 : season === 2 ? 0.15 : 0, coverWant = [0.45, 0.2, 0.7, 1][season];
    wetNow += (wetWant - wetNow) * Math.min(1, dt * 0.3); coverNow += (coverWant - coverNow) * Math.min(1, dt * 0.3);
    weather.tick(dt, cam.tx, cam.tz, S.sides[0] ? wetNow : 0, coverNow);
    // a sandstorm now and then on the dry fields, and once in a while in the summer of the castle game
    if (S.sides[0] && !S.paused) {
        const dry = W.CFG.dust || (!S.qb && season === 1);
        if (stormLeft > 0) { stormLeft -= sdt; if (stormLeft <= 0) toast(L('stormEnd')); }
        else if (dry && (stormT -= sdt) <= 0) { stormT = (W.CFG.dust ? 110 : 400) + Math.random() * 120; if (W.CFG.dust || Math.random() < 0.4) { stormLeft = 35; banner('🌪️ ' + L('storm'), L('stormSub')); } }
    }
    stormK += ((stormLeft > 0 ? 1 : 0) - stormK) * Math.min(1, dt * 0.5);
    // dusk and dawn are told once each, the rain too: they change the battle
    if (S.sides[0] && !S.paused) {
        const isNight = nightK > 0.5, isWet = wetNow > 0.5;
        if (isNight !== wasNight) { wasNight = isNight; if (S.t > 5) toast(isNight ? L('nightOn') : L('dayOn')); }
        if (isWet !== wasWet) { wasWet = isWet; if (S.t > 5 && isWet) toast(L('rainOn')); }
    }
    dustStorm.tick(dt, stormK, cam.tx, cam.tz, Math.max(0, W.groundHeight(cam.tx, cam.tz)));
    if (stormK > 0.01) { scene.fog.color.lerp(SAND, stormK * 0.85); scene.background = scene.fog.color; }
    // the stores show what is in them: each side's goods shared out over its stores of that kind
    stockT -= dt;
    if (stockT <= 0) {
        stockT = 0.4;
        for (let side = 0; side < S.sides.length; side++) {
            const sd = S.sides[side];
            for (const kind of ['stockpile', 'granary', 'armory']) {
                const list = S.buildings.filter(b => b.side === side && b.kind === kind && b.alive);
                if (!list.length) continue;
                for (const [r, st] of Object.entries(STORE_OF)) if (st === kind) {
                    const each = Math.max(0, sd.res[r] || 0) / list.length;
                    for (const b of list) setStock(b.mesh, r, each);
                }
            }
        }
    }
    // fires flicker, sails turn, flags stir, chimneys smoke while the work is on
    for (const b of S.buildings) {
        const u = b.mesh.userData;
        if (b.hp < b.maxHp * 0.5 && b.rise >= 1 && Math.random() < dt * 4 && cam.dist < 120) puff(b.x + (Math.random() - 0.5) * b.def.w, b.y + 2.5 + Math.random() * 2, b.z + (Math.random() - 0.5) * b.def.d, 1.3, 5, 0.85, 0, 0.2, 0);
        const working = b.busy > 0 || b.kind === 'campfire' || (b.kind === 'house' && Math.random() < 0.3);
        if (u.fire) { u.fire.visible = working || b.kind === 'campfire'; u.fire.scale.setScalar(0.85 + Math.sin(clock * 17 + b.id) * 0.12 + Math.random() * 0.06); }
        if (u.arm) { b.fireT = Math.max(0, (b.fireT || 0) - dt * 0.7); const f = b.fireT; u.arm.rotation.x = f > 0.75 ? -0.55 + (1 - f) * 4 * 1.75 : -0.55 + f / 0.75 * 1.75; u.ammo.visible = !(f > 0.1 && f < 0.95); if (b.aimRot !== undefined) { const tm = u.turn || b.mesh, want = b.aimRot + Math.PI - (u.turn ? b.mesh.rotation.y : 0), dd = Math.atan2(Math.sin(want - tm.rotation.y), Math.cos(want - tm.rotation.y)); tm.rotation.y += dd * Math.min(1, dt * 3); } }
        if (u.aim && b.aimRot !== undefined) { const want = b.aimRot - b.mesh.rotation.y; const dd = Math.atan2(Math.sin(want - u.aim.rotation.y), Math.cos(want - u.aim.rotation.y)); u.aim.rotation.y += dd * Math.min(1, dt * 5); b.fireT = Math.max(0, (b.fireT || 0) - dt); u.ammo.visible = b.fireT < 0.5; }
        if (u.sails && b.busy > 0) u.sails.rotation.z -= dt * 1.6 * S.speed;
        if (u.flags) for (const fl of u.flags) fl.rotation.y = Math.sin(clock * 1.7 + b.id) * 0.25;
        if (u.smoke && working && Math.random() < dt * 3.5 && cam.dist < 120) {
            for (const s of u.smoke) { _v.copy(s).applyMatrix4(b.mesh.matrixWorld); puff(_v.x, _v.y, _v.z, 1.0, 4.5, 0.9, 0, (Math.random() - 0.5) * 0.2, (Math.random() - 0.5) * 0.2); }
        }
        if (u.crop) {
            const g = b.grow;
            if (u.leafy) {
                u.crop.scale.set(0.3 + g * 0.7, 0.15 + g * 0.85, 0.3 + g * 0.7);
                u.fruit.visible = g > 0.45; u.fruit.scale.setScalar(Math.max(0.01, (g - 0.45) / 0.55));
                u.fruitMat.color.setRGB(0.35 + g * 0.45, 0.55 - g * 0.33, 0.15);
            } else {
                u.crop.scale.set(1, 0.08 + g * 0.92, 1);
                u.cropMat.color.setRGB(0.42 + g * 0.36, 0.5 + g * 0.17, 0.22 + g * 0.08);
            }
        }
        if (b.fallT !== undefined) {
            b.fallT += dt;
            b.mesh.position.y = b.y + (b.lift || 0) - b.fallT * 2.2; b.mesh.rotation.z = Math.sin(b.id) * b.fallT * 0.05;
            if (b.fallT > 3) { scene.remove(b.mesh); b.fallT = undefined; }
        }
    }
    // a ruined building is gone from the list but still sinks
    for (const b of ruins) { /* reserved */ void b; }
    tickSmoke(dt);
    tickFloaters(dt);
    if (markerT > 0) { markerT -= dt; markerMesh.material.opacity = Math.min(1, markerT); markerMesh.scale.setScalar(1 + (1.2 - markerT) * 0.4); if (markerT <= 0) markerMesh.visible = false; }
    smokeMat.uniforms.uH.value = innerHeight;
    if (placing && placing.ghosts.length && !DEF[placing.kind].line) {
        const g = placing.ghosts[0], k = 1 - Math.exp(-dt * 16);
        g.position.lerp(ghostAim, k);
    }
    for (const bc of beacons) if (bc.visible) { const p = 0.75 + Math.sin(clock * 4) * 0.25; bc.userData.beam.material.opacity = 0.14 + p * 0.12; bc.userData.beam.scale.set(p, 1, p); }
    if (arrow.visible) {
        const base = placing && placing.ghosts.length && !DEF[placing.kind].line ? placing.ghosts[0].position : ghostAim;
        arrow.position.set(base.x, base.y + ghostTop + 0.8 + Math.abs(Math.sin(clock * 3.2)) * 0.9, base.z);
        arrow.rotation.y += dt * 1.5;
        foot.position.set(base.x, base.y + 0.12, base.z);
    }
    // a building dragged to the edge of the screen moves the view along
    if (dragAt) {
        const m = 46, sp = cam.dist * 0.9 * dt;
        let ex = 0, ey = 0;
        if (dragAt[0] < m) ex = -1; else if (dragAt[0] > innerWidth - m) ex = 1;
        if (dragAt[1] < m + 40) ey = -1; else if (dragAt[1] > innerHeight - m - 120) ey = 1;
        if (ex || ey) {
            const sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
            cam.tx += (ex * cy + ey * sy) * sp; cam.tz += (-ex * sy + ey * cy) * sp;
            const p = groundAt(dragAt[0], dragAt[1] - 34); if (p) aimAt(p);
        }
    }
    if (filmTick(dt)) { /* the film holds the camera */ }
    else if (cam.goal) {
        const k = 1 - Math.exp(-dt * 4);
        cam.tx += (cam.goal[0] - cam.tx) * k; cam.tz += (cam.goal[1] - cam.tz) * k;
        if (cam.goal[2]) cam.dist += (cam.goal[2] - cam.dist) * k;
        if (Math.hypot(cam.goal[0] - cam.tx, cam.goal[1] - cam.tz) < 0.3) cam.goal = null;
    }
    miniTick(dt);
    alertTick(dt);
    cineTick(dt);
    soundTick(dt);
    ringsTick(); teamRingsTick();
    introTick(dt);
}
const ruins = [];
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
placeCamera();
await W.loadStep(0.95);
// the loading card stays up until the shaders are built and two frames are drawn, so he never sees a dark,
// half-built scene, and it never drops and comes back when the game opens straight into a castle
{
    const lift = () => { if (!arriving && !loadingHeld) requestAnimationFrame(() => requestAnimationFrame(hideLoading)); };
    Promise.race([warmShaders(), new Promise(r => setTimeout(r, 1500))]).then(lift, lift);
}
requestAnimationFrame(frame);
window.__gameReady = true;
// ---------------------------------------------------------------- the opening
// A dark screen and a tap (which also wakes the sound), then the camera flies in over the land at
// dawn: the wind, a column of horsemen and spearmen marching under their banners, a few lines of the
// story, and the name in gold over the castle ground. Once per launch; a tap on "skip" ends it.
// the flight is laid out round the player's castle ground
const IS = W.SEATS[0];
const INTRO = [
    { t: 0, tx: IS.x + 6, tz: IS.z - 16, dist: 135, pitch: 0.34, yaw: -0.75 },
    { t: 5, tx: IS.x - 16, tz: IS.z - 2, dist: 55, pitch: 0.22, yaw: -0.3 },
    { t: 10, tx: IS.x - 6, tz: IS.z - 2, dist: 20, pitch: 0.12, yaw: 0.9 },
    { t: 14, tx: IS.x, tz: IS.z, dist: 70, pitch: 0.45, yaw: 1.2 },
    { t: 17, tx: IS.x, tz: IS.z, dist: 90, pitch: 0.58, yaw: 1.45 }
];
const INTRO_LINES = [[1.2, 'in1'], [5.2, 'in2'], [9.6, 'in3']];
let intro = null;
function introWanted() {
    if (QB || RAID || q.has('auto') || q.has('nointro')) return false;
    try { if (sessionStorage.getItem('resume') || sessionStorage.getItem('introSeen')) return false; } catch (e) { return false; }
    return true;
}
let introFrames = 0;
function startIntro() {
    try { sessionStorage.setItem('introSeen', '1'); } catch (e) { /* storage off */ }
    audio();
    adBanner(false);
    document.body.classList.add('intro');
    $('intro-tap').classList.add('gone');
    // the column: horsemen in front, spearmen and archers behind, marching east along the valley
    const men = [];
    const kinds = ['ay-cav', 'ay-cav', 'ay-spear', 'ay-spear', 'ay-spear', 'ay-archer', 'ay-sword', 'ay-lord'];
    for (let r = 0; r < 14; r++) for (let c = 0; c < 5; c++) {
        const k = r === 0 && c === 2 ? 'ay-lord' : r < 3 ? 'ay-cav' : kinds[2 + ((r + c) % 5)];
        const x = IS.x - 24 - r * 2.6 + (Math.random() - 0.5) * 0.6, z = IS.z - 2 + (c - 2) * 1.8 + (Math.random() - 0.5) * 0.5;
        const f = crowd.add(k, x, W.groundHeight(x, z), z);
        f.rot = Math.PI / 2; f.walk = 1; f.pose = k === 'ay-archer' ? 'stand' : 'guard';
        men.push(f);
    }
    intro = { t: 0, t0: performance.now(), men, li: 0, title: false, hoofT: 0 };
    sun.color.copy(SUN_DUSK); sun.intensity = 2.2;
}
function endIntro() {
    if (!intro) return;
    for (const f of intro.men) crowd.remove(f);
    intro = null;
    document.body.classList.remove('intro');
    $('intro').classList.add('done');
    setTimeout(() => $('intro').remove(), 900);
    sun.color.copy(SUN_DAY); sun.intensity = 2.9;
    cam.tx = seatOf(0).x + 6; cam.tz = seatOf(0).z + 6; cam.dist = 52; cam.yaw = 0.55; cam.pitch = 0.92;
    if (!firstTimeTraining()) $('start').classList.add('on');
}
const ease = t => t * t * (3 - 2 * t);
function introTick(dt) {
    if (!intro) return;
    const I = intro; const t1 = (performance.now() - I.t0) / 1000; dt = Math.min(0.25, t1 - I.t); I.t = t1;
    let a = INTRO[0], b = INTRO[INTRO.length - 1];
    for (let i = 0; i < INTRO.length - 1; i++) if (I.t >= INTRO[i].t && I.t < INTRO[i + 1].t) { a = INTRO[i]; b = INTRO[i + 1]; break; }
    const k = b === a ? 1 : ease(Math.min(1, Math.max(0, (I.t - a.t) / (b.t - a.t))));
    for (const key of ['tx', 'tz', 'dist', 'pitch', 'yaw']) cam[key] = a[key] + (b[key] - a[key]) * k;
    // in the middle of the flight the camera rides beside the head of the column
    const ride = Math.max(0, 1 - Math.abs(I.t - 10) / 3.5);
    if (ride > 0) { const hx = I.men[0].x + 3; cam.tx = cam.tx * (1 - ride) + hx * ride; }
    // the column marches, raising dust
    for (const f of I.men) {
        f.x += dt * (f.k.mounted ? 2.1 : 1.9); f.y = W.groundHeight(f.x, f.z); f.phase += dt * (f.k.mounted ? 7 : 6);
        if (Math.random() < dt * 0.5) puff(f.x - 0.8, f.y + 0.2, f.z, 0.8, 1.6, 0.3, 1);
    }
    if ((I.hoofT -= dt) <= 0 && I.t > 6 && I.t < 13) { I.hoofT = 0.35 + Math.random() * 0.3; SND.hooves(I.men[0].x, I.men[0].z, true); }
    // the lines of the story, then the name
    if (I.li < INTRO_LINES.length && I.t >= INTRO_LINES[I.li][0]) {
        const el = $('intro-line'); el.classList.remove('on'); void el.offsetWidth;
        el.textContent = L(INTRO_LINES[I.li][1]); el.classList.add('on'); I.li++;
    }
    if (!I.title && I.t >= 14) {
        I.title = true; $('intro-line').classList.remove('on'); $('intro-title').classList.add('on');
        fx('crash', cam.tx, cam.tz, 0.35, () => SND.crash(cam.tx, cam.tz));
    }
    if (I.t >= 17) endIntro();   // the name holds three seconds, then straight on (it used to hang on for six)
}
$('intro-skip').onclick = (e) => { e.stopPropagation(); endIntro(); };
$('intro-tap').onclick = () => startIntro();
if (introWanted()) {
    cam.tx = INTRO[0].tx; cam.tz = INTRO[0].tz; cam.dist = INTRO[0].dist; cam.pitch = INTRO[0].pitch; cam.yaw = INTRO[0].yaw;
    if (window.__boxgamesSplash) {
        // brand first, film second: no title card in between; a tap during the brand still wakes the sound
        addEventListener('pointerdown', () => audio(), { once: true, capture: true });
        const begin0 = () => { $('intro').classList.add('on'); startIntro(); };
        if (window.__boxgamesSplash === 'done') begin0();
        else document.addEventListener('boxgames-splash-done', begin0, { once: true });
    } else {
        $('intro').classList.add('on');
    }
}
else { $('intro').remove(); if (!arriving && !(QB || q.has('auto')) && firstTimeTraining()) { /* off to the lesson */ } else if (!arriving) $('start').classList.add('on'); }
if (QB) document.body.classList.add('qbmode');
if (q.has('auto') && !QB) begin(q.get('auto') === 'cr' ? 'cr' : 'ay');
if (!QB && !q.has('auto')) { try { const cg = JSON.parse(sessionStorage.getItem('castlego') || 'null'); if (cg) { sessionStorage.removeItem('castlego'); castleMe = cg.me; castleFoe = cg.foe; castleMap = W.MAP; $('start').classList.remove('on'); withLoading(() => begin(null, cg.me, cg.foe)); } } catch (e) { /* a broken note */ } }
if (QB) { try { const go = JSON.parse(sessionStorage.getItem('qbgo') || 'null'); if (!go) { $('start').classList.remove('on'); openArmyPick(); } if (go) { qbMe = go.me; qbFoes = go.foes; qbAlly = go.ally || 'ffa'; $('start').classList.remove('on'); beginQuick(); } } catch (e) { /* a broken note: the start card stays */ } }
else if (RAID) {
    let r = null; try { r = JSON.parse(sessionStorage.getItem('raid') || 'null'); } catch (e) { r = null; }
    if (r && r.data) { try { sessionStorage.removeItem('raid'); } catch (e) { /* storage off */ } withLoading(() => raidBegin(r)); }
    else { const u = new URL(location.href); u.search = ''; location.replace(u.href); }
}
else { let r = null; try { r = sessionStorage.getItem('resume'); sessionStorage.removeItem('resume'); } catch (e) { /* storage may be off */ } if (r) { const sv = savedGame(); if (sv) loadGame(sv); } }
try { if (sessionStorage.getItem('openOnline') && !QB && !RAID) { sessionStorage.removeItem('openOnline'); setTimeout(openOnline, 0); } } catch (e) { /* storage off */ }

// a test hook: lets a script look at the state and step the clock
window.__game = { animate, camera, startFerry, loadShip, sailShip, unloadShip, cineOn, get rally() { return rally; }, get cine() { return cine; }, filmT: () => (FILM ? FILM.t : -1), filmSkip: (s) => { if (FILM) FILM.t += s; }, continueWar, renderer, scene, troopPortrait, TROOPS, upgrade, castleFalls, S, cam, begin, simulate, order, train, addSoldier, addMachine, useAbility, startPlace, commitPlace, placeProblem, addBuilding, findSpot, W, frameOnce: () => { animate(0.016); placeCamera(); renderer.render(scene, camera); } };

// ---- news from the online world when the game opens, and the phone's reminders
(async () => {
    const p = ON.profile();
    try { if (window.AndroidNotify) window.AndroidNotify.setup(p ? p.id : '', JSON.stringify({ title: L('ntTitle'), attacked: L('ntAttacked'), held: L('ntHeld'), daily: [L('ntDaily1'), L('ntDaily2'), L('ntDaily3'), L('ntDaily4')] })); } catch (e) { /* an old app */ }
    if (!p) return;
    const m = await ON.me().catch(e => { if (e.httpStatus === 404 && e.message === 'no such player') ON.forgetDeleted(p.id); return null; }); if (!m || !m.attacks) return;
    let seen = 0; try { seen = +localStorage.getItem('saladin-att-seen') || 0; } catch (e) { /* storage off */ }
    const fresh = m.attacks.filter(a => a.at > seen);
    if (!fresh.length) return;
    try { localStorage.setItem('saladin-att-seen', String(fresh[0].at)); } catch (e) { /* storage off */ }
    fresh.slice(0, 3).reverse().forEach((a, n) => setTimeout(() => toast(a.won ? L('ntAttacked', a.name) : L('ntHeld', a.name)), 1500 + n * 3500));
})();

// ---- training mode opens straight into its own castle: the saved one, or a new one with the coach
$('mm-train').onclick = () => { audio(); try { sessionStorage.setItem('introSeen', '1'); } catch (e) { /* storage off */ } const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('train', '1'); showLoading(); location.href = u.href; };
try { if (localStorage.getItem('saladin-train-1')) $('mm-train-sub').textContent = L('mmTrainCont'); } catch (e) { /* storage off */ }
if (ONCASTLE) {
    document.body.classList.add('oncastle');
    const pr = ON.profile();
    $('trainbadge').textContent = pr && pr.ready ? L('ocBadgeWar') : L('ocBadgeBuild');
    const sv = savedGame();
    $('start').classList.remove('on');
    if (sv && sv.sides) withLoading(() => loadGame(sv));
    else { const sv1 = (() => { try { return JSON.parse(localStorage.getItem('saladin-save-1') || 'null'); } catch (e) { return null; } })(); begin(sv1 && sv1.sides && sv1.sides[0].style === 'cr' ? 'cr' : (chosen === 'cr' ? 'cr' : 'ay')); }
}
if (TRAIN) {
    document.body.classList.add('trainmode');
    const sv = savedGame();
    $('start').classList.remove('on');
    if (sv && sv.sides) withLoading(() => { loadGame(sv); if (goalI < GOALS.length) startCoach(true); });
    else begin(chosen === 'cr' ? 'cr' : 'ay');
}

// ---- live: every half minute the game says it is here; an attack on his castle that starts now is told at once
let liveSeen = 0; try { liveSeen = +localStorage.getItem('saladin-live-seen') || 0; } catch (e) { /* storage off */ }
async function livePing() {
    if (!ON.profile() || RAID || QB) return null;
    let r = null; try { r = await ON.ping(); } catch (e) { return null; }
    const fresh = (r && r.incoming || []).filter(a => a.started > liveSeen);
    if (fresh.length) {
        liveSeen = fresh[0].started; try { localStorage.setItem('saladin-live-seen', String(liveSeen)); } catch (e) { /* storage off */ }
        floatBig('⚔️'); toast(L('liveAttack', fresh[0].name), true);
        if (typeof voiceOver === 'function') try { voiceOver('takbir_short'); } catch (e) { /* no sound */ }
    }
    // new preset messages: told once, counted on the Messages tab
    try {
        let seen = +localStorage.getItem('saladin-inbox-seen') || Date.now() - 864e5;
        const box = await ON.inbox(seen);
        if (box.length) { unreadN = box.length; const mg = box[0]; toast(`${mg.ally ? '🤝' : '✉️'} ${mg.name}: «${L('ln' + mg.line)}»`); }
    } catch (e) { /* an older server, or offline */ }
    return r;
}
setInterval(livePing, 30000);
setTimeout(livePing, 4000);
