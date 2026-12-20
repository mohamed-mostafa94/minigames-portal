// The land the two castles are built on: hills, a river with two fords, two ponds, forests,
// clay banks and an iron hill for each side. Everything that decides where a building may stand
// and how a man walks lives here: the height of the ground, the grid and the path finder.
import * as THREE from '../three.module.js?v=b140-box-recovery3';

export const HALF = 208;             // the map runs from -208 to 208 on both axes (metres)
export const CELL = 2;               // one grid cell is 2 x 2 m
export const N = (HALF * 2) / CELL;  // 160 cells a side
export const WATER_Y = -0.62;

// the two seats. +z is south, toward the camera's default view
const GREEN_SEATS = [
    { x: -72, z: 72 },   // the player, south-west of the river
    { x: 72, z: -72 }    // the computer, north-east: some 200 m between the two castles
];
// ---------------------------------------------------------------- the land itself
// The castle game is played on the green river valley. A quick battle may be fought on the dry hills of
// Hattin, round the walled hill of Jerusalem, or on the sea coast at Acre (?map=hattin|jerusalem|acre).
const MAPS = {
    green: { river: true, ponds: [{ x: -104, z: 96, r: 10 }, { x: 104, z: -96, r: 10 }, { x: -118, z: -96, r: 15 }, { x: 118, z: 96, r: 15 }, { x: -40, z: 150, r: 9 }, { x: 40, z: -150, r: 9 }, { x: -170, z: -40, r: 13 }, { x: 170, z: 40, r: 13 }],
        iron: [{ x: -30, z: 104, r: 12 }, { x: 30, z: -104, r: 12 }, { x: -150, z: 50, r: 14 }, { x: 150, z: -50, r: 14 }], hills: [], rough: 1, trees: 1,
        pal: { a: [92, 128, 58], b: [122, 146, 70], dry: [170, 156, 102] }, tuft: 0.16,
        spots: [[-85, -72], [45, -72], [-20, -108], [-20, -40]], mid: [-20, -72], clear: [-112, -124, 72, -30] },
    // dry limestone hills, two horns in the middle, only a few wells and the lake far off in the north-east
    hattin: { river: false, ponds: [{ x: 118, z: -112, r: 30 }, { x: -46, z: 34, r: 3.4 }, { x: 46, z: -34, r: 3.4 }, { x: -40, z: -50, r: 3 }],
        iron: [], hills: [{ x: -9, z: -5, r: 11, h: 8 }, { x: 11, z: 7, r: 9, h: 7 }, { x: -110, z: 100, r: 22, h: 6 }, { x: 100, z: 90, r: 18, h: 5 }], rough: 1.6, trees: 0.12,
        pal: { a: [178, 152, 98], b: [196, 172, 116], dry: [214, 192, 142] }, tuft: 0.11, wells: true, dust: true,
        spots: [[-80, 0], [80, 0], [0, -80], [0, 80]], mid: [0, 0], clear: [-120, -120, 120, 120],
        castle: { seats: [[-120, 70], [120, -70]], woods: [[-150, 40], [-95, 105], [150, -40], [95, -105]], iron: [{ x: -80, z: 125, r: 12 }, { x: 80, z: -125, r: 12 }], ponds: [{ x: -155, z: 105, r: 8 }, { x: 155, z: -105, r: 8 }] } },
    // olive hills and valleys; the walled city stands on its hill in the north
    jerusalem: { river: false, ponds: [{ x: 34, z: -96, r: 5 }], iron: [],
        hills: [{ x: 0, z: -124, r: 30, h: 7, flat: true }, { x: -70, z: -60, r: 26, h: 6 }, { x: 70, z: 70, r: 26, h: 5 }, { x: 90, z: -70, r: 20, h: 6 }, { x: -90, z: 80, r: 22, h: 6 }], rough: 2.2, trees: 0.7,
        pal: { a: [140, 138, 84], b: [166, 156, 100], dry: [194, 178, 128] }, tuft: 0.14, city: 'jerusalem', cityAt: { x: 0, z: -126, w: 46, d: 36 },
        spots: [[-80, 10], [80, -10], [0, -78], [0, 90]], mid: [0, 0], clear: [-120, -100, 120, 120],
        castle: { seats: [[-140, 125], [140, -110]], woods: [[-170, 95], [-110, 155], [170, -80], [110, -150]], iron: [{ x: -70, z: 155, r: 12 }, { x: 70, z: -160, r: 12 }], ponds: [{ x: -172, z: 150, r: 8 }, { x: 172, z: -140, r: 8 }] } },
    // the sea to the west, the walled port on the shore, ships riding at anchor
    acre: { river: false, sea: -94, ponds: [{ x: 90, z: 100, r: 10 }], iron: [], hills: [{ x: 110, z: -60, r: 22, h: 5 }, { x: -62, z: -62, r: 20, h: 1.0, flat: true }], rough: 0.9, trees: 0.45,
        pal: { a: [146, 146, 88], b: [170, 160, 104], dry: [200, 184, 134] }, tuft: 0.15, city: 'acre', cityAt: { x: -62, z: -62, w: 26, d: 34 },
        spots: [[-46, 24], [90, 0], [20, -86], [20, 90]], mid: [20, 0], clear: [-80, -120, 130, 120],
        castle: { seats: [[-50, 125], [145, -110]], woods: [[-15, 155], [-60, 85], [165, -70], [110, -145]], iron: [{ x: 25, z: 170, r: 12 }, { x: 170, z: -165, r: 12 }], ponds: [{ x: 15, z: 105, r: 8 }, { x: 115, z: -170, r: 8 }] } }
,
    // Kerak: a red sandstone ridge between deep dry valleys, a few wells, almost no trees
    kerak: { river: false, ponds: [{ x: -60, z: 40, r: 3.2 }, { x: 60, z: -40, r: 3.2 }, { x: 0, z: 0, r: 2.6 }], iron: [{ x: -20, z: 110, r: 12 }, { x: 20, z: -110, r: 12 }],
        hills: [{ x: 0, z: 0, r: 14, h: 9 }, { x: -70, z: -60, r: 24, h: 8 }, { x: 70, z: 60, r: 24, h: 8 }, { x: -120, z: 20, r: 20, h: 6 }, { x: 120, z: -20, r: 20, h: 6 }], rough: 2.6, trees: 0.06,
        pal: { a: [172, 124, 86], b: [192, 146, 102], dry: [210, 168, 122] }, tuft: 0.08, wells: true, dust: true,
        spots: [[-80, 0], [80, 0], [0, -80], [0, 80]], mid: [0, 0], clear: [-120, -120, 120, 120],
        castle: { seats: [[-125, 90], [125, -90]], woods: [[-160, 60], [-100, 140], [160, -60], [100, -140]], iron: [{ x: -70, z: 150, r: 12 }, { x: 70, z: -150, r: 12 }], ponds: [{ x: -160, z: 120, r: 7 }, { x: 160, z: -120, r: 7 }] } },
    // Damietta: the green Nile delta by the sea, the river across it, palms and fields everywhere
    damietta: { river: true, sea: -150, ponds: [{ x: 60, z: 110, r: 12 }, { x: -20, z: -120, r: 10 }, { x: 140, z: -40, r: 9 }], iron: [{ x: 60, z: -120, r: 12 }, { x: 110, z: 130, r: 12 }], hills: [], rough: 0.5, trees: 1.25,
        pal: { a: [100, 132, 62], b: [126, 150, 74], dry: [172, 162, 106] }, tuft: 0.2,
        spots: [[-60, -72], [70, -72], [10, -110], [10, -40]], mid: [10, -72], clear: [-100, -124, 120, -30],
        castle: { seats: [[-70, 120], [140, -110]], woods: [[-40, 160], [-110, 90], [170, -70], [100, -150]], iron: [{ x: 10, z: 165, r: 12 }, { x: 175, z: -165, r: 12 }], ponds: [{ x: -20, z: 100, r: 8 }, { x: 110, z: -170, r: 8 }] } }
};
export const MAP_LIST = ['green', 'hattin', 'jerusalem', 'acre', 'kerak', 'damietta'];
const _mq = new URLSearchParams(location.search).get('map');
let _mover = null;
try { const so = sessionStorage.getItem('mapgo'); if (so && MAPS[so]) { _mover = so; sessionStorage.removeItem('mapgo'); } } catch (e) { /* storage off */ }
// with no land named, a castle game opens on the land of its saved game, so «continue» needs no second load
let _msave = null;
try { const qs = new URLSearchParams(location.search); if (!qs.has('mode') && !qs.has('auto') && !qs.has('train') && location.hash !== '#battle') { const sv = JSON.parse(localStorage.getItem('saladin-save-1') || 'null'); if (sv && MAPS[sv.map]) _msave = sv.map; } } catch (e) { /* storage off or a broken save */ }
export const MAP = MAPS[_mq] ? _mq : (_mover || _msave || 'green');
export const CFG = MAPS[MAP];
// a castle game on a named field adds its own ponds and iron hills to the field's
export const PONDS = CFG.castle ? [...CFG.ponds, ...CFG.castle.ponds] : CFG.ponds;
export const IRON_HILLS = CFG.castle ? [...CFG.iron, ...CFG.castle.iron] : CFG.iron;
export const SEATS = CFG.castle ? CFG.castle.seats.map(([x, z]) => ({ x, z })) : GREEN_SEATS;
// how far from the edge of any still water or the sea: clay is dug along banks, where there is no river too
function bankDist(x, z) {
    let d = 999;
    for (const p of PONDS) d = Math.min(d, Math.hypot(x - p.x, z - p.z) - p.r);
    if (CFG.sea !== undefined) d = Math.min(d, Math.abs(x - seaX(z)) - 4);
    return d;
}
// the shoreline of the sea at Acre, a little ragged
export function seaX(z) { return CFG.sea === undefined ? -1e9 : CFG.sea + 7 * Math.sin(z * 0.028) + 3 * Math.sin(z * 0.09 + 2); }
export const FORDS = [{ x: -26 }, { x: 34 }, { x: -112 }, { x: 108 }, { x: -172 }, { x: 168 }];

// ---------------------------------------------------------------- noise
let seed = 1337;
export function rng() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
}
function hash(i, j) {
    let h = (i * 374761393 + j * 668265263) ^ 0x5bd1e995;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, z) {
    const i = Math.floor(x), j = Math.floor(z);
    const fx = x - i, fz = z - j;
    const u = fx * fx * (3 - 2 * fx), v = fz * fz * (3 - 2 * fz);
    const a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, z, oct = 4) {
    let s = 0, a = 0.5, f = 1;
    for (let o = 0; o < oct; o++) { s += a * vnoise(x * f, z * f); a *= 0.5; f *= 2.03; }
    return s;
}

// ---------------------------------------------------------------- the river
export function riverZ(x) {
    return 0.3 * x + 8 * Math.sin(x * 0.045) + 3.5 * Math.sin(x * 0.11 + 1.0);
}
function fordNear(x) {
    let best = 99;
    for (const f of FORDS) best = Math.min(best, Math.abs(x - f.x));
    return best;
}
const RIVER_HALF = 6.5;
function riverDist(x, z) { return CFG.river ? Math.abs(z - riverZ(x)) : 999; }

function rawHeight(x, z) {
    let h = (fbm(x * 0.022 + 3.1, z * 0.022 - 1.7) - 0.5) * 3.2 * CFG.rough + (fbm(x * 0.09, z * 0.09, 2) - 0.5) * 0.5;
    for (const hl of CFG.hills) {
        const d = Math.hypot(x - hl.x, z - hl.z) / hl.r;
        if (d < 1.6) {
            const k = 1 - d / 1.6;
            h += hl.flat ? Math.min(1, k * 2.2) * hl.h : Math.pow(k, 1.4) * hl.h + (fbm(x * 0.25, z * 0.25, 2) - 0.5) * 1.4 * k;
        }
    }
    // the bases sit on level ground: the castle seats, or the camps of a battle on a named field
    for (const s of (MAP === 'green' ? SEATS : [...SEATS, ...CFG.spots.map(([x, z]) => ({ x, z }))])) {
        const d = Math.hypot(x - s.x, z - s.z);
        const k = Math.max(0, Math.min(1, (d - 24) / 14));
        h = 0.35 * (1 - k) + h * k;
    }
    // the iron hills rise out of the plain
    for (const hl of IRON_HILLS) {
        const d = Math.hypot(x - hl.x, z - hl.z);
        if (d < hl.r * 1.6) {
            const k = 1 - d / (hl.r * 1.6);
            h += Math.pow(k, 1.6) * 7 + (fbm(x * 0.3, z * 0.3, 2) - 0.5) * 1.6 * k;
        }
    }
    // the edge of the map climbs into dry hills, so the world has a rim instead of a cliff
    const e = Math.max(Math.abs(x), Math.abs(z));
    if (e > HALF - 16) h += Math.pow((e - (HALF - 16)) / 16, 2) * 9 * (0.6 + fbm(x * 0.05, z * 0.05, 3));
    // river bed
    // on the named fields the only water is what the map puts there
    if (MAP !== 'green') h = Math.max(h, WATER_Y + 0.35 + Math.max(0, h - WATER_Y - 0.35) * 0);
    const sx = seaX(z);
    if (x < sx + 14) { const t = Math.min(1, (sx + 14 - x) / 22); h = h * (1 - t) + (WATER_Y - 2.6) * t; }
    const d = riverDist(x, z);
    const ford = fordNear(x) < 5;
    if (d < RIVER_HALF + 3) {
        const k = Math.max(0, 1 - d / (RIVER_HALF + 3));
        const bed = ford ? WATER_Y - 0.22 : WATER_Y - 1.9;
        const t = Math.pow(k, 0.8);
        h = h * (1 - t) + bed * t + (ford ? 0 : 0);
        if (ford && d < RIVER_HALF) h = WATER_Y - 0.2 + (fbm(x * 0.6, z * 0.6, 2) - 0.5) * 0.12;
    }
    for (const p of PONDS) {
        const dp = Math.hypot(x - p.x, z - p.z) / p.r;
        if (dp < 1.45) {
            const k = Math.max(0, 1 - dp / 1.45);
            const t = Math.pow(k, 0.7);
            h = h * (1 - t) + (WATER_Y - 1.6) * t;
        }
    }
    return h;
}

// the height is sampled from a baked table so the mesh, the men and the buildings agree exactly
// the loading bar: the share of the loading done so far, and a pause for one frame so the bar can be drawn
export async function loadStep(p) {
    window.__loadP = Math.max(window.__loadP || 0, p);
    await new Promise(r => { let done = false; const go = () => { if (!done) { done = true; r(); } }; requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 60); });
}
await loadStep(0.03);
const HN = HALF * 2 + 1;
const HT = new Float32Array(HN * HN);
for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) {
    HT[j * HN + i] = rawHeight(-HALF + i, -HALF + j);
}
export function groundHeight(x, z) {
    const fx = Math.max(0, Math.min(HN - 1.001, x + HALF)), fz = Math.max(0, Math.min(HN - 1.001, z + HALF));
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    const a = HT[j * HN + i], b = HT[j * HN + i + 1], c = HT[(j + 1) * HN + i], d = HT[(j + 1) * HN + i + 1];
    return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
}
// a building levels the ground under it: the table is rewritten so the walls do not float
export function levelGround(x0, z0, x1, z1, y) {
    const i0 = Math.max(0, Math.floor(x0 + HALF) - 1), i1 = Math.min(HN - 1, Math.ceil(x1 + HALF) + 1);
    const j0 = Math.max(0, Math.floor(z0 + HALF) - 1), j1 = Math.min(HN - 1, Math.ceil(z1 + HALF) + 1);
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const inside = i >= x0 + HALF && i <= x1 + HALF && j >= z0 + HALF && j <= z1 + HALF;
        const k = inside ? 1 : 0.5;
        HT[j * HN + i] = HT[j * HN + i] * (1 - k) + y * k;
    }
}

// ---------------------------------------------------------------- the grid
export const F_WATER = 1, F_FORD = 2, F_CLAY = 4, F_IRON = 8, F_TREE = 16, F_BUILD = 32, F_WALL = 64, F_SHORE = 128, F_EDGE = 256;
export const flags = new Uint16Array(N * N);
export const occ = new Int32Array(N * N).fill(-1);    // building id on the cell
export const treeAt = new Int32Array(N * N).fill(-1);
export function cellOf(x, z) {
    return [Math.max(0, Math.min(N - 1, Math.floor((x + HALF) / CELL))), Math.max(0, Math.min(N - 1, Math.floor((z + HALF) / CELL)))];
}
export function cellCenter(i, j) { return [-HALF + (i + 0.5) * CELL, -HALF + (j + 0.5) * CELL]; }
export const idx = (i, j) => j * N + i;
export const inGrid = (i, j) => i >= 0 && j >= 0 && i < N && j < N;

export function isWater(x, z) { return groundHeight(x, z) < WATER_Y - 0.05; }

function classify() {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const [x, z] = cellCenter(i, j);
        let f = 0;
        const h = groundHeight(x, z);
        const dRiver = CFG.river ? riverDist(x, z) : bankDist(x, z) + RIVER_HALF;
        if (h < WATER_Y - 0.05) {
            f |= fordNear(x) < 4.2 && dRiver < RIVER_HALF + 2 ? F_FORD : F_WATER;
        }
        if (Math.max(Math.abs(x), Math.abs(z)) > HALF - 14) f |= F_EDGE;
        // clay: the wet banks of the river and of the ponds
        const n = fbm(x * 0.08 + 9, z * 0.08 - 4, 3);
        if (!(f & (F_WATER | F_FORD))) {
            if (dRiver > RIVER_HALF + 1.5 && dRiver < RIVER_HALF + 9 && n > 0.47) f |= F_CLAY;
            for (const p of PONDS) {
                const d = Math.hypot(x - p.x, z - p.z);
                if (d > p.r * 1.05 && d < p.r * 1.75 && n > 0.38) f |= F_CLAY;
            }
            for (const hl of IRON_HILLS) {
                const d = Math.hypot(x - hl.x, z - hl.z);
                if (d < hl.r * 0.95) f |= F_IRON;
            }
        }
        flags[idx(i, j)] = f;
    }
    // shore: a dry cell next to open water, where a fisherman's hut may stand
    for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) {
        const k = idx(i, j);
        if (flags[k] & (F_WATER | F_FORD)) continue;
        for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            if (flags[idx(i + a, j + b)] & F_WATER) { flags[k] |= F_SHORE; break; }
        }
    }
}
classify();
await loadStep(0.12);
// a city on the field is scenery: no one walks through it and nothing is built on it
if (CFG.cityAt) {
    const c = CFG.cityAt;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const [x, z] = cellCenter(i, j);
        if (Math.abs(x - c.x) < c.w / 2 + 1 && Math.abs(z - c.z) < c.d / 2 + 1) flags[idx(i, j)] |= F_EDGE;
    }
}

// ---------------------------------------------------------------- the path finder
// A* over the grid, 8 ways. Water is closed (fords are open), buildings are closed, a wall is
// closed to everyone but the side that is allowed through its gate. An enemy may plan through a
// wall at a high cost: when it reaches it, it stops and breaks it.
const G = new Float32Array(N * N), Fh = new Float32Array(N * N), came = new Int32Array(N * N), stamp = new Int32Array(N * N);
let run = 1;
const heap = [];
function push(k) {
    heap.push(k);
    let n = heap.length - 1;
    while (n > 0) {
        const p = (n - 1) >> 1;
        if (Fh[heap[p]] <= Fh[heap[n]]) break;
        [heap[p], heap[n]] = [heap[n], heap[p]]; n = p;
    }
}
function pop() {
    const top = heap[0], last = heap.pop();
    if (heap.length) {
        heap[0] = last;
        let n = 0;
        for (;;) {
            const l = n * 2 + 1, r = l + 1;
            let m = n;
            if (l < heap.length && Fh[heap[l]] < Fh[heap[m]]) m = l;
            if (r < heap.length && Fh[heap[r]] < Fh[heap[m]]) m = r;
            if (m === n) break;
            [heap[m], heap[n]] = [heap[n], heap[m]]; n = m;
        }
    }
    return top;
}
// passable(k) returns the extra cost of the cell, or -1 when it is closed
export let pathNodes = 0;   // cells the last search looked at, so the game can share out its effort
export function findPath(sx, sz, tx, tz, passable, maxNodes = 42000, hWeight = 1.05) {
    const [si, sj] = cellOf(sx, sz), [ti, tj] = cellOf(tx, tz);
    const start = idx(si, sj), goal = idx(ti, tj);
    run++;
    heap.length = 0;
    G[start] = 0; Fh[start] = Math.hypot(ti - si, tj - sj); came[start] = -1; stamp[start] = run;
    push(start);
    let best = start, bestH = Fh[start], seen = 0;
    pathNodes = 0;
    while (heap.length) {
        pathNodes++;
        const k = pop();
        if (k === goal) { best = k; break; }
        if (++seen > maxNodes) break;
        const i = k % N, j = (k / N) | 0;
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
            if (!a && !b) continue;
            const ni = i + a, nj = j + b;
            if (!inGrid(ni, nj)) continue;
            const nk = idx(ni, nj);
            const extra = nk === goal ? 0 : passable(nk);
            if (extra < 0) continue;
            if (a && b) {   // no corner cutting past a closed cell
                const p1 = passable(idx(i + a, j)), p2 = passable(idx(i, j + b));
                if (p1 < 0 || p2 < 0 || p1 >= 10 || p2 >= 10) continue;   // nor between two wall blocks
            }
            const g = G[k] + (a && b ? 1.414 : 1) + extra;
            if (stamp[nk] !== run || g < G[nk]) {
                stamp[nk] = run; G[nk] = g; came[nk] = k;
                const hh = Math.hypot(ti - ni, tj - nj);
                Fh[nk] = g + hh * hWeight;
                if (hh < bestH) { bestH = hh; best = nk; }
                push(nk);
            }
        }
    }
    const out = [];
    for (let k = best; k !== -1 && k !== start; k = came[k]) out.push(k);
    out.reverse();
    // straighten: drop every cell the line from the last kept point can see past
    const pts = out.map(k => cellCenter(k % N, (k / N) | 0));
    if (best === goal && pts.length) pts[pts.length - 1] = [tx, tz];
    return { pts, cells: out, reached: best === goal };
}

// ---------------------------------------------------------------- textures
function canvasTex(w, h, draw, repeat = true) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d', { willReadFrequently: true }), w, h);
    const t = new THREE.CanvasTexture(c);
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
}
function lerp3(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

// the ground colour is painted once into one big texture: grass that dries toward the hills,
// sand and mud at the water, red clay on the banks, grey rock on the iron hills, and trodden
// earth where the castles stand
// painted in slices with pauses between them, so the loading bar keeps moving while the land is made
let groundCanvas = null;
// the painted ground of each map is kept on the phone after the first time (IndexedDB), so later games open
// in a moment instead of painting three million pixels again
const GROUND_KEY = 'ground-' + MAP + '-b81-1792';
function groundDb() {
    return new Promise((ok, no) => { try { const r = indexedDB.open('saladin-cache', 1); r.onupgradeneeded = () => r.result.createObjectStore('g'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); } catch (e) { no(e); } });
}
async function groundCached() {
    const db = await groundDb();
    return new Promise(ok => { const q = db.transaction('g').objectStore('g').get(GROUND_KEY); q.onsuccess = () => ok(q.result || null); q.onerror = () => ok(null); });
}
function groundKeep(cv) {
    try {
        cv.toBlob(async blob => {
            if (!blob) return;
            try { const db = await groundDb(); const tx = db.transaction('g', 'readwrite'); const st = tx.objectStore('g'); st.put(blob, GROUND_KEY); } catch (e) { /* no room: paint next time */ }
        }, 'image/webp', 0.93);
    } catch (e) { /* no toBlob */ }
}
async function paintGround() {
    const S = 1792;
    const cv = document.createElement('canvas'); cv.width = cv.height = S;
    const ctx = cv.getContext('2d', { willReadFrequently: true });
    try {
        const blob = await Promise.race([groundCached(), new Promise(r => setTimeout(() => r(null), 1500))]);
        if (blob) { const bmp = await createImageBitmap(blob); ctx.drawImage(bmp, 0, 0, S, S); groundCanvas = cv; await loadStep(0.7); return; }
    } catch (e) { /* no cache here: paint it */ }
    {
        const img = ctx.createImageData(S, S);
        let tSlice = performance.now();
        const grassA = CFG.pal.a, grassB = CFG.pal.b, dry = CFG.pal.dry, sand = [204, 186, 140],
            mud = [112, 96, 70], clay = [158, 92, 60], rock = [124, 118, 108], earth = [150, 128, 92];
        for (let py = 0; py < S; py++) {
            if (performance.now() - tSlice > 90) { await loadStep(0.2 + 0.5 * py / S); tSlice = performance.now(); }
            for (let px = 0; px < S; px++) {
                const x = -HALF + (px + 0.5) / S * HALF * 2, z = -HALF + (py + 0.5) / S * HALF * 2;
                const h = groundHeight(x, z);
                const n1 = fbm(x * 0.05, z * 0.05, 3), n2 = fbm(x * 0.35 + 7, z * 0.35, 2), n3 = vnoise(x * 1.7, z * 1.7);
                let c = lerp3(grassA, grassB, Math.min(1, Math.max(0, n1 * 1.6 - 0.35)));
                c = lerp3(c, dry, Math.min(1, Math.max(0, (h - 1.0) / 4 + (n2 - 0.5) * 0.6)));
                const e = Math.max(Math.abs(x), Math.abs(z));
                if (e > HALF - 20) c = lerp3(c, dry, Math.min(1, (e - HALF + 20) / 10));
                for (const hl of CFG.hills) { const d = Math.hypot(x - hl.x, z - hl.z) / hl.r; if (d < 1.1 && !hl.flat) c = lerp3(c, rock, Math.max(0, 1 - d) * 0.7 * (0.6 + n2 * 0.5)); }
                // castle grounds are trodden earth
                for (const s of SEATS) {
                    const d = Math.hypot(x - s.x, z - s.z);
                    if (d < 30) c = lerp3(c, earth, Math.max(0, Math.min(1, (30 - d) / 10)) * (0.55 + n2 * 0.4));
                }
                // water edges
                const dr = Math.min(riverDist(x, z), CFG.sea !== undefined ? Math.max(0, x - seaX(z)) : 999);
                const wet = Math.max(0, 1 - Math.max(0, h - WATER_Y) / 1.2);
                c = lerp3(c, dr < 14 ? sand : mud, wet * 0.85);
                if (h < WATER_Y) c = lerp3(c, mud, 0.6);
                // clay: the same rule as the grid, painted smoothly instead of cell by cell
                const nc = fbm(x * 0.08 + 9, z * 0.08 - 4, 3);
                let cw = 0;
                const band = (d, a, b) => Math.min(Math.max(0, (d - a) / 1.5), Math.max(0, (b - d) / 1.5), 1);
                if (h > WATER_Y) {
                    cw = Math.max(cw, band(dr, RIVER_HALF + 1.5, RIVER_HALF + 9) * Math.min(1, Math.max(0, (nc - 0.44) / 0.06)));
                    for (const p of PONDS) { const d = Math.hypot(x - p.x, z - p.z); cw = Math.max(cw, band(d, p.r * 1.05, p.r * 1.75) * Math.min(1, Math.max(0, (nc - 0.35) / 0.06))); }
                }
                if (cw > 0) c = lerp3(c, clay, 0.72 * cw * (0.7 + n3 * 0.3));
                let iw = 0;
                for (const hl of IRON_HILLS) iw = Math.max(iw, Math.min(1, Math.max(0, (hl.r * 0.95 - Math.hypot(x - hl.x, z - hl.z)) / 2)));
                if (iw > 0.99) c = lerp3(c, rock, 0.85);
                else for (const hl of IRON_HILLS) {
                    const d = Math.hypot(x - hl.x, z - hl.z);
                    if (d < hl.r * 1.5) c = lerp3(c, rock, Math.max(0, 1 - d / (hl.r * 1.5)) * 0.8);
                }
                const g = 0.86 + n3 * 0.22;
                const i = (py * S + px) * 4;
                img.data[i] = Math.min(255, c[0] * g); img.data[i + 1] = Math.min(255, c[1] * g); img.data[i + 2] = Math.min(255, c[2] * g); img.data[i + 3] = 255;
            }
        }
        ctx.putImageData(img, 0, 0);
    }
    groundCanvas = cv;
    groundKeep(cv);
}
function groundTexture() {
    const t = new THREE.CanvasTexture(groundCanvas);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
}
// small grain that tiles over the big colour, so the ground has texture up close
function detailTexture() {
    return canvasTex(256, 256, (ctx, w, h) => {
        const img = ctx.createImageData(w, h);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const n = fbm(x * 0.09, y * 0.09, 3) * 0.6 + vnoise(x * 0.6, y * 0.6) * 0.4;
            const v = 150 + (n - 0.5) * 120 + (Math.random() - 0.5) * 30;
            const i = (y * w + x) * 4;
            img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.max(0, Math.min(255, v)); img.data[i + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
    });
}

export function buildTerrain() {
    const geo = new THREE.PlaneGeometry(HALF * 2, HALF * 2, 300, 300);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, groundHeight(pos.getX(i), pos.getZ(i)));
    geo.computeVertexNormals();
    terrainNormals(geo, 0, 0, TSEG, TSEG);   // the same rule the patches use later, so no seams show
    const map = groundTexture();
    const detail = detailTexture();
    const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.96, metalness: 0 });
    mat.onBeforeCompile = (sh) => {
        sh.uniforms.uDetail = { value: detail };
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vWorldXZ;')
            .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWorldXZ = (modelMatrix * vec4(transformed,1.0)).xz;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vWorldXZ;\nuniform sampler2D uDetail;')
            .replace('#include <map_fragment>', `#include <map_fragment>
            float dt = texture2D(uDetail, vWorldXZ * 0.21).r * 0.6 + texture2D(uDetail, vWorldXZ * 0.047).r * 0.4;
            diffuseColor.rgb *= 0.68 + dt * 0.6;`);
    };
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    mesh.name = 'terrain';
    return mesh;
}
// the terrain mesh follows the height table after a building levels it
// only the patch of ground that changed is redrawn: its heights, its normals, and only those rows are sent to
// the GPU (the whole 90 000-point terrain for every wall piece froze the game while a wall went up)
const TSEG = 300;
function terrainNormals(geo, ix0, iz0, ix1, iz1) {
    const pos = geo.attributes.position, nor = geo.attributes.normal, step = (HALF * 2) / TSEG, R = TSEG + 1;
    const hy = (ix, iz) => pos.array[(Math.min(TSEG, Math.max(0, iz)) * R + Math.min(TSEG, Math.max(0, ix))) * 3 + 1];
    for (let iz = iz0; iz <= iz1; iz++) for (let ix = ix0; ix <= ix1; ix++) {
        const dx = hy(ix - 1, iz) - hy(ix + 1, iz), dz = hy(ix, iz - 1) - hy(ix, iz + 1), ny = 2 * step;
        const l = Math.hypot(dx, ny, dz), k = (iz * R + ix) * 3;
        nor.array[k] = dx / l; nor.array[k + 1] = ny / l; nor.array[k + 2] = dz / l;
    }
}
export function refreshTerrain(mesh, x0, z0, x1, z1) {
    const geo = mesh.geometry, pos = geo.attributes.position, nor = geo.attributes.normal, step = (HALF * 2) / TSEG, R = TSEG + 1;
    const cl = v => Math.min(TSEG, Math.max(0, v));
    const ix0 = cl(Math.floor((x0 - 2 + HALF) / step)), ix1 = cl(Math.ceil((x1 + 2 + HALF) / step));
    const iz0 = cl(Math.floor((z0 - 2 + HALF) / step)), iz1 = cl(Math.ceil((z1 + 2 + HALF) / step));
    for (let iz = iz0; iz <= iz1; iz++) for (let ix = ix0; ix <= ix1; ix++) {
        const i = iz * R + ix;
        pos.array[i * 3 + 1] = groundHeight(pos.array[i * 3], pos.array[i * 3 + 2]);
    }
    const nz0 = cl(iz0 - 1), nz1 = cl(iz1 + 1), nx0 = cl(ix0 - 1), nx1 = cl(ix1 + 1);
    terrainNormals(geo, nx0, nz0, nx1, nz1);
    const start = nz0 * R * 3, count = (nz1 - nz0 + 1) * R * 3;
    if (pos.addUpdateRange) { pos.addUpdateRange(start, count); nor.addUpdateRange(start, count); }
    pos.needsUpdate = true; nor.needsUpdate = true;
}

// ---------------------------------------------------------------- water
export function buildWater() {
    const nrm = canvasTex(256, 256, (ctx, w, h) => {
        const img = ctx.createImageData(w, h);
        const ht = (x, y) => fbm(x / w * 8, y / h * 8, 3);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
            const dx = (ht(x + 1, y) - ht(x - 1, y)) * 6, dy = (ht(x, y + 1) - ht(x, y - 1)) * 6;
            const l = Math.hypot(dx, dy, 1);
            const i = (y * w + x) * 4;
            img.data[i] = (-dx / l * 0.5 + 0.5) * 255; img.data[i + 1] = (-dy / l * 0.5 + 0.5) * 255; img.data[i + 2] = (1 / l * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
        }
        ctx.putImageData(img, 0, 0);
    });
    nrm.colorSpace = THREE.NoColorSpace;
    nrm.repeat.set(24, 24);
    // two layers of ripples drifting different ways, and the water lighter where it is seen at a slant
    const nrm2 = nrm.clone(); nrm2.repeat.set(9, 9); nrm2.wrapS = nrm2.wrapT = THREE.RepeatWrapping;
    const mat = new THREE.MeshPhysicalMaterial({
        color: '#2f6470', roughness: 0.06, metalness: 0.0, transparent: true, opacity: 0.88,
        normalMap: nrm, normalScale: new THREE.Vector2(0.32, 0.32), clearcoat: 1, clearcoatRoughness: 0.05,
        clearcoatNormalMap: nrm2, clearcoatNormalScale: new THREE.Vector2(0.5, 0.5), sheen: 0.4, sheenColor: new THREE.Color('#9fd0d8')
    });
    mat.onBeforeCompile = (sh) => {
        sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `
            float fres = pow(1.0 - clamp(dot(normalize(vViewPosition), vec3(0.0, 0.0, 1.0)) * -1.0 + 1.0, 0.0, 1.0), 3.0);
            outgoingLight = mix(outgoingLight, vec3(0.62, 0.74, 0.78), clamp(1.0 - abs(normalize(vViewPosition).z), 0.0, 1.0) * 0.35);
            #include <opaque_fragment>`);
    };
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, HALF * 2, 1, 1), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = WATER_Y;
    mesh.renderOrder = 1;
    mesh.userData.tick = (t) => { nrm.offset.set(t * 0.012, t * 0.007); nrm2.offset.set(-t * 0.006, t * 0.01); };
    return mesh;
}

// ---------------------------------------------------------------- trees
// Aleppo pines and oaks on the hills, date palms at the water. One instanced mesh per part, so
// a few hundred trees cost a handful of draw calls. A felled tree leaves a stump.
export const trees = [];
// the open ground round each castle, kept free of trees so there is room to build; the woods stand beyond it
export const CLEAR_R = 52, TREE_LAYOUT = 2;
export function plantTrees() {
    seed = 4242;
    const want = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const k = idx(i, j);
        if (flags[k] & (F_WATER | F_FORD | F_IRON | F_EDGE)) continue;
        const [x, z] = cellCenter(i, j);
        let nearSeat = false;
        for (const s of SEATS) if (Math.hypot(x - s.x, z - s.z) < CLEAR_R) nearSeat = true;
        if (nearSeat) continue;
        const forest = fbm(x * 0.035 + 20, z * 0.035 - 11, 3);
        const wetRiver = riverDist(x, z) < RIVER_HALF + 5;
        let wetPond = false;
        for (const p of PONDS) if (Math.hypot(x - p.x, z - p.z) < p.r * 1.6) wetPond = true;
        let p = 0, kind = 0;
        if (forest > 0.56) { p = (forest - 0.56) * 4.5 * CFG.trees; kind = rng() < 0.65 ? 0 : 1; }
        else if ((wetRiver || wetPond) && !(flags[k] & F_CLAY)) { p = 0.09; kind = 2; }
        else p = 0.008;
        if (rng() < p) want.push([x + (rng() - 0.5) * 1.4, z + (rng() - 0.5) * 1.4, kind, k]);
    }
    // two woods kept close to each seat, so the first woodcutter has work within reach
    const woods = MAP === 'green' ? [[-98, 52], [-48, 56], [98, -52], [48, -56]] : CFG.castle.woods;
    for (let [wx, wz] of woods) {
        // each wood moved out to just beyond the open ground, on the same side of the castle as before
        let near = SEATS[0], nd = 1e9; for (const s of SEATS) { const d = Math.hypot(wx - s.x, wz - s.z); if (d < nd) { nd = d; near = s; } }
        if (nd < CLEAR_R + 12) { const k = (CLEAR_R + 12) / Math.max(1, nd); wx = near.x + (wx - near.x) * k; wz = near.z + (wz - near.z) * k; }
        wx = Math.max(-HALF + 14, Math.min(HALF - 14, wx)); wz = Math.max(-HALF + 14, Math.min(HALF - 14, wz));
        for (let n = 0; n < 34; n++) {
        const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * 11;
        const x = wx + Math.cos(a) * r, z = wz + Math.sin(a) * r;
        const [ci, cj] = cellOf(x, z);
        const k = idx(ci, cj);
        if (flags[k] & (F_WATER | F_FORD | F_CLAY)) continue;
        let close = false; for (const s of SEATS) if (Math.hypot(x - s.x, z - s.z) < CLEAR_R) close = true;
        if (close) continue;
        want.push([x, z, rng() < 0.7 ? 0 : 1, k]);
    }
    }
    for (const [x, z, kind, k] of want) {
        if (treeAt[k] >= 0) continue;
        const t = { id: trees.length, x, z, kind, wood: 6, alive: true, k, s: 0.8 + rng() * 0.5, r: rng() * Math.PI * 2, lean: 0, fallT: -1, claimed: null };
        treeAt[k] = t.id;
        flags[k] |= F_TREE;
        trees.push(t);
    }
    return trees;
}

function mergedTreeParts() {
    // Aleppo pine: a leaning trunk with bare branches up to a broad, flat-topped crown of separate tufts;
    // oak: a stout trunk and a full crown of many rounded clumps; date palm: a ringed, curving trunk, a
    // shock of long drooping fronds and hanging dates. Crowns are shaded darker underneath, lighter on top.
    const parts = {};
    const shade = (g, y0, y1, lo = 0.62, hi = 1.12) => {
        const p = g.attributes.position, c = new Float32Array(p.count * 3);
        for (let i = 0; i < p.count; i++) { const k = Math.max(0, Math.min(1, (p.getY(i) - y0) / (y1 - y0))); const v = lo + (hi - lo) * k; c[i * 3] = v; c[i * 3 + 1] = v; c[i * 3 + 2] = v * 0.96; }
        g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return g;
    };
    const branch = (len, r, x, y, z, ry, rz) => { const b = new THREE.CylinderGeometry(r * 0.55, r, len, 5); b.translate(0, len / 2, 0); b.rotateZ(rz); b.rotateY(ry); b.translate(x, y, z); return b; };
    // trunks with their branches (shared by pine and oak; the crown sits on top)
    const trunk = new THREE.CylinderGeometry(0.15, 0.3, 3.4, 7, 3); trunk.translate(0, 1.7, 0);
    { const p = trunk.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + Math.sin(y * 0.9) * 0.08 + y * 0.05); } }
    parts.trunk = mergeGeos([trunk, branch(1.5, 0.09, 0.15, 2.4, 0, 0.4, -0.9), branch(1.3, 0.08, 0.15, 2.7, 0, 2.6, -0.85), branch(1.2, 0.07, 0.15, 3.0, 0, 4.4, -0.8)]);
    // pine crown: an umbrella of flattened tufts at two levels
    const tufts = [];
    const tuft = (r, x, y, z, sy = 0.45) => { const g = new THREE.IcosahedronGeometry(r, r > 1.3 ? 1 : 0); g.scale(1.25, sy, 1.15); g.translate(x, y, z); jitter(g, r * 0.22); tufts.push(g); };
    tuft(1.55, 0.3, 4.2, 0); tuft(1.15, 1.5, 3.85, 0.6); tuft(1.1, -0.9, 3.9, 0.9); tuft(1.05, 0.9, 3.95, -1.2); tuft(0.95, -0.7, 4.35, -0.9); tuft(0.9, 0.4, 4.75, 0.3, 0.4);
    parts.pine = shade(mergeGeos(tufts), 3.2, 5.0, 0.55, 0.92);
    // oak crown: many rounded clumps
    const clumps = [];
    const clump = (r, x, y, z) => { const g = new THREE.IcosahedronGeometry(r, r > 1.3 ? 1 : 0); g.scale(1, 0.86, 1); g.translate(x, y, z); jitter(g, r * 0.25); clumps.push(g); };
    clump(1.5, 0, 3.7, 0); clump(1.15, 1.2, 3.4, 0.4); clump(1.1, -1.1, 3.5, 0.5); clump(1.05, 0.3, 3.4, -1.2); clump(1.0, -0.5, 4.5, -0.4); clump(0.95, 0.7, 4.6, 0.6); clump(0.9, -0.9, 3.0, -0.7); clump(0.85, 1.0, 2.9, -0.6);
    parts.oak = shade(mergeGeos(clumps), 2.2, 5.3, 0.52, 0.95);
    // date palm
    const palmTrunk = new THREE.CylinderGeometry(0.17, 0.26, 5.4, 8, 18); palmTrunk.translate(0, 2.7, 0);
    const pp = palmTrunk.attributes.position;
    for (let i = 0; i < pp.count; i++) {
        const y = pp.getY(i), ring = 1 + 0.12 * Math.abs(Math.sin(y * 6.5));     // the scars of old fronds
        pp.setX(i, pp.getX(i) * ring + Math.pow(y / 5.4, 2) * 0.7); pp.setZ(i, pp.getZ(i) * ring);
    }
    palmTrunk.computeVertexNormals();
    parts.palmTrunk = palmTrunk;
    const fronds = [];
    for (let i = 0; i < 14; i++) {
        const len = 2.4 + (i % 3) * 0.35, f = new THREE.PlaneGeometry(0.62, len, 2, 6);
        const fp = f.attributes.position;
        for (let v = 0; v < fp.count; v++) {
            const y = fp.getY(v) + len / 2, k = y / len;
            fp.setZ(v, -Math.pow(k, 1.8) * (1.0 + (i % 2) * 0.5));                // the frond arches and droops
            fp.setX(v, fp.getX(v) * (1 - k * 0.85) * (1 + Math.sin(k * 9) * 0.12));  // and narrows to a point
        }
        f.rotateX(-Math.PI / 2 + 0.35 + (i % 3) * 0.18); f.translate(0, 0, len * 0.42);
        f.rotateY(i / 14 * Math.PI * 2 + (i % 2) * 0.2);
        f.translate(0.7, 5.35, 0);
        fronds.push(shade(f, 4.0, 5.6, 0.65, 0.95));
    }
    // a few hanging bunches of dates
    for (let i = 0; i < 3; i++) { const d = new THREE.IcosahedronGeometry(0.22, 0); d.scale(1, 1.6, 1); d.translate(0.7 + Math.cos(i * 2.1) * 0.3, 4.95, Math.sin(i * 2.1) * 0.3); const n = d.attributes.position.count, c = new Float32Array(n * 3); for (let k = 0; k < n; k++) { c[k * 3] = 1.6; c[k * 3 + 1] = 0.85; c[k * 3 + 2] = 0.35; } d.setAttribute('color', new THREE.BufferAttribute(c, 3)); fronds.push(d); }
    parts.palm = mergeGeos(fronds);
    const stump = new THREE.CylinderGeometry(0.24, 0.3, 0.4, 7); stump.translate(0, 0.2, 0);
    parts.stump = stump;
    return parts;
}
function jitter(g, a) {
    const p = g.attributes.position;
    const seen = new Map();
    for (let i = 0; i < p.count; i++) {
        const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
        let d = seen.get(key);
        if (!d) { d = [(rng() - 0.5) * a, (rng() - 0.5) * a, (rng() - 0.5) * a]; seen.set(key, d); }
        p.setXYZ(i, p.getX(i) + d[0], p.getY(i) + d[1], p.getZ(i) + d[2]);
    }
    g.computeVertexNormals();
}
export function mergeGeos(list) {
    const geos = list.map(g => g.index ? g.toNonIndexed() : g);
    let n = 0;
    for (const g of geos) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3);
    const col = geos.some(g => g.attributes.color) ? new Float32Array(n * 3) : null;
    const uv = geos.every(g => g.attributes.uv) ? new Float32Array(n * 2) : null;
    let o = 0;
    for (const g of geos) {
        if (!g.attributes.normal) g.computeVertexNormals();
        const c = g.attributes.position.count;
        pos.set(g.attributes.position.array, o * 3);
        nor.set(g.attributes.normal.array, o * 3);
        if (col) {
            if (g.attributes.color) col.set(g.attributes.color.array, o * 3);
            else col.fill(1, o * 3, (o + c) * 3);
        }
        if (uv) uv.set(g.attributes.uv.array, o * 2);
        o += c;
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    if (col) out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (uv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return out;
}

export function buildForest(list) {
    const P = mergedTreeParts();
    // a few leaf points come out of the shaping as NaN: zero them, or every patch's bounding sphere is NaN and
    // the camera can no longer leave any patch out
    for (const geo of Object.values(P)) if (geo && geo.attributes) {
        for (const at of Object.values(geo.attributes)) { const a = at.array; for (let i = 0; i < a.length; i++) if (!Number.isFinite(a[i])) a[i] = 0; }
        geo.computeBoundingSphere();
    }
    const bark = new THREE.MeshStandardMaterial({ color: '#5a4430', roughness: 1 });
    const palmBark = new THREE.MeshStandardMaterial({ color: '#7a6346', roughness: 1 });
    const pineM = new THREE.MeshStandardMaterial({ color: '#3d5232', roughness: 0.95, flatShading: true, vertexColors: true });
    const oakM = new THREE.MeshStandardMaterial({ color: '#56693a', roughness: 0.95, flatShading: true, vertexColors: true });
    const frondM = new THREE.MeshStandardMaterial({ color: '#5d7238', roughness: 0.9, side: THREE.DoubleSide, vertexColors: true });
    // the forest is cut into square patches, each its own set of instanced meshes, so the camera (and the
    // sun's shadow camera) draw only the patches in view instead of every tree on the map
    const NCH = 6, chW = (HALF * 2) / NCH;
    const chOf = (t) => Math.min(NCH - 1, Math.max(0, Math.floor((t.x + HALF) / chW))) + NCH * Math.min(NCH - 1, Math.max(0, Math.floor((t.z + HALF) / chW)));
    const per = [];
    for (let c = 0; c < NCH * NCH; c++) per.push([0, 0, 0, 0]);
    for (const t of list) { t.ch = chOf(t); per[t.ch][t.kind]++; per[t.ch][3]++; }
    const mk = (geo, mat, n) => { const m = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); m.castShadow = true; m.receiveShadow = true; m.count = n; m.visible = n > 0; return m; };
    const group = new THREE.Group();
    const chunks = per.map(([a, b, c, all]) => {
        if (!all) return null;
        const k = { trunks: mk(P.trunk, bark, a + b), pines: mk(P.pine, pineM, a), oaks: mk(P.oak, oakM, b), palmT: mk(P.palmTrunk, palmBark, c), palms: mk(P.palm, frondM, c), stumps: mk(P.stump, bark, all), nPine: a, dirty: false };
        k.stumps.count = 0; k.stumps.visible = false;
        k.all = [k.trunks, k.pines, k.oaks, k.palmT, k.palms];
        group.add(k.trunks, k.pines, k.oaks, k.palmT, k.palms, k.stumps);
        return k;
    });
    const tint = new THREE.Color();
    const slots = per.map(() => [0, 0, 0]);
    for (const t of list) {
        t.slot = slots[t.ch][t.kind]++;
        t.trunkSlot = t.kind < 2 ? (t.kind === 0 ? t.slot : chunks[t.ch].nPine + t.slot) : t.slot;
    }
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
    const place = (t) => {
        const k = chunks[t.ch];
        const y = groundHeight(t.x, t.z) - 0.1;
        const fall = t.fallT < 0 ? 0 : Math.min(1, t.fallT / 1.4);
        const growing = t.grow !== undefined && t.grow < 1;
        const gone = (!t.alive && fall >= 1 && !growing) || t.seeThru;
        e.set(growing ? 0 : Math.pow(fall, 2) * 1.5, t.r, 0, 'YXZ'); q.setFromEuler(e);
        s.setScalar(gone ? 0.0001 : t.s * (growing ? Math.max(0.04, t.grow) : 1));
        p.set(t.x, y, t.z);
        m4.compose(p, q, s);
        if (t.kind < 2) {
            k.trunks.setMatrixAt(t.trunkSlot, m4);
            (t.kind === 0 ? k.pines : k.oaks).setMatrixAt(t.slot, m4);
        } else {
            k.palmT.setMatrixAt(t.slot, m4); k.palms.setMatrixAt(t.slot, m4);
        }
        k.dirty = true;
    };
    for (const t of list) {
        place(t);
        const k = chunks[t.ch];
        tint.setHSL(0.24 + (rng() - 0.5) * 0.05, 0.3 + rng() * 0.15, 0.45 + rng() * 0.15);
        if (t.kind === 0) k.pines.setColorAt(t.slot, tint);
        if (t.kind === 1) k.oaks.setColorAt(t.slot, tint);
        if (t.kind === 2) k.palms.setColorAt(t.slot, tint);
    }
    const flush = () => {
        for (const k of chunks) if (k && k.dirty) {
            k.dirty = false;
            for (const m of k.all) { m.instanceMatrix.needsUpdate = true; m.boundingSphere = null; }
        }
    };
    for (const k of chunks) if (k) for (const m of [k.pines, k.oaks, k.palms]) if (m.instanceColor) m.instanceColor.needsUpdate = true;
    flush();
    // a fallen tree's patch keeps a sphere big enough for a falling trunk
    const touched = new Set(), growing = new Set();
    const foliage = [];
    for (const k of chunks) if (k) foliage.push(k.pines, k.oaks, k.palms);
    // the trees in the way of the view step aside: those round the spot he looks at and those between it and
    // the camera, so a fight in a wood can be watched; they come back when the camera moves on
    const thinned = new Set();
    group.userData = {
        see(tx, tz, cx, cz, on) {
            // nothing to do while the view stands still
            const key = on ? Math.round(tx / 1.5) + ',' + Math.round(tz / 1.5) + ',' + Math.round(cx / 2) + ',' + Math.round(cz / 2) : 'off';
            if (key === this.lastKey) return; this.lastKey = key;
            const keep = new Set();
            if (on) {
                const dx = cx - tx, dz = cz - tz, L2 = dx * dx + dz * dz || 1;
                for (const t of list) {
                    if (!t.alive) continue;
                    const ox = t.x - tx, oz = t.z - tz;
                    if (Math.abs(ox) > 60 || Math.abs(oz) > 60) continue;
                    if (ox * ox + oz * oz < 100) { keep.add(t); continue; }
                    const u = Math.max(0, Math.min(1, (ox * dx + oz * dz) / L2)), px = ox - dx * u, pz = oz - dz * u;
                    if (u > 0 && u < 0.92 && px * px + pz * pz < 30) keep.add(t);
                }
            }
            let changed = false;
            for (const t of thinned) if (!keep.has(t)) { t.seeThru = false; place(t); thinned.delete(t); changed = true; }
            for (const t of keep) if (!thinned.has(t)) { t.seeThru = true; place(t); thinned.add(t); changed = true; }
            // only the matrices change; the bounds stay as they were (a hidden tree is still inside them)
            if (changed) for (const k of chunks) if (k && k.dirty) { k.dirty = false; for (const m of k.all) m.instanceMatrix.needsUpdate = true; }
        },
        fell(t) { growing.delete(t); t.fallT = 0; t.grow = undefined; touched.add(t); },
        // a felled tree comes back: a sapling that grows to full size over some minutes
        clear(t) { this.cancelGrowth(t); },
        cancelGrowth(t, defer = false) {
            growing.delete(t); touched.delete(t); t.alive = false; t.fallT = 99; t.grow = undefined; t.downT = 0;
            place(t); if (!defer) flush();
        },
        regrow(t) { t.fallT = -1; t.grow = 0.04; growing.add(t); },
        growing,
        foliage,
        tick(dt, mayGrow, stopped) {
            let cancelled = false;
            for (const t of touched) {
                t.fallT += dt;
                place(t);
                if (t.fallT > 1.5) {
                    touched.delete(t);
                    const k = chunks[t.ch];
                    m4.compose(p.set(t.x, groundHeight(t.x, t.z) - 0.05, t.z), q.identity(), s.setScalar(t.s));
                    if (k.stumps.count < k.stumps.instanceMatrix.count) { k.stumps.setMatrixAt(k.stumps.count++, m4); k.stumps.visible = true; k.stumps.instanceMatrix.needsUpdate = true; k.stumps.boundingSphere = null; }
                }
            }
            for (const t of growing) {
                if (mayGrow && !mayGrow(t)) { this.cancelGrowth(t, true); stopped?.(t); cancelled = true; continue; }
                t.grow = Math.min(1, t.grow + dt / 300);
                place(t);
                // Leave the final growth sample to the eligibility/maturity check.
                if (t.grow >= 1 && t.alive) { growing.delete(t); t.grow = undefined; cancelled = true; }
            }
            if (cancelled || touched.size || growing.size) flush();
        }
    };
    return group;
}

// ---------------------------------------------------------------- rocks and reeds
export function buildScatter() {
    const group = new THREE.Group();
    const rockG = new THREE.DodecahedronGeometry(0.6, 0); jitter(rockG, 0.25);
    const rockM = new THREE.MeshStandardMaterial({ color: '#8a8274', roughness: 1, flatShading: true });
    // Allocate the exact upper bound: one entry per attempted placement. Never draw past the instance buffer.
    const rocks = new THREE.InstancedMesh(rockG, rockM, IRON_HILLS.length * 70 + 120);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
    let n = 0;
    seed = 999;
    for (const hl of IRON_HILLS) for (let i = 0; i < 70; i++) {
        const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * hl.r * 1.3;
        const x = hl.x + Math.cos(a) * r, z = hl.z + Math.sin(a) * r;
        e.set(rng() * 3, rng() * 3, rng() * 3); q.setFromEuler(e); s.set(0.6 + rng() * 1.8, 0.5 + rng() * 1.2, 0.6 + rng() * 1.6);
        m4.compose(p.set(x, groundHeight(x, z) + 0.1, z), q, s); rocks.setMatrixAt(n++, m4);
    }
    for (let i = 0; i < 120; i++) {
        const x = (rng() - 0.5) * HALF * 1.88, z = (rng() - 0.5) * HALF * 1.88;
        if (isWater(x, z)) continue;
        let near = false; for (const st of SEATS) if (Math.hypot(x - st.x, z - st.z) < 26) near = true;
        if (near) continue;
        e.set(rng() * 3, rng() * 3, rng() * 3); q.setFromEuler(e); s.setScalar(0.3 + rng() * 0.6);
        m4.compose(p.set(x, groundHeight(x, z), z), q, s); rocks.setMatrixAt(n++, m4);
    }
    rocks.count = n; rocks.castShadow = true; rocks.receiveShadow = true;
    group.add(rocks);
    // reeds along the water
    const reedG = new THREE.ConeGeometry(0.05, 1.3, 3); reedG.translate(0, 0.65, 0);
    { const nn = reedG.attributes.normal; for (let v = 0; v < nn.count; v++) nn.setXYZ(v, nn.getX(v) * 0.3, 1, nn.getZ(v) * 0.3); }
    const reeds = new THREE.InstancedMesh(reedG, new THREE.MeshStandardMaterial({ color: '#7d8443', roughness: 1 }), 1400);
    n = 0;
    for (let i = 0; i < 6000 && n < 1400; i++) {
        const x = (rng() - 0.5) * HALF * 1.92, z = (rng() - 0.5) * HALF * 1.92;
        const h = groundHeight(x, z);
        if (h < WATER_Y - 0.35 || h > WATER_Y + 0.35) continue;
        e.set((rng() - 0.5) * 0.4, rng() * 3, (rng() - 0.5) * 0.4); q.setFromEuler(e); s.set(1, 0.6 + rng() * 0.9, 1);
        m4.compose(p.set(x, h, z), q, s); reeds.setMatrixAt(n++, m4);
    }
    reeds.count = n;
    group.add(reeds);
    // grass tufts on the green, so the plain has a surface and not only a colour
    const tuftG = mergeGeos([0, 1, 2, 3, 4, 5].map(i => { const g = new THREE.PlaneGeometry(0.5, 0.36, 3, 1); const pp = g.attributes.position; for (let v = 0; v < pp.count; v++) if (pp.getY(v) > 0) pp.setX(v, pp.getX(v) * 1.5); g.translate(0, 0.18, 0); g.rotateY(i * Math.PI / 3 + (i > 2 ? Math.PI : 0)); return g; }));
    { const nn = tuftG.attributes.normal; for (let v = 0; v < nn.count; v++) nn.setXYZ(v, 0, 1, 0); }
    const tufts = new THREE.InstancedMesh(tuftG, new THREE.MeshStandardMaterial({ color: '#a8b064', roughness: 1 }), 4000);
    n = 0;
    const tc = new THREE.Color();
    for (let i = 0; i < 14000 && n < 4000; i++) {
        const x = (rng() - 0.5) * HALF * 1.8, z = (rng() - 0.5) * HALF * 1.8;
        const h = groundHeight(x, z);
        if (h < WATER_Y + 0.3 || h > 3) continue;
        let near = false; for (const st of SEATS) if (Math.hypot(x - st.x, z - st.z) < 22) near = true;
        if (near) continue;
        if (fbm(x * 0.06, z * 0.06, 2) < (CFG.trees < 0.3 ? 0.55 : 0.42)) continue;
        e.set(0, rng() * 3, 0); q.setFromEuler(e); s.setScalar(0.6 + rng() * 0.9);
        m4.compose(p.set(x, h, z), q, s); tufts.setMatrixAt(n, m4);
        tc.setHSL(CFG.tuft + rng() * 0.06, CFG.tuft < 0.13 ? 0.22 : 0.28, 0.5 + rng() * 0.14); tufts.setColorAt(n, tc);
        n++;
    }
    tufts.count = n;
    group.add(tufts);
    return group;
}

await paintGround();
await loadStep(0.72);

// ---------------------------------------------------------------- one road map for a whole army
// The cost of reaching the goal from every cell around it (a Dijkstra search out from the goal), so a whole
// army sent to one place gets every man's road from a single search instead of one search per man.
// passable(k) is the cost of stepping onto cell k (-1: never). Searched out to maxNodes cells.
export function distField(tx, tz, passable, maxNodes = 30000) {
    const NN = N * N;
    const D = new Float32Array(NN).fill(Infinity);
    const [ti, tj] = cellOf(tx, tz), goal = idx(ti, tj);
    const hp = [], hk = [];
    const hpush = (k, d) => { hp.push(d); hk.push(k); let i = hp.length - 1; while (i > 0) { const pa = (i - 1) >> 1; if (hp[pa] <= hp[i]) break; [hp[pa], hp[i]] = [hp[i], hp[pa]]; [hk[pa], hk[i]] = [hk[i], hk[pa]]; i = pa; } };
    const hpop = () => { const k = hk[0], d = hp[0], ld = hp.pop(), lk = hk.pop(); if (hp.length) { hp[0] = ld; hk[0] = lk; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < hp.length && hp[l] < hp[m]) m = l; if (r < hp.length && hp[r] < hp[m]) m = r; if (m === i) break; [hp[m], hp[i]] = [hp[i], hp[m]]; [hk[m], hk[i]] = [hk[i], hk[m]]; i = m; } } return [k, d]; };
    D[goal] = 0; hpush(goal, 0);
    let seen = 0;
    while (hp.length && seen < maxNodes) {
        const [k, d] = hpop();
        if (d > D[k]) continue;
        seen++;
        const i = k % N, j = (k / N) | 0;
        // moving from the neighbour n onto k costs the step plus k's own cost (k is where he steps)
        const enter = k === goal ? 0 : passable(k);
        if (enter < 0) continue;
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
            if (!a && !b) continue;
            const ni = i + a, nj = j + b; if (!inGrid(ni, nj)) continue;
            const nk = idx(ni, nj);
            if (a && b) { const p1 = passable(idx(i, nj)), p2 = passable(idx(ni, j)); if (p1 < 0 || p2 < 0 || p1 >= 10 || p2 >= 10) continue; }
            const nd = d + (a && b ? 1.414 : 1) + enter;
            if (nd < D[nk]) { D[nk] = nd; hpush(nk, nd); }
        }
    }
    return { D, goal };
}
// a man's road down the field from where he stands to the goal: cell centres, and the cells
export function fieldRoad(F, sx, sz, passable) {
    const [si, sj] = cellOf(sx, sz); let k = idx(si, sj);
    if (!inGrid(si, sj) || !isFinite(F.D[k])) return null;
    const cells = [], pts = [];
    for (let n = 0; n < 2000 && k !== F.goal; n++) {
        const i = k % N, j = (k / N) | 0; let bk = -1, bd = F.D[k];
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
            if (!a && !b) continue; const ni = i + a, nj = j + b; if (!inGrid(ni, nj)) continue;
            const nk = idx(ni, nj); if (F.D[nk] >= bd) continue;
            if (nk !== F.goal && passable(nk) < 0) continue;
            if (a && b) { const p1 = passable(idx(i, nj)), p2 = passable(idx(ni, j)); if (p1 < 0 || p2 < 0 || p1 >= 10 || p2 >= 10) continue; }
            bd = F.D[nk]; bk = nk;
        }
        if (bk < 0) break;
        k = bk; cells.push(k); pts.push(cellCenter(k % N, (k / N) | 0));
    }
    return { pts, cells, reached: k === F.goal };
}

