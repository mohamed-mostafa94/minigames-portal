// Own-art unit models: figures built from parametric geometry in code.
// Proportions follow a real human (~1.8 m) and a real horse (~2.4 m long, 1.6 m at the withers).
import * as THREE from './three.module.js?v=b10dec-l';

// ---------------------------------------------------------------- materials
function tex(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
}
function grain(ctx, w, h, amt) {
    const img = ctx.getImageData(0, 0, w, h);
    for (let i = 0; i < img.data.length; i += 4) {
        const n = (Math.random() - 0.5) * amt;
        img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
    }
    ctx.putImageData(img, 0, 0);
}
// turn a greyscale height canvas into a tangent-space normal map
function normalFrom(heightCanvas, strength = 2.0) {
    const w = heightCanvas.width, h = heightCanvas.height;
    const src = heightCanvas.getContext('2d').getImageData(0, 0, w, h).data;
    const out = document.createElement('canvas');
    out.width = w; out.height = h;
    const ctx = out.getContext('2d');
    const img = ctx.createImageData(w, h);
    const at = (x, y) => src[((((y + h) % h) * w) + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
            const dx = (at(x + 1, y) - at(x - 1, y)) * strength;
            const dy = (at(x, y + 1) - at(x, y - 1)) * strength;
            const len = Math.hypot(dx, dy, 1);
            const i = (y * w + x) * 4;
            img.data[i] = ((-dx / len) * 0.5 + 0.5) * 255;
            img.data[i + 1] = ((-dy / len) * 0.5 + 0.5) * 255;
            img.data[i + 2] = ((1 / len) * 0.5 + 0.5) * 255;
            img.data[i + 3] = 255;
        }
    }
    ctx.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(out);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
}

// mail: rings of steel, four in one, read through a normal map and a roughness map
const mailHeight = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#404040'; ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 10) {
        for (let x = 0; x < 256; x += 10) {
            const ox = (y / 10) % 2 ? 5 : 0;
            ctx.strokeStyle = '#e8e8e8'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(x + ox + 5, y + 5, 4, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = '#101010'; ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(x + ox + 5, y + 5, 2.4, 0, Math.PI * 2); ctx.stroke();
        }
    }
    grain(ctx, 256, 256, 26);
    return c;
})();
const mailNormal = normalFrom(mailHeight, 3.2);
mailNormal.repeat.set(9, 9);
const mailRough = new THREE.CanvasTexture(mailHeight);
mailRough.wrapS = mailRough.wrapT = THREE.RepeatWrapping;
mailRough.repeat.set(9, 9);
// cloth: soft vertical folds plus weave
const clothHeight = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 14; i++) {
        const x0 = Math.random() * 256;
        const grd = ctx.createLinearGradient(x0 - 18, 0, x0 + 18, 0);
        grd.addColorStop(0, 'rgba(0,0,0,0)');
        grd.addColorStop(0.5, `rgba(${Math.random() > 0.5 ? 255 : 0},${Math.random() > 0.5 ? 255 : 0},0,0.35)`);
        grd.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grd; ctx.fillRect(x0 - 18, 0, 36, 256);
    }
    for (let i = 0; i < 256; i += 3) {
        ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
        ctx.strokeStyle = 'rgba(0,0,0,0.07)'; ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    }
    grain(ctx, 256, 256, 30);
    return c;
})();
const clothNormal = normalFrom(clothHeight, 1.1);
clothNormal.repeat.set(3, 3);
const leatherHeight = tex(128, 128, (ctx, w, h) => {
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
        ctx.fillStyle = `rgba(${Math.random() > .5 ? 255 : 0},${Math.random() > .5 ? 255 : 0},0,0.06)`;
        ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 0, 7); ctx.fill();
    }
    grain(ctx, w, h, 26);
});
const leatherNormal = normalFrom(leatherHeight.image || leatherHeight.source.data, 1.4);
leatherNormal.repeat.set(3, 3);
const leatherBump = leatherHeight;

export const M = {
    mail: new THREE.MeshStandardMaterial({ color: '#a7abb2', metalness: 0.9, roughness: 0.44, normalMap: mailNormal, roughnessMap: mailRough, normalScale: new THREE.Vector2(1.1, 1.1) }),
    mailDark: new THREE.MeshStandardMaterial({ color: '#7a7f86', metalness: 0.85, roughness: 0.52, normalMap: mailNormal, roughnessMap: mailRough, normalScale: new THREE.Vector2(1.0, 1.0) }),
    steel: new THREE.MeshStandardMaterial({ color: '#b9bec6', metalness: 0.85, roughness: 0.3 }),
    blade: new THREE.MeshStandardMaterial({ color: '#c6cbd1', metalness: 0.42, roughness: 0.44 }),
    steelWorn: new THREE.MeshStandardMaterial({ color: '#9aa0a8', metalness: 0.9, roughness: 0.35 }),
    linen: new THREE.MeshStandardMaterial({ color: '#e8dcc2', roughness: 0.94, normalMap: clothNormal, normalScale: new THREE.Vector2(0.9, 0.9) }),
    linenDark: new THREE.MeshStandardMaterial({ color: '#cbb994', roughness: 0.95, normalMap: clothNormal, normalScale: new THREE.Vector2(0.9, 0.9) }),
    red: new THREE.MeshStandardMaterial({ color: '#9c2b23', roughness: 0.82, normalMap: clothNormal, normalScale: new THREE.Vector2(0.8, 0.8) }),
    gold: new THREE.MeshStandardMaterial({ color: '#c8a04a', metalness: 0.85, roughness: 0.35 }),
    trews: new THREE.MeshStandardMaterial({ color: '#5b5342', roughness: 0.95, normalMap: clothNormal, normalScale: new THREE.Vector2(1.1, 1.1) }),
    boot: new THREE.MeshStandardMaterial({ color: '#3f2a1a', roughness: 0.6, normalMap: leatherNormal, normalScale: new THREE.Vector2(0.9, 0.9) }),
    leather: new THREE.MeshStandardMaterial({ color: '#5a3b24', roughness: 0.72, normalMap: leatherNormal, normalScale: new THREE.Vector2(0.8, 0.8) }),
    wood: new THREE.MeshStandardMaterial({ color: '#6b4a2c', roughness: 0.85 }),
    skin: new THREE.MeshStandardMaterial({ color: '#a9744e', roughness: 0.68 }),
    skinDark: new THREE.MeshStandardMaterial({ color: '#8a5a3b', roughness: 0.7 }),
    horse: new THREE.MeshStandardMaterial({ color: '#6b4a33', roughness: 0.82 }),
    horseDark: new THREE.MeshStandardMaterial({ color: '#3a2a20', roughness: 0.8 }),
    hoof: new THREE.MeshStandardMaterial({ color: '#2b2723', roughness: 0.6 }),
    eye: new THREE.MeshStandardMaterial({ color: '#1a1512', roughness: 0.3 }),
    white: new THREE.MeshStandardMaterial({ color: '#efe9dd', roughness: 0.8 }),
    ochre: new THREE.MeshStandardMaterial({ color: '#c8862c', roughness: 0.86, normalMap: clothNormal, normalScale: new THREE.Vector2(0.9, 0.9) }),
    iron: new THREE.MeshStandardMaterial({ color: '#5b6068', metalness: 0.75, roughness: 0.52 }),
    green: new THREE.MeshStandardMaterial({ color: '#3d5540', roughness: 0.88, normalMap: clothNormal, normalScale: new THREE.Vector2(0.9, 0.9) }),
    rock: new THREE.MeshStandardMaterial({ color: '#8b8478', roughness: 0.96, flatShading: true }),
    grass: null
};

// ---------------------------------------------------------------- primitives
const G = {
    sphere: new THREE.SphereGeometry(1, 20, 14),
    capsule: new THREE.CapsuleGeometry(1, 1, 6, 14),
    box: new THREE.BoxGeometry(1, 1, 1),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 16),
    cone: new THREE.CylinderGeometry(0.02, 1, 1, 14)
};

function part(geo, material, o) {
    const m = new THREE.Mesh(geo, material);
    if (o.pos) m.position.set(o.pos[0], o.pos[1], o.pos[2]);
    if (o.scl) m.scale.set(o.scl[0], o.scl[1], o.scl[2]);
    if (o.rot) m.rotation.set(o.rot[0] || 0, o.rot[1] || 0, o.rot[2] || 0);
    m.castShadow = true; m.receiveShadow = true;
    return m;
}
// a tapered limb between two points (radius r1 at a, r2 at b)
function limb(a, b, r1, r2, material) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const dir = new THREE.Vector3().subVectors(vb, va);
    const len = dir.length();
    const geo = new THREE.CylinderGeometry(r2, r1, len, 12, 1, false);
    const m = new THREE.Mesh(geo, material);
    m.position.copy(va).add(vb).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    m.castShadow = true; m.receiveShadow = true;
    return m;
}


// draped cloth: a parametric skirt with real folds, not a flat panel
function drape({ rTop, rBot, h, y0, folds = 7, amp = 0.03, thetaStart = 0, thetaLength = Math.PI * 2, segU = 56, segV = 12, mat, squashZ = 1, sag = 0.03 }) {
    const geo = new THREE.BufferGeometry();
    const pos = [], idx = [], uv = [];
    for (let v = 0; v <= segV; v++) {
        const t = v / segV;
        for (let u = 0; u <= segU; u++) {
            const a = thetaStart + (u / segU) * thetaLength;
            const rBase = rTop + (rBot - rTop) * t;
            const fold = Math.sin(a * folds + t * 1.6) * amp * (0.25 + t * 1.1);
            const r = rBase + fold;
            const y = y0 - h * t - Math.sin(t * Math.PI) * sag;
            pos.push(Math.cos(a) * r, y, Math.sin(a) * r * squashZ);
            uv.push(u / segU, t);
        }
    }
    for (let v = 0; v < segV; v++) {
        for (let u = 0; u < segU; u++) {
            const a = v * (segU + 1) + u, b = a + segU + 1;
            idx.push(a, b, a + 1, a + 1, b, b + 1);
        }
    }
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat.clone());
    m.material.side = THREE.DoubleSide;
    m.castShadow = true; m.receiveShadow = true;
    return m;
}


// lofted surface: rings of (y, radiusX, radiusZ) joined into one smooth form
function loft(rings, { seg = 28, mat, folds = 0, amp = 0, ao = 0.26, arc = null } = {}) {
    const pos = [], idx = [], uv = [], col = [];
    const n = rings.length;
    const a0 = arc ? arc[0] : 0, aLen = arc ? arc[1] : Math.PI * 2;
    for (let i = 0; i < n; i++) {
        const r = rings[i];
        for (let u = 0; u <= seg; u++) {
            const a = a0 + (u / seg) * aLen;
            const f = folds ? 1 + Math.sin(a * folds) * amp * (r.flare || 1) : 1;
            pos.push(Math.cos(a) * r.rx * f, r.y, Math.sin(a) * r.rz * f);
            uv.push(u / seg, i / (n - 1));
            const t = i / (n - 1);
            const shade = 1 - ao * Math.pow(t, 1.4) - ao * 0.25 * (1 - Math.min(1, r.rx / 0.2));
            col.push(shade, shade, shade);
        }
    }
    for (let i = 0; i < n - 1; i++) {
        for (let u = 0; u < seg; u++) {
            const a = i * (seg + 1) + u, b = a + seg + 1;
            idx.push(a, b, a + 1, a + 1, b, b + 1);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat.clone ? mat.clone() : mat);
    if (m.material) { m.material.side = THREE.DoubleSide; m.material.vertexColors = true; }
    m.castShadow = true; m.receiveShadow = true;
    return m;
}


// limb as a lofted tube: rings through the shoulder or knee so the surface bends
// instead of butting two cylinders together
function limbLoft(a, b, r1, r2, mat, { joint = 0.5, bulge = 1.12, seg = 16 } = {}) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const dir = new THREE.Vector3().subVectors(vb, va);
    const len = dir.length();
    const rings = [
        { y: 0, rx: r1, rz: r1 },
        { y: len * (joint - 0.12), rx: r1 * 0.94, rz: r1 * 0.94 },
        { y: len * joint, rx: r1 * bulge, rz: r1 * bulge },
        { y: len * (joint + 0.12), rx: r2 * 1.06, rz: r2 * 1.06 },
        { y: len, rx: r2, rz: r2 }
    ];
    const m = loft(rings, { mat, seg });
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    m.position.copy(va);
    return m;
}

// ---------------------------------------------------------------- human head
// Real facial structure: cranium, brow ridge, sunken eyes with sclera and iris, a nose
// with bridge, tip and alar wings, cheekbones over hollow cheeks, lips, chin, ears and
// a beard. Helms and coifs frame the face instead of covering it with a dark void.
// skin mottle: soft blotches so the surface is not one flat colour
const skinMottle = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 170; i++) {
        const px = Math.random() * 256, py = Math.random() * 256, r = 6 + Math.random() * 26;
        const g = x.createRadialGradient(px, py, 0, px, py, r);
        const dark = Math.random() > 0.45;
        g.addColorStop(0, dark ? 'rgba(150,104,74,0.16)' : 'rgba(255,236,214,0.14)');
        g.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2);
    return t;
})();
// stubble grain: short vertical dashes, used on the jaw and upper lip
const stubbleGrain = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#c9bda8'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 1400; i++) {
        x.fillStyle = `rgba(40,30,22,${0.25 + Math.random() * 0.5})`;
        x.fillRect(Math.random() * 128, Math.random() * 128, 1.2, 1.2 + Math.random() * 1.6);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6);
    return t;
})();
// skin relief: pores and broad undulation, so the face is not a smooth plastic surface in sun
const skinRelief = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) {
        const v = Math.random() < 0.5 ? 96 : 168;
        x.fillStyle = `rgba(${v},${v},${v},0.5)`;
        x.fillRect(Math.random() * 256, Math.random() * 256, 1.4, 1.4);
    }
    for (let i = 0; i < 44; i++) {
        const px = Math.random() * 256, py = Math.random() * 256, r = 10 + Math.random() * 30;
        const g = x.createRadialGradient(px, py, 0, px, py, r);
        const dark = Math.random() > 0.5;
        g.addColorStop(0, dark ? 'rgba(70,70,70,0.34)' : 'rgba(190,190,190,0.30)');
        g.addColorStop(1, 'rgba(128,128,128,0)');
        x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, Math.PI * 2); x.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3);
    return t;
})();
const SKIN_TONES = ['#ab7752', '#9d6a46', '#b8825c', '#8e5f3e'];
const skinMats = SKIN_TONES.map(c => new THREE.MeshStandardMaterial({ color: c, map: skinMottle, bumpMap: skinRelief, bumpScale: 2.4, roughness: 0.66, emissive: new THREE.Color('#3a1108'), emissiveIntensity: 0.10 }));
const faceShadow = new THREE.MeshStandardMaterial({ color: '#6b432c', roughness: 0.88 });
const lipMat = new THREE.MeshStandardMaterial({ color: '#8a4a3a', roughness: 0.55 });
const stubbleMat = new THREE.MeshStandardMaterial({ color: '#6b5340', map: stubbleGrain, roughness: 0.95 });
const flushMat = new THREE.MeshStandardMaterial({ color: '#a9694a', roughness: 0.66, emissive: new THREE.Color('#3a1008'), emissiveIntensity: 0.12 });
const scleraMat = new THREE.MeshStandardMaterial({ color: '#b8a996', roughness: 0.34 });
const irisMat = new THREE.MeshStandardMaterial({ color: '#241811', roughness: 0.22 });
const hairMat = new THREE.MeshStandardMaterial({ color: '#241a12', roughness: 0.92 });
const hairGrey = new THREE.MeshStandardMaterial({ color: '#6b625a', roughness: 0.92 });
const slitMat = new THREE.MeshStandardMaterial({ color: '#120f0c', roughness: 0.95 });

// open at the face: the arc runs from just left of the nose round the back to just right
const FACE_GAP = 1.02;
const AV_ARCS = [Math.PI * 0.5 + FACE_GAP, Math.PI * 2 - FACE_GAP * 2];

// ---------------------------------------------------------------- lofted head
// The skull and face as one surface lofted through horizontal cross sections instead of
// spheres. The cross sections are superellipses, so the sides come out as planes rather than
// curves: that is where the temple plane and the flat of the cheek come from. Localised pushes
// in (angle, height) then raise the brow ridge, the cheekbone, the jaw corner and the chin, and
// sink the eye sockets, the cheek hollow, the nasolabial groove and the mouth.
let HEAD_MODE = 'loft';
export function setHeadMode(m) { HEAD_MODE = m === 'sphere' ? 'sphere' : 'loft'; return HEAD_MODE; }

// y, half width, front depth, back depth, superellipse exponent
const HEAD_RINGS = [
    [-0.112, 0.034, 0.060, -0.030, 2.3],
    [-0.102, 0.048, 0.076, -0.048, 2.4],
    [-0.090, 0.060, 0.083, -0.066, 2.6],
    [-0.076, 0.068, 0.086, -0.080, 2.8],
    [-0.060, 0.074, 0.087, -0.092, 3.0],
    [-0.044, 0.078, 0.088, -0.100, 3.0],
    [-0.028, 0.083, 0.089, -0.106, 3.0],
    [-0.008, 0.088, 0.090, -0.110, 3.1],
    [0.010, 0.090, 0.091, -0.112, 3.1],
    [0.026, 0.089, 0.092, -0.113, 3.1],
    [0.042, 0.088, 0.090, -0.112, 3.2],
    [0.056, 0.086, 0.086, -0.109, 3.2],
    [0.072, 0.083, 0.081, -0.105, 3.0],
    [0.090, 0.078, 0.075, -0.098, 2.8],
    [0.108, 0.070, 0.066, -0.088, 2.6],
    [0.124, 0.056, 0.052, -0.072, 2.4],
    [0.136, 0.036, 0.034, -0.050, 2.2],
    [0.146, 0.011, 0.011, -0.016, 2.0]
];
// angle from the midline, height, angular width, height width, forward push, outward push
const HEAD_PUSH = [
    [0.000, 0.030, 0.060, 0.014, 0.0060, 0.0000],
    [0.000, 0.014, 0.062, 0.012, 0.0140, 0.0000],
    [0.000, -0.002, 0.070, 0.011, 0.0175, 0.0000],
    [0.000, -0.016, 0.075, 0.010, 0.0195, 0.0000],
    [0.000, -0.026, 0.085, 0.008, 0.0175, 0.0000],
    [0.000, -0.033, 0.085, 0.006, 0.0030, 0.0000],
    [0.175, -0.029, 0.075, 0.007, 0.0080, 0.0020],
    [0.130, -0.034, 0.035, 0.004, -0.0035, 0.0000],
    [0.000, -0.046, 0.110, 0.005, 0.0038, 0.0000],
    [0.000, -0.053, 0.115, 0.003, -0.0030, 0.0000],
    [0.000, -0.061, 0.105, 0.006, 0.0042, 0.0000],
    [0.000, -0.070, 0.110, 0.006, -0.0026, 0.0000],
    [0.000, -0.087, 0.200, 0.012, 0.0058, 0.0000],
    [0.190, -0.040, 0.070, 0.012, -0.0016, 0.0000],
    [0.216, 0.024, 0.085, 0.008, -0.0045, -0.0012],
    [0.216, 0.031, 0.090, 0.005, 0.0022, 0.0008],
    [0.216, 0.008, 0.090, 0.004, 0.0020, 0.0006],
    [0.260, 0.046, 0.300, 0.012, 0.0036, 0.0012],
    [0.494, -0.006, 0.300, 0.018, 0.0042, 0.0068],
    [0.550, -0.036, 0.300, 0.014, -0.0014, -0.0022],
    [1.050, 0.058, 0.280, 0.018, -0.0008, -0.0030],
    [1.060, -0.058, 0.300, 0.012, 0.0000, 0.0028],
    [0.350, -0.020, 0.280, 0.010, 0.0000, -0.0012]
];
// nose: bridge, tip and the underside, lofted forward of the face plane
const NOSE_RINGS = [
    [0.042, 0.0090, 0.0905, 0.082, 2.0],
    [0.030, 0.0084, 0.0935, 0.082, 2.1],
    [0.018, 0.0080, 0.0955, 0.082, 2.2],
    [0.006, 0.0078, 0.0965, 0.082, 2.3],
    [-0.006, 0.0082, 0.0975, 0.082, 2.4],
    [-0.016, 0.0094, 0.0975, 0.082, 2.5],
    [-0.023, 0.0115, 0.0955, 0.082, 2.6],
    [-0.029, 0.0138, 0.0915, 0.082, 2.7],
    [-0.033, 0.0122, 0.0860, 0.082, 2.6],
    [-0.036, 0.0068, 0.0805, 0.082, 2.4]
];

function angDist(a, c) {
    const d = Math.abs(a - c) % (Math.PI * 2);
    return d > Math.PI ? Math.PI * 2 - d : d;
}

// one closed surface through the rings, with the pushes applied to the sampled vertices
function loftSurface(rings, pushes, { seg = 44, rows = 40, wide = 1, wideBelow = 0.005, warp = 0 } = {}) {
    const rr = [];
    for (let i = 0; i < rows; i++) {
        const t = (i / (rows - 1)) * (rings.length - 1);
        const i0 = Math.min(rings.length - 2, Math.floor(t));
        const f = t - i0, sm = f * f * (3 - 2 * f);
        const a = rings[i0], b = rings[i0 + 1];
        rr.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * sm, a[2] + (b[2] - a[2]) * sm, a[3] + (b[3] - a[3]) * sm, a[4] + (b[4] - a[4]) * sm]);
    }
    const pos = [], uv = [], idx = [];
    for (let i = 0; i < rows; i++) {
        const [y, rx0, zf, zb, p] = rr[i];
        const rx = rx0 * (y < wideBelow ? wide : 1);
        const e = 2 / p;
        for (let u = 0; u <= seg; u++) {
            const tt = u / seg;
            const a = Math.PI * 2 * (tt - warp * Math.sin(Math.PI * 2 * tt));
            const su = Math.sin(a), cu = Math.cos(a);
            let x = Math.sign(su) * Math.pow(Math.abs(su), e) * rx;
            const dz = cu >= 0 ? zf : -zb;
            let z = Math.sign(cu) * Math.pow(Math.abs(cu), e) * dz;
            let px = 0, pz = 0;
            for (const q of pushes) {
                const tc = q[0], yc = q[1], st = q[2], sy = q[3], df = q[4], dr = q[5];
                const d = tc === 0 ? angDist(a, 0) : Math.min(angDist(a, tc), angDist(a, Math.PI * 2 - tc));
                const dy = (y - yc) / sy;
                if (d > st * 3 || Math.abs(dy) > 3) continue;
                const w = Math.exp(-((d / st) ** 2) - dy * dy);
                if (w < 0.0015) continue;
                pz += df * w;
                px += dr * w;
            }
            if (px) {
                const len = Math.hypot(x, z) || 1;
                x += px * (x / len);
                z += px * (z / len);
            }
            pos.push(x, y, z + pz);
            uv.push(u / seg, i / (rows - 1));
        }
    }
    for (let i = 0; i < rows - 1; i++) {
        for (let u = 0; u < seg; u++) {
            const a = i * (seg + 1) + u, b = a + seg + 1;
            idx.push(a, b, a + 1, a + 1, b, b + 1);
        }
    }
    const r0 = rr[0], r1 = rr[rows - 1];
    const capStart = pos.length / 3;
    pos.push(0, r0[0] - 0.004, (r0[2] + r0[3]) * 0.5);
    for (let u = 0; u < seg; u++) idx.push(capStart, (u + 1) % seg, u);
    const capEnd = pos.length / 3;
    pos.push(0, r1[0] + 0.004, (r1[2] + r1[3]) * 0.5);
    const last = (rows - 1) * (seg + 1);
    for (let u = 0; u < seg; u++) idx.push(capEnd, last + u, last + (u + 1) % seg);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
}

const headGeoCache = new Map();
function headSurface(jw) {
    const key = Math.round(jw * 1000);
    let geo = headGeoCache.get(key);
    if (!geo) { geo = loftSurface(HEAD_RINGS, HEAD_PUSH, { seg: 120, rows: 90, wide: jw, warp: 0.62 }); headGeoCache.set(key, geo); }
    return geo;
}
const noseGeoCache = new Map();
function noseSurface(nw) {
    const key = Math.round(nw * 1000);
    let geo = noseGeoCache.get(key);
    if (!geo) { geo = loftSurface(NOSE_RINGS, [], { seg: 22, rows: 16, wide: nw, wideBelow: 99 }); noseGeoCache.set(key, geo); }
    return geo;
}

export function head({ skin = null, tone = 0, wrap = null, helm = null, beard = true, coif = false, grey = false, seed = 0 } = {}) {
    const g = new THREE.Group();
    const sk = skin || skinMats[tone % skinMats.length];
    const LOFT = HEAD_MODE === 'loft';
    const FZ = LOFT ? 0.0045 : 0;          // features sit a little further forward on the loft
    const FZB = LOFT ? 0.0115 : 0;         // brow hair, on the ridge
    const bm = grey ? hairGrey : hairMat;
    // every head is a little different: nose length and width, jaw width, eye spacing,
    // mouth width, so a rank is not one face repeated
    const s1 = ((seed * 3) % 7) / 6 - 0.5;
    const s2 = ((seed * 5) % 11) / 10 - 0.5;
    const s3 = ((seed * 7) % 5) / 4 - 0.5;
    const noseLen = 1 + s1 * 0.10, noseWide = 1 + s2 * 0.16;
    const jawW = 1 + s3 * 0.14, eyeGap = 1 + s1 * 0.12, mouthW = 1 + s2 * 0.16;

    if (LOFT) {
        // one lofted surface carries the skull, the brow ridge, the cheekbones, the jaw and the chin
        g.add(part(headSurface(jawW), sk, {}));
    } else {
        // cranium, midface, jaw
        g.add(part(G.sphere, sk, { scl: [0.094, 0.113, 0.100], pos: [0, 0.030, -0.010] }));
        g.add(part(G.sphere, sk, { scl: [0.083, 0.089, 0.081], pos: [0, -0.012, 0.016] }));
        g.add(part(G.sphere, sk, { scl: [0.069 * jawW, 0.060, 0.062], pos: [0, -0.060, 0.022] }));

        // brow ridge, shadowed shelf beneath it
        g.add(part(G.box, sk, { scl: [0.107, 0.019, 0.033], pos: [0, 0.046, 0.068], rot: [0.14, 0, 0] }));
        g.add(part(G.box, faceShadow, { scl: [0.096, 0.022, 0.010], pos: [0, 0.027, 0.081] }));
    }

    for (const sx of [-1, 1]) {
        // eye: socket, sclera, iris
        // the socket is a soft recession in the skull, not a painted ring
        if (!LOFT) g.add(part(G.sphere, faceShadow, { scl: [0.0205, 0.0150, 0.0090], pos: [sx * 0.037, 0.024, 0.0630] }));
        const ex = sx * 0.033 * eyeGap;
        g.add(part(G.sphere, scleraMat, { scl: [0.0106, 0.0058, 0.0030], pos: [ex, 0.0195, 0.0850] }));
        g.add(part(G.sphere, irisMat, { scl: [0.0050, 0.0050, 0.0018], pos: [ex, 0.0190, 0.0874] }));
        g.add(part(G.sphere, slitMat, { scl: [0.0020, 0.0021, 0.0010], pos: [ex, 0.0190, 0.0886] }));
        g.add(part(G.sphere, scleraMat, { scl: [0.0009, 0.0009, 0.0006], pos: [ex - sx * 0.0014, 0.0204, 0.0886] }));
        // upper lid with thickness, and a lid line under the eye
        g.add(part(G.sphere, sk, { scl: [0.0140, 0.0050, 0.0050], pos: [ex, 0.0246, 0.0848] }));
                g.add(part(G.box, sk, { scl: [0.024, 0.0032, 0.007], pos: [ex, 0.0116, 0.0862], rot: [-0.15, 0, 0] }));
        if (!LOFT) {
            // a warm flush over the cheekbone, and the cheek hollow beside it
            g.add(part(G.sphere, flushMat, { scl: [0.013, 0.009, 0.011], pos: [sx * 0.048, -0.012, 0.058] }));
            // cheekbone standing proud, hollow under it
            g.add(part(G.sphere, sk, { scl: [0.026, 0.020, 0.024], pos: [sx * 0.051, -0.006, 0.057] }));
            g.add(part(G.sphere, skinMats[(tone + 1) % 4].clone ? new THREE.MeshStandardMaterial({ color: '#94603d', roughness: 0.8 }) : faceShadow, { scl: [0.016, 0.020, 0.008], pos: [sx * 0.047, -0.034, 0.060] }));
        }
        // ear, tucked under the mail when a coif or helm covers it
        if (!coif && !helm) g.add(part(G.sphere, sk, { scl: [0.013, 0.028, 0.021], pos: [sx * 0.093, 0.006, -0.004] }));
        // brow hair
        for (let k = 0; k < 6; k++) {
            const t = k / 5;
            g.add(part(G.box, bm, {
                scl: [0.0086 - t * 0.0038, 0.0038, 0.0050],
                pos: [sx * (0.017 + t * 0.033) * eyeGap, 0.0505 - t * 0.0030, 0.0800 + FZB - t * 0.0015],
                rot: [0.20, sx * t * 0.18, sx * (0.16 + t * 0.16)]
            }));
        }
    }

    // nose and lips are part of the lofted surface: only the nostrils and the mouth line are drawn
    if (LOFT) {
        for (const sx of [-1, 1]) {
            g.add(part(G.sphere, slitMat, { scl: [0.0030, 0.0022, 0.0026], pos: [sx * 0.0105 * noseWide, -0.0335 - (noseLen - 1) * 0.012, 0.0885] }));
        }
        g.add(part(G.box, slitMat, { scl: [0.0295 * mouthW, 0.0022, 0.0040], pos: [0, -0.0530, 0.0872] }));
        g.add(part(G.box, lipMat, { scl: [0.0260 * mouthW, 0.0030, 0.0030], pos: [0, -0.0575, 0.0868], rot: [0.10, 0, 0] }));
    } else {
        // nose: bridge, tip, alar wings, nostrils
        g.add(part(new THREE.CylinderGeometry(0.0075, 0.0145 * noseWide, 0.058 * noseLen, 10), sk, { pos: [0, -0.002 - (noseLen - 1) * 0.014, 0.085], rot: [0.12, 0, 0] }));
        g.add(part(G.sphere, flushMat, { scl: [0.0118 * noseWide, 0.0100, 0.0110], pos: [0, -0.031 - (noseLen - 1) * 0.026, 0.092] }));
        for (const sx of [-1, 1]) {
            g.add(part(G.sphere, sk, { scl: [0.0095, 0.0080, 0.0090], pos: [sx * 0.0155 * noseWide, -0.032 - (noseLen - 1) * 0.026, 0.085] }));
            g.add(part(G.sphere, slitMat, { scl: [0.0042, 0.0034, 0.0035], pos: [sx * 0.0105 * noseWide, -0.037 - (noseLen - 1) * 0.026, 0.090] }));
        }
        g.add(part(G.box, faceShadow, { scl: [0.030, 0.008, 0.008], pos: [0, -0.0405 - (noseLen - 1) * 0.026, 0.0835] }));
        // mouth: upper lip with a cupid's bow, a lower lip with volume, the crease between them,
        // the philtrum above and the shadow under the lip
        g.add(part(G.box, slitMat, { scl: [0.031 * mouthW, 0.0022, 0.006], pos: [0, -0.0538, 0.0812] }));
        for (const sx of [-1, 1]) {
            g.add(part(G.sphere, lipMat, { scl: [0.0112 * mouthW, 0.0054, 0.0074], pos: [sx * 0.0100 * mouthW, -0.0490, 0.0805] }));
        }
        g.add(part(G.sphere, lipMat, { scl: [0.0205 * mouthW, 0.0076, 0.0096], pos: [0, -0.0598, 0.0798] }));
        g.add(part(G.box, faceShadow, { scl: [0.0075, 0.010, 0.005], pos: [0, -0.0415, 0.0808] }));
        g.add(part(G.box, faceShadow, { scl: [0.0195 * mouthW, 0.0048, 0.007], pos: [0, -0.0705, 0.0762] }));
    }

    if (!beard) {
        // stubble: a shadow over the jaw and above the lip, the way a grown man's skin reads
        g.add(part(G.sphere, stubbleMat, { scl: [0.0735 * jawW, 0.0515, 0.0495], pos: [0, -0.061, 0.026] }));
        g.add(part(G.box, stubbleMat, { scl: [0.044 * mouthW, 0.011, 0.005], pos: [0, -0.0435, 0.0800] }));
        for (const sx of [-1, 1]) {
            g.add(part(G.sphere, stubbleMat, { scl: [0.016, 0.040, 0.026], pos: [sx * 0.066, -0.030, 0.030] }));
        }
    }
    if (beard) {
        // a beard is a broken silhouette, not one mass: overlapping tufts of different
        // sizes round the jaw, with a few hanging under the chin
        const seedA = seed * 1.7;
        // a base mass so the beard is solid, then tufts on the edge so the silhouette
        // breaks instead of reading as one smooth lump
        g.add(part(G.sphere, bm, { scl: [0.066 * jawW, 0.044, 0.042], pos: [0, -0.064, 0.024] }));
        g.add(part(G.sphere, bm, { scl: [0.038, 0.040, 0.032], pos: [0, -0.096, 0.044] }));
        for (let i = 0; i < 14; i++) {
            const a = -1.15 + (i / 13) * 2.30;                       // round the jaw line
            const r = 0.056 * jawW;
            const jx = Math.sin(a) * r, jz = Math.cos(a) * r * 0.78 + 0.018;
            const rr = 0.020 + ((i * 7 + seed) % 5) * 0.003;
            g.add(part(G.sphere, bm, {
                scl: [rr, rr * 1.15, rr * 0.92],
                pos: [jx, -0.076 + Math.cos(a) * 0.020, jz],
                rot: [Math.sin(seedA + i) * 0.2, 0, Math.sin(seedA + i * 1.3) * 0.25]
            }));
        }
        for (let i = 0; i < 5; i++) {
            const t = (i / 4 - 0.5) * 2;
            g.add(part(G.sphere, bm, {
                scl: [0.019, 0.026 + (i % 2) * 0.010, 0.018],
                pos: [t * 0.024, -0.116 - (i % 2) * 0.008, 0.044 + Math.abs(t) * 0.006],
                rot: [0.15, 0, t * 0.22]
            }));
        }
        g.add(part(G.box, bm, { scl: [0.050, 0.013, 0.015], pos: [0, -0.045, 0.078] }));         // moustache
        for (const sx of [-1, 1]) {
            g.add(part(G.sphere, bm, { scl: [0.019, 0.044, 0.029], pos: [sx * 0.069, -0.028, 0.026] })); // sideburn
        }
    }

    // turban over a steel cap, spike at the crown, tails at the back
    if (wrap) {
        // cloth wound round a steel cap: a lofted cone with real folds, a band at the brow,
        // and the tail hanging at the back
        const tw = [
            { y: 0.040, rx: 0.082, rz: 0.086 },
            { y: 0.052, rx: 0.096, rz: 0.098 },
            { y: 0.074, rx: 0.108, rz: 0.110 },
            { y: 0.092, rx: 0.114, rz: 0.116 },
            { y: 0.110, rx: 0.110, rz: 0.112 },
            { y: 0.128, rx: 0.098, rz: 0.100 },
            { y: 0.146, rx: 0.078, rz: 0.080 },
            { y: 0.160, rx: 0.050, rz: 0.052 },
            { y: 0.170, rx: 0.020, rz: 0.022 }
        ];
        g.add(loft(tw, { seg: 34, mat: wrap, folds: 9, amp: 0.045, ao: 0.16 }));
        g.add(part(new THREE.TorusGeometry(0.101, 0.016, 8, 26), wrap, {
            pos: [0, 0.055, -0.004], rot: [Math.PI * 0.5 - 0.06, 0, 0]
        }));
        g.add(part(new THREE.CylinderGeometry(0.009, 0.020, 0.070, 10), M.steel, { pos: [0, 0.168, -0.008] }));
        g.add(part(G.sphere, M.steel, { scl: [0.015, 0.015, 0.015], pos: [0, 0.132, -0.008] }));
        // tail: hung clear behind the skull, below the wrap
        g.add(part(G.box, wrap, { scl: [0.026, 0.110, 0.016], pos: [0.030, -0.040, -0.132], rot: [0.30, 0, 0.08] }));
    }

    // mail hood, only when there is no helm to sit over it
    if (coif && !helm) {
        const hood = new THREE.SphereGeometry(1, 26, 18, Math.PI * 0.70, Math.PI * 1.60, 0, Math.PI * 0.60);
        g.add(part(hood, M.mail, { scl: [0.114, 0.126, 0.118], pos: [0, 0.026, -0.010] }));

    }

    // nasal helm: dome, brow band with rivets, nasal bar
    if (helm === 'nasal') {
        g.add(part(new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), M.steelWorn, {
            scl: [0.103, 0.108, 0.103], pos: [0, 0.052, -0.006]
        }));
        g.add(part(new THREE.TorusGeometry(0.101, 0.008, 6, 28), M.steelWorn, {
            pos: [0, 0.049, -0.006], rot: [Math.PI * 0.5, 0, 0]
        }));
        g.add(part(G.box, M.steel, { scl: [0.015, 0.086, 0.019], pos: [0, 0.004, 0.096], rot: [0.10, 0, 0] }));
        for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2;
            g.add(part(G.sphere, M.steel, { scl: [0.0052, 0.0052, 0.0052], pos: [Math.sin(a) * 0.101, 0.049, Math.cos(a) * 0.101 - 0.006] }));
        }
    }

    // great helm: a flat-topped barrel over the whole head with a slit to see through. Same
    // cylinders and boxes as everything else, but it changes a silhouette in a rank, which is
    // what the eye needs when sixty men stand in rows
    if (helm === 'great') {
        g.add(part(G.cyl, M.steelWorn, { scl: [0.108, 0.135, 0.112], pos: [0, 0.035, -0.004] }));
        g.add(part(G.cyl, M.steel, { scl: [0.11, 0.018, 0.114], pos: [0, 0.108, -0.004] }));
        g.add(part(G.box, M.eye, { scl: [0.15, 0.014, 0.02], pos: [0, 0.052, 0.099] }));
        g.add(part(G.box, M.steel, { scl: [0.018, 0.095, 0.018], pos: [0, 0.0, 0.104] }));
        g.add(part(G.box, M.steel, { scl: [0.026, 0.03, 0.014], pos: [0, -0.058, 0.096] }));
    }

    // aventail: mail hanging from the helm rim, open across the face
    if (coif || helm) {
        const av = [
            { y: 0.034, rx: 0.066, rz: 0.068 },
            { y: -0.022, rx: 0.092, rz: 0.094 },
            { y: -0.104, rx: 0.122, rz: 0.114 },
            { y: -0.172, rx: 0.160, rz: 0.132 },
            { y: -0.212, rx: 0.196, rz: 0.150 }
        ];
        g.add(loft(av, { seg: 26, mat: M.mail, folds: 9, amp: 0.010, ao: 0.22, arc: AV_ARCS }));
    }
    mergeByMaterial(g);
    return g;
}

// ---------------------------------------------------------------- human body
// stance: 0 = standing, 1 = seated on a horse
export function body({ side = 'ayyubid', type = 'foot', seated = false, coat = M.mail, tunic = M.linen, trim = M.gold, legDrop = 0.78, tone = 0, helm = null, beard = true, grey = false, seed = 0, surcoat = M.white, wrap = null, cloak = null } = {}) {
    const g = new THREE.Group();
    const hipY = 0.95;

    // pelvis + torso: narrow waist, wider chest, slight forward lean
    const w = seated ? 1.0 : 1.0;
    const rings = [
        { y: hipY + 0.52, rx: 0.155 * w, rz: 0.115 },
        { y: hipY + 0.46, rx: 0.215 * w, rz: 0.135 },
        { y: hipY + 0.34, rx: 0.2 * w, rz: 0.13 },
        { y: hipY + 0.18, rx: 0.175 * w, rz: 0.12 },
        { y: hipY + 0.04, rx: 0.155 * w, rz: 0.105 },
        { y: hipY - 0.02, rx: 0.17 * w, rz: 0.115, flare: 0.6 },
        { y: hipY - 0.2, rx: 0.2 * w, rz: 0.14, flare: 0.9 },
        { y: hipY - 0.44, rx: 0.235 * w, rz: 0.165, flare: 1.3 },
        { y: hipY - 0.5, rx: 0.24 * w, rz: 0.17, flare: 1.4 }
    ];
    g.add(loft(rings, { mat: coat, folds: 7, amp: 0.045 }));
    // skirt of the hauberk / coat, splitting front and back
    // coat skirt: knee length, folds in the cloth, split front and back so the legs read
    g.add(drape({ rTop: 0.19, rBot: 0.28, h: 0.46, y0: hipY + 0.06, folds: 7, amp: 0.026, mat: coat, squashZ: 0.85, thetaStart: -Math.PI * 0.44, thetaLength: Math.PI * 0.88, sag: 0.02 }));
    g.add(drape({ rTop: 0.19, rBot: 0.28, h: 0.46, y0: hipY + 0.06, folds: 7, amp: 0.026, mat: coat, squashZ: 0.85, thetaStart: Math.PI * 0.56, thetaLength: Math.PI * 0.88, sag: 0.02 }));

    if (side === 'ayyubid') {
        // lamellar: overlapping iron plates laced in rows, wrapped round the torso.
        // 253 plates on every Ayyubid man, so at thirty a side the plates alone are thousands of
        // draws. They never move relative to the torso, so they go in as one instanced draw per
        // man instead of 253 separate meshes: same armour, one call.
        const rows = 11, cols = 11;
        const plates = new THREE.InstancedMesh(G.box, M.iron, rows * (cols * 2 + 1));
        plates.castShadow = true; plates.receiveShadow = true;
        const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
        const _sv = new THREE.Vector3(0.031, 0.058, 0.008), _pv = new THREE.Vector3();
        let _n = 0;
        for (let r = 0; r < rows; r++) {
            const y = hipY + 0.50 - r * 0.045;
            const rr = 0.185 + Math.sin((r / rows) * Math.PI) * 0.03;
            for (let c = -cols; c <= cols; c++) {
                const a = c * 0.118;
                if (Math.abs(a) > 1.45) continue;
                _pv.set(Math.sin(a) * rr, y, Math.cos(a) * rr * 0.74 + 0.004);
                _q.setFromEuler(_e.set(0, -a, 0));
                _m4.compose(_pv, _q, _sv);
                plates.setMatrixAt(_n++, _m4);
            }
        }
        plates.count = _n;
        plates.instanceMatrix.needsUpdate = true;
        g.add(plates);
        g.add(part(G.box, tunic, { scl: [0.3, 0.5, 0.02], pos: [0, hipY + 0.28, -0.13], rot: [0, 0, 0] })); // back cloth
        g.add(part(G.box, M.leather, { scl: [0.36, 0.05, 0.26], pos: [0, hipY - 0.02, 0] }));            // belt
        g.add(part(G.box, M.gold, { scl: [0.06, 0.06, 0.03], pos: [0, hipY - 0.02, 0.135] }));
        g.add(part(G.box, M.leather, { scl: [0.05, 0.44, 0.03], pos: [0.1, hipY + 0.26, 0.128], rot: [0, 0, -0.34] }));
    } else {
        // Frankish: mail hauberk with a surcoat over it, cross on the chest
        // short surcoat: draped panels with real folds, split at the sides, belted
        g.add(drape({ rTop: 0.2, rBot: 0.27, h: 0.42, y0: hipY + 0.38, folds: 5, amp: 0.022, mat: surcoat, squashZ: 0.8, thetaStart: -Math.PI * 0.42, thetaLength: Math.PI * 0.84, sag: 0.02 }));
        g.add(drape({ rTop: 0.2, rBot: 0.27, h: 0.42, y0: hipY + 0.38, folds: 5, amp: 0.022, mat: surcoat, squashZ: 0.8, thetaStart: Math.PI * 0.58, thetaLength: Math.PI * 0.84, sag: 0.02 }));
        g.add(part(G.box, M.leather, { scl: [0.33, 0.06, 0.28], pos: [0, hipY + 0.02, 0] }));
        g.add(part(G.box, M.red, { scl: [0.045, 0.24, 0.012], pos: [0, hipY + 0.24, 0.14] }));
        g.add(part(G.box, M.red, { scl: [0.17, 0.045, 0.012], pos: [0, hipY + 0.3, 0.14] }));
        g.add(part(G.box, M.leather, { scl: [0.36, 0.05, 0.26], pos: [0, hipY - 0.02, 0] }));
        g.add(part(G.box, M.leather, { scl: [0.06, 0.5, 0.02], pos: [0.11, hipY + 0.3, 0.12], rot: [0, 0, 0.12] }));
    }

    // a cloak off the shoulders and down the back, open at the front: the same drape the surcoat
    // is made of, one material further out and hung lower, so a few men in a rank carry a colour
    // behind them
    if (cloak) {
        g.add(drape({ rTop: 0.235, rBot: 0.36, h: 0.92, y0: hipY + 0.44, folds: 6, amp: 0.032, mat: cloak,
                      squashZ: 0.95, thetaStart: Math.PI * 1.14, thetaLength: Math.PI * 0.72, sag: 0.05 }));
    }

    // neck
    g.add(part(G.cyl, M.skin, { scl: [0.055, 0.09, 0.055], pos: [0, hipY + 0.53, 0.01] }));
    // a helm and a head cloth cannot both sit on the same skull: the wrap is a turban over the
    // whole head, so it swallows the helm and the steel never shows. A man with a helm wears it
    // bare-headed underneath, and a man with a cloth has no helm.
    const helmEff = helm === null ? (side === 'crusader' ? 'nasal' : null) : (helm === 'none' ? null : helm);
    const h = head({
        tone,
        coif: true,
        wrap: helmEff ? null : (wrap !== null ? wrap : (side === 'ayyubid' ? M.green : null)),
        helm: helmEff,
        beard,
        grey,
        seed
    });
    h.position.set(0, hipY + 0.64, 0.015);
    h.scale.setScalar(0.9);
    const tilt = Math.abs(Math.round(seed * 5 + tone * 7));
    h.rotation.y = ((tilt % 7) - 3) * 0.022;
    h.rotation.z = ((tilt % 5) - 2) * 0.014;
    g.add(h);

    // arms: shoulder, elbow, hand. Standing: one arm down, one holding a weapon.
    const shoulderY = hipY + 0.46;
    if (seated) {
        // both hands forward on the reins / bow
        for (const sx of [-1, 1]) {
            g.add(limbLoft([sx * 0.2, shoulderY, 0], [sx * 0.26, shoulderY - 0.22, 0.12], 0.062, 0.046, coat, { joint: 0.45 }));
            g.add(limbLoft([sx * 0.26, shoulderY - 0.22, 0.12], [sx * 0.2, shoulderY - 0.34, 0.34], 0.046, 0.036, coat, { joint: 0.5 }));
            g.add(part(G.sphere, M.leather, { scl: [0.04, 0.05, 0.04], pos: [sx * 0.2, shoulderY - 0.36, 0.37] }));
        }
    } else {
        // left arm carried forward to the shield, so the shield hangs off a hand instead of the air
        g.add(limbLoft([-0.2, shoulderY, 0], [-0.26, shoulderY - 0.22, 0.10], 0.062, 0.046, coat, { joint: 0.48 }));
        g.add(limbLoft([-0.26, shoulderY - 0.22, 0.10], [-0.29, shoulderY - 0.26, 0.16], 0.046, 0.036, coat, { joint: 0.5 }));
        g.add(part(G.sphere, M.leather, { scl: [0.042, 0.055, 0.042], pos: [-0.30, shoulderY - 0.26, 0.17] }));
        const armR = new THREE.Group();
        armR.position.set(0.2, shoulderY, 0);
        armR.add(limbLoft([0, 0, 0], [0.07, -0.24, 0.1], 0.062, 0.046, coat, { joint: 0.48 }));
        armR.add(limbLoft([0.07, -0.24, 0.1], [0.02, -0.42, 0.26], 0.046, 0.036, coat, { joint: 0.5 }));
        armR.add(part(G.sphere, M.leather, { scl: [0.042, 0.055, 0.042], pos: [0.01, -0.44, 0.29] }));
        g.add(armR);
        g.userData.arms = { R: armR };
    }

    // legs
    if (seated) {
        const d = legDrop;
        for (const sx of [-1, 1]) {
            // thigh along the saddle, knee wrapped on the barrel, shin down to the iron
            g.add(limb([sx * 0.09, hipY - 0.04, 0.02], [sx * 0.235, hipY - 0.07, 0.15], 0.105, 0.088, coat));
            g.add(limbLoft([sx * 0.235, hipY - 0.07, 0.15], [sx * 0.30, hipY - d * 0.44, 0.20], 0.090, 0.066, coat, { joint: 0.55, bulge: 1.08 }));
            g.add(limbLoft([sx * 0.30, hipY - d * 0.44, 0.20], [sx * 0.295, hipY - d * 0.94, 0.175], 0.066, 0.046, coat, { joint: 0.3 }));
            g.add(part(G.box, M.leather, { scl: [0.082, 0.095, 0.22], pos: [sx * 0.295, hipY - d - 0.04, 0.235] }));
        }
    } else {
        const legMat = side === 'crusader' ? M.mailDark : M.trews;
        // each leg hangs from its own hip pivot, so a march cycle can swing it
        const legsU = {};
        for (const sx of [-1, 1]) {
            const hip = new THREE.Group();
            hip.position.set(sx * 0.1, hipY - 0.02, 0);
            hip.add(limbLoft([0, 0, 0], [sx * 0.025, -0.42, 0.03], 0.092, 0.062, legMat, { joint: 0.55, bulge: 1.1 }));
            hip.add(limbLoft([sx * 0.025, -0.42, 0.03], [sx * 0.035, -0.83, 0.01], 0.062, 0.042, legMat, { joint: 0.35 }));
            hip.add(part(G.cyl, M.boot, { scl: [0.062, 0.17, 0.068], pos: [sx * 0.035, -0.86, 0.02] }));
            hip.add(part(G.cyl, M.boot, { scl: [0.072, 0.05, 0.078], pos: [sx * 0.035, -0.77, 0.02] }));
            hip.add(part(G.box, M.boot, { scl: [0.115, 0.07, 0.27], pos: [sx * 0.035, -0.945, 0.075] }));
            g.add(hip);
            legsU[sx < 0 ? 'L' : 'R'] = hip;
        }
        g.userData.legs = legsU;
    
    }
    mergeByMaterial(g);
    return g;
}

// ---------------------------------------------------------------- horse
function horse({ coat = M.horse, mane = M.horseDark, saddle = M.leather, cloth = M.red } = {}) {
    const g = new THREE.Group();
    const bodyY = 1.30;          // barrel centre; withers land near 1.6 m
    // barrel: deep narrow chest, ribcage, rounded hindquarters
    g.add(part(G.capsule, coat, { scl: [0.225, 0.56, 0.225], pos: [0, bodyY, -0.06], rot: [Math.PI * 0.5, 0, 0] }));
    g.add(part(G.sphere, coat, { scl: [0.25, 0.30, 0.30], pos: [0, bodyY - 0.03, 0.42] }));   // chest
    g.add(part(G.sphere, coat, { scl: [0.27, 0.31, 0.34], pos: [0, bodyY + 0.01, -0.56] }));  // quarters
    g.add(part(G.sphere, coat, { scl: [0.2, 0.2, 0.22], pos: [0, bodyY + 0.12, 0.3] }));      // withers
    // neck: long, arched, narrowing to the poll
    g.add(limb([0, bodyY + 0.16, 0.52], [0, bodyY + 0.54, 0.80], 0.14, 0.095, coat));
    g.add(limb([0, bodyY + 0.54, 0.80], [0, bodyY + 0.74, 0.92], 0.095, 0.072, coat));
    // head: skull, tapered face, jaw, muzzle, ears, eyes
    const headG = new THREE.Group();
    headG.add(part(G.sphere, coat, { scl: [0.072, 0.098, 0.115], pos: [0, 0, 0] }));
    headG.add(limb([0, -0.01, 0.02], [0, -0.12, 0.32], 0.068, 0.045, coat));                 // face
    headG.add(part(G.sphere, coat, { scl: [0.048, 0.05, 0.06], pos: [0, -0.13, 0.33] }));      // muzzle
    headG.add(part(G.box, M.hoof, { scl: [0.07, 0.035, 0.04], pos: [0, -0.165, 0.41] }));      // nose
    headG.add(part(G.sphere, coat, { scl: [0.075, 0.075, 0.1], pos: [0, -0.10, 0.16] }));      // cheek
    for (const sx of [-1, 1]) {
        headG.add(part(G.cone, coat, { scl: [0.03, 0.12, 0.03], pos: [sx * 0.055, 0.15, -0.04], rot: [-0.25, 0, sx * 0.14] }));
        headG.add(part(G.sphere, M.eye, { scl: [0.016, 0.016, 0.016], pos: [sx * 0.082, 0.02, 0.075] }));
    }
    headG.position.set(0, bodyY + 0.78, 0.96);
    headG.rotation.x = 0.82;    // head carried, muzzle angled down
    g.add(headG);
    // mane: a crest of hair from the poll down the neck
    for (let i = 0; i < 9; i++) {
        const t = i / 8;
        g.add(part(G.box, mane, {
            scl: [0.045, 0.13 - t * 0.04, 0.1],
            pos: [0, bodyY + 0.2 + t * 0.54, 0.5 + t * 0.34],
            rot: [-0.45, 0, 0]
        }));
    }
    // legs: forearm, knee, cannon, fetlock, hoof. Front pair straighter, hind pair with a hock angle.
    const legs = [
        [0.2, 0.44, 1], [-0.2, 0.44, 1],
        [0.21, -0.5, -1], [-0.21, -0.5, -1]
    ];
    const hlegs = [];
    legs.forEach(([x, z, front]) => {
        const kneeY = bodyY - 0.62, fetY = bodyY - 1.02;
        const kneeZ = z + (front > 0 ? 0.02 : -0.10);
        const topY = bodyY - 0.16;
        const leg = new THREE.Group();
        leg.position.set(x, topY, z);
        leg.add(limb([0, 0, 0], [0, kneeY - topY, kneeZ - z], 0.095, 0.062, coat));
        leg.add(part(G.sphere, coat, { scl: [0.07, 0.075, 0.075], pos: [0, kneeY - topY, kneeZ - z] }));
        leg.add(limb([0, kneeY - topY, kneeZ - z], [0, fetY - topY, (front > 0 ? 0.01 : 0.06)], 0.052, 0.042, coat));
        leg.add(part(G.sphere, coat, { scl: [0.05, 0.05, 0.05], pos: [0, fetY - topY, (front > 0 ? 0.01 : 0.06)] }));
        leg.add(part(G.cyl, M.hoof, { scl: [0.062, 0.085, 0.072], pos: [0, fetY - 0.07 - topY, (front > 0 ? 0.015 : 0.07)] }));
        g.add(leg);
        hlegs.push(leg);
    });
    g.userData.hlegs = hlegs;

    // tail: dock then a falling sheet of hair
    g.add(limb([0, bodyY + 0.18, -0.86], [0, bodyY + 0.05, -0.98], 0.05, 0.035, mane));
    g.add(part(G.box, mane, { scl: [0.08, 0.7, 0.12], pos: [0, bodyY - 0.32, -1.0], rot: [0.12, 0, 0] }));
    // saddle, saddle cloth, stirrups, girth
    g.add(part(G.box, saddle, { scl: [0.3, 0.09, 0.4], pos: [0, bodyY + 0.27, 0.02] }));
    g.add(part(G.box, saddle, { scl: [0.32, 0.2, 0.03], pos: [0, bodyY + 0.18, 0.24], rot: [0.15, 0, 0] }));
    g.add(part(G.box, saddle, { scl: [0.32, 0.2, 0.03], pos: [0, bodyY + 0.2, -0.22], rot: [-0.2, 0, 0] }));
    g.add(drape({ rTop: 0.3, rBot: 0.44, h: 0.46, y0: bodyY + 0.18, folds: 6, amp: 0.03, mat: cloth, squashZ: 1.15, sag: 0.03 }));
    g.add(part(new THREE.TorusGeometry(0.235, 0.022, 5, 16), M.leather, { pos: [0, bodyY - 0.02, 0.06], rot: [Math.PI / 2, 0, 0] }));
    for (const sx of [-1, 1]) {
        g.add(limb([sx * 0.27, bodyY - 0.06, 0.1], [sx * 0.28, bodyY - 0.28, 0.14], 0.012, 0.012, M.leather));
        g.add(part(new THREE.TorusGeometry(0.045, 0.011, 5, 12), M.steel, { pos: [sx * 0.28, bodyY - 0.3, 0.14] }));
    }
    // bridle and reins
    g.add(part(new THREE.TorusGeometry(0.085, 0.012, 5, 14), M.leather, { pos: [0, bodyY + 0.72, 1.2], rot: [0.6, 0, 0] }));
    for (const sx of [-1, 1]) {
        g.add(limb([sx * 0.07, bodyY + 0.76, 1.18], [sx * 0.06, bodyY + 0.44, 0.72], 0.009, 0.009, M.leather));
    }
    return g;
}

// ---------------------------------------------------------------- weapons
// A spear's origin is the point where the fist closes on the shaft, not the butt. Every other
// part is measured from the hand: `grip` metres of shaft run behind the fist and the rest, head
// included, runs in front of it. Because the shaft passes through the origin, the hand is on the
// weapon by construction and no offset has to be chased when the arm moves. A line spear for a
// man on foot is 2.0 m: the point stands a head above the ground, not a lance's length over him.
export const SPEAR_SHAFT_R = 0.0155;
export function spear(len = 2.0, grip = 0.62) {
    const g = new THREE.Group();
    const head = 0.20;                       // socket to point
    const front = len - grip - head;         // shaft ahead of the fist
    g.add(part(G.cyl, M.wood, { scl: [SPEAR_SHAFT_R, front + grip, SPEAR_SHAFT_R], pos: [0, (front - grip) / 2, 0] }));
    g.add(part(G.cone, M.steel, { scl: [0.030, head, 0.030], pos: [0, front + head / 2, 0] }));
    g.add(part(new THREE.TorusGeometry(0.024, 0.008, 5, 10), M.gold, { pos: [0, front - 0.02, 0], rot: [Math.PI / 2, 0, 0] }));
    // a steel shoe on the butt, so the back end reads as a finished spear and not a cut stick
    g.add(part(G.cone, M.steel, { scl: [0.021, 0.07, 0.021], pos: [0, -grip + 0.035, 0], rot: [Math.PI, 0, 0] }));
    g.userData.tip = len - grip;             // metres of point ahead of the fist
    g.userData.butt = -grip;                 // metres of shaft behind it
    return g;
}
export function sword(len = 0.95) {
    const g = new THREE.Group();
    g.add(part(G.box, M.blade, { scl: [0.082, len, 0.026], pos: [0, len / 2, 0] }));
    g.add(part(G.box, M.blade, { scl: [0.060, 0.13, 0.020], pos: [0, len - 0.02, 0] }));
    g.add(part(G.box, M.gold, { scl: [0.25, 0.042, 0.05], pos: [0, 0.01, 0] }));
    g.add(part(G.cyl, M.leather, { scl: [0.022, 0.14, 0.022], pos: [0, -0.07, 0] }));
    g.add(part(G.sphere, M.gold, { scl: [0.035, 0.035, 0.035], pos: [0, -0.15, 0] }));
    return g;
}
export function kiteShield(face = M.red, cross = true) {
    const g = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(-0.3, 0.4); shape.lineTo(0.3, 0.4); shape.lineTo(0.3, 0.05);
    shape.quadraticCurveTo(0.3, -0.35, 0, -0.62);
    shape.quadraticCurveTo(-0.3, -0.35, -0.3, 0.05);
    shape.lineTo(-0.3, 0.4);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: true, bevelSize: 0.018, bevelThickness: 0.018, bevelSegments: 3, curveSegments: 8 });
    const skin = new THREE.Mesh(geo, face);
    skin.castShadow = true; skin.receiveShadow = true;
    g.add(skin);
    // white cross on a red field, so the Crusader side reads at play distance
    if (cross) {
        g.add(part(G.box, M.white, { scl: [0.085, 0.72, 0.02], pos: [0, -0.05, 0.06] }));
        g.add(part(G.box, M.white, { scl: [0.44, 0.085, 0.02], pos: [0, 0.1, 0.06] }));
    }
    // rim + boss
    g.add(part(new THREE.TorusGeometry(0.1, 0.02, 6, 14), M.steelWorn, { pos: [0, 0.06, 0.06] }));
    return g;
}
export function roundShield(face = M.ochre) {
    const g = new THREE.Group();
    const r = 0.2;   // buckler: sits on the forearm, smaller than the torso
    g.add(part(new THREE.CylinderGeometry(r, r, 0.03, 22), face, { rot: [Math.PI / 2, 0, 0] }));
    g.add(part(new THREE.TorusGeometry(r, 0.018, 6, 22), M.steelWorn, {}));
    g.add(part(G.sphere, M.steel, { scl: [0.05, 0.04, 0.05], pos: [0, 0, 0.025] }));
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        g.add(part(G.sphere, M.steel, { scl: [0.014, 0.014, 0.012], pos: [Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, 0.02] }));
    }
    return g;
}
export function bow() {
    const g = new THREE.Group();
    const curve = new THREE.EllipseCurve(0, 0, 0.5, 0.5, Math.PI * 0.62, Math.PI * 1.38, false, 0);
    const pts = curve.getPoints(24).map(p => new THREE.Vector3(0, p.x, p.y));
    const tube = new THREE.CatmullRomCurve3(pts);
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(tube, 26, 0.018, 6, false), M.wood);
    mesh.castShadow = true;
    g.add(mesh);
    return g;
}


function contactShadow(radius = 0.6, strength = 0.55) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    g.addColorStop(0, `rgba(0,0,0,${strength})`);
    g.addColorStop(0.55, `rgba(0,0,0,${strength * 0.45})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
    m.userData.perUnit = true;   // its canvas texture belongs to this man and dies with him
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.012;
    return m;
}

// ---------------------------------------------------------------- merging
// A man is about forty separate meshes, and forty draws times sixty men is what a phone chokes
// on. Everything that never moves relative to the body is folded into one mesh per material;
// arms, legs, weapons and the instanced lamellar stay separate because they animate.
const SHARED_GEOS = new Set(Object.values(G));

function mergeGeos(list) {
    let n = 0;
    for (const g of list) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    let o = 0;
    for (const g of list) {
        pos.set(g.attributes.position.array, o * 3);
        nor.set(g.attributes.normal.array, o * 3);
        uv.set(g.attributes.uv.array, o * 2);
        o += g.attributes.position.count;
        g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.computeBoundingSphere();
    out.computeBoundingBox();
    return out;
}

// fold the plain meshes directly under grp into one mesh per material. Groups (arms, legs, head)
// and instanced meshes are left alone.
function mergeByMaterial(grp) {
    if (!grp || grp.userData.merged) return grp;
    grp.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(grp.matrixWorld).invert();
    const m = new THREE.Matrix4();
    const buckets = new Map(), kill = [];
    for (const c of grp.children.slice()) {
        if (!c.isMesh || c.isInstancedMesh) continue;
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
        const mesh = new THREE.Mesh(mergeGeos(geos), mat);
        mesh.castShadow = true; mesh.receiveShadow = true;
        grp.add(mesh);
    }
    grp.userData.merged = true;
    return grp;
}

// a rebuild must give the GPU its memory back: the merged bodies, the head parts, the shields
// and each man's contact shadow are all his own, and none of it is reachable once he is removed
export function disposeUnit(root) {
    root.traverse(o => {
        if (!o.isMesh) return;
        if (o.isInstancedMesh && o.dispose) o.dispose();
        if (o.geometry && !SHARED_GEOS.has(o.geometry)) o.geometry.dispose();
        if (o.userData && o.userData.perUnit && o.material) {
            if (o.material.map) o.material.map.dispose();
            o.material.dispose();
        }
    });
}

// ---------------------------------------------------------------- units
// where the right hand actually is inside the arm group: the weapon pivot belongs here, or the
// shaft floats beside the fist instead of through it
const HAND_R = [0.01, -0.44, 0.29];
// The weapon hangs off the hand: a pivot group sits exactly where the fist closes, and the
// weapon is dropped into it with no offset, because the weapon's own origin is its grip. The
// shaft therefore runs through the fist at every arm pose, and the point travels with the arm.
function rig(g, weapon, hand, style, arm = null) {
    const p = new THREE.Group();
    p.position.set(hand[0], hand[1], hand[2]);
    p.add(weapon);
    if (arm) { arm.add(p); g.userData.arm = arm; } else g.add(p);
    g.userData.wp = p;
    g.userData.wpRestPos = p.position.clone();
    g.userData.style = style;
    g.userData.tip = weapon.userData.tip || 0.75;
    g.userData.butt = weapon.userData.butt || -0.15;
}

export function buildUnit(kind, v = 0, variant = null) {
    const g = new THREE.Group();
    const mounted = kind.includes('horsearcher') || kind.includes('mounted');
    // three looks per side. A rank of thirty identical men reads as one man copied along the
    // line, so the coat, the head cloth or helm, and the shield change down the rank: the same
    // soldier drawn three ways, mixed so neighbours never match
    const vs = variant === null ? v % 6 : ((variant % 6) + 6) % 6;
    const LOOK = kind.startsWith('crusader')
        ? [ { coat: M.mail, surcoat: M.white, helm: 'nasal', wrap: null, sh: 1.0, face: M.red, cross: true, shield: 'kite' },
            { coat: M.mailDark, surcoat: M.red, helm: 'none', wrap: null, sh: 1.12, face: M.red, cross: true, shield: 'kite' },
            { coat: M.linen, surcoat: M.linenDark, helm: 'none', wrap: M.white, sh: 0.85, face: M.ochre, cross: false, shield: 'kite' },
            { coat: M.mail, surcoat: M.linenDark, helm: 'great', wrap: null, sh: 1.0, face: M.red, cross: true, shield: 'kite' },
            { coat: M.mailDark, surcoat: M.white, helm: 'none', wrap: M.linen, sh: 1.0, face: M.ochre, cross: false, shield: 'round' },
            { coat: M.mail, surcoat: M.white, helm: 'nasal', wrap: null, sh: 1.08, face: M.red, cross: true, shield: 'kite', cloak: M.red } ][vs]
        : [ { coat: M.linen, tunic: M.linenDark, wrap: M.green, sh: 1.0, face: M.ochre, shield: 'round' },
            { coat: M.ochre, tunic: M.linen, wrap: M.linen, sh: 1.15, face: M.leather, shield: 'round' },
            { coat: M.green, tunic: M.ochre, wrap: M.linenDark, sh: 0.85, face: M.steelWorn, shield: 'round' },
            { coat: M.linenDark, tunic: M.linen, wrap: M.white, sh: 1.0, face: M.ochre, shield: 'round', cloak: M.green },
            { coat: M.ochre, tunic: M.green, wrap: M.green, sh: 0.9, face: M.leather, shield: 'round', helm: 'nasal' },
            { coat: M.linen, tunic: M.ochre, wrap: M.linenDark, sh: 1.2, face: M.ochre, shield: 'kite', cross: false, cloak: M.leather } ][vs];
    const makeShield = (L) => mergeByMaterial(L.shield === 'round' ? roundShield(L.face) : kiteShield(L.face, L.cross));
    g.add(contactShadow(mounted ? 0.85 : 0.42, mounted ? 0.22 : 0.4));
    if (kind === 'ayyubid-spearman') {
        const b = body({ side: 'ayyubid', coat: LOOK.coat, tunic: LOOK.tunic, wrap: LOOK.wrap, cloak: LOOK.cloak || null, helm: LOOK.helm || null, tone: v % 4, grey: v % 5 === 3, seed: v });
        g.userData.legs = b.userData.legs;
        g.add(b);
        rig(g, spear(2.0), HAND_R, 'thrust', b.userData.arms.R);
        b.userData.arms.R.rotation.x = -0.88;
        g.userData.armRest = -0.88;
        const sh = makeShield(LOOK); sh.position.set(-0.3, 1.06, 0.24); sh.rotation.y = 0.35; sh.scale.setScalar(LOOK.sh); g.add(sh);
    }
    if (kind === 'crusader-foot') {
        const b = body({
            side: 'crusader', coat: LOOK.coat, surcoat: LOOK.surcoat, wrap: LOOK.wrap, cloak: LOOK.cloak || null, tone: (v + 1) % 4, seed: v + 2,
            helm: LOOK.helm, beard: v % 2 === 0
        });
        g.userData.legs = b.userData.legs;
        g.add(b);
        const sh = makeShield(LOOK); sh.position.set(-0.31, 1.18, 0.16); sh.rotation.y = 0.22; sh.scale.setScalar(0.86 * LOOK.sh); g.add(sh);
        rig(g, sword(0.95), HAND_R, 'chop', b.userData.arms.R);
    }
    if (kind === 'ayyubid-swordsman') {
        const b = body({ side: 'ayyubid', coat: LOOK.coat, tunic: LOOK.tunic, wrap: LOOK.wrap, cloak: LOOK.cloak || null, helm: LOOK.helm || null, tone: v % 4, grey: v % 5 === 1, seed: v + 7 });
        g.userData.legs = b.userData.legs;
        g.add(b);
        const sh = makeShield(LOOK); sh.position.set(-0.3, 1.16, 0.22); sh.rotation.y = 0.35; sh.scale.setScalar(LOOK.sh); g.add(sh);
        rig(g, sword(0.98), HAND_R, 'chop', b.userData.arms.R);
    }
    if (kind === 'crusader-spearman') {
        const b = body({
            side: 'crusader', coat: LOOK.coat, surcoat: LOOK.surcoat, wrap: LOOK.wrap, cloak: LOOK.cloak || null, tone: (v + 2) % 4, seed: v + 5,
            helm: LOOK.helm, beard: v % 2 === 1
        });
        g.userData.legs = b.userData.legs;
        g.add(b);
        rig(g, spear(2.0), HAND_R, 'thrust', b.userData.arms.R);
        b.userData.arms.R.rotation.x = -0.88;
        g.userData.armRest = -0.88;
        const sh = makeShield(LOOK); sh.position.set(-0.31, 1.08, 0.18); sh.rotation.y = 0.22; sh.scale.setScalar(0.8 * LOOK.sh); g.add(sh);
    }
    if (kind === 'ayyubid-archer' || kind === 'crusader-archer') {
        const crus = kind === 'crusader-archer';
        const b = crus
            ? body({ side: 'crusader', coat: M.linen, surcoat: LOOK.surcoat, wrap: LOOK.wrap, tone: (v + 3) % 4, seed: v + 9, helm: 'none', beard: v % 2 === 0 })
            : body({ side: 'ayyubid', coat: LOOK.tunic, tunic: LOOK.coat, wrap: LOOK.wrap, tone: (v + 2) % 4, seed: v + 9 });
        g.userData.legs = b.userData.legs;
        g.add(b);
        // bow held out in front, arm raised: the archer reads as an archer before he looses
        const bw = bow(); bw.position.set(0.02, 1.42, 0.42); bw.rotation.set(0, Math.PI / 2, 0.12);
        bw.scale.setScalar(1.05); g.add(bw);
        const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.52, 8), M.leather);
        quiver.position.set(-0.16, 1.32, -0.24); quiver.rotation.set(0.28, 0, 0.32); quiver.castShadow = true;
        g.add(quiver);
        if (b.userData.arms && b.userData.arms.R) b.userData.arms.R.rotation.x = -1.25;
    }
    // a stone thrower: no bow and no shaft, a stone in the raised fist and a pouch at the hip.
    // He works on the same clock and the same arc as the archers, so a volley of stones and a
    // volley of arrows leave together and the eye reads two kinds of missile in the air
    if (kind === 'ayyubid-slinger' || kind === 'crusader-slinger') {
        const crus = kind === 'crusader-slinger';
        const b = crus
            ? body({ side: 'crusader', coat: LOOK.coat, surcoat: LOOK.surcoat, wrap: LOOK.wrap, cloak: LOOK.cloak || null, tone: (v + 1) % 4, seed: v + 13, helm: 'none', beard: v % 2 === 0 })
            : body({ side: 'ayyubid', coat: LOOK.coat, tunic: LOOK.tunic, wrap: LOOK.wrap, cloak: LOOK.cloak || null, helm: LOOK.helm || null, tone: v % 4, seed: v + 13 });
        g.userData.legs = b.userData.legs;
        g.add(b);
        const pouch = part(G.sphere, M.leather, { scl: [0.1, 0.12, 0.08], pos: [-0.24, 0.78, 0.04] });
        g.add(pouch);
        const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08, 0), M.rock);
        rock.castShadow = true;
        rock.position.set(0.24, 1.62, 0.1);
        g.add(rock);
        g.userData.stone = rock;
        if (b.userData.arms && b.userData.arms.R) b.userData.arms.R.rotation.x = -1.85;
    }
    if (kind === 'ayyubid-horsearcher') {
        const h = horse({ cloth: M.linenDark }); g.userData.hlegs = h.userData.hlegs; g.add(h);
        const b = body({ side: 'ayyubid', coat: M.linen, tunic: M.linenDark, seated: true, tone: v % 4, seed: v + 4 });
        b.position.set(0, 0.62, 0.02); g.add(b);
        const bw = bow(); bw.position.set(0.2, 1.86, 0.52); bw.rotation.set(0.1, 1.35, 0); g.add(bw);
        // quiver at the hip
        g.add(part(G.cyl, M.leather, { scl: [0.07, 0.42, 0.07], pos: [-0.34, 1.55, -0.22], rot: [0.5, 0, 0.4] }));
    }
    if (kind === 'crusader-mounted') {
        const h = horse({ coat: M.horseDark, mane: M.horseDark, cloth: M.red }); g.userData.hlegs = h.userData.hlegs; g.add(h);
        const b = body({ side: 'crusader', coat: M.mail, seated: true, tone: (v + 2) % 4, helm: 'nasal', seed: v + 1 });
        b.position.set(0, 0.62, 0.02); g.add(b);
        // the lance is gripped in the rider's forward hand, which sits at the reins in his lap
        rig(g, spear(2.45, 0.85), [0.2, 1.67, 0.39], 'thrust');
        const sh = kiteShield(); sh.position.set(-0.37, 1.5, 0.3); sh.rotation.y = 0.28; sh.scale.setScalar(0.86); g.add(sh);
    }
    // the man's own body group, kept where the app can find it: a blow turns his shoulders and
    // hips and brings his weight onto the front foot, and that has to happen inside the unit so
    // the root he stands on still decides distance, reach and where his feet are on the ground
    for (const c of g.children) if (c.userData && c.userData.arms) { g.userData.body = c; break; }
    return g;
}

// the citadel's footprint: the ground is levelled here so the walls sit on the height they are
// placed at, instead of the terrain rolling under the base and leaving the castle floating
export const CITADEL = { x: 0, z: -36, pad: 15 };
function rawHeight(x, z) {
    return (Math.sin(x * 0.12) * Math.cos(z * 0.1) * 0.35 + Math.sin(x * 0.03 + z * 0.04) * 0.9) * Math.min(1, Math.hypot(x, z) / 12);
}
export function groundHeight(x, z) {
    const h = rawHeight(x, z);
    const d = Math.hypot(x - CITADEL.x, z - CITADEL.z);
    if (d >= CITADEL.pad) return h;
    const flat = rawHeight(CITADEL.x, CITADEL.z);
    const k = Math.min(1, Math.max(0, (d - CITADEL.pad * 0.6) / (CITADEL.pad * 0.4)));
    return flat * (1 - k) + h * k;
}

export function buildGround() {
    const g = new THREE.Group();
    const sand = tex(512, 512, (ctx, w, h) => {
        ctx.fillStyle = '#7e7449'; ctx.fillRect(0, 0, w, h);
        // dry grass and bare soil in patches
        for (let i = 0; i < 260; i++) {
            const r = 8 + Math.random() * 46;
            const g1 = ctx.createRadialGradient(Math.random() * w, Math.random() * h, 0, Math.random() * w, Math.random() * h, r);
            const soil = Math.random() < 0.45;
            g1.addColorStop(0, soil ? 'rgba(158,133,92,0.55)' : 'rgba(150,150,96,0.5)');
            g1.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g1; ctx.fillRect(0, 0, w, h);
        }
        for (let i = 0; i < 2600; i++) {
            const x = Math.random() * w, y = Math.random() * h, l = 2 + Math.random() * 6;
            ctx.strokeStyle = `rgba(${140 + Math.random() * 60},${140 + Math.random() * 50},${70 + Math.random() * 40},0.5)`;
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (Math.random() - 0.5) * 3, y - l); ctx.stroke();
        }
        grain(ctx, w, h, 22);
    });
    sand.repeat.set(10, 10);
    const hf = groundHeight;
    const hfLocal = (x, z) => (Math.sin(x * 0.12) * Math.cos(z * 0.1) * 0.35 + Math.sin(x * 0.03 + z * 0.04) * 0.9) * Math.min(1, Math.hypot(x, z) / 12);
    const geo = new THREE.PlaneGeometry(160, 160, 96, 96);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i);
        pos.setZ(i, hfLocal(x, y));
    }
    geo.computeVertexNormals();
    const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: sand, roughness: 0.98 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    g.add(ground);

    // grass tufts: two crossed cards, alpha cut, scattered out to 55 m
    const tuftTex = tex(64, 64, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        for (let i = 0; i < 26; i++) {
            const x = 6 + Math.random() * 52;
            const top = 4 + Math.random() * 30;
            const lean = (Math.random() - 0.5) * 16;
            ctx.strokeStyle = `rgba(${150 + Math.random() * 50},${145 + Math.random() * 40},${80 + Math.random() * 40},${0.7 + Math.random() * 0.3})`;
            ctx.lineWidth = 1 + Math.random() * 1.6;
            ctx.beginPath(); ctx.moveTo(x, h);
            ctx.quadraticCurveTo(x + lean * 0.4, (h + top) / 2, x + lean, top);
            ctx.stroke();
        }
    });
    tuftTex.wrapS = tuftTex.wrapT = THREE.ClampToEdgeWrapping;
    const card = new THREE.PlaneGeometry(0.34, 0.3);
    card.translate(0, 0.15, 0);
    const tuftMat = new THREE.MeshStandardMaterial({ map: tuftTex, color: '#9a9464', transparent: true, alphaTest: 0.35, roughness: 0.95, side: THREE.DoubleSide });
    const count = 2600;
    const inst = new THREE.InstancedMesh(card, tuftMat, count * 2);
    const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
    let k = 0;
    for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2, rad = 1.6 + Math.pow(Math.random(), 0.6) * 54;
        const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
        const sc = 0.7 + Math.random() * 0.9;
        for (let j = 0; j < 2; j++) {
            q4.setFromAxisAngle(new THREE.Vector3(0, 1, 0), j * Math.PI * 0.5 + Math.random() * 0.4);
            v3.set(x, hf(x, z) - 0.02, z); s3.set(sc, sc * (0.8 + Math.random() * 0.5), sc);
            m4.compose(v3, q4, s3);
            inst.setMatrixAt(k++, m4);
        }
    }
    inst.instanceMatrix.needsUpdate = true;
    g.add(inst);
    return g;
}

export function skyDome() {
    const t = tex(64, 256, (ctx, w, h) => {
        const grd = ctx.createLinearGradient(0, 0, 0, h);
        // deep at the zenith, warm haze at the horizon, so the sky has depth and the ground
        // meets it in a band of light instead of a hard line
        grd.addColorStop(0, '#7d9cb4');
        grd.addColorStop(0.3, '#a8bfca');
        grd.addColorStop(0.55, '#cfd4c9');
        grd.addColorStop(0.72, '#e6d9bd');
        grd.addColorStop(0.86, '#dfd0b4');
        grd.addColorStop(1, '#cdc3ab');
        ctx.fillStyle = grd; ctx.fillRect(0, 0, w, h);
    });
    const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(180, 32, 20),
        new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false })
    );
    return mesh;
}

// one sun, a soft sky and a weak bounce. The old rig had four lights at high intensity, which
// is why nothing cast a shadow you could see: everything was filled in from every side.
export function sun(scene) {
    const hemi = new THREE.HemisphereLight('#cfe0ea', '#8a7a58', 0.62);
    scene.add(hemi);
    // a weak cool bounce from the sky side, so a shadow side is dark rather than black
    const fill = new THREE.DirectionalLight('#b9c9d8', 0.16);
    fill.position.set(9, 7, -6);
    scene.add(fill);
    const dir = new THREE.DirectionalLight('#ffeacb', 2.35);
    dir.position.set(-11, 15, -7);
    dir.castShadow = true;
    dir.shadow.mapSize.set(2048, 2048);
    const c = dir.shadow.camera;
    c.left = -26; c.right = 26; c.top = 26; c.bottom = -26; c.near = 0.5; c.far = 90;
    dir.shadow.bias = -0.0007;
    dir.shadow.normalBias = 0.03;
    dir.shadow.radius = 3;
    scene.add(dir);
    scene.add(dir.target);
    return dir;
}
