// A horse built as a real animal: swept body, neck and head with true
// proportions (1.60 m at the withers, about 2.35 m nose to tail), four legs
// with real joints, a hair mane and tail, and a saddle a man actually sits in.
import * as THREE from './three.module.js';
import { M } from './units.js';

// ---------------------------------------------------------------- helpers
const G = {
    sphere: new THREE.SphereGeometry(1, 24, 18),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 20),
    cone: new THREE.CylinderGeometry(0.02, 1, 1, 14),
    box: new THREE.BoxGeometry(1, 1, 1),
};

function part(geo, material, o = {}) {
    const m = new THREE.Mesh(geo, material);
    if (o.pos) m.position.set(o.pos[0], o.pos[1], o.pos[2]);
    if (o.scl) m.scale.set(o.scl[0], o.scl[1], o.scl[2]);
    if (o.rot) m.rotation.set(o.rot[0] || 0, o.rot[1] || 0, o.rot[2] || 0);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
}

// sweep a cross-section along a path. pts: [[x,y,z], ...]; radii: [[rx,ry], ...]
function sweep(pts, radii, { mat, ref = [0, 1, 0], seg = 20 } = {}) {
    const P = pts.map((p) => new THREE.Vector3(...p));
    const n = P.length;
    const pos = [], uv = [], idx = [];
    const refv = new THREE.Vector3(...ref);
    for (let i = 0; i < n; i++) {
        const t = new THREE.Vector3();
        if (i === 0) t.subVectors(P[1], P[0]);
        else if (i === n - 1) t.subVectors(P[n - 1], P[n - 2]);
        else t.subVectors(P[i + 1], P[i - 1]);
        t.normalize();
        let side = new THREE.Vector3().crossVectors(refv, t);
        if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
        side.normalize();
        const up = new THREE.Vector3().crossVectors(t, side).normalize();
        const [rx, ry] = radii[i];
        for (let u = 0; u <= seg; u++) {
            const a = (u / seg) * Math.PI * 2;
            const v = new THREE.Vector3()
                .copy(P[i])
                .addScaledVector(side, Math.cos(a) * rx)
                .addScaledVector(up, Math.sin(a) * ry);
            pos.push(v.x, v.y, v.z);
            uv.push(u / seg, i / (n - 1));
        }
    }
    for (let i = 0; i < n - 1; i++) {
        for (let u = 0; u < seg; u++) {
            const a = i * (seg + 1) + u;
            const b = a + seg + 1;
            idx.push(a, b, a + 1, a + 1, b, b + 1);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
}

// fine coat normal map: hair lying along the body
function coatNormal() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1600; i++) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        const l = 6 + Math.random() * 20;
        ctx.strokeStyle = Math.random() > 0.5 ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.10)';
        ctx.lineWidth = 0.8 + Math.random();
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + 1.4, y + l * 0.5, x + 0.5, y + l);
        ctx.stroke();
    }
    const src = ctx.getImageData(0, 0, 256, 256).data;
    const out = document.createElement('canvas');
    out.width = out.height = 256;
    const octx = out.getContext('2d');
    const img = octx.createImageData(256, 256);
    const at = (x, y) => src[((((y + 256) % 256) * 256) + ((x + 256) % 256)) * 4] / 255;
    for (let y = 0; y < 256; y++) {
        for (let x = 0; x < 256; x++) {
            const dx = (at(x + 1, y) - at(x - 1, y)) * 1.5;
            const dy = (at(x, y + 1) - at(x, y - 1)) * 1.5;
            const len = Math.hypot(dx, dy, 1);
            const i = (y * 256 + x) * 4;
            img.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
            img.data[i + 1] = ((-dy / len) * 0.5 + 0.5) * 255;
            img.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
            img.data[i + 3] = 255;
        }
    }
    octx.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(out);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(5, 5);
    return t;
}

// strands of hair, as an alpha card texture
function hairAlpha() {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 256;
    const ctx = c.getContext('2d');
    // a few clumps, each a handful of strands with air between them
    for (let clump = 0; clump < 7; clump++) {
        const cx = 12 + clump * 17 + Math.random() * 6;
        for (let i = 0; i < 9; i++) {
            const x = cx + (Math.random() - 0.5) * 11;
            const w = 0.9 + Math.random() * 1.5;
            const top = Math.random() * 26;
            const g = ctx.createLinearGradient(0, top, 0, 250);
            g.addColorStop(0, 'rgba(255,255,255,0)');
            g.addColorStop(0.12, 'rgba(255,255,255,0.95)');
            g.addColorStop(0.85, 'rgba(255,255,255,0.55)');
            g.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.strokeStyle = g;
            ctx.lineWidth = w;
            ctx.beginPath();
            ctx.moveTo(x, top);
            ctx.quadraticCurveTo(x + 2, 140, x + (Math.random() - 0.5) * 16, 250);
            ctx.stroke();
        }
    }
    const side = ctx.createLinearGradient(0, 0, 128, 0);
    side.addColorStop(0, 'rgba(0,0,0,0)');
    side.addColorStop(0.12, 'rgba(0,0,0,1)');
    side.addColorStop(0.88, 'rgba(0,0,0,1)');
    side.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = side;
    ctx.fillRect(0, 0, 128, 256);
    return new THREE.CanvasTexture(c);
}

const coatN = coatNormal();
const hairA = hairAlpha();
const blobTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    g.addColorStop(0, 'rgba(0,0,0,0.55)');
    g.addColorStop(0.5, 'rgba(0,0,0,0.28)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
})();
function contactBlob(x, z, r, opacity = 1) {
    const m = new THREE.Mesh(
        new THREE.PlaneGeometry(r * 2, r * 2),
        new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.006, z);
    return m;
}

export function horseMaterials({ coat = '#6b4a33', dark = '#2a1d15' } = {}) {
    return {
        coat: new THREE.MeshStandardMaterial({
            color: coat, roughness: 0.58, metalness: 0.0,
            normalMap: coatN, normalScale: new THREE.Vector2(0.30, 0.30),
        }),
        coatDark: new THREE.MeshStandardMaterial({
            color: new THREE.Color(coat).multiplyScalar(0.74), roughness: 0.62,
            normalMap: coatN, normalScale: new THREE.Vector2(0.30, 0.30),
        }),
        hair: new THREE.MeshStandardMaterial({
            color: dark, roughness: 0.8, alphaMap: hairA, transparent: true,
            alphaTest: 0.12, side: THREE.DoubleSide,
        }),
        hairSolid: new THREE.MeshStandardMaterial({
            color: dark, roughness: 0.82, normalMap: coatN,
            normalScale: new THREE.Vector2(0.6, 0.6),
        }),
        hoof: new THREE.MeshStandardMaterial({ color: '#2a2521', roughness: 0.42, metalness: 0.06 }),
        hoofBand: new THREE.MeshStandardMaterial({ color: '#4a423a', roughness: 0.7 }),
        eye: new THREE.MeshStandardMaterial({ color: '#120e0b', roughness: 0.1, metalness: 0.2 }),
        muzzle: new THREE.MeshStandardMaterial({ color: '#3a2b21', roughness: 0.5 }),
    };
}

// a card of hair: a short segment at the top, hanging down to the bottom
function hairCard(pTop, tangent, down, len, width, mat, bend = 0.02) {
    const P = new THREE.Vector3(...pTop);
    const T = new THREE.Vector3(...tangent).normalize();
    const D = new THREE.Vector3(...down).normalize();
    const n = 8;
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= n; i++) {
        const t = i / n;
        const c = P.clone().addScaledVector(D, len * t);
        const w = width * (1 - 0.32 * t);
        const bx = Math.sin(t * Math.PI) * bend;
        for (const s of [-1, 1]) {
            const v = c.clone().addScaledVector(T, (s * w) / 2);
            pos.push(v.x + bx, v.y, v.z);
            uv.push(s > 0 ? 1 : 0, t);
        }
    }
    for (let i = 0; i < n; i++) {
        const a = i * 2;
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    return m;
}

// ---------------------------------------------------------------- the horse
export const SEAT_Y = 1.66;

export function horse3({ mats = horseMaterials(), tack = {} } = {}) {
    const g = new THREE.Group();
    const C = mats;
    const saddle = tack.saddle || M.leather;
    const cloth = tack.cloth || M.red;

    // ---- barrel: one lofted form. Back line over the withers, dip, croup;
    // belly line from the chest floor through the girth to the flank tuck.
    const bodyRings = [
        // z,     centreY, rx,    ry
        [0.60, 1.220, 0.095, 0.140],
        [0.52, 1.235, 0.150, 0.215],
        [0.42, 1.255, 0.190, 0.275],
        [0.30, 1.275, 0.208, 0.315],
        [0.16, 1.270, 0.218, 0.330],
        [0.00, 1.255, 0.220, 0.315],
        [-0.16, 1.265, 0.215, 0.290],
        [-0.30, 1.305, 0.205, 0.255],
        [-0.42, 1.330, 0.215, 0.245],
        [-0.54, 1.335, 0.222, 0.245],
        [-0.66, 1.335, 0.205, 0.235],
        [-0.74, 1.340, 0.175, 0.215],
        [-0.80, 1.335, 0.125, 0.175],
        [-0.84, 1.320, 0.060, 0.105],
    ];
    g.add(sweep(
        bodyRings.map(([z, cy]) => [0, cy, z]),
        bodyRings.map(([, , rx, ry]) => [rx, ry]),
        { mat: C.coat, seg: 34 }
    ));

    // ---- neck: deep at the base, arched, narrowing to the poll
    const neckRings = [
        [0, 1.38, 0.20, 0.215, 0.280],
        [0, 1.47, 0.36, 0.190, 0.255],
        [0, 1.57, 0.53, 0.160, 0.210],
        [0, 1.68, 0.69, 0.128, 0.168],
        [0, 1.78, 0.82, 0.105, 0.138],
        [0, 1.86, 0.91, 0.095, 0.112],
    ];
    g.add(sweep(
        neckRings.map(([x, y, z]) => [x, y, z]),
        neckRings.map(([, , , rx, ry]) => [rx, ry]),
        { mat: C.coat, seg: 22 }
    ));

    // ---- head: skull, cheek, tapering face, muzzle. Local +z is the muzzle.
    const headG = new THREE.Group();
    headG.add(sweep(
        [
            [0, 0.03, -0.04], [0, -0.01, 0.08], [0, -0.09, 0.23],
            [0, -0.18, 0.38], [0, -0.25, 0.50], [0, -0.28, 0.58],
        ],
        [[0.100, 0.115], [0.110, 0.132], [0.098, 0.125], [0.070, 0.098], [0.058, 0.076], [0.050, 0.058]],
        { mat: C.coat, seg: 18 }
    ));
    for (const sx of [-1, 1]) {
        // cheek and jaw
        headG.add(part(G.sphere, C.coat, { scl: [0.058, 0.098, 0.115], pos: [sx * 0.052, -0.09, 0.19] }));
        headG.add(part(G.sphere, C.coatDark, { scl: [0.046, 0.052, 0.080], pos: [sx * 0.030, -0.16, 0.26] }));
        // eye, with a lid ridge above it
        headG.add(part(G.sphere, C.eye, { scl: [0.020, 0.018, 0.018], pos: [sx * 0.082, -0.050, 0.175] }));
        headG.add(part(G.sphere, C.coatDark, { scl: [0.029, 0.010, 0.027], pos: [sx * 0.083, -0.031, 0.177], rot: [0, 0, sx * 0.25] }));
        // ear: a short cone laid back, with a dark shell
        headG.add(part(G.cone, C.coat, { scl: [0.038, 0.125, 0.032], pos: [sx * 0.052, 0.100, -0.075], rot: [-0.45, 0, sx * 0.20] }));
        headG.add(part(G.cone, C.coatDark, { scl: [0.021, 0.092, 0.018], pos: [sx * 0.052, 0.097, -0.065], rot: [-0.45, 0, sx * 0.20] }));
        // nostril
        headG.add(part(G.sphere, C.muzzle, { scl: [0.018, 0.014, 0.015], pos: [sx * 0.040, -0.272, 0.605] }));
    }
    // muzzle, lip and chin
    headG.add(part(G.sphere, C.muzzle, { scl: [0.052, 0.045, 0.055], pos: [0, -0.282, 0.575] }));
    headG.add(part(G.sphere, C.coatDark, { scl: [0.040, 0.022, 0.034], pos: [0, -0.315, 0.580] }));
    headG.position.set(0, 1.90, 0.92);
    headG.rotation.x = 0.66;
    g.add(headG);

    // ---- legs. Front: humerus, forearm, knee, cannon, fetlock, hoof.
    for (const sx of [-1, 1]) {
        const x = sx * 0.155;
        // front leg
        g.add(sweep(
            [[x, 1.36, 0.42], [x, 1.18, 0.37], [x, 1.02, 0.39], [x, 0.76, 0.405]],
            [[0.095, 0.115], [0.082, 0.098], [0.062, 0.072], [0.046, 0.052]],
            { mat: C.coat, ref: [0, 0, 1], seg: 16 }
        ));
        g.add(part(G.sphere, C.coat, { scl: [0.043, 0.048, 0.048], pos: [x, 0.735, 0.408] }));
        g.add(sweep(
            [[x, 0.75, 0.408], [x, 0.50, 0.415], [x, 0.30, 0.42]],
            [[0.042, 0.046], [0.036, 0.040], [0.034, 0.038]],
            { mat: C.coat, ref: [0, 0, 1], seg: 14 }
        ));
        g.add(part(G.sphere, C.coat, { scl: [0.041, 0.044, 0.044], pos: [x, 0.265, 0.42] }));
        g.add(sweep([[x, 0.255, 0.42], [x, 0.15, 0.445]], [[0.033, 0.035], [0.036, 0.038]], { mat: C.coatDark, ref: [0, 0, 1], seg: 12 }));
        g.add(part(G.cyl, C.hoof, { scl: [0.052, 0.105, 0.058], pos: [x, 0.072, 0.452] }));
        g.add(part(G.cyl, C.hoofBand, { scl: [0.047, 0.020, 0.053], pos: [x, 0.135, 0.448] }));

        // hind leg: femur forward, gaskin back to the hock, cannon forward
        g.add(sweep(
            [[x, 1.40, -0.44], [x, 1.20, -0.34], [x, 1.00, -0.37], [x, 0.68, -0.50]],
            [[0.105, 0.135], [0.090, 0.115], [0.066, 0.078], [0.048, 0.056]],
            { mat: C.coat, ref: [0, 0, 1], seg: 16 }
        ));
        g.add(part(G.sphere, C.coat, { scl: [0.045, 0.052, 0.055], pos: [x, 0.655, -0.498] }));
        g.add(sweep(
            [[x, 0.67, -0.498], [x, 0.46, -0.465], [x, 0.28, -0.44]],
            [[0.044, 0.048], [0.038, 0.042], [0.035, 0.039]],
            { mat: C.coat, ref: [0, 0, 1], seg: 14 }
        ));
        g.add(part(G.sphere, C.coat, { scl: [0.042, 0.045, 0.045], pos: [x, 0.255, -0.44] }));
        g.add(sweep([[x, 0.245, -0.44], [x, 0.15, -0.42]], [[0.034, 0.036], [0.037, 0.039]], { mat: C.coatDark, ref: [0, 0, 1], seg: 12 }));
        g.add(part(G.cyl, C.hoof, { scl: [0.053, 0.105, 0.06], pos: [x, 0.072, -0.415] }));
        g.add(part(G.cyl, C.hoofBand, { scl: [0.048, 0.020, 0.055], pos: [x, 0.135, -0.42] }));
    }

    // ---- tail: dock, then a fall of hair
    g.add(sweep([[0, 1.46, -0.80], [0, 1.36, -0.88], [0, 1.24, -0.92]], [[0.052, 0.058], [0.044, 0.048], [0.034, 0.038]], { mat: C.coat, ref: [1, 0, 0], seg: 14 }));
    g.add(sweep(
        [[0, 1.24, -0.93], [0, 1.05, -0.98], [0, 0.86, -1.00], [0, 0.68, -1.02]],
        [[0.060, 0.045], [0.070, 0.050], [0.055, 0.040], [0.028, 0.022]],
        { mat: C.hairSolid, ref: [1, 0, 0], seg: 14 }
    ));
    for (let i = 0; i < 12; i++) {
        const sx = (i - 5.5) * 0.011;
        g.add(hairCard([sx, 1.22 - Math.abs(i - 5.5) * 0.006, -0.94], [0, 0, 1], [-0.04, -1, -0.10], 0.56 + (i % 3) * 0.05, 0.07, C.hair, 0.03));
    }

    // ---- mane: cards along the crest line, falling to the near side
    const crest = [
        [1.660, 0.20], [1.725, 0.36], [1.780, 0.53],
        [1.848, 0.69], [1.918, 0.82], [1.972, 0.91],
    ];
    for (let i = 0; i < 15; i++) {
        const t = (i / 14) * (crest.length - 1);
        const k = Math.min(crest.length - 2, Math.floor(t));
        const f = t - k;
        const y = crest[k][0] + (crest[k + 1][0] - crest[k][0]) * f;
        const z = crest[k][1] + (crest[k + 1][1] - crest[k][1]) * f;
        const len = 0.26 + 0.16 * Math.abs(Math.sin(i * 1.7));
        g.add(hairCard([0.006, y - 0.01, z], [0, 0.42, 0.60], [-0.16, -1, -0.20], len, 0.075, C.hair, 0.03));
    }
    // the mane as a mass along the crest, with cards breaking its edge
    g.add(sweep(
        [[0, 1.655, 0.20], [0, 1.720, 0.36], [0, 1.775, 0.53], [0, 1.843, 0.69], [0, 1.913, 0.82], [0, 1.968, 0.91]],
        [[0.024, 0.048], [0.026, 0.052], [0.026, 0.052], [0.024, 0.050], [0.020, 0.044], [0.015, 0.034]],
        { mat: C.hairSolid, seg: 14 }
    ));

    // forelock
    g.add(hairCard([0, 1.90, 1.00], [1, 0, 0], [-0.25, -1, 0.2], 0.16, 0.07, C.hair, 0.01));

    // ---- tack
    // saddle cloth: one panel that wraps the barrel and hangs on both sides
    const clothGeo = (() => {
        const segU = 26, segV = 8, theta = Math.PI * 0.62, h = 0.40;
        const pos = [], uv = [], idx = [];
        for (let v = 0; v <= segV; v++) {
            const tv = v / segV;
            for (let u = 0; u <= segU; u++) {
                const a = -theta / 2 + (u / segU) * theta;
                const r = 0.245 + 0.02 * tv;
                const fold = Math.sin(a * 9) * 0.006 * tv;
                const y = 1.60 - Math.sin(tv * Math.PI * 0.5) * h;
                const x = Math.sin(a) * (r + fold);
                const z = Math.cos(a) * 0.30 + 0.02 + fold * 0.5;
                pos.push(x, y, z);
                uv.push(u / segU, tv);
            }
        }
        for (let v = 0; v < segV; v++) {
            for (let u = 0; u < segU; u++) {
                const a = v * (segU + 1) + u;
                const b = a + segU + 1;
                idx.push(a, b, a + 1, a + 1, b, b + 1);
            }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        return geo;
    })();
    {
        const m = new THREE.Mesh(clothGeo, cloth);
        m.material = cloth.clone();
        m.material.side = THREE.DoubleSide;
        m.castShadow = true;
        m.receiveShadow = true;
        g.add(m);
    }
    // saddle: seat sweeping over the back, pommel, cantle
    g.add(sweep(
        [[0, 1.665, 0.26], [0, 1.610, 0.14], [0, 1.585, 0.0], [0, 1.605, -0.14], [0, 1.675, -0.235]],
        [[0.085, 0.030], [0.150, 0.048], [0.160, 0.052], [0.150, 0.048], [0.115, 0.038]],
        { mat: saddle, ref: [1, 0, 0], seg: 20 }
    ));
    // girth
    const girth = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.016, 6, 26, Math.PI * 1.25), saddle);
    girth.position.set(0, 1.30, 0.13);
    girth.rotation.set(Math.PI / 2, 0, 0.95);
    girth.castShadow = true;
    g.add(girth);
    // stirrup leathers and irons
    for (const sx of [-1, 1]) {
        g.add(part(G.box, saddle, { scl: [0.028, 0.42, 0.010], pos: [sx * 0.250, 1.44, 0.16] }));
        const iron = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.007, 5, 14), M.steel);
        iron.position.set(sx * 0.268, 1.175, 0.18);
        iron.castShadow = true;
        g.add(iron);
    }
    // breast strap
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.011, 5, 22, Math.PI * 0.85), saddle);
    strap.position.set(0, 1.28, 0.46);
    strap.rotation.set(Math.PI / 2, 0, Math.PI * 0.575);
    g.add(strap);

    // bridle: cheek pieces, noseband, throatlash, bit
    const piece = (a, b, r = 0.008) => {
        const A = new THREE.Vector3(...a);
        const B = new THREE.Vector3(...b);
        const d = new THREE.Vector3().subVectors(B, A);
        const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 8), saddle);
        m.position.copy(A).add(B).multiplyScalar(0.5);
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
        m.castShadow = true;
        return m;
    };
    for (const sx of [-1, 1]) {
        headG.add(piece([sx * 0.075, 0.045, -0.02], [sx * 0.055, -0.225, 0.50]));
        headG.add(piece([sx * 0.062, -0.14, 0.31], [sx * -0.062, -0.14, 0.31]));
    }
    headG.add(piece([-0.048, -0.245, 0.535], [0.048, -0.245, 0.535], 0.010));

    // contact shadows: one tight pool at each hoof, one soft pool under the barrel
    for (const sx of [-1, 1]) {
        g.add(contactBlob(sx * 0.155, 0.452, 0.115, 0.9));
        g.add(contactBlob(sx * 0.155, -0.415, 0.12, 0.9));
    }
    g.add(contactBlob(0, 0.05, 0.42, 0.45));

    return g;
}
