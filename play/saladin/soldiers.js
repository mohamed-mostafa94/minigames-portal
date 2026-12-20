// Soldiers' kit: the sword, the shields and the helm types, built as real objects rather than
// as boxes. Every builder here keeps the origin convention the rest of the game relies on: a
// weapon's origin is the point where the fist closes on it, a shield's origin is its centre,
// and a helm is added to a head group whose origin is the base of the skull.
import * as THREE from './three.module.js?v=b140-box-recovery3';

// ---------------------------------------------------------------- palette
// Its own materials, so this file stands alone and can be dropped into units.js without
// pulling on anything there except THREE.
function std(color, o = {}) {
    return new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.6 }, o));
}
const P = {
    steel: std('#c2c7ce', { metalness: 0.92, roughness: 0.30 }),
    steelWorn: std('#a2a8b0', { metalness: 0.9, roughness: 0.38 }),
    steelDark: std('#7d838b', { metalness: 0.88, roughness: 0.46 }),
    blade: std('#b6bcc4', { metalness: 0.78, roughness: 0.36 }),
    gold: std('#c39a48', { metalness: 0.85, roughness: 0.36 }),
    leather: std('#5a3b24', { roughness: 0.74 }),
    leatherDark: std('#3d2718', { roughness: 0.78 }),
    wood: std('#6b4a2c', { roughness: 0.86 }),
    iron: std('#555b63', { metalness: 0.72, roughness: 0.55 }),
    white: std('#efe9dd', { roughness: 0.8 }),
    red: std('#9c2b23', { roughness: 0.82 }),
    ochre: std('#c8862c', { roughness: 0.86 }),
    green: std('#3d5540', { roughness: 0.88 }),
    linen: std('#e8dcc2', { roughness: 0.94 }),
    dark: std('#141210', { roughness: 0.95 })
};

// a canvas texture, drawn once and shared by every man who carries that shield face
function canvasTex(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
}
// painted boards are never even: a little wear and grime so the field does not read as plastic
function wear(ctx, w, h, amt = 26, blotches = 40) {
    for (let i = 0; i < blotches; i++) {
        const x = Math.random() * w, y = Math.random() * h;
        const r = 4 + Math.random() * (w * 0.05);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        const dark = Math.random() > 0.45;
        g.addColorStop(0, dark ? `rgba(30,22,14,${0.05 + Math.random() * 0.09})` : `rgba(255,250,235,${0.04 + Math.random() * 0.07})`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    const img = ctx.getImageData(0, 0, w, h);
    for (let i = 0; i < img.data.length; i += 4) {
        const n = (Math.random() - 0.5) * amt;
        img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
    }
    ctx.putImageData(img, 0, 0);
}


// ---------------------------------------------------------------- one draw per material
// A kit piece built from a dozen little meshes costs a dozen draw calls, and sixty men would pay
// that sixty times over. Everything static is baked into one geometry per material here, the same
// way units.js folds a body. Meshes with a material array (a shield's board) are left alone.
function mergeGroup(grp) {
    grp.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(grp.matrixWorld).invert();
    const m = new THREE.Matrix4();
    const buckets = new Map(), kill = [];
    for (const c of grp.children.slice()) {
        if (!c.isMesh || c.isInstancedMesh) continue;
        if (Array.isArray(c.material)) continue;
        if (!c.geometry || !c.geometry.attributes || !c.geometry.attributes.position) continue;
        const g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone();
        m.multiplyMatrices(inv, c.matrixWorld);
        g.applyMatrix4(m);
        if (!g.attributes.normal) g.computeVertexNormals();
        if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
        const key = c.material.uuid;
        if (!buckets.has(key)) buckets.set(key, { mat: c.material, geos: [] });
        buckets.get(key).geos.push(g);
        kill.push(c);
    }
    if (!kill.length) return grp;
    for (const c of kill) grp.remove(c);
    for (const { mat, geos } of buckets.values()) {
        let n = 0;
        for (const g of geos) n += g.attributes.position.count;
        const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
        let o = 0;
        for (const g of geos) {
            pos.set(g.attributes.position.array, o * 3);
            nor.set(g.attributes.normal.array, o * 3);
            uv.set(g.attributes.uv.array, o * 2);
            o += g.attributes.position.count;
            g.dispose();
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        geo.computeBoundingSphere();
        const mesh = new THREE.Mesh(geo, mat);
        mesh.castShadow = true; mesh.receiveShadow = true;
        grp.add(mesh);
    }
    return grp;
}

// The game's own materials, so a helm merges into the same buckets as the head it sits on and a
// sword into the same buckets as everything else steel. Called once from units.js after its
// palette exists; without it this file still works, just with its own duplicate materials.
export function linkPalette(M) {
    const map = {
        steel: M.steel, steelWorn: M.steelWorn, steelDark: M.iron, blade: M.blade, gold: M.gold,
        leather: M.leather, leatherDark: M.leather, wood: M.wood, iron: M.iron, white: M.white,
        red: M.red, ochre: M.ochre, green: M.green, linen: M.linen, dark: M.eye
    };
    for (const k in map) if (map[k]) P[k] = map[k];
}

// ---------------------------------------------------------------- blade geometry
// One surface, lofted through cross-sections. `sections` runs butt (y = 0) to point (y = 1 of
// the blade): each entry gives the half-width, the half-thickness, and how far the section is
// pushed sideways, which is what curves a saif. Four or five points per section is enough for a
// blade whose edges are a real edge and whose centre is a real ridge.
function loftBlade(sections, mat, { curve = 0 } = {}) {
    const pos = [], idx = [];
    const ring = (s) => {
        const { y, hw, ht, cx = 0, spine = false } = s;
        const pts = spine
            ? [[cx - hw, 0], [cx - hw * 0.15, ht * 0.95], [cx + hw, ht * 0.62], [cx + hw, -ht * 0.62], [cx - hw * 0.15, -ht * 0.95]]
            : [[cx - hw, 0], [cx, ht], [cx + hw, 0], [cx, -ht]];
        return pts;
    };
    const rings = sections.map(ring);
    const per = rings[0].length;
    for (let i = 0; i < rings.length; i++) {
        for (let k = 0; k < per; k++) pos.push(rings[i][k][0], sections[i].y, rings[i][k][1]);
    }
    for (let i = 0; i < rings.length - 1; i++) {
        for (let k = 0; k < per; k++) {
            const a = i * per + k, b = i * per + (k + 1) % per;
            const c = (i + 1) * per + k, d = (i + 1) * per + (k + 1) % per;
            idx.push(a, c, b, b, c, d);
        }
    }
    // cap the point so the tip is a solid, not a hole
    const last = (rings.length - 1) * per;
    for (let k = 1; k < per - 1; k++) idx.push(last, last + k, last + k + 1);
    const base = 0;
    for (let k = 1; k < per - 1; k++) idx.push(base, base + k + 1, base + k);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true; m.receiveShadow = true;
    return m;
}

// ---------------------------------------------------------------- the arming sword
// A straight, double-edged blade with a real taper, a central ridge, a crossguard with shaped
// quillons, a wrapped grip and a wheel pommel. Origin is the fist: the blade runs up from it and
// the pommel sits below, exactly where the old box-sword put them, so the arm rig is untouched.
export function sword(len = 0.95, opts = {}) {
    const g = new THREE.Group();
    const guardY = 0.012;
    const bladeLen = len;
    const hw0 = opts.width || 0.027;          // half-width at the ricasso
    const ht0 = 0.0080;                        // half-thickness: a blade, not a plank
    const sections = [];
    const N = 7;
    for (let i = 0; i <= N; i++) {
        const t = i / N;
        // the blade narrows along its length and then draws to a point over the last fifth
        const taper = t < 0.78 ? 1 - t * 0.16 : (1 - 0.78 * 0.16) * (1 - (t - 0.78) / 0.22 * 0.92);
        const thick = t < 0.9 ? 1 - t * 0.35 : 0.65 * (1 - (t - 0.9) / 0.1 * 0.55);
        sections.push({ y: guardY + t * bladeLen, hw: Math.max(0.004, hw0 * taper), ht: Math.max(0.0012, ht0 * thick) });
    }
    g.add(loftBlade(sections, P.blade));
    // a fuller reads as a dark line down the middle of each face, which is what makes a blade
    // look forged instead of milled
    const fuller = new THREE.Mesh(new THREE.BoxGeometry(hw0 * 0.26, bladeLen * 0.58, ht0 * 1.55), P.steelDark);
    fuller.position.set(0, guardY + bladeLen * 0.42, 0);
    g.add(fuller);
    // crossguard: a block at the blade's root and two quillons that taper and turn down at the tips
    const gblock = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.030, 0.034), P.steelWorn);
    gblock.position.set(0, guardY, 0);
    g.add(gblock);
    for (const sx of [-1, 1]) {
        const q = new THREE.Mesh(new THREE.CylinderGeometry(0.0132, 0.0080, 0.082, 8), P.steelWorn);
        q.rotation.z = Math.PI / 2;
        q.rotation.x = sx * 0.0;
        q.position.set(sx * 0.058, guardY - 0.002, 0);
        q.rotation.y = 0;
        // turn the tip down a touch: quillons are forged, never a straight bar
        q.rotation.z = Math.PI / 2 + sx * 0.14;
        q.position.y = guardY - 0.004;
        g.add(q);
        const tip = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 8, 6), P.steelWorn);
        tip.position.set(sx * 0.095, guardY - 0.010, 0);
        g.add(tip);
    }
    // grip: leather over wood, a swell at the middle, wire wound round it
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0142, 0.105, 10), P.leatherDark);
    grip.position.set(0, guardY - 0.068, 0);
    g.add(grip);
    for (let i = 0; i < 4; i++) {
        const wire = new THREE.Mesh(new THREE.TorusGeometry(0.0142, 0.0018, 5, 12), P.steelDark);
        wire.rotation.x = Math.PI / 2;
        wire.position.set(0, guardY - 0.032 - i * 0.024, 0);
        g.add(wire);
    }
    // wheel pommel with a rivet through its centre
    const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.020, 16), P.steelWorn);
    pommel.rotation.z = Math.PI / 2;
    pommel.position.set(0, guardY - 0.132, 0);
    g.add(pommel);
    const rivet = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 8, 6), P.gold);
    rivet.position.set(0, guardY - 0.132, 0);
    g.add(rivet);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const model = mergeGroup(g);
    model.userData.tip = guardY + len;
    return model;
}

// ---------------------------------------------------------------- the saif
// The Ayyubid blade: curved, single-edged, with a raised back and a deep belly. Built on the same
// loft, with each section pushed sideways along an arc, so the curve is in the steel.
export function saif(len = 0.9) {
    const g = new THREE.Group();
    const guardY = 0.010;
    const sections = [];
    const N = 9;
    const bow = 0.092;   // how far the point swings off the hilt line
    for (let i = 0; i <= N; i++) {
        const t = i / N;
        const taper = t < 0.72 ? 1 - t * 0.20 : (1 - 0.72 * 0.20) * (1 - (t - 0.72) / 0.28 * 0.88);
        const ht = t < 0.88 ? 1 - t * 0.30 : 0.7 * (1 - (t - 0.88) / 0.12 * 0.5);
        sections.push({
            y: guardY + t * len,
            hw: Math.max(0.005, 0.027 * taper),
            ht: Math.max(0.0014, 0.0050 * ht),
            cx: -Math.sin(t * Math.PI * 0.5) * bow * t,
            spine: true
        });
    }
    g.add(loftBlade(sections, P.blade, { curve: bow }));
    // hilt: a short crossguard with a forward-curved quillon, a wrapped grip and a cap pommel
    const sblock = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.026, 0.030), P.steelWorn);
    sblock.position.set(0, guardY, 0);
    g.add(sblock);
    for (const sx of [-1, 1]) {
        const q = new THREE.Mesh(new THREE.CylinderGeometry(0.0090, 0.0062, 0.072, 8), P.steelWorn);
        q.rotation.z = Math.PI / 2;
        q.rotation.x = sx * 0.22;
        q.position.set(sx * 0.049, guardY - 0.004, sx * 0.006);
        g.add(q);
    }
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.0145, 0.0165, 0.098, 10), P.leatherDark);
    grip.position.set(0, guardY - 0.062, 0);
    g.add(grip);
    for (let i = 0; i < 3; i++) {
        const wire = new THREE.Mesh(new THREE.TorusGeometry(0.0162, 0.0016, 5, 12), P.gold);
        wire.rotation.x = Math.PI / 2;
        wire.position.set(0, guardY - 0.030 - i * 0.026, 0);
        g.add(wire);
    }
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 8), P.gold);
    cap.scale.set(1, 0.85, 1);
    cap.position.set(0, guardY - 0.118, 0);
    g.add(cap);
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const model = mergeGroup(g);
    model.userData.tip = guardY + len;
    model.userData.edgeOffset = -bow;
    return model;
}

// ---------------------------------------------------------------- shield faces
// A painted field with wear. The charge is drawn in the same call that makes the board, so a
// shield's face is one texture: the paint follows the shape instead of being a box laid on top.
const faceCache = new Map();
function shieldFace(key, base, chargeColor, kind) {
    const ck = key + '|' + base + '|' + chargeColor + '|' + kind;
    if (faceCache.has(ck)) return faceCache.get(ck);
    const W = 256, H = 448;
    const t = canvasTex(W, H, (ctx, w, h) => {
        ctx.fillStyle = base;
        ctx.fillRect(0, 0, w, h);
        // plank lines: a shield is boards, and the joins show through the paint
        ctx.strokeStyle = 'rgba(0,0,0,0.16)';
        ctx.lineWidth = 2;
        for (let i = 1; i < 4; i++) {
            ctx.beginPath(); ctx.moveTo(w * i / 4, 0); ctx.lineTo(w * i / 4, h); ctx.stroke();
        }
        ctx.fillStyle = chargeColor;
        if (kind === 'cross') {
            const bw = w * 0.155, bh = h * 0.62, cx = w * 0.5, cy = h * 0.34;
            ctx.fillRect(cx - bw / 2, cy - bh / 2, bw, bh);
            ctx.fillRect(cx - w * 0.30, cy - bw / 2, w * 0.60, bw);
        } else if (kind === 'bend') {
            ctx.save();
            ctx.translate(w * 0.5, h * 0.4);
            ctx.rotate(-0.62);
            ctx.fillRect(-w * 0.09, -h * 0.55, w * 0.18, h * 1.1);
            ctx.restore();
        } else if (kind === 'chevron') {
            ctx.beginPath();
            ctx.moveTo(w * 0.5, h * 0.62);
            ctx.lineTo(w * 0.86, h * 0.22);
            ctx.lineTo(w * 0.86, h * 0.34);
            ctx.lineTo(w * 0.5, h * 0.74);
            ctx.lineTo(w * 0.14, h * 0.34);
            ctx.lineTo(w * 0.14, h * 0.22);
            ctx.closePath(); ctx.fill();
        } else if (kind === 'border') {
            ctx.strokeStyle = chargeColor; ctx.lineWidth = w * 0.05;
            ctx.strokeRect(w * 0.08, h * 0.06, w * 0.84, h * 0.88);
        } else if (kind === 'rays') {
            // an Ayyubid board: bands running out from the boss
            for (let i = 0; i < 12; i++) {
                const a0 = (i / 12) * Math.PI * 2, a1 = a0 + Math.PI / 12;
                ctx.beginPath();
                ctx.moveTo(w * 0.5, h * 0.5);
                ctx.arc(w * 0.5, h * 0.5, w * 0.6, a0, a1);
                ctx.closePath(); ctx.fill();
            }
        } else if (kind === 'rings') {
            ctx.strokeStyle = chargeColor; ctx.lineWidth = w * 0.035;
            for (let r = 0.18; r < 0.52; r += 0.13) {
                ctx.beginPath(); ctx.arc(w * 0.5, h * 0.5, w * r, 0, Math.PI * 2); ctx.stroke();
            }
        }
        wear(ctx, w, h, 22, 55);
    });
    faceCache.set(ck, t);
    return t;
}
const matCache = new Map();
function shieldMat(key, base, chargeColor, kind, roughness) {
    const mk = 'm|' + key + '|' + base + '|' + chargeColor + '|' + kind;
    if (matCache.has(mk)) return matCache.get(mk);
    const m = new THREE.MeshStandardMaterial({
        map: shieldFace(key, base, chargeColor, kind), roughness, metalness: 0.02
    });
    matCache.set(mk, m);
    return m;
}
const RIM_BOARD = new THREE.MeshStandardMaterial({ color: '#8a6a3c', roughness: 0.55, metalness: 0.5 });
const RIM_IRON = new THREE.MeshStandardMaterial({ color: '#5d6068', roughness: 0.5, metalness: 0.7 });

// bend a flat board into the curve a shield actually has, and give it plan-view UVs so the paint
// sits on the face rather than sliding around it
function curveBoard(geo, bulge, halfW, halfH) {
    const p = geo.attributes.position;
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
        const k = Math.max(0, 1 - (x / halfW) * (x / halfW));
        p.setZ(i, z + bulge * k);
        uv[i * 2] = (x / (halfW * 2)) + 0.5;
        uv[i * 2 + 1] = (y / (halfH * 2)) + 0.5;
    }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    return geo;
}

// ---------------------------------------------------------------- the kite shield
// Board, rim, boss, two straps and a grip: the shield hangs off the forearm instead of floating.
export function kiteShield({ base = '#9c2b23', charge = 'cross', chargeColor = '#efe9dd', scale = 1 } = {}) {
    const g = new THREE.Group();
    const HW = 0.285, TOP = 0.50, POINT = -0.62;
    const shape = new THREE.Shape();
    shape.moveTo(-HW, TOP * 0.92);
    shape.quadraticCurveTo(-HW, TOP, -HW * 0.80, TOP);
    shape.lineTo(HW * 0.80, TOP);
    shape.quadraticCurveTo(HW, TOP, HW, TOP * 0.92);
    shape.lineTo(HW * 0.96, 0.06);
    shape.quadraticCurveTo(HW * 0.90, -0.34, 0, POINT);
    shape.quadraticCurveTo(-HW * 0.90, -0.34, -HW * 0.96, 0.06);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.020, bevelEnabled: true, bevelSize: 0.010, bevelThickness: 0.009, bevelSegments: 2, curveSegments: 12
    });
    curveBoard(geo, 0.055, HW, 0.56);
    const face = shieldMat('kite', base, chargeColor, charge, 0.78);
    const board = new THREE.Mesh(geo, [face, RIM_BOARD]);
    board.castShadow = true; board.receiveShadow = true;
    g.add(board);
    // iron boss at the hand, and the straps behind it
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.062, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), P.steelWorn);
    boss.scale.set(1, 1, 0.62);
    boss.position.set(0, 0.02, 0.062);
    boss.castShadow = true;
    g.add(boss);
    for (const sx of [-1, 1]) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.20, 0.012), P.leatherDark);
        strap.position.set(sx * 0.11, 0.02, -0.012);
        g.add(strap);
    }
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.20, 8), P.wood);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(0, 0.02, -0.026);
    g.add(grip);
    // rivets along the rim
    const pts = shape.getPoints(30);
    for (let i = 0; i < pts.length; i += 3) {
        const r = new THREE.Mesh(new THREE.SphereGeometry(0.0075, 6, 5), P.steelWorn);
        const k = Math.max(0, 1 - (pts[i].x / HW) * (pts[i].x / HW));
        r.position.set(pts[i].x, pts[i].y, 0.030 + 0.055 * k);
        g.add(r);
    }
    mergeGroup(g);
    g.scale.setScalar(scale);
    return g;
}

// ---------------------------------------------------------------- the round shield
// The Ayyubid board: a domed disc of leather over wood, a deep iron boss, a riveted rim and a
// grip across the back. 0.6 m across, which is a shield, not a buckler.
export function roundShield({ base = '#6b4a2c', charge = 'rings', chargeColor = '#3a2a1c', scale = 1 } = {}) {
    const g = new THREE.Group();
    const R = 0.30;
    const shape = new THREE.Shape();
    shape.absarc(0, 0, R, 0, Math.PI * 2, false);
    const geo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.016, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.007, bevelSegments: 2, curveSegments: 26
    });
    curveBoard(geo, 0.062, R, R);
    const face = shieldMat('round', base, chargeColor, charge, 0.82);
    const board = new THREE.Mesh(geo, [face, RIM_IRON]);
    board.castShadow = true; board.receiveShadow = true;
    g.add(board);
    // boss: a domed iron cap over the fist
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.085, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), P.steelWorn);
    boss.scale.set(1, 1, 0.85);
    boss.position.set(0, 0, 0.052);
    boss.castShadow = true;
    g.add(boss);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.009, 6, 20), P.steelDark);
    collar.position.set(0, 0, 0.055);
    g.add(collar);
    // rivets round the rim
    for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const r = new THREE.Mesh(new THREE.SphereGeometry(0.0085, 6, 5), P.steelWorn);
        r.position.set(Math.cos(a) * R * 0.955, Math.sin(a) * R * 0.955, 0.028);
        g.add(r);
    }
    const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 0.90, 0.007, 6, 34), P.leatherDark);
    ring.position.set(0, 0, 0.030);
    g.add(ring);
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.17, 8), P.wood);
    grip.rotation.z = Math.PI / 2;
    grip.position.set(0, 0, -0.026);
    g.add(grip);
    mergeGroup(g);
    g.scale.setScalar(scale);
    return g;
}

// ---------------------------------------------------------------- helmets
// Each helm is added to a head group whose origin is the base of the skull and whose face looks
// down +z, the same frame the old code used, so nothing downstream has to move.
const HELM_LIFT = 0.032;   // every helm sits this much higher on the skull than the raw head frame
function put(g, mesh, pos, rot, scl) {
    if (pos) mesh.position.set(pos[0], pos[1] + HELM_LIFT, pos[2]);
    if (rot) mesh.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
    if (scl) mesh.scale.set(scl[0], scl[1], scl[2]);
    mesh.castShadow = true; mesh.receiveShadow = true;
    g.add(mesh);
    return mesh;
}

// A helm shell: rings of (y, radius) lofted into one surface. It has to be wider than the skull
// at every height, or the head shows through it, so the profile is written against the head's own
// measurements (skull radius 0.094, crown at 0.143) rather than by eye.
function shell(rings, mat, seg = 24) {
    const pos = [], idx = [];
    for (let i = 0; i < rings.length; i++) {
        const r = rings[i];
        for (let u = 0; u <= seg; u++) {
            const a = (u / seg) * Math.PI * 2;
            pos.push(Math.cos(a) * r.r, r.y, Math.sin(a) * r.r);
        }
    }
    for (let i = 0; i < rings.length - 1; i++) {
        for (let u = 0; u < seg; u++) {
            const a = i * (seg + 1) + u, b = a + seg + 1;
            idx.push(a, b, a + 1, a + 1, b, b + 1);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.material.side = THREE.DoubleSide;
    m.castShadow = true; m.receiveShadow = true;
    return m;
}
const dome = (r, height, mat, seg = 22) => shell([
    { y: 0, r },
    { y: height * 0.42, r: r * 0.94 },
    { y: height * 0.72, r: r * 0.78 },
    { y: height * 0.90, r: r * 0.52 },
    { y: height, r: r * 0.16 }
], mat, seg);

// The conical nasal helm: a forged cone with a brow band, a nasal bar down the face and a neck
// guard flaring at the back. The shape that reads as 1187 from fifty metres away.
export function nasalHelm(g) {
    put(g, shell([
        { y: 0.004, r: 0.114 },
        { y: 0.050, r: 0.113 },
        { y: 0.100, r: 0.106 },
        { y: 0.140, r: 0.082 },
        { y: 0.172, r: 0.048 },
        { y: 0.196, r: 0.014 }
    ], P.steelWorn));
    put(g, new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.009, 6, 28), P.steelDark), [0, 0.024, 0], [Math.PI / 2, 0, 0]);
    const nasal = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.092, 0.016), P.steel);
    nasal.position.set(0, -0.012, 0.098);
    nasal.rotation.x = 0.10;
    put(g, nasal);
    put(g, new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), P.steel), [0, -0.056, 0.092]);
    for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        put(g, new THREE.Mesh(new THREE.SphereGeometry(0.0055, 6, 5), P.steel), [Math.sin(a) * 0.117, 0.024, Math.cos(a) * 0.117]);
    }
    // neck guard at the back, flaring over the mail
    const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.116, 0.148, 0.080, 20, 1, true, Math.PI * 0.60, Math.PI * 0.80), P.steelWorn);
    guard.position.set(0, -0.030, -0.004);
    guard.material.side = THREE.DoubleSide;
    put(g, guard);
}

// The great helm: a flat-topped barrel that closes the whole head, with one slit to see through,
// breathing holes at the cheek and a cross ridge down the face. Worn over the mail coif.
export function greatHelm(g) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.112, 0.120, 0.245, 22, 1, false), P.steelWorn);
    barrel.position.set(0, 0.020, -0.002);
    put(g, barrel);
    put(g, new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.112, 0.020, 22), P.steel), [0, 0.150, -0.002]);
    put(g, dome(0.106, 0.018, P.steelWorn), [0, 0.158, -0.002]);
    put(g, new THREE.Mesh(new THREE.CylinderGeometry(0.122, 0.122, 0.016, 22), P.steelDark), [0, -0.098, -0.002]);
    put(g, new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.014, 0.020), P.dark), [0, 0.040, 0.106]);
    put(g, new THREE.Mesh(new THREE.BoxGeometry(0.166, 0.013, 0.016), P.steel), [0, 0.056, 0.108]);
    put(g, new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.190, 0.012), P.steel), [0, 0.040, 0.112]);
    put(g, new THREE.Mesh(new THREE.BoxGeometry(0.126, 0.019, 0.012), P.steel), [0, 0.068, 0.112]);
    for (const sx of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
            for (let k = 0; k < 2; k++) {
                put(g, new THREE.Mesh(new THREE.SphereGeometry(0.0058, 5, 4), P.dark), [sx * (0.038 + k * 0.020), -0.014 - i * 0.017, 0.108]);
            }
        }
    }
}

// The kettle hat: a wide brim over a low dome. Every sergeant and every man in the second rank of
// a real army wore something like it, and its silhouette breaks a line of identical domes.
export function kettleHat(g) {
    put(g, shell([
        { y: 0.010, r: 0.113 },
        { y: 0.055, r: 0.111 },
        { y: 0.092, r: 0.100 },
        { y: 0.120, r: 0.070 },
        { y: 0.138, r: 0.030 }
    ], P.steelWorn));
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.106, 0.186, 0.013, 26), P.steelWorn);
    brim.position.set(0, 0.008, 0);
    brim.rotation.x = -0.05;
    put(g, brim);
    put(g, new THREE.Mesh(new THREE.TorusGeometry(0.186, 0.006, 5, 28), P.steelDark), [0, 0.002, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        put(g, new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 5), P.steel), [Math.sin(a) * 0.176, 0.012, Math.cos(a) * 0.176]);
    }
    put(g, new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.020, 0.150), P.steel), [0, 0.108, 0]);
}

// The Ayyubid spangenhelm: a riveted conical cap in four bands, with a nasal and a mail curtain
// under it. Steel over cloth, which is what the chronicles put on Saladin's men.
export function spangenHelm(g) {
    put(g, shell([
        { y: 0.004, r: 0.112 },
        { y: 0.060, r: 0.110 },
        { y: 0.110, r: 0.100 },
        { y: 0.150, r: 0.076 },
        { y: 0.182, r: 0.040 },
        { y: 0.202, r: 0.012 }
    ], P.steelWorn));
    put(g, new THREE.Mesh(new THREE.TorusGeometry(0.116, 0.010, 6, 26), P.steelDark), [0, 0.020, 0], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI * 0.25;
        const band = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.150, 0.010), P.steel);
        band.position.set(Math.sin(a) * 0.060, 0.092, Math.cos(a) * 0.060);
        band.rotation.y = -a;
        band.rotation.x = 0.30;
        put(g, band);
    }
    put(g, new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), P.steel), [0, 0.208, 0]);
    const nasal = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.074, 0.014), P.steel);
    nasal.position.set(0, -0.006, 0.096);
    nasal.rotation.x = 0.12;
    put(g, nasal);
}

// A turban wound over a steel cap: a cloth dome with the wound bands standing proud of it, and
// the tail hanging behind. Bands on a solid dome read as wound cloth; separate rings leave gaps
// that show whatever is underneath.
export function turban(g, cloth) {
    put(g, shell([
        { y: 0.000, r: 0.118 },
        { y: 0.050, r: 0.120 },
        { y: 0.098, r: 0.118 },
        { y: 0.140, r: 0.098 },
        { y: 0.170, r: 0.066 },
        { y: 0.190, r: 0.026 }
    ], cloth));
    put(g, new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.017, 0.042, 10), P.steelWorn), [0, 0.202, 0]);
    const bands = [
        { y: 0.038, r: 0.126, t: 0.011, tilt: 0.07 },
        { y: 0.078, r: 0.122, t: 0.011, tilt: -0.10 },
        { y: 0.115, r: 0.106, t: 0.010, tilt: 0.12 },
        { y: 0.150, r: 0.078, t: 0.009, tilt: -0.09 }
    ];
    for (const b of bands) {
        const m = new THREE.Mesh(new THREE.TorusGeometry(b.r, b.t, 7, 26), cloth);
        m.position.set(0, b.y, 0);
        m.rotation.x = Math.PI / 2 + b.tilt;
        m.rotation.z = b.tilt * 0.6;
        m.scale.set(1, 1, 0.97);
        put(g, m);
    }
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.160, 0.013), cloth);
    tail.position.set(0.044, -0.070, -0.120);
    tail.rotation.set(0.22, 0.10, 0.18);
    put(g, tail);
}
