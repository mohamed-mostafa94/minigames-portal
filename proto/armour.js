// Our own armour shells, built in code, sized to a 1.82 m figure standing at y=0.
import * as THREE from './three.module.js';
import { M } from './units.js';

function loft(rings, mat, seg = 26) {
    const g = new THREE.Group();
    const pts = rings;
    const verts = [], idx = [], uvs = [];
    for (let i = 0; i < pts.length; i++) {
        const r = pts[i];
        for (let s = 0; s <= seg; s++) {
            const a = (s / seg) * Math.PI * 2;
            verts.push(Math.sin(a) * r.rx, r.y, Math.cos(a) * r.rz);
            uvs.push((s / seg) * 14, r.y * 13);
        }
    }
    const row = seg + 1;
    for (let i = 0; i < pts.length - 1; i++) {
        for (let s = 0; s < seg; s++) {
            const a = i * row + s, b = a + 1, c = a + row, d = c + 1;
            idx.push(a, c, b, b, c, d);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setIndex(idx);
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    const m = mat.clone();
    if (m.normalMap) { m.normalScale = new THREE.Vector2(1.5, 1.5); m.metalness = 0.62; m.roughness = 0.58; m.color = new THREE.Color('#8d939b'); }
    const mesh = new THREE.Mesh(geo, m);
    mesh.castShadow = true; mesh.receiveShadow = true;
    g.add(mesh);
    return g;
}

export function hauberk() {
    const g = new THREE.Group();
    // mail coat: shoulders down to just above the knee, split at the sides so it can ride
    g.add(loft([
        { y: 1.50, rx: 0.235, rz: 0.145 },
        { y: 1.42, rx: 0.255, rz: 0.16 },
        { y: 1.30, rx: 0.245, rz: 0.165 },
        { y: 1.15, rx: 0.215, rz: 0.155 },
        { y: 1.00, rx: 0.205, rz: 0.150 },
        { y: 0.86, rx: 0.225, rz: 0.170 },
        { y: 0.70, rx: 0.255, rz: 0.195 },
        { y: 0.56, rx: 0.275, rz: 0.215 },
        { y: 0.50, rx: 0.280, rz: 0.220 }
    ], M.mail));
    for (const sx of [-1, 1]) {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.115, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), M.mail);
        cap.scale.set(1, 0.75, 1.1); cap.position.set(sx * 0.20, 1.47, 0.0); cap.castShadow = true;
        g.add(cap);
    }
    // coif: mail hood over the head and neck
    const hood = new THREE.Mesh(new THREE.SphereGeometry(0.135, 26, 18, Math.PI * 0.62, Math.PI * 1.76, 0, Math.PI * 0.60), M.mail);
    hood.scale.set(1, 1.06, 1.02); hood.position.set(0, 1.70, -0.005); hood.castShadow = true;
    g.add(hood);
    const av = loft([
        { y: 1.66, rx: 0.135, rz: 0.140 },
        { y: 1.58, rx: 0.150, rz: 0.150 },
        { y: 1.50, rx: 0.185, rz: 0.175 },
        { y: 1.44, rx: 0.215, rz: 0.195 }
    ], M.mail);
    g.add(av);
    // helmet: steel dome with a nasal and a brow band
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.132, 26, 16, 0, Math.PI * 2, 0, Math.PI * 0.52), M.steelWorn);
    helm.scale.set(1, 1.05, 1); helm.position.set(0, 1.735, -0.004); helm.castShadow = true;
    g.add(helm);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.134, 0.011, 6, 26), M.steel);
    band.rotation.x = Math.PI / 2; band.position.set(0, 1.735, -0.004);
    g.add(band);
    const nasal = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.075, 0.014), M.steel);
    nasal.position.set(0, 1.70, 0.128);
    g.add(nasal);
    // belt
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.022, 8, 30), M.leather);
    belt.rotation.x = Math.PI / 2; belt.scale.set(1, 0.72, 1); belt.position.y = 1.00;
    g.add(belt);
    return g;
}

export function roundShield() {
    const g = new THREE.Group();
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.020, 30), new THREE.MeshStandardMaterial({ color: '#3d5540', roughness: 0.85 }));
    face.rotation.x = Math.PI / 2;
    g.add(face);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.235, 0.012, 6, 32), M.leather);
    g.add(rim);
    const boss = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), M.steel);
    boss.rotation.x = -Math.PI / 2; boss.position.z = 0.014;
    g.add(boss);
    return g;
}
