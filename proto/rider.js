// Own-art riding kit, fitted to the pose that is actually playing.
// Every piece is placed from the posed bone positions, so the mail follows the
// seat instead of being a standing loft dropped onto a bent leg.
import * as THREE from './three.module.js';
import { M } from './units.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function bonesOf(man) {
    const out = {};
    man.traverse(o => { if (o.isBone) out[o.name.replace(/_/g, ' ').trim()] = o; });
    return out;
}
const wp = b => b.getWorldPosition(new THREE.Vector3());

// mail tiles: one 0.2 m tile carries 25 rings, so rings land at about 8 mm
const TILE = 0.2;

// tapered tube between two world points
function tube(a, b, r1, r2, mat, seg = 16) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const geo = new THREE.CylinderGeometry(r2, r1, len, seg, 1, false);
    const uv = geo.attributes.uv;
    const around = Math.PI * 2 * ((r1 + r2) * 0.5) / TILE, along = len / TILE;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * around, uv.getY(i) * along);
    uv.needsUpdate = true;
    if (!geo.attributes.color) {
        const c = new Float32Array(geo.attributes.position.count * 3).fill(1);
        geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    }
    const m = new THREE.Mesh(geo, mat);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
    m.castShadow = true; m.receiveShadow = true;
    return m;
}

// surface of revolution about a vertical axis, angle 0 at +Z (the way he faces)
function revolve(rings, { a0 = 0, a1 = Math.PI * 2, seg = 34, mat, cx = 0, cz = 0, shade = null }) {
    const pos = [], idx = [], uv = [], col = [];
    const n = rings.length;
    for (let i = 0; i < n; i++) {
        const r = rings[i];
        const s = shade ? shade[i] : 1;
        for (let u = 0; u <= seg; u++) {
            const a = a0 + (u / seg) * (a1 - a0);
            pos.push(cx + Math.sin(a) * r.rx, r.y, cz + Math.cos(a) * r.rz);
            uv.push(a * r.rx / TILE, r.y / TILE);
            col.push(s, s, s);
        }
    }
    for (let i = 0; i < n - 1; i++) {
        for (let u = 0; u < seg; u++) {
            const p = i * (seg + 1) + u, q = p + seg + 1;
            idx.push(p, q, p + 1, p + 1, q, q + 1);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat.clone());
    m.material.vertexColors = true;
    m.material.side = THREE.DoubleSide;
    m.castShadow = true; m.receiveShadow = true;
    return m;
}

// his own values, so the silhouette separates: bright helm, mid body, dark legs
const nmail = M.mail.normalMap.clone();
nmail.repeat.set(1, 1); nmail.needsUpdate = true;
const nmailLeg = nmail.clone(); nmailLeg.needsUpdate = true;
// mottled roughness: hammered, unevenly worn steel rather than a flat sheen
const mottle = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#9a9a9a'; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 420; i++) {
        const r = 3 + Math.random() * 16;
        const g = x.createRadialGradient(Math.random() * 128, Math.random() * 128, 0, Math.random() * 128, Math.random() * 128, r);
        g.addColorStop(0, `rgba(${Math.random() > 0.5 ? 255 : 0},${Math.random() > 0.5 ? 255 : 0},${Math.random() > 0.5 ? 255 : 0},0.14)`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(0.7, 0.7);
    return t;
})();
const MAIL_BODY = new THREE.MeshStandardMaterial({ color: '#9aa1a9', metalness: 0.78, roughness: 0.5, normalMap: nmail, roughnessMap: mottle, normalScale: new THREE.Vector2(1.15, 1.15), vertexColors: true, envMapIntensity: 1.15 });
const MAIL_LEG = new THREE.MeshStandardMaterial({ color: '#5d6570', metalness: 0.74, roughness: 0.56, normalMap: nmailLeg, roughnessMap: mottle, normalScale: new THREE.Vector2(1.15, 1.15), vertexColors: true, envMapIntensity: 1.1 });
const STEEL_HELM = new THREE.MeshStandardMaterial({ color: '#c3c8cf', metalness: 0.88, roughness: 0.28 });
const CLOTH_RED = new THREE.MeshStandardMaterial({ color: '#8a2f27', roughness: 0.9, normalMap: M.linen.normalMap, normalScale: new THREE.Vector2(0.8, 0.8) });

export function dressRider(man) {
    const g = new THREE.Group();
    const b = bonesOf(man);
    const P = n => (b[n] ? wp(b[n]) : null);
    const pel = P('Bip01 Pelvis') || wp(man);
    const sp1 = P('Bip01 Spine1') || pel.clone().add(V(0, 0.35, 0));
    const nck = P('Bip01 Neck') || pel.clone().add(V(0, 0.62, 0));
    const head = P('Bip01 Head') || pel.clone().add(V(0, 0.72, 0.01));
    // a slightly smaller head under the helm: the figure reads closer to a soldier's proportions
    if (b['Bip01 Head']) {
        b['Bip01 Head'].scale.setScalar(0.88);
        b['Bip01 Head'].updateMatrixWorld(true);
        head.copy(wp(b['Bip01 Head']));
    }

    // ---- torso mail: hip to shoulder, waisted, leaning with the spine
    const y0 = pel.y + 0.04, y1 = nck.y + 0.01;
    const lerp = (a, c, t) => a + (c - a) * t;
    const rings = [
        { t: 0.00, rx: 0.180, rz: 0.150 },
        { t: 0.16, rx: 0.168, rz: 0.140 },
        { t: 0.34, rx: 0.162, rz: 0.136 },
        { t: 0.60, rx: 0.196, rz: 0.158 },
        { t: 0.82, rx: 0.202, rz: 0.158 },
        { t: 1.00, rx: 0.186, rz: 0.148 }
    ].map(r => ({ y: lerp(y0, y1, r.t), rx: r.rx, rz: r.rz }));
    g.add(revolve(rings, { mat: MAIL_BODY, cz: lerp(pel.z, nck.z, 0.4), shade: [0.74, 0.9, 1.0, 0.98, 0.9, 0.78] }));

    // linen collar just above the mail, so no skin gap at the neck
    g.add(revolve([
        { y: y1 - 0.01, rx: 0.150, rz: 0.125 },
        { y: y1 + 0.05, rx: 0.115, rz: 0.100 }
    ], { mat: new THREE.MeshStandardMaterial({ color: '#8f8467', roughness: 0.95, normalMap: M.linen.normalMap }), cz: lerp(pel.z, nck.z, 0.7) }));

    // ---- skirt from the waist over both thighs, darker and cooler than the body
    g.add(revolve([
        { y: pel.y + 0.06, rx: 0.185, rz: 0.155 },
        { y: pel.y - 0.02, rx: 0.215, rz: 0.180 },
        { y: pel.y - 0.12, rx: 0.255, rz: 0.205 },
        { y: pel.y - 0.22, rx: 0.285, rz: 0.225 }
    ], { mat: MAIL_LEG, cz: pel.z - 0.01, shade: [0.66, 0.84, 0.95, 0.88] }));

    // leather belt and hanging strap at the waist
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.176, 0.021, 8, 32), M.leather);
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1, 0.86, 1);
    belt.position.set(0, pel.y + 0.05, pel.z);
    belt.castShadow = true;
    g.add(belt);
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.02), M.steelWorn);
    buckle.position.set(0, pel.y + 0.05, pel.z + 0.175);
    g.add(buckle);

    // ---- legs in mail, then boots: chausses down to the ankle
    for (const s of ['L', 'R']) {
        const hip = P(`Bip01 ${s} Thigh`), knee = P(`Bip01 ${s} Calf`), ank = P(`Bip01 ${s} Foot`);
        if (!hip || !knee || !ank) continue;
        g.add(tube(hip, knee, 0.135, 0.098, MAIL_LEG));
        g.add(tube(knee, ank, 0.095, 0.068, MAIL_LEG));
        const dir = new THREE.Vector3().subVectors(ank, knee).normalize();
        const boot = new THREE.Group();
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.085, 0.215), M.leather);
        foot.position.set(0, 0, 0.055);
        foot.castShadow = true; foot.receiveShadow = true;
        boot.add(foot);
        boot.position.copy(ank);
        boot.quaternion.setFromUnitVectors(V(0, 0, 1), dir);
        g.add(boot);
    }

    // ---- arms: mail sleeve, linen cuff, leather glove
    for (const s of ['L', 'R']) {
        const sh = P(`Bip01 ${s} UpperArm`), el = P(`Bip01 ${s} Forearm`), hd = P(`Bip01 ${s} Hand`);
        if (!sh || !el) continue;
        const capGeo = new THREE.SphereGeometry(0.086, 18, 12);
        capGeo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(capGeo.attributes.position.count * 3).fill(0.92), 3));
        const cap = new THREE.Mesh(capGeo, MAIL_BODY);
        cap.scale.set(1, 0.82, 1);
        cap.position.copy(sh);
        cap.castShadow = true;
        g.add(cap);
        // hanging mail sleeve that reaches past the elbow
        g.add(tube(sh, el.clone().lerp(sh, -0.10), 0.098, 0.086, MAIL_BODY));
        if (hd) {
            const cuff = el.clone().lerp(hd, 0.62);
            // leather vambrace over the forearm breaks the arm into three pieces
            g.add(tube(el, cuff, 0.066, 0.056, M.leather));
            g.add(tube(cuff, hd, 0.052, 0.044, M.linenDark));
            const glove = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), M.leather);
            glove.position.copy(hd);
            glove.castShadow = true;
            g.add(glove);
        }
    }

    // ---- helmet: dome, point at the crown, brow band, nasal, neck guard
    const skull = head.clone().add(V(0, 0.107, 0.012));
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.132, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.62), STEEL_HELM);
    dome.scale.set(1, 0.82, 1.02);
    dome.position.copy(skull).add(V(0, -0.012, 0));
    dome.castShadow = true; dome.receiveShadow = true;
    g.add(dome);
    const point = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.068, 0.046, 20), STEEL_HELM);
    point.position.copy(skull).add(V(0, 0.086, 0));
    point.castShadow = true;
    g.add(point);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.134, 0.011, 6, 30), M.steelWorn);
    band.rotation.x = Math.PI / 2;
    band.scale.set(1, 1.06, 1);
    band.position.copy(skull).add(V(0, -0.004, 0));
    g.add(band);
    const nasal = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.082, 0.016), STEEL_HELM);
    nasal.position.copy(skull).add(V(0, -0.070, 0.126));
    nasal.castShadow = true;
    g.add(nasal);
    // neck guard, flaring off the back of the rim
    g.add(revolve([
        { y: skull.y - 0.005, rx: 0.118, rz: 0.124 },
        { y: skull.y - 0.070, rx: 0.150, rz: 0.158 },
        { y: skull.y - 0.135, rx: 0.185, rz: 0.192 }
    ], { a0: Math.PI * 0.56, a1: Math.PI * 1.44, mat: M.steelWorn, cx: skull.x, cz: skull.z, shade: [1.0, 0.82, 0.62] }));
    // mail neck standing proud of the shoulders, so head and body separate
    g.add(tube(nck.clone().add(V(0, -0.02, 0.01)), head.clone().add(V(0, 0.09, 0.012)), 0.072, 0.060, MAIL_BODY));
    // aventail, kept short so the neck shows below it
    g.add(revolve([
        { y: skull.y - 0.03, rx: 0.124, rz: 0.130 },
        { y: skull.y - 0.085, rx: 0.145, rz: 0.150 }
    ], { mat: MAIL_BODY, cx: skull.x, cz: skull.z, shade: [0.62, 0.8] }));

    // ---- shield slung on the back, straps across it
    const shield = new THREE.Group();
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.024, 34), CLOTH_RED);
    face.rotation.x = Math.PI / 2;
    face.castShadow = true; face.receiveShadow = true;
    shield.add(face);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.015, 8, 36), M.leather);
    shield.add(rim);
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.052, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), STEEL_HELM);
    boss.rotation.x = -Math.PI / 2;
    boss.position.z = -0.014;
    shield.add(boss);
    for (const sx of [-1, 1]) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.50, 0.014), M.leather);
        strap.position.set(sx * 0.095, 0, -0.019);
        shield.add(strap);
    }
    shield.position.set(sp1.x - 0.01, sp1.y + 0.03, sp1.z - 0.155);
    shield.rotation.set(0.14, 0.10, 0);
    g.add(shield);

    return g;
}
