// Every person on the map - peasants, craftsmen, soldiers and the two lords - is drawn by one
// renderer. A figure is six parts (body, two legs, two arms, and what he carries), and each part
// of each kind of figure is one instanced mesh, so a hundred and fifty men cost a few dozen draw
// calls instead of thousands. The legs and arms swing on their own joints every frame.
import * as THREE from '../three.module.js?v=b11dec-a';
import { mergeGeos } from './world.js?v=vegetation-review2';

// ---------------------------------------------------------------- geometry kit
function colored(geo, hex) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const c = new THREE.Color(hex);
    const n = g.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.deleteAttribute('uv');
    return g;
}
const PHONE = typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
function cyl(r0, r1, h, y, hex, seg = 7, x = 0, z = 0, rx = 0, rz = 0) {
    if (PHONE) seg = Math.max(5, Math.ceil(seg * 0.6));
    const g = new THREE.CylinderGeometry(r1, r0, h, seg, 1);
    g.translate(0, h / 2, 0);
    if (rx || rz) { g.rotateX(rx); g.rotateZ(rz); }
    g.translate(x, y, z);
    return colored(g, hex);
}
function box(w, h, d, x, y, z, hex, rx = 0, ry = 0, rz = 0) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz);
    g.translate(x, y, z);
    return colored(g, hex);
}
function ball(r, x, y, z, hex, sx = 1, sy = 1, sz = 1, det = 1) {
    det = Math.min(det, PHONE ? (r < 0.06 ? 0 : 1) : 2);   // the crowd's men are small on screen: the close-up models are drawn by hero.js
    const g = new THREE.IcosahedronGeometry(r, det);
    g.scale(sx, sy, sz); g.translate(x, y, z);
    return colored(g, hex);
}
const SKIN = ['#b98a62', '#a5764f', '#c99c74', '#8f6444'];

// the body: hips, a tapered torso, the neck, the head with a nose and a beard, and the head
// covering. Proportions of a man of 1.75 m
// a body of turned profile: hips, waist, chest and shoulders in one smooth piece, a little flat
// front to back like a man's, shaded darker towards the hem so the cloth has depth
function lathe(profile, hex, seg = 16, flat = 0.74) {
    if (PHONE) seg = Math.max(8, Math.ceil(seg * 0.55));
    const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
    g.scale(1, 1, flat);
    const c = colored(g, hex);
    const p = c.attributes.position, col = c.attributes.color;
    let lo = 1e9, hi = -1e9;
    for (let i = 0; i < p.count; i++) { lo = Math.min(lo, p.getY(i)); hi = Math.max(hi, p.getY(i)); }
    for (let i = 0; i < p.count; i++) {
        const k = 0.78 + 0.22 * ((p.getY(i) - lo) / Math.max(0.01, hi - lo)) + (Math.sin(i * 12.9898) * 0.5) * 0.04;
        col.setXYZ(i, col.getX(i) * k, col.getY(i) * k, col.getZ(i) * k);
    }
    c.computeVertexNormals();
    return c;
}
function torso(o) {
    const L = [];
    const skin = SKIN[o.tone || 0];
    // hips to the base of the neck
    L.push(lathe([[0.001, 0.8], [0.19, 0.8], [0.2, 0.9], [0.17, 1.02], [0.19, 1.14], [0.215, 1.26], [0.2, 1.36], [0.13, 1.42], [0.06, 1.45], [0.001, 1.45]], o.coat));
    if (o.skirt) L.push(lathe([[0.18, 1.0], [0.2, 0.86], [0.25, 0.6], [0.3, 0.36], [0.31, 0.34]], o.skirt, 18, 0.85));   // the long robe, open at the hem
    L.push(cyl(0.178, 0.178, 0.06, 0.99, o.belt || '#4a3422', 14));
    if (o.belt !== null) L.push(box(0.06, 0.22, 0.02, 0.09, 0.82, 0.16, o.belt || '#4a3422', 0.1));   // the sash's hanging end
    if (o.surcoat) L.push(box(0.36, 0.66, 0.04, 0, 1.0, 0.155, o.surcoat));
    if (o.cross) { L.push(box(0.06, 0.3, 0.02, 0, 1.18, 0.18, o.cross)); L.push(box(0.22, 0.06, 0.02, 0, 1.24, 0.18, o.cross)); }
    L.push(cyl(0.056, 0.062, 0.12, 1.4, skin, 10));            // neck
    L.push(ball(0.08, -0.205, 1.36, 0, o.sleeve || o.coat, 1, 0.8, 1, 2)); L.push(ball(0.08, 0.205, 1.36, 0, o.sleeve || o.coat, 1, 0.8, 1, 2));  // shoulders
    if (o.cloak) { const c = lathe([[0.2, 1.38], [0.26, 1.1], [0.3, 0.7], [0.32, 0.45]], o.cloak, 14, 1); const p = c.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > -0.05) p.setZ(i, -0.05 - Math.abs(p.getX(i)) * 0.05); c.computeVertexNormals(); L.push(c); }
    if (o.back === 'quiver') L.push(cyl(0.06, 0.05, 0.55, 1.0, '#5a3c22', 8, 0.1, -0.2, 0.25, -0.2));
    if (o.back === 'shield') L.push(ball(0.3, 0, 1.15, -0.22, o.shield || '#6b4a2c', 1, 1, 0.18));
    return mergeGeos(L);
}
// the head turns on its own: built round the top of the neck (y = 1.46)
const NECK = 1.46;
function head(o) {
    const L = [];
    const skin = SKIN[o.tone || 0];
    L.push(ball(0.112, 0, 1.625, 0.0, skin, 0.9, 1.1, 1.0, 3));      // skull
    L.push(ball(0.085, 0, 1.56, 0.03, skin, 0.95, 0.75, 1.0, 2));     // jaw
    L.push(ball(0.028, 0, 1.6, 0.112, skin, 0.75, 1.15, 1.25, 2));    // nose
    L.push(ball(0.016, -0.04, 1.645, 0.096, '#f1e9dc', 1, 0.7, 0.5)); L.push(ball(0.016, 0.04, 1.645, 0.096, '#f1e9dc', 1, 0.7, 0.5));   // eyes
    L.push(ball(0.009, -0.04, 1.645, 0.104, '#1a120c')); L.push(ball(0.009, 0.04, 1.645, 0.104, '#1a120c'));
    L.push(box(0.05, 0.013, 0.02, -0.042, 1.672, 0.098, o.beard || '#3a2a1c', 0, 0, 0.12));  // brows
    L.push(box(0.05, 0.013, 0.02, 0.042, 1.672, 0.098, o.beard || '#3a2a1c', 0, 0, -0.12));
    L.push(box(0.04, 0.01, 0.01, 0, 1.553, 0.106, '#6a3a2c'));      // mouth
    L.push(ball(0.026, -0.108, 1.62, 0.0, skin, 0.45, 1, 0.8)); L.push(ball(0.026, 0.108, 1.62, 0.0, skin, 0.45, 1, 0.8));  // ears
    if (o.beard) {
        L.push(ball(0.05, 0, 1.578, 0.088, o.beard, 1.3, 0.33, 0.5));
        L.push(ball(0.092, 0, 1.53, 0.05, o.beard, 1.0, 0.85, 0.72, 2));
        L.push(ball(0.05, 0, 1.475, 0.075, o.beard, 0.8, 0.9, 0.6));   // the beard's point
    }
    if (o.wrap) {   // a turban: wound cloth in rings, and a tail at the back
        L.push(ball(0.135, 0, 1.69, -0.005, o.wrap, 1.05, 0.62, 1.05, 2));
        for (let k = 0; k < 3; k++) { const t = new THREE.TorusGeometry(0.118 - k * 0.012, 0.028, PHONE ? 4 : 6, PHONE ? 9 : 16); t.rotateX(Math.PI / 2 + 0.12 * (k - 1)); t.translate(0, 1.655 + k * 0.04, -0.005); L.push(colored(t, o.wrap)); }
        L.push(box(0.07, 0.2, 0.02, 0.03, 1.5, -0.12, o.wrap, 0.25));
    }
    if (o.helm === 'cone') { L.push(cyl(0.125, 0.02, 0.22, 1.66, '#7d7d7a', 14)); L.push(cyl(0.13, 0.13, 0.04, 1.64, '#5d5b55', 14)); L.push(cyl(0.012, 0.004, 0.08, 1.86, '#5d5b55', 6)); }
    if (o.helm === 'great') { L.push(cyl(0.135, 0.13, 0.27, 1.5, '#8c8c88', 14)); L.push(box(0.2, 0.025, 0.02, 0, 1.64, 0.13, '#1c1c1c')); L.push(box(0.02, 0.1, 0.02, 0, 1.56, 0.135, '#1c1c1c')); }
    if (o.helm === 'nasal') { L.push(ball(0.13, 0, 1.68, 0, '#878580', 1, 0.78, 1, 2)); L.push(box(0.025, 0.11, 0.02, 0, 1.6, 0.12, '#878580')); }
    if (o.helm === 'crown') { L.push(cyl(0.125, 0.13, 0.08, 1.7, '#c9a043', 14)); for (let k = 0; k < 6; k++) { const a = k / 6 * 6.283; L.push(cyl(0.02, 0.002, 0.07, 1.78, '#d8b050', 4, Math.cos(a) * 0.12, Math.sin(a) * 0.12)); } }
    const g = mergeGeos(L);
    g.translate(0, -NECK, 0);
    return g;
}
const KNEE = 0.44, ELBOW = 0.3;
// a horse in parts: the body with neck, head, tail and the cloth over it; four legs that swing from the shoulder
function horseBody(o) {
    const L = [], hc = o.horse || '#6b4a32', dark = '#2a1e14';
    L.push(ball(0.42, 0, 1.28, 0, hc, 0.95, 1.0, 2.15, 2));                    // barrel
    L.push(ball(0.38, 0, 1.36, 0.62, hc, 1, 1.05, 1.1, 2));                    // chest
    L.push(ball(0.36, 0, 1.32, -0.62, hc, 1, 1.0, 1.1, 2));                    // haunch
    const neck = new THREE.CylinderGeometry(0.17, 0.27, 0.95, 10); neck.rotateX(0.75); neck.translate(0, 1.78, 1.02); L.push(colored(neck, hc));
    L.push(ball(0.15, 0, 2.08, 1.38, hc, 0.85, 0.95, 1.9, 2));                 // head
    L.push(ball(0.09, 0, 1.98, 1.62, '#3a2a20', 0.9, 0.9, 1.1));               // muzzle
    L.push(ball(0.04, -0.07, 2.22, 1.24, dark)); L.push(ball(0.04, 0.07, 2.22, 1.24, dark));   // ears
    L.push(box(0.06, 0.5, 0.7, 0, 1.85, 0.95, dark, 0.75));                    // mane
    const tail = new THREE.CylinderGeometry(0.06, 0.02, 0.75, 6); tail.rotateX(-0.5); tail.translate(0, 1.12, -1.0); L.push(colored(tail, dark));
    if (o.caparison) {                                                         // the cloth, and a saddle
        L.push(box(0.9, 0.62, 1.5, 0, 1.08, 0.0, o.caparison));
        L.push(box(0.5, 0.12, 0.5, 0, 1.72, 0.05, '#4a3422'));
    } else L.push(box(0.5, 0.12, 0.5, 0, 1.72, 0.05, '#4a3422'));
    return mergeGeos(L);
}
function horseLeg(o) {
    const hc = o.horse || '#6b4a32';
    return mergeGeos([cyl(0.06, 0.1, 0.5, -0.5, hc, 7), cyl(0.045, 0.06, 0.45, -0.95, hc, 7), cyl(0.07, 0.065, 0.1, -1.05, '#1e1610', 7)]);
}
const HORSE_LEGS = [[-0.22, 1.12, 0.62], [0.22, 1.12, 0.62], [-0.22, 1.12, -0.62], [0.22, 1.12, -0.62]];
const RIDE_Y = 0.98;
function thigh(o) {
    return mergeGeos([cyl(0.072, 0.088, 0.46, -0.46, o.hose || o.coat, 8), ball(0.068, 0, -KNEE, 0.01, o.hose || o.coat)]);
}
function shin(o) {   // hangs from the knee
    const L = [];
    L.push(cyl(0.05, 0.068, 0.42, -0.44, o.hose || '#6e5a42', 8));
    L.push(box(0.1, 0.07, 0.25, 0, -0.46, 0.05, o.shoe || '#3e2c1c'));
    L.push(ball(0.05, 0, -0.44, 0.15, o.shoe || '#3e2c1c', 1, 0.6, 1));
    return mergeGeos(L);
}
function arm(o, right) {
    const L = [];
    const skin = SKIN[o.tone || 0];
    L.push(cyl(0.042, 0.054, 0.28, -0.27, o.sleeve2 || o.sleeve || o.coat, 8));   // forearm, hung from the elbow
    L.push(ball(0.048, 0, -0.32, 0.012, skin, 0.9, 1.15, 1));
    L.push(ball(0.02, 0, -0.3, 0.05, skin));   // thumb
    const tool = right ? o.right : o.left;
    // tools and weapons are held in the fist and point forward of it (along the hand's z), so a
    // raised arm lifts the axe over the head and an arm held out levels the spear
    const H = -0.32;
    const rod = (r, len, z0, hex) => { const g = new THREE.CylinderGeometry(r, r, len, 5); g.rotateX(Math.PI / 2); g.translate(0, H, z0 + len / 2); return colored(g, hex); };
    if (tool === 'axe') { L.push(rod(0.02, 0.8, -0.12, '#7a5a38')); L.push(box(0.03, 0.16, 0.12, 0, H - 0.06, 0.62, '#8a8a86')); }
    if (tool === 'pick') { L.push(rod(0.02, 0.82, -0.12, '#7a5a38')); L.push(box(0.03, 0.46, 0.05, 0, H, 0.66, '#77756f')); }
    if (tool === 'hoe') { L.push(rod(0.018, 1.3, -0.5, '#86643e')); L.push(box(0.16, 0.14, 0.03, 0, H - 0.07, 0.78, '#77756f')); }
    if (tool === 'hammer') { L.push(rod(0.02, 0.42, -0.05, '#7a5a38')); L.push(box(0.08, 0.16, 0.08, 0, H, 0.36, '#55534e')); }
    if (tool === 'rod') { L.push(rod(0.014, 2.6, -0.2, '#9a8458')); }
    if (tool === 'spear') { L.push(rod(0.017, 2.4, -1.0, '#7a5a38')); const t = new THREE.ConeGeometry(0.035, 0.24, 5); t.rotateX(Math.PI / 2); t.translate(0, H, 1.52); L.push(colored(t, '#a8a8a2')); }
    if (tool === 'sword') { L.push(box(0.012, 0.045, 0.82, 0, H, 0.5, '#c9c9c4')); L.push(box(0.2, 0.03, 0.03, 0, H, 0.08, '#7a6a3a')); }
    if (tool === 'saif') { const g = new THREE.BoxGeometry(0.012, 0.05, 0.8); const p2 = g.attributes.position; for (let i = 0; i < p2.count; i++) { const z = p2.getZ(i) + 0.4; p2.setY(i, p2.getY(i) + z * z * 0.12); } g.translate(0, H, 0.5); L.push(colored(g, '#c9c9c4')); L.push(box(0.18, 0.03, 0.03, 0, H, 0.08, '#b08a3a')); }
    if (tool === 'bow') { const cv = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, H + 0.02, -0.66), new THREE.Vector3(0, H - 0.3, 0), new THREE.Vector3(0, H + 0.02, 0.66)); L.push(colored(new THREE.TubeGeometry(cv, 10, 0.016, 4), '#5a3a20')); L.push(box(0.006, 0.006, 1.3, 0, H + 0.03, 0, '#d8d0c0')); }
    if (tool === 'sling') { L.push(box(0.01, 0.01, 0.5, 0, H - 0.25, 0.05, '#6a5030', 0.9)); L.push(ball(0.045, 0, H - 0.47, 0.16, '#8a8478')); }
    if (tool === 'pot') { L.push(ball(0.11, 0, H + 0.02, 0.06, '#9a5a34', 1, 1.2, 1)); L.push(ball(0.05, 0, H + 0.16, 0.06, '#ffb040')); }
    if (tool === 'dagger') { L.push(box(0.01, 0.035, 0.36, 0, H, 0.24, '#d0d0ca')); L.push(box(0.08, 0.02, 0.02, 0, H, 0.06, '#3a2a1a')); }
    if (tool === 'shield-round') L.push(ball(0.34, 0.0, H + 0.1, 0.1, o.shield || '#6b4a2c', 0.16, 1, 1));
    if (tool === 'shield-kite') { const sh = new THREE.CircleGeometry(0.36, 3); sh.rotateZ(Math.PI / 2); sh.scale(1.6, 0.85, 1); sh.rotateY(Math.PI / 2); sh.translate(0.06, H + 0.05, 0.1); const sh2 = sh.clone(); sh2.rotateY(Math.PI); sh2.translate(0.12, 0, 0.2); L.push(colored(sh, o.shield || '#9c2b23')); L.push(colored(sh2, o.shield || '#9c2b23')); }
    return mergeGeos(L);
}
// Review-only prop pivot: the hand supplies position; facing supplies orientation.
function mountedProp(o) {
    const shaft = new THREE.CylinderGeometry(.022,.022,3.4,5);shaft.rotateX(Math.PI/2);shaft.translate(0,0,.5);
    const tip = new THREE.ConeGeometry(.04,.30,5);tip.rotateX(Math.PI/2);tip.translate(0,0,2.35);
    const geo = mergeGeos([colored(shaft,'#6a4a2c'),colored(tip,'#c7c6ba'),box(.012,.16,.24,0,.08,1.90,o.pennant||'#2f5a3a')]);
    shaft.dispose();tip.dispose();return geo;
}
function upperArm(o) {
    return mergeGeos([cyl(0.054, 0.066, 0.3, -0.3, o.sleeve || o.coat, 8), ball(0.052, 0, -ELBOW, 0, o.sleeve || o.coat)]);
}

// the shape of one blow over time: for a thrust how far the arm is drawn back and driven forward, for a
// cut how high the blade is raised and how far it has come down; lunge leans the body into it
function swingCurve(f) {
    const t = f.swingT === undefined ? 9 : f.swingT, k = Math.min(1, t / 0.7);
    if (t >= 0.7) return { thrust: f.thrust, back: 0, fwd: 0, up: 0.12, cut: 0, lunge: 0 };
    if (f.thrust) {
        const back = k < 0.4 ? k / 0.4 : k < 0.55 ? 1 - (k - 0.4) / 0.15 : 0;
        const fwd = k < 0.4 ? 0 : k < 0.55 ? (k - 0.4) / 0.15 : 1 - (k - 0.55) / 0.45;
        return { thrust: true, back, fwd, up: 0, cut: 0, lunge: fwd };
    }
    const up = k < 0.45 ? Math.sin(k / 0.45 * Math.PI / 2) : k < 0.6 ? 1 - (k - 0.45) / 0.15 : 0;
    const cut = k < 0.45 ? 0 : k < 0.6 ? (k - 0.45) / 0.15 : 1 - (k - 0.6) / 0.4;
    return { thrust: false, back: 0, fwd: 0, up, cut, lunge: cut * 0.8 };
}
// ---------------------------------------------------------------- the figures
const LINEN = '#cdbf9f', LINEN2 = '#a89a78', OCHRE = '#b48a4a', GREEN = '#58683c', MAIL = '#77786f', RED = '#8e2a20', WHITE = '#e6dfcf', BROWN = '#6d4f33', BLUE = '#3d5267';
export const ARCH = {
    // the people of the castle
    peasant: { coat: LINEN2, wrap: LINEN, beard: '#3a2a1c', skirt: LINEN2 },
    woodcutter: { coat: BROWN, wrap: LINEN, beard: '#3a2a1c', right: 'axe' },
    digger: { coat: '#8a6a4a', wrap: LINEN2, beard: '#2e2218', right: 'pick' },
    farmer: { coat: OCHRE, wrap: '#d8c8a0', beard: '#4a3622', right: 'hoe', skirt: OCHRE },
    hunter: { coat: '#6a5a3a', wrap: '#7a6a4a', beard: '#3a2a1c', right: 'bow', back: 'quiver' },
    fisher: { coat: '#7d8a8a', wrap: LINEN, beard: '#4a3622', right: 'rod' },
    craftsman: { coat: '#80603e', wrap: LINEN, beard: '#3a2a1c', right: 'hammer' },
    baker: { coat: '#e2d8c2', wrap: '#efe8d8', beard: '#4a3622', skirt: '#e2d8c2' },
    // Saladin's army
    'ay-spear': { coat: OCHRE, sleeve: OCHRE, wrap: GREEN, beard: '#241a12', right: 'spear', left: 'shield-round', shield: '#6b4a2c', skirt: GREEN },
    'ay-sword': { coat: MAIL, sleeve: MAIL, helm: 'cone', wrap: WHITE, beard: '#241a12', right: 'saif', left: 'shield-round', shield: '#2f5a3a', skirt: GREEN, cloak: GREEN },
    'ay-archer': { coat: LINEN, wrap: '#efe6d2', beard: '#241a12', right: 'bow', back: 'quiver', skirt: OCHRE },
    'ay-lord': { coat: MAIL, sleeve: GREEN, wrap: '#f2ede0', beard: '#1d1610', right: 'saif', left: 'shield-round', shield: '#c9a043', skirt: '#f2ede0', cloak: '#2f5a3a' },
    'ay-cav': { coat: MAIL, sleeve: MAIL, helm: 'cone', wrap: WHITE, beard: '#241a12', right: 'lance', left: 'shield-round', shield: '#2f5a3a', cloak: GREEN, horse: '#6b4a32', caparison: GREEN, pennant: GREEN },
    'ay-slinger': { coat: '#b8a47a', wrap: '#d8ccb0', beard: '#2a1e14', right: 'sling', skirt: '#9a8458' },
    'ay-naft': { coat: '#7a3a1a', sleeve: '#5a2a14', wrap: '#2a2420', beard: '#1d1610', right: 'pot', skirt: '#5a2a14' },
    'assassin': { coat: '#1d1d22', sleeve: '#1d1d22', wrap: '#141418', beard: '#0e0c0a', right: 'dagger', left: 'dagger', skirt: '#1d1d22', belt: '#7a1a14' },
    // the Crusaders
    'cr-spear': { coat: LINEN2, sleeve: LINEN2, helm: 'nasal', beard: '#5a3a22', right: 'spear', left: 'shield-kite', shield: RED, surcoat: '#b8a77c' },
    'cr-sword': { coat: MAIL, sleeve: MAIL, helm: 'great', right: 'sword', left: 'shield-kite', shield: '#e6dfcf', surcoat: WHITE, cross: RED, hose: MAIL },
    'cr-archer': { coat: '#6a5f48', helm: 'nasal', beard: '#6a4a2a', right: 'bow', back: 'quiver', skirt: '#6a5f48' },
    'cr-cav': { coat: MAIL, sleeve: MAIL, helm: 'great', right: 'lance', left: 'shield-kite', shield: '#e6dfcf', surcoat: WHITE, cross: RED, hose: MAIL, horse: '#d8d0c0', caparison: RED, pennant: RED },
    'cr-slinger': { coat: '#7a6a50', helm: 'nasal', beard: '#6a4a2a', right: 'sling', skirt: '#6a5f48' },
    'cr-naft': { coat: '#5a4a3a', helm: 'nasal', beard: '#5a3a22', right: 'pot', skirt: '#4a3a2a' },
    'cr-lord': { coat: MAIL, sleeve: MAIL, helm: 'crown', beard: '#8a5a2a', right: 'sword', left: 'shield-kite', shield: RED, surcoat: RED, cross: '#e8c54a', cloak: BLUE, hose: MAIL }
};
// veterans: as the troop line and the armour are upgraded, the men are better equipped.
// '+' (level 3): mail coat and a helmet; '++' (level 5): a cloak, a gilded shield and the full helm
for (const [name, o] of Object.entries(ARCH)) {
    if (!/^(ay|cr)-/.test(name) || /lord/.test(name)) continue;
    const ay = name.startsWith('ay');
    ARCH[name + '+'] = { ...o, coat: MAIL, sleeve: MAIL, helm: o.helm && o.helm !== 'nasal' ? o.helm : ay ? 'cone' : 'nasal', hose: ay ? o.hose : MAIL };
    ARCH[name + '++'] = { ...ARCH[name + '+'], helm: ay ? 'cone' : 'great', cloak: ay ? '#2f5a3a' : BLUE, shield: o.shield ? '#c9a043' : o.shield,
        surcoat: ay ? o.surcoat : (o.surcoat || WHITE), cross: ay ? o.cross : (o.cross || RED), skirt: ay ? (o.skirt || '#2f5a3a') : o.skirt, pennant: o.pennant ? '#c9a043' : o.pennant };
}

// what a man carries home on his shoulder
const LOADS = {
    wood: () => mergeGeos([cyl(0.07, 0.07, 1.0, -0.5, '#7a5634', 6, 0, 0, Math.PI / 2), cyl(0.06, 0.06, 0.9, -0.45, '#6a4a2c', 6, 0, 0.12, Math.PI / 2)]),
    clay: () => mergeGeos([box(0.42, 0.22, 0.32, 0, 0, 0, '#9a5a3a')]),
    bricks: () => mergeGeos([box(0.36, 0.1, 0.2, 0, 0, 0, '#a8603e'), box(0.36, 0.1, 0.2, 0, 0.11, 0, '#b4704a'), box(0.36, 0.1, 0.2, 0, 0.22, 0, '#9e5838')]),
    iron: () => mergeGeos([ball(0.17, 0, 0, 0, '#55504a', 1.2, 0.8, 1, 0)]),
    wheat: () => mergeGeos([cyl(0.14, 0.08, 0.7, -0.35, '#d1b260', 6, 0, 0, Math.PI / 2)]),
    flour: () => mergeGeos([ball(0.2, 0, 0, 0, '#ece4d2', 1, 1.3, 0.9)]),
    bread: () => mergeGeos([cyl(0.22, 0.18, 0.12, 0, '#8a6a40', 8), ball(0.07, 0.07, 0.15, 0, '#c58a44'), ball(0.07, -0.07, 0.15, 0.03, '#b87e3c'), ball(0.07, 0, 0.16, -0.07, '#c89048')]),
    meat: () => mergeGeos([ball(0.17, 0, 0, 0, '#8a3a2e', 1.3, 0.8, 0.9)]),
    fish: () => mergeGeos([ball(0.12, 0, 0, 0, '#9aa6a2', 2.2, 0.6, 0.6), ball(0.1, 0, 0.13, 0.03, '#8c9a96', 2.0, 0.55, 0.55)]),
    bow: () => mergeGeos([cyl(0.015, 0.015, 1.1, -0.55, '#5a3a20', 5, 0, 0, Math.PI / 2), cyl(0.015, 0.015, 1.1, -0.55, '#6a4a28', 5, 0, 0.08, Math.PI / 2)]),
    spear: () => mergeGeos([cyl(0.016, 0.016, 2.0, -1.0, '#7a5a38', 5, 0, 0, Math.PI / 2), cyl(0.016, 0.016, 2.0, -1.0, '#7a5a38', 5, 0, 0.06, Math.PI / 2)]),
    sword: () => mergeGeos([box(0.04, 0.04, 0.9, 0, 0, 0, '#b9b9b2'), box(0.04, 0.04, 0.9, 0.06, 0, 0, '#c4c4bd')]),
    stone: () => mergeGeos([ball(0.18, 0, 0, 0, '#8a8478', 1.1, 0.8, 1, 0)])
};

const HIP_Y = 0.92, HIP_X = 0.1, SHO_Y = 1.42, SHO_X = 0.235;
const PARTS = ['body', 'head', 'legL', 'legR', 'shinL', 'shinR', 'armL', 'armR', 'foreL', 'foreR'];
// A rigid distant silhouette keeps coat/helmet/weapon and horse colors. Only the scene's
// far camera uses it; near joint animation, shadows, portraits and gameplay stay unchanged.
function farSoldier(o) {
    const y = o.horse ? RIDE_Y - 0.10 : 0, c = o.surcoat || o.coat, leg = o.hose || o.skirt || c;
    const g = [box(.39,.53,.25,0,1.27+y,0,c), box(.26,.30,.24,0,1.67+y,0,o.wrap || (o.helm ? MAIL : '#af8261')),
        box(.12,.67,.13,-.10,.55+y,.04,leg,-.10), box(.12,.67,.13,.10,.55+y,-.04,leg,.10),
        box(.11,.47,.14,-.25,1.23+y,.03,o.sleeve || c,-.3), box(.11,.47,.14,.25,1.23+y,.08,o.sleeve || c,-.55)];
    if (o.left?.startsWith('shield')) g.push(box(.27,.38,.05,-.26,1.14+y,.16,o.shield || BROWN));
    if (o.right === 'spear' || o.right === 'lance') g.push(box(.035,1.88,.04,.25,1.16+y,.13,BROWN,-.12),box(.055,.18,.055,.25,2.18+y,.02,MAIL));
    else if (o.right === 'bow') g.push(box(.035,.66,.11,.25,1.2+y,.13,BROWN,-.32));
    else if (/saif|sword|dagger/.test(o.right || '')) g.push(box(.045,.60,.04,.25,1.27+y,.12,MAIL,-.55));
    if (o.horse) {
        g.push(box(.51,.62,1.32,0,1.0,0,o.horse),box(.32,.56,.28,0,1.44,.55,o.horse,-.24),box(.29,.27,.47,0,1.65,.71,o.horse));
        for (const x of [-.18,.18]) for (const z of [-.47,.46]) g.push(box(.12,.76,.13,x,.49,z,o.horse));
    }
    const geo = mergeGeos(g); for (const part of g) part.dispose(); return geo;
}
const HPARTS = ['horse', 'hl0', 'hl1', 'hl2', 'hl3'];

export function createCrowd(scene, onBuffer = null) {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0.0 });
    const metalMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 });
    const kinds = {};
    const CAP = 260;
    function kind(name) {
        if (kinds[name]) return kinds[name];
        const o = ARCH[name];
        const m = /sword|lord|\+/.test(name) ? metalMat : mat;
        const mk = (geo) => {
            const im = new THREE.InstancedMesh(geo, m, CAP);
            im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP * 3).fill(1), 3);
            im.castShadow = true; im.receiveShadow = false; im.count = 0; im.frustumCulled = false;
            scene.add(im); return im;
        };
        const k = { name, free: [], used: 0,
            body: mk(torso(o)), head: mk(head(o)), legL: mk(thigh(o)), legR: mk(thigh(o)), shinL: mk(shin(o)), shinR: mk(shin(o)),
            armL: mk(upperArm(o)), armR: mk(upperArm(o)), foreL: mk(arm(o, false)), foreR: mk(arm(o, true)) };
        k.parts = PARTS.slice();
        if (o.horse) { const hm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }); const mh = geo => { const im = mk(geo); im.material = hm; return im; }; k.horse = mh(horseBody(o)); const lg = horseLeg(o); for (let i = 0; i < 4; i++) k['hl' + i] = mh(lg); k.parts.push(...HPARTS); k.mounted = true; }
        if (o.horse && o.right==='lance') { k.lance=mk(mountedProp(o));k.parts.push('lance'); }
        k.farEligible = /^(ay|cr)-/.test(name) && !name.includes('lord') || name === 'assassin';
        k.arch = o; kinds[name] = k;
        return k;
    }
    const loads = {};
    for (const [name, f] of Object.entries(LOADS)) {
        const im = new THREE.InstancedMesh(f(), mat, 200);
        im.castShadow = true; im.count = 0; im.frustumCulled = false;
        scene.add(im);
        loads[name] = im;
    }
    // shadow blobs under every figure: one instanced quad
    const blobTex = (() => {
        const c = document.createElement('canvas'); c.width = c.height = 64;
        const x = c.getContext('2d');
        const g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
        g.addColorStop(0, 'rgba(0,0,0,0.42)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g; x.fillRect(0, 0, 64, 64);
        return new THREE.CanvasTexture(c);
    })();
    const blobGeo = new THREE.PlaneGeometry(0.9, 0.9); blobGeo.rotateX(-Math.PI / 2);
    const blobs = new THREE.InstancedMesh(blobGeo, new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }), 1200);
    blobs.count = 0; blobs.frustumCulled = false; blobs.renderOrder = 2;
    scene.add(blobs);

    const figures = new Set();
    // Typed GPU buffers cannot be extended in-place. Recreate only this archetype's meshes on overflow,
    // keeping the geometry, animation slots, vertex colors and the existing detail path intact.
    function ensureDetailCapacity(k, needed) {
        const current = k.body.instanceMatrix.count;
        if (needed <= current) return;
        const size = Math.max(needed, Math.ceil(current * 1.5));
        if (onBuffer) onBuffer('GROW', [Object.keys(ARCH).indexOf(k.name),current,size,k.parts.length,needed]);
        for (const part of k.parts) {
            const old = k[part], next = new THREE.InstancedMesh(old.geometry, old.material, size);
            next.instanceMatrix.array.set(old.instanceMatrix.array);
            const color = new Float32Array(size * 3).fill(1);
            color.set(old.instanceColor.array);
            next.instanceColor = new THREE.InstancedBufferAttribute(color, 3);
            next.count = old.count; next.castShadow = old.castShadow; next.receiveShadow = old.receiveShadow;
            next.frustumCulled = old.frustumCulled; next.renderOrder = old.renderOrder;
            scene.remove(old); old.dispose(); k[part] = next; scene.add(next);
        }
    }
    function add(name, x, y, z) {
        const k = kind(name);
        const f = { k, slot: -1, x, y, z, rot: 0, phase: Math.random() * 6, walk: 0, work: 0, workT: 0, carry: null,
            armL: 0, armR: 0, legs: 0, scale: 1, fallen: 0, visible: true, pose: 'stand', name,
            size: 0.93 + Math.random() * 0.13, tint: 0.84 + Math.random() * 0.24, warm: (Math.random() - 0.5) * 0.08, idle: Math.random() * 6, lean: 0 };
        f.slot = k.free.length ? k.free.pop() : k.used++;
        ensureDetailCapacity(k, f.slot + 1);
        paintTint(f);
        figures.add(f);
        return f;
    }
    function remove(f) {
        if (!figures.has(f)) return;
        figures.delete(f);
        f.k.free.push(f.slot);
        hide(f);
    }
    const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
    function hide(f) {
        for (const p of f.k.parts) f.k[p].setMatrixAt(f.slot, ZERO);
    }
    // no two men alike: each gets his own shade of cloth and skin
    const tc = new THREE.Color();
    function paintTint(f) {
        tc.setRGB(f.tint + f.warm, f.tint, f.tint - f.warm);
        for (const p of f.k.parts) { f.k[p].setColorAt(f.slot, tc); f.k[p].instanceColor.needsUpdate = true; }
    }
    function swap(f, name) {
        if (f.name === name) return;
        figures.delete(f); f.k.free.push(f.slot); hide(f);
        const k = kind(name);
        f.k = k; f.name = name; f.slot = k.free.length ? k.free.pop() : k.used++;
        ensureDetailCapacity(k, f.slot + 1);
        figures.add(f);
        paintTint(f);
    }
    const base = new THREE.Matrix4(), part = new THREE.Matrix4(), out = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
    const upper = new THREE.Matrix4(), wrist = new THREE.Vector3();
    // a limb on two joints: hip and knee, or shoulder and elbow
    function limb(f, m1, m2, x, y, rx, rz, len, bend) {
        e.set(rx, 0, rz); q.setFromEuler(e);
        part.compose(v.set(x, y, 0), q, s.set(1, 1, 1));
        upper.multiplyMatrices(base, part);
        m1.setMatrixAt(f.slot, upper);
        e.set(bend, 0, 0); q.setFromEuler(e);
        part.compose(v.set(0, -len, 0), q, s.set(1, 1, 1));
        out.multiplyMatrices(upper, part);
        m2.setMatrixAt(f.slot, out);
    }
    let clockT = 0, lastT = performance.now();
    const frus = new THREE.Frustum(), pv = new THREE.Matrix4(), sph = new THREE.Sphere(new THREE.Vector3(), 2.6);
    function farRig(k) {
        if (k.far && k.far.instanceMatrix.count >= k.used) return k.far;
        const oldSize = k.far?.instanceMatrix.count || 0;
        const geo = k.far ? k.far.geometry : farSoldier(k.arch);
        if (k.far) { scene.remove(k.far); k.far.dispose(); }
        const capacity = Math.max(CAP, k.used * 2);
        if (onBuffer) onBuffer('FARBUF', [Object.keys(ARCH).indexOf(k.name),oldSize,capacity,k.used]);
        const mesh = new THREE.InstancedMesh(geo, mat, capacity);
        mesh.count = 0; mesh.frustumCulled = false; mesh.name = 'army-far-' + k.name;
        k.far = mesh; scene.add(mesh); return mesh;
    }
    let wasFar = false;
    function update(cam, farView = false) {
        if (wasFar && !farView) for (const f of figures) if (f.k.farEligible) f.culled = false;
        wasFar = farView;
        // men out of the picture are not posed at all this frame (a big army off screen cost the most here)
        let cull = false;
        if (cam && cam.projectionMatrix) { cam.updateMatrixWorld(); pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frus.setFromProjectionMatrix(pv); cull = true; }
        const now = performance.now(); clockT += Math.min(0.1, (now - lastT) / 1000); lastT = now;
        const shadowOn = !(PHONE && figures.size > 140);
        for (const k of Object.values(kinds)) {
            const simple = farView && k.farEligible && k.used > 0;
            if (simple) farRig(k).castShadow = shadowOn;
            if (k.far) k.far.count = 0;
            for (const p of k.parts) { k[p].count = simple ? 0 : k.used; k[p].castShadow = shadowOn; }
        }
        for (const im of Object.values(loads)) im.count = 0;
        let nb = 0;
        const dtC = Math.min(0.1, clockT - (update.last || clockT)); update.last = clockT;
        for (const f of figures) {
            if (f.swingT !== undefined) f.swingT += dtC;
            if (f.hitT > 0) f.hitT -= dtC;
            if (farView && f.k.farEligible && f.k.far) {
                f.culled = false;
                if (!f.visible || f.lod) continue;
                if (cull) { sph.center.set(f.x, f.y + 1, f.z); if (!frus.intersectsSphere(sph)) { f.culled = true; continue; } }
                const rig = f.k.far, bob = f.walk ? Math.sin(f.phase * 2) * .055 * f.walk : 0;
                e.set(f.fallen ? -Math.PI / 2 * Math.min(1,f.fallen) : .04 * f.walk, f.rot, f.walk ? Math.sin(f.phase) * .07 * f.walk : 0, 'YXZ');
                q.setFromEuler(e); base.compose(v.set(f.x, f.y + bob, f.z), q, s.setScalar(f.scale * f.size));
                rig.setColorAt(rig.count, tc.setRGB(f.tint + f.warm, f.tint, f.tint - f.warm));
                rig.setMatrixAt(rig.count++, base);
                if (nb < 1200) { part.makeTranslation(f.x, f.y + .03, f.z); blobs.setMatrixAt(nb++,part); }
                continue;
            }
            if (!f.visible) { hide(f); f.culled = false; continue; }
            if (cull) { sph.center.set(f.x, f.y + 1, f.z); if (!frus.intersectsSphere(sph)) { if (!f.culled) { hide(f); f.culled = true; } continue; } f.culled = false; }
            // a fallen man lies on his side
            // lean into the walk, a little more under a load; breathe and sway a touch when still
            const still = 1 - Math.min(1, f.walk);
            const sw0 = f.pose === 'strike' ? swingCurve(f) : null;
            const flinch = f.hitT > 0 ? Math.sin(Math.min(1, f.hitT / 0.35) * Math.PI) : 0;   // knocked back a step by a blow
            const leanTo = f.fallen ? 0 : f.walk * 0.07 + (f.carry ? 0.06 : 0) + (f.pose === 'work' ? 0.1 : 0) + (sw0 ? sw0.lunge * 0.22 : 0) + (f.pose === 'guard' ? 0.07 : 0) - flinch * 0.2;
            f.lean += (leanTo - f.lean) * 0.15;
            const sway = still * Math.sin(clockT * 0.9 + f.idle) * 0.025;
            e.set((f.fallen ? -Math.PI / 2 * Math.min(1, f.fallen) : 0) + f.lean, f.rot + sway, Math.sin(f.phase) * 0.03 * f.walk, 'YXZ'); q.setFromEuler(e);
            // a cheer: little jumps of joy, each man to his own beat
            const bob = f.pose === 'cheer' ? Math.max(0, Math.sin(clockT * 6.5 + f.idle * 7)) * 0.16 : f.walk ? (Math.abs(Math.cos(f.phase)) - 0.6) * 0.045
                : f.pose === 'guard' ? -0.05 + Math.abs(Math.sin(clockT * 3.2 + f.idle * 5)) * 0.03 : Math.sin(clockT * 1.7 + f.idle) * 0.008;
            const k = f.k;
            if (k.mounted) {
                // the horse at a walk or a gallop, the rider sitting up on it
                const hb = f.walk ? Math.abs(Math.sin(f.phase)) * 0.09 : 0;
                e.set(f.fallen ? 0 : Math.sin(f.phase * 2) * 0.03 * f.walk, f.rot, f.fallen ? Math.PI / 2 * Math.min(1, f.fallen) : 0, 'YXZ'); q.setFromEuler(e);
                base.compose(v.set(f.x, f.y + hb, f.z), q, s.setScalar(f.scale));
                k.horse.setMatrixAt(f.slot, base);
                for (let i = 0; i < 4; i++) {
                    const [lx, ly, lz] = HORSE_LEGS[i];
                    const sw = f.walk ? Math.sin(f.phase + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI * 0.6 : 0)) * 0.55 : 0;
                    e.set(sw, 0, 0); q.setFromEuler(e);
                    part.compose(v.set(lx, ly, lz), q, s.set(1, 1, 1));
                    out.multiplyMatrices(base, part); k['hl' + i].setMatrixAt(f.slot, out);
                }
                e.set(f.lean * 0.5, f.rot, 0, 'YXZ'); q.setFromEuler(e);
                base.compose(v.set(f.x, f.y + hb + RIDE_Y * f.scale, f.z), q, s.setScalar(f.scale * f.size * 0.97));
                if (f.fallen) base.compose(v.set(f.x + 0.6, f.y + 0.2, f.z), q, s.setScalar(f.scale));
            } else base.compose(v.set(f.x, f.y + bob, f.z), q, s.setScalar(f.scale * f.size));
            k.body.setMatrixAt(f.slot, base);
            // the head looks about when he stands, down at his work, ahead when he walks
            const look = f.pose === 'work' || f.pose === 'fish' ? 0 : (1 - Math.min(1, f.walk)) * Math.sin(clockT * 0.35 + f.idle * 3) * 0.55;
            const nod = (f.pose === 'work' ? 0.35 : f.pose === 'aim' ? -0.05 : f.pose === 'guard' ? 0.12 : f.walk * 0.05) - flinch * 0.3;
            e.set(nod, look, 0); q.setFromEuler(e);
            part.compose(v.set(0, NECK, 0), q, s.set(1, 1, 1));
            out.multiplyMatrices(base, part);
            k.head.setMatrixAt(f.slot, out);
            // the legs: the hip swings, the knee folds while the foot travels forward
            const w = f.walk, cp = Math.cos(f.phase);
            // standing still is not standing frozen: the weight shifts from foot to foot; a fighter stands
            // with one foot forward and his knees bent, ready
            const shift = still * Math.sin(clockT * 0.55 + f.idle * 2) * (f.pose === 'guard' ? 0 : 0.07);
            const stance = f.pose === 'guard' ? still * 0.22 : 0;
            const sw = Math.sin(f.phase) * 0.5 * w + shift + stance;
            let kneeL = w * (0.1 + 0.95 * Math.max(0, -cp)) + still * Math.max(0, shift) * 1.5, kneeR = w * (0.1 + 0.95 * Math.max(0, cp)) + still * Math.max(0, -shift) * 1.5;
            if (f.pose === 'guard') { kneeL += still * 0.35; kneeR += still * 0.3; }
            const legLean = -f.lean;   // the feet stay under him when he leans
            if (k.mounted) { limb(f, k.legL, k.shinL, -HIP_X - 0.04, HIP_Y, -1.25, 0.5, KNEE, 1.5); limb(f, k.legR, k.shinR, HIP_X + 0.04, HIP_Y, -1.25, -0.5, KNEE, 1.5); }
            else {
            limb(f, k.legL, k.shinL, -HIP_X, HIP_Y, sw + legLean, 0, KNEE, kneeL);
            limb(f, k.legR, k.shinR, HIP_X, HIP_Y, -sw + legLean, 0, KNEE, kneeR);
            }
            const armIdle = still * Math.sin(clockT * 0.8 + f.idle * 4) * 0.06;
            let aL = -sw * 0.8 * w - armIdle, aR = sw * 0.8 * w + armIdle - still * 0.12, zL = 0.1 + still * 0.04, zR = -0.1 - still * 0.04;
            let eL = -0.25 - w * 0.25 - Math.max(0, -sw) * 0.5, eR = -0.25 - w * 0.25 - Math.max(0, sw) * 0.5;
            if (f.pose === 'work') {
                // the tool comes over the shoulder and down: chop, dig, hoe, hammer
                const c = (Math.sin(f.workT * 5.5) + 1) / 2;
                aR = -0.4 - c * 2.3; aL = -0.5 - c * 1.2; zL = 0.25; eR = -0.15 - (1 - c) * 0.35; eL = -0.35;
            } else if (f.pose === 'fish') { aR = -1.1; aL = -0.9; zL = 0.35; eR = -0.2; eL = -0.5; }
            else if (f.pose === 'aim') {
                // the bow arm held out, the string hand drawn back to the cheek and let go, again and again
                const d = (Math.sin(clockT * 2.4 + f.idle * 5) + 1) / 2, rel = d > 0.92 ? (d - 0.92) * 12 : 0;
                aR = -1.45 + d * 0.12 - rel * 0.2; aL = -1.55; zL = 0.2; zR = -0.3 - d * 0.15; eR = -0.35 - d * 1.15 + rel * 0.8; eL = -0.05;
            }
            else if (f.pose === 'strike') {
                // the swing follows the real blow: wind up, strike, recover, then the guard until the next
                const s = sw0;
                if (s.thrust) { aR = -1.0 + s.back * 0.55 - s.fwd * 0.75; eR = -1.25 - s.back * 0.3 + s.fwd * 1.15; aL = -1.05 - s.fwd * 0.35; eL = -0.95 + s.fwd * 0.45; zL = 0.2; zR = -0.15; }
                else { aR = -0.55 - s.up * 2.25 + s.cut * 0.35; zR = -0.1 - s.up * 0.4 + s.cut * 0.45; eR = -0.35 - s.up * 0.55 + s.cut * 0.2; aL = -0.8 + s.cut * 0.2; eL = -0.65; zL = 0.18; }
            } else if (f.pose === 'cheer') {
                // both arms up, the weapon shaken at the sky
                const pump = (Math.sin(clockT * 6.5 + f.idle * 7) + 1) / 2;
                aR = -2.75 - pump * 0.35; aL = -2.45 - (1 - pump) * 0.35; zR = -0.25; zL = 0.25; eR = -0.15 - pump * 0.3; eL = -0.2;
            } else if (f.pose === 'guard') {
                // weapon up and moving a little, shield arm across, watching for the next blow
                const tw = Math.sin(clockT * 1.9 + f.idle * 3);
                aR = -0.75 + tw * 0.12; aL = -0.95 - tw * 0.06; zL = 0.22; zR = -0.18; eR = -0.75 + tw * 0.15; eL = -0.9;
            }
            if (flinch) { aL -= flinch * 0.6; aR -= flinch * 0.4; eL -= flinch * 0.4; }
            if (f.carry) { aR = -2.75; zR = -0.25; eR = -0.35; }
            if (k.mounted) { aR = f.pose === 'cheer' ? -2.7 : f.pose === 'strike' ? -1.3 - Math.max(0, Math.sin(f.workT * 9)) * 0.4 : -0.9; eR = -0.6; zR = -0.05; aL = -0.7; eL = -0.8; }
            const pz = f.pz || (f.pz = {}); pz.sw = sw + legLean; pz.kL = kneeL; pz.kR = kneeR; pz.aL = aL; pz.aR = aR; pz.eL = eL; pz.eR = eR; pz.look = look; pz.nod = nod; pz.bob = bob; pz.breath = still * Math.sin(clockT * 1.7 + f.idle) * 0.035 + (f.pose === 'guard' ? 0.12 : 0) - flinch * 0.25;
            limb(f, k.armL, k.foreL, -SHO_X, SHO_Y, aL, zL, ELBOW, eL);
            limb(f, k.armR, k.foreR, SHO_X, SHO_Y, aR, zR, ELBOW, eR);
            if (k.lance) {
                wrist.set(0,-.32,.012).applyMatrix4(out);
                const hit=f.pose==='strike'&&f.swingT<.7 ? Math.max(0,1-f.swingT/.26) : 0,gallop=Math.sin(f.phase*2)*.035*f.walk;
                const ready=Math.max(f.pose==='strike'?.85:0,f.lanceReady||0);
                const pitch=f.fallen?-.12:f.pose==='cheer'?-1.37:-.92+.72*ready+.14*hit+gallop*(1-.8*ready);
                e.set(pitch,f.rot+.045-.03*hit,0,'YXZ');q.setFromEuler(e);
                part.compose(wrist,q,s.setScalar(f.scale*f.size*.97));k.lance.setMatrixAt(f.slot,part);
            }
            if (f.carry && loads[f.carry]) {
                const im = loads[f.carry];
                if (im.count < 200) {
                    part.compose(v.set(0.12, 1.62, -0.05), q.identity(), s.set(1, 1, 1));
                    out.multiplyMatrices(base, part);
                    im.setMatrixAt(im.count++, out);
                }
            }
            if (nb < 1200) {
                part.makeTranslation(f.x, f.y + 0.03, f.z);
                blobs.setMatrixAt(nb++, part);
            }
        }
        hideLod();
        blobs.count = nb;
        blobs.instanceMatrix.needsUpdate = true;
        for (const k of Object.values(kinds)) {
            if (k.far?.count) { k.far.instanceMatrix.needsUpdate = true; k.far.instanceColor.needsUpdate = true; }
            if (!farView || !k.farEligible) for (const p of k.parts) k[p].instanceMatrix.needsUpdate = true;
        }
        for (const im of Object.values(loads)) im.instanceMatrix.needsUpdate = true;
    }
    // men drawn as full models near the camera are left out of the crowd
    function hideLod() { for (const f of figures) if (f.lod && f.visible) hide(f); }
    return { add, remove, swap, update, figures, hideLod };
}

// ---------------------------------------------------------------- deer
export function createHerds(scene) {
    const hide = '#8a6440', belly = '#c9a77c';
    const body = mergeGeos([
        ball(0.32, 0, 0.95, 0, hide, 1.0, 0.85, 2.0),
        ball(0.2, 0, 0.92, -0.32, belly, 1, 0.8, 1.6),
        cyl(0.08, 0.1, 0.45, 1.05, hide, 6, 0, 0.52, -0.6),
        ball(0.12, 0, 1.48, 0.82, hide, 0.9, 0.9, 1.7),
        cyl(0.012, 0.03, 0.4, 1.55, '#5a4a36', 4, 0.06, 0.74, -0.3, -0.3),
        cyl(0.012, 0.03, 0.4, 1.55, '#5a4a36', 4, -0.06, 0.74, -0.3, 0.3),
        ball(0.06, 0, 1.0, -0.62, belly)
    ]);
    const legG = mergeGeos([cyl(0.035, 0.045, 0.75, -0.78, hide, 5)]);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
    const CAP = 60;
    const bodies = new THREE.InstancedMesh(body, mat, CAP), legs = new THREE.InstancedMesh(legG, mat, CAP * 4);
    bodies.castShadow = legs.castShadow = true;
    bodies.frustumCulled = legs.frustumCulled = false;
    scene.add(bodies, legs);
    const base = new THREE.Matrix4(), part = new THREE.Matrix4(), out = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
    const LEGS = [[0.14, 0.82, 0.48], [-0.14, 0.82, 0.48], [0.14, 0.82, -0.5], [-0.14, 0.82, -0.5]];
    return {
        update(deer) {
            let n = 0;
            for (const d of deer) {
                if (n >= CAP) break;
                e.set(d.dead ? 0 : 0, d.rot, d.dead ? Math.PI / 2 : 0, 'YXZ'); q.setFromEuler(e);
                base.compose(v.set(d.x, d.y + (d.dead ? 0.3 : 0), d.z), q, s.setScalar(d.dead && d.gone ? 0.0001 : 1));
                bodies.setMatrixAt(n, base);
                LEGS.forEach((L, i) => {
                    const a = d.dead ? 0 : Math.sin(d.phase + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.5 * d.walk;
                    e.set(a, 0, 0); q.setFromEuler(e);
                    part.compose(v.set(L[0], L[1], L[2]), q, s.set(1, 1, 1));
                    out.multiplyMatrices(base, part);
                    legs.setMatrixAt(n * 4 + i, out);
                });
                n++;
            }
            bodies.count = n; legs.count = n * 4;
            bodies.instanceMatrix.needsUpdate = true; legs.instanceMatrix.needsUpdate = true;
        }
    };
}
