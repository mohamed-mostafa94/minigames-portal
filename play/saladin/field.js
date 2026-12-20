// The battlefield the fight sits in: the ground and what grows out of it, the light of a late
// afternoon in July, the dust the men raise, and the way the camera carries the blow.
//
// Everything here is parametric geometry and canvas textures, like the rest of the build: no
// external assets, one draw call per kind of thing. It reads the battle's state through a handful
// of calls (a footfall, a blow landing, a body going down) and never changes it: no damage, no
// timing, no position of a man is touched here.
//
// Integration (see the note in the handoff):
//   import { buildGround, skyDome, sun, SUN_OFFSET, groundHeight, createField } from './field.js?v=b140-box-recovery3';
//   field.dust.foot(x, z, mounted) / field.dust.contact(x, y, z, power) / field.dust.fall(x, z) /
//   field.dust.arrow(x, z) / field.kick(v) and field.update(dt, camera, cam) once a frame.
import * as THREE from './three.module.js?v=b140-box-recovery3';

// ---------------------------------------------------------------- small helpers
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
        const n = (visualRandom() - 0.5) * amt;
        img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
    }
    ctx.putImageData(img, 0, 0);
}
// a greyscale height canvas turned into a tangent-space normal map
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
let seed = 3976491;
function visualRandom() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
function rand(a, b) { return a + visualRandom() * (b - a); }
// cheap value noise: enough to break the grid up without a library
function hash2(x, z) {
    const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
    return s - Math.floor(s);
}
function vnoise(x, z) {
    const xi = Math.floor(x), zi = Math.floor(z);
    const xf = x - xi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
    const a = hash2(xi, zi), b = hash2(xi + 1, zi), c = hash2(xi, zi + 1), d = hash2(xi + 1, zi + 1);
    return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
}

// ---------------------------------------------------------------- the ground under the fight
// The heights the men stand on are exactly the ones the build already had inside the field of
// the battle: the same two sines, the same levelled pad under the citadel. Detail is added only
// outside the corridor the lines fight in, so no foot is lifted or dropped by this file.
export const CITADEL = { x: 0, z: -36, pad: 15 };
function rawHeight(x, z) {
    return (Math.sin(x * 0.12) * Math.cos(z * 0.1) * 0.35 + Math.sin(x * 0.03 + z * 0.04) * 0.9) * Math.min(1, Math.hypot(x, z) / 12);
}
function baseHeight(x, z) {
    const h = rawHeight(x, z);
    const d = Math.hypot(x - CITADEL.x, z - CITADEL.z);
    if (d >= CITADEL.pad) return h;
    const flat = rawHeight(CITADEL.x, CITADEL.z);
    const k = Math.min(1, Math.max(0, (d - CITADEL.pad * 0.6) / (CITADEL.pad * 0.4)));
    return flat * (1 - k) + h * k;
}
// how much the land away from the fight is allowed to move: zero where the men are, full out in
// the open. The lines stand inside ~22 m of the middle; the corridor mask keeps every foot there
// on the surface the build already used.
function outer(x, z) {
    const r = Math.hypot(x, z);
    const k = Math.min(1, Math.max(0, (r - 21) / 16));
    const cit = Math.hypot(x - CITADEL.x, z - CITADEL.z);
    const ck = Math.min(1, Math.max(0, (cit - CITADEL.pad) / 10));
    return k * k * (3 - 2 * k) * ck;
}
export function groundHeight(x, z) {
    const h = baseHeight(x, z);
    const o = outer(x, z);
    if (o <= 0) return h;
    // long swells, a dry watercourse off to the east, and the rough rise toward the ridge
    const swell = Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.037 - 0.4) * 1.5
                + Math.sin(x * 0.11 + z * 0.07) * 0.35;
    const wadi = -1.6 * Math.exp(-Math.pow((x - 34 + z * 0.22) / 9, 2));
    const rise = Math.max(0, Math.hypot(x * 0.8, z) - 62) * 0.055;
    return h + o * (swell + wadi) + o * rise;
}

const GROUND_SIZE = 240;

function soilTexture() {
    const t = tex(512, 512, (ctx, w, h) => {
        ctx.fillStyle = '#8a7f57'; ctx.fillRect(0, 0, w, h);
        // patches of dry grass, patches of bare soil, and the pale crust of a sun-baked plateau
        for (let i = 0; i < 240; i++) {
            const x = visualRandom() * w, y = visualRandom() * h;
            const r = 24 + visualRandom() * 150;
            const g = ctx.createRadialGradient(x, y, 0, x, y, r);
            const kind = visualRandom();
            if (kind < 0.34) { g.addColorStop(0, 'rgba(126,124,80,0.42)'); g.addColorStop(1, 'rgba(126,124,80,0)'); }
            else if (kind < 0.62) { g.addColorStop(0, 'rgba(166,146,104,0.40)'); g.addColorStop(1, 'rgba(166,146,104,0)'); }
            else if (kind < 0.82) { g.addColorStop(0, 'rgba(108,101,66,0.30)'); g.addColorStop(1, 'rgba(108,101,66,0)'); }
            else { g.addColorStop(0, 'rgba(186,172,140,0.26)'); g.addColorStop(1, 'rgba(186,172,140,0)'); }
            ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
        // clods and grit
        for (let i = 0; i < 7000; i++) {
            const x = visualRandom() * w, y = visualRandom() * h;
            const v = 90 + visualRandom() * 90;
            ctx.fillStyle = `rgba(${v + 24},${v + 6},${v - 32},${0.10 + visualRandom() * 0.22})`;
            ctx.fillRect(x, y, 1 + visualRandom() * 2.2, 1 + visualRandom() * 2.2);
        }
        // sun cracks in the bare earth
        for (let i = 0; i < 220; i++) {
            let x = visualRandom() * w, y = visualRandom() * h;
            ctx.strokeStyle = `rgba(74,66,44,${0.06 + visualRandom() * 0.12})`;
            ctx.lineWidth = 0.6 + visualRandom() * 1.1;
            ctx.beginPath(); ctx.moveTo(x, y);
            for (let s = 0; s < 5; s++) { x += (visualRandom() - 0.5) * 26; y += (visualRandom() - 0.5) * 26; ctx.lineTo(x, y); }
            ctx.stroke();
        }
        // dry stalks lying in the grass
        for (let i = 0; i < 2600; i++) {
            const x = visualRandom() * w, y = visualRandom() * h, l = 2 + visualRandom() * 7;
            ctx.strokeStyle = `rgba(${150 + visualRandom() * 60},${144 + visualRandom() * 46},${74 + visualRandom() * 40},0.42)`;
            ctx.lineWidth = 0.8;
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (visualRandom() - 0.5) * 4, y - l); ctx.stroke();
        }
        grain(ctx, w, h, 16);
    });
    t.repeat.set(7, 7);
    t.anisotropy = 4;
    return t;
}

function groundNormalMap() {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, 256, 256);
    // clods: soft bumps of earth, the scale of a boot sole
    for (let i = 0; i < 420; i++) {
        const x = visualRandom() * 256, y = visualRandom() * 256, r = 1.5 + visualRandom() * 5;
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(255,255,255,0.30)');
        g.addColorStop(0.7, 'rgba(150,150,150,0.16)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // pebbles
    for (let i = 0; i < 260; i++) {
        const x = visualRandom() * 256, y = visualRandom() * 256, r = 0.8 + visualRandom() * 1.6;
        const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
        g.addColorStop(0, 'rgba(255,255,255,0.55)');
        g.addColorStop(1, 'rgba(30,30,30,0.25)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    }
    grain(ctx, 256, 256, 10);
    const n = normalFrom(c, 1.9);
    n.repeat.set(26, 26);
    n.anisotropy = 4;
    return n;
}

// the churned strip the men fight over: scuffed earth, boot prints, drag marks. It is laid on the
// ground as its own mesh so it can follow the terrain instead of floating over it.
function troddenTexture() {
    const t = tex(512, 512, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        // a soft brown core, so the middle of the field reads as bare earth underfoot
        const g = ctx.createRadialGradient(w / 2, h / 2, w * 0.05, w / 2, h / 2, w * 0.5);
        g.addColorStop(0, 'rgba(126,106,74,0.55)');
        g.addColorStop(0.55, 'rgba(126,106,74,0.34)');
        g.addColorStop(1, 'rgba(126,106,74,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        // boot prints, heel and sole, in loose ranks
        for (let i = 0; i < 380; i++) {
            const x = visualRandom() * w, y = visualRandom() * h;
            const a = visualRandom() * Math.PI * 2;
            ctx.save(); ctx.translate(x, y); ctx.rotate(a);
            ctx.fillStyle = `rgba(88,72,48,${0.08 + visualRandom() * 0.16})`;
            ctx.beginPath(); ctx.ellipse(0, 0, 1.6 + visualRandom(), 3.2 + visualRandom() * 1.4, 0, 0, 7); ctx.fill();
            ctx.restore();
        }
        // drags and scuffs
        for (let i = 0; i < 260; i++) {
            const x = visualRandom() * w, y = visualRandom() * h;
            const a = visualRandom() * Math.PI * 2, l = 6 + visualRandom() * 26;
            ctx.strokeStyle = `rgba(96,80,54,${0.06 + visualRandom() * 0.12})`;
            ctx.lineWidth = 1 + visualRandom() * 2.6;
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
        }
        // hoof-churned clods, brightest where the ground is broken
        for (let i = 0; i < 900; i++) {
            const x = visualRandom() * w, y = visualRandom() * h;
            ctx.fillStyle = `rgba(${150 + visualRandom() * 50},${132 + visualRandom() * 40},${96 + visualRandom() * 34},${0.05 + visualRandom() * 0.14})`;
            ctx.fillRect(x, y, 1 + visualRandom() * 3, 1 + visualRandom() * 3);
        }
    });
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
}

export function buildGround() {
    const g = new THREE.Group();
    g.name = 'field-ground';

    const seg = 140;
    const geo = new THREE.PlaneGeometry(GROUND_SIZE, GROUND_SIZE, seg, seg);
    const pos = geo.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const c1 = new THREE.Color('#a99a6e'), c2 = new THREE.Color('#7f7f52'), c3 = new THREE.Color('#b6a883');
    const tmpC = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i);
        pos.setZ(i, groundHeight(x, -y));
        // colour the ground itself: dry grass in the hollows, pale crust on the rises, so the
        // field is not one flat tone whatever the texture does
        const n = vnoise(x * 0.07 + 11, y * 0.07 - 3) * 0.65 + vnoise(x * 0.23, y * 0.23) * 0.35;
        tmpC.copy(c1).lerp(n > 0.5 ? c3 : c2, Math.abs(n - 0.5) * 1.7);
        const r = Math.hypot(x, y);
        // the middle of the field is worn and paler, the way a field is after an army camps on it
        const wear = Math.max(0, 1 - r / 34) * 0.5;
        tmpC.lerp(new THREE.Color('#b9a982'), wear);
        col[i * 3] = tmpC.r; col[i * 3 + 1] = tmpC.g; col[i * 3 + 2] = tmpC.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const ground = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
        map: soilTexture(), normalMap: groundNormalMap(), normalScale: new THREE.Vector2(0.85, 0.85),
        vertexColors: true, roughness: 0.97, metalness: 0.0, color: '#ffffff'
    }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    g.add(ground);

    // the churned ground under the fight, following the terrain
    const trod = new THREE.PlaneGeometry(66, 62, 44, 42);
    const tp = trod.attributes.position;
    for (let i = 0; i < tp.count; i++) {
        const x = tp.getX(i), y = tp.getY(i);
        tp.setZ(i, groundHeight(x, -y) + 0.02);
    }
    trod.computeVertexNormals();
    const trodMat = new THREE.MeshStandardMaterial({
        map: troddenTexture(), transparent: true, depthWrite: false, roughness: 0.98,
        polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2
    });
    const trodMesh = new THREE.Mesh(trod, trodMat);
    trodMesh.rotation.x = -Math.PI / 2;
    trodMesh.position.y = 0.0;
    trodMesh.receiveShadow = true;
    trodMesh.renderOrder = 1;
    g.add(trodMesh);

    // stones: the plateau is basalt, and a bare field with no stone in it is a green screen
    const rockGeos = [];
    for (let v = 0; v < 3; v++) {
        const rg = new THREE.IcosahedronGeometry(1, 1);
        const rp = rg.attributes.position;
        for (let i = 0; i < rp.count; i++) {
            const k = 0.72 + hash2(rp.getX(i) * 9.1 + v * 3.3, rp.getZ(i) * 7.7) * 0.55;
            rp.setXYZ(i, rp.getX(i) * k, rp.getY(i) * k * 0.62, rp.getZ(i) * k);
        }
        rg.computeVertexNormals();
        rockGeos.push(rg);
    }
    const rockMat = new THREE.MeshStandardMaterial({ color: '#8e8778', roughness: 0.92, flatShading: true });
    const rockCount = [44, 38, 30];
    for (let v = 0; v < 3; v++) {
        const inst = new THREE.InstancedMesh(rockGeos[v], rockMat, rockCount[v]);
        const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
        let k = 0, tries = 0;
        while (k < rockCount[v] && tries < rockCount[v] * 40) {
            tries++;
            const a = visualRandom() * Math.PI * 2;
            const rad = 6 + Math.pow(visualRandom(), 0.55) * 96;
            const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
            // keep the fighting corridor and the citadel forecourt clear of anything a man would
            // have to walk through
            if (Math.abs(x) < 17 && Math.abs(z) < 15) continue;
            if (Math.hypot(x - CITADEL.x, z - CITADEL.z) < CITADEL.pad + 1) continue;
            const sc = (rad < 40 ? 0.16 : 0.3) + Math.pow(visualRandom(), 2) * (rad < 40 ? 0.4 : 1.1);
            q.setFromEuler(new THREE.Euler(rand(-0.3, 0.3), visualRandom() * 6.28, rand(-0.3, 0.3)));
            p.set(x, groundHeight(x, z) + sc * 0.18, z);
            s.set(sc * rand(0.8, 1.5), sc * rand(0.6, 1.1), sc * rand(0.8, 1.5));
            m4.compose(p, q, s);
            inst.setMatrixAt(k++, m4);
        }
        inst.count = k;
        inst.instanceMatrix.needsUpdate = true;
        inst.castShadow = false;
        inst.receiveShadow = true;
        g.add(inst);
    }

    // grass: tufts of dry summer grass, in clumps, taller than the build had, and thinner in the
    // trodden middle where the army has been standing
    const tuftTex = tex(128, 128, (ctx, w, h) => {
        ctx.clearRect(0, 0, w, h);
        for (let i = 0; i < 70; i++) {
            const x = 8 + visualRandom() * (w - 16);
            const top = 6 + visualRandom() * 62;
            const lean = (visualRandom() - 0.5) * 34;
            const tone = 120 + visualRandom() * 70;
            ctx.strokeStyle = `rgba(${tone + 18},${tone + 4},${tone * 0.62},${0.55 + visualRandom() * 0.45})`;
            ctx.lineWidth = 0.8 + visualRandom() * 1.6;
            ctx.beginPath(); ctx.moveTo(x, h);
            ctx.quadraticCurveTo(x + lean * 0.35, (h + top) / 2, x + lean, top);
            ctx.stroke();
        }
    });
    tuftTex.wrapS = tuftTex.wrapT = THREE.ClampToEdgeWrapping;
    const card = new THREE.PlaneGeometry(0.42, 0.46);
    card.translate(0, 0.23, 0);
    const tuftMat = new THREE.MeshStandardMaterial({
        map: tuftTex, color: '#a49a68', transparent: true, alphaTest: 0.3, roughness: 0.96, side: THREE.DoubleSide
    });
    const clumps = 900;
    const inst = new THREE.InstancedMesh(card, tuftMat, clumps * 6);
    const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
    let k = 0;
    for (let i = 0; i < clumps; i++) {
        const a = visualRandom() * Math.PI * 2, rad = 2.5 + Math.pow(visualRandom(), 0.55) * 78;
        const cx = Math.cos(a) * rad, cz = Math.sin(a) * rad;
        const worn = Math.max(0, 1 - Math.hypot(cx, cz) / 26);
        const n = 2 + Math.floor(visualRandom() * 4 * (1 - worn * 0.7));
        for (let j = 0; j < n && k < inst.count; j++) {
            const x = cx + rand(-0.9, 0.9), z = cz + rand(-0.9, 0.9);
            if (Math.hypot(x - CITADEL.x, z - CITADEL.z) < CITADEL.pad - 1) continue;
            const sc = rand(0.6, 1.35) * (1 - worn * 0.45);
            q4.setFromAxisAngle(new THREE.Vector3(0, 1, 0), visualRandom() * 6.28);
            v3.set(x, groundHeight(x, z) - 0.02, z);
            s3.set(sc, sc * rand(0.8, 1.5), sc);
            m4.compose(v3, q4, s3);
            inst.setMatrixAt(k++, m4);
        }
    }
    inst.count = k;
    inst.instanceMatrix.needsUpdate = true;
    g.add(inst);

    // the horizon: ridges standing behind the fog, so the field ends in country and not in a line
    const ridgeMat = new THREE.MeshStandardMaterial({ color: '#8d8a72', roughness: 1, flatShading: true });
    const ridgeGeos = [];
    for (let v = 0; v < 4; v++) {
        const rg = new THREE.ConeGeometry(1, 1, 7, 2);
        const rp = rg.attributes.position;
        for (let i = 0; i < rp.count; i++) {
            const kk = 0.7 + hash2(rp.getX(i) * 13 + v, rp.getZ(i) * 17) * 0.6;
            rp.setXYZ(i, rp.getX(i) * kk, rp.getY(i), rp.getZ(i) * kk);
        }
        rg.computeVertexNormals();
        ridgeGeos.push(rg);
    }
    for (let v = 0; v < 4; v++) {
        const n = 5;
        const inst2 = new THREE.InstancedMesh(ridgeGeos[v], ridgeMat, n);
        const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), pp = new THREE.Vector3(), ss = new THREE.Vector3();
        for (let i = 0; i < n; i++) {
            const a = (i / n) * Math.PI * 2 + rand(-0.2, 0.2) + v * 0.4;
            const rad = 132 + rand(-16, 22);
            const x = Math.cos(a) * rad, z = Math.sin(a) * rad;
            const wdt = rand(38, 78), hgt = rand(9, 20);
            pp.set(x, -3, z);
            ss.set(wdt, hgt, wdt * rand(0.7, 1.2));
            qq.setFromAxisAngle(new THREE.Vector3(0, 1, 0), visualRandom() * 6.28);
            mm.compose(pp, qq, ss);
            inst2.setMatrixAt(i, mm);
        }
        inst2.instanceMatrix.needsUpdate = true;
        g.add(inst2);
    }
    return g;
}

// ---------------------------------------------------------------- sky and light
// Hattin, 4 July, late afternoon: the sun is low and to the west, the light is warm and hard, and
// the shadow a man casts is longer than he is. A high sun was the reason the field read as flat.
export const SUN_OFFSET = new THREE.Vector3(-26, 13.5, -11);

export function skyDome() {
    const t = tex(128, 512, (ctx, w, h) => {
        const grd = ctx.createLinearGradient(0, 0, 0, h);
        grd.addColorStop(0, '#5f86a8');
        grd.addColorStop(0.26, '#8aa7bd');
        grd.addColorStop(0.48, '#b9c6c8');
        grd.addColorStop(0.66, '#dcd3ba');
        grd.addColorStop(0.80, '#efdfb9');
        grd.addColorStop(0.92, '#e8d3a8');
        grd.addColorStop(1, '#d9c69f');
        ctx.fillStyle = grd; ctx.fillRect(0, 0, w, h);
        // thin high cloud, stretched along the horizon
        for (let i = 0; i < 26; i++) {
            const y = h * (0.12 + visualRandom() * 0.42);
            const x = visualRandom() * w;
            const rw = 20 + visualRandom() * 60, rh = 1.5 + visualRandom() * 4;
            const g2 = ctx.createRadialGradient(x, y, 0, x, y, rw);
            g2.addColorStop(0, `rgba(255,250,240,${0.05 + visualRandom() * 0.10})`);
            g2.addColorStop(1, 'rgba(255,250,240,0)');
            ctx.save(); ctx.translate(x, y); ctx.scale(1, rh / rw); ctx.translate(-x, -y);
            ctx.fillStyle = g2; ctx.fillRect(x - rw, y - rw, rw * 2, rw * 2);
            ctx.restore();
        }
    });
    t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
    const group = new THREE.Group();
    const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(190, 32, 24),
        new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, depthWrite: false })
    );
    mesh.renderOrder = -10;
    group.add(mesh);

    // the sun itself, and the glow it throws into the haze around it
    const sunTex = tex(128, 128, (ctx, w, h) => {
        const g2 = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        g2.addColorStop(0, 'rgba(255,250,232,1)');
        g2.addColorStop(0.10, 'rgba(255,244,214,0.95)');
        g2.addColorStop(0.30, 'rgba(255,226,168,0.42)');
        g2.addColorStop(0.62, 'rgba(255,206,140,0.14)');
        g2.addColorStop(1, 'rgba(255,196,120,0)');
        ctx.fillStyle = g2; ctx.fillRect(0, 0, w, h);
    });
    sunTex.wrapS = sunTex.wrapT = THREE.ClampToEdgeWrapping;
    const dir = SUN_OFFSET.clone().normalize();
    const disc = new THREE.Sprite(new THREE.SpriteMaterial({
        map: sunTex, transparent: true, depthWrite: false, depthTest: true,
        blending: THREE.AdditiveBlending, fog: false, toneMapped: false
    }));
    disc.position.copy(dir).multiplyScalar(150);
    disc.scale.setScalar(70);
    disc.renderOrder = -9;
    group.add(disc);
    const core = new THREE.Sprite(new THREE.SpriteMaterial({
        map: sunTex, transparent: true, depthWrite: false, depthTest: true,
        blending: THREE.AdditiveBlending, fog: false, toneMapped: false, opacity: 0.9
    }));
    core.position.copy(dir).multiplyScalar(150);
    core.scale.setScalar(16);
    core.renderOrder = -8;
    group.add(core);
    return group;
}

// one hard warm sun low in the west, a cool sky above, and a warm bounce off the ground. The
// shadow camera is wider than the fight because a low sun throws a shadow a long way.
export function sun(scene) {
    const hemi = new THREE.HemisphereLight('#cfe0ea', '#8a7a58', 0.50);
    scene.add(hemi);
    const fill = new THREE.DirectionalLight('#b9c9d8', 0.14);
    fill.position.set(9, 7, -6);
    scene.add(fill);
    const dir = new THREE.DirectionalLight('#ffdca8', 3.05);
    dir.position.copy(SUN_OFFSET);
    dir.castShadow = true;
    dir.shadow.mapSize.set(2048, 2048);
    const c = dir.shadow.camera;
    c.left = -34; c.right = 34; c.top = 34; c.bottom = -34; c.near = 0.5; c.far = 130;
    dir.shadow.bias = -0.0009;
    dir.shadow.normalBias = 0.035;
    dir.shadow.radius = 2.4;
    scene.add(dir);
    scene.add(dir.target);
    return dir;
}

// ---------------------------------------------------------------- dust
// One pool of points for every grain of dust in the battle: what a foot kicks up, what a blow
// throws off a man, what a body throws up when it lands, and the haze that hangs where the lines
// are locked. One draw call, no per-particle object.
const DUST_VERT = `
attribute float aSize;
attribute float aAlpha;
attribute vec3 aTint;
varying float vAlpha;
varying vec3 vTint;
uniform float uH;
void main() {
    vAlpha = aAlpha;
    vTint = aTint;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uH / max(0.001, -mv.z);
    gl_Position = projectionMatrix * mv;
}`;
const DUST_FRAG = `
uniform sampler2D uTex;
varying float vAlpha;
varying vec3 vTint;
void main() {
    vec4 t = texture2D(uTex, gl_PointCoord);
    if (t.a * vAlpha < 0.004) discard;
    gl_FragColor = vec4(vTint, t.a * vAlpha);
}`;

function dustSprite() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,0.55)');
    g.addColorStop(0.45, 'rgba(255,255,255,0.30)');
    g.addColorStop(0.78, 'rgba(255,255,255,0.09)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    return t;
}

const DUST_MAX = 520;

export function createField(scene, opts = {}) {
    const field = { scene };
    const geo = new THREE.BufferGeometry();
    const position = new Float32Array(DUST_MAX * 3);
    const aSize = new Float32Array(DUST_MAX);
    const aAlpha = new Float32Array(DUST_MAX);
    const aTint = new Float32Array(DUST_MAX * 3);
    geo.setAttribute('position', new THREE.BufferAttribute(position, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(aAlpha, 1));
    geo.setAttribute('aTint', new THREE.BufferAttribute(aTint, 3));
    geo.setDrawRange(0, 0);
    const mat = new THREE.ShaderMaterial({
        uniforms: { uTex: { value: dustSprite() }, uH: { value: 900 } },
        vertexShader: DUST_VERT,
        fragmentShader: DUST_FRAG,
        transparent: true,
        depthWrite: false,
        depthTest: true,
        blending: THREE.NormalBlending
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.renderOrder = 5;
    scene.add(points);

    // the pool: pos, vel, age, life, size, alpha, tint, and how much it rises
    const P = [];
    for (let i = 0; i < DUST_MAX; i++) {
        P.push({ live: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, age: 0, life: 1, s0: 0.2, s1: 1, a0: 0.4, rise: 0.2, r: 0.72, g: 0.66, b: 0.54 });
    }
    let cursor = 0;
    const WIND = { x: 0.55, z: 0.22 };

    function spawn(o) {
        // oldest-first ring: a full pool replaces the dust that has been in the air longest
        let p = null;
        for (let i = 0; i < 24; i++) {
            const c = P[(cursor + i) % DUST_MAX];
            if (!c.live) { p = c; cursor = (cursor + i + 1) % DUST_MAX; break; }
        }
        if (!p) { p = P[cursor]; cursor = (cursor + 1) % DUST_MAX; }
        p.live = true;
        p.x = o.x; p.y = o.y; p.z = o.z;
        p.vx = o.vx; p.vy = o.vy; p.vz = o.vz;
        p.age = 0; p.life = o.life;
        p.s0 = o.s0; p.s1 = o.s1; p.a0 = o.a0; p.rise = o.rise || 0;
        p.r = o.r; p.g = o.g; p.b = o.b;
        return p;
    }
    // the tone of the dust is the tone of the ground it came off: a warm pale sand, darker when
    // it is thick and close
    const tone = () => {
        const k = 0.86 + visualRandom() * 0.22;
        return { r: 0.78 * k, g: 0.71 * k, b: 0.58 * k };
    };

    const dust = {
        // a foot or a hoof coming down: a small, low puff that is gone in a second
        foot(x, z, mounted) {
            const t = tone();
            const n = mounted ? 3 : 2;
            for (let i = 0; i < n; i++) {
                const a = visualRandom() * 6.28, sp = mounted ? 0.9 : 0.5;
                spawn({
                    x: x + rand(-0.16, 0.16), y: (opts.groundHeight ? opts.groundHeight(x, z) : groundHeight(x, z)) + 0.06,
                    z: z + rand(-0.16, 0.16),
                    vx: Math.cos(a) * sp * rand(0.3, 1), vy: rand(0.25, 0.7), vz: Math.sin(a) * sp * rand(0.3, 1),
                    life: rand(0.9, 1.6), s0: rand(0.12, 0.22), s1: rand(0.5, 0.95), a0: mounted ? 0.30 : 0.22,
                    rise: 0.25, ...t
                });
            }
        },
        // a blow landing: a burst thrown off the man who took it, at the height it landed
        contact(x, y, z, power = 1) {
            const t = tone();
            const n = 4 + Math.round(power * 4);
            for (let i = 0; i < n; i++) {
                const a = visualRandom() * 6.28, sp = 1.1 + visualRandom() * 1.5;
                spawn({
                    x: x + rand(-0.2, 0.2), y: y + rand(-0.15, 0.3), z: z + rand(-0.2, 0.2),
                    vx: Math.cos(a) * sp * 0.55, vy: rand(0.35, 1.25), vz: Math.sin(a) * sp * 0.55,
                    life: rand(0.55, 1.15), s0: rand(0.10, 0.2), s1: rand(0.55, 1.05), a0: 0.30 * power,
                    rise: 0.2, ...t
                });
            }
            // a little grit that falls back rather than hanging
            for (let i = 0; i < 3; i++) {
                const a = visualRandom() * 6.28;
                spawn({
                    x, y: y + rand(-0.2, 0.2), z,
                    vx: Math.cos(a) * 1.6, vy: rand(0.2, 0.9), vz: Math.sin(a) * 1.6,
                    life: rand(0.35, 0.6), s0: 0.05, s1: 0.16, a0: 0.34, rise: -0.4,
                    r: 0.62, g: 0.56, b: 0.44
                });
            }
        },
        // a body hitting the ground
        fall(x, z) {
            const t = tone();
            for (let i = 0; i < 9; i++) {
                const a = visualRandom() * 6.28, sp = 0.7 + visualRandom() * 1.3;
                spawn({
                    x: x + rand(-0.35, 0.35), y: groundHeight(x, z) + 0.08, z: z + rand(-0.35, 0.35),
                    vx: Math.cos(a) * sp, vy: rand(0.15, 0.65), vz: Math.sin(a) * sp,
                    life: rand(1.1, 2.0), s0: rand(0.2, 0.35), s1: rand(0.9, 1.5), a0: 0.26,
                    rise: 0.2, ...t
                });
            }
        },
        // an arrow or a stone into the ground: a small sharp puff of grit
        arrow(x, z) {
            const t = tone();
            for (let i = 0; i < 4; i++) {
                const a = visualRandom() * 6.28, sp = 0.5 + visualRandom() * 0.9;
                spawn({
                    x: x + rand(-0.1, 0.1), y: groundHeight(x, z) + 0.05, z: z + rand(-0.1, 0.1),
                    vx: Math.cos(a) * sp, vy: rand(0.4, 1.1), vz: Math.sin(a) * sp,
                    life: rand(0.5, 0.9), s0: 0.06, s1: 0.34, a0: 0.22, rise: 0.2, ...t
                });
            }
        },
        // the haze that hangs over men locked together: slow, wide, and only where they are
        haze(cx, cz, count) {
            for (let i = 0; i < count; i++) {
                const t = tone();
                const a = visualRandom() * 6.28, r = visualRandom() * 4.5;
                spawn({
                    x: cx + Math.cos(a) * r, y: groundHeight(cx, cz) + rand(0.05, 0.9), z: cz + Math.sin(a) * r,
                    vx: rand(-0.2, 0.2), vy: rand(0.02, 0.12), vz: rand(-0.2, 0.2),
                    life: rand(2.6, 4.6), s0: rand(0.8, 1.4), s1: rand(2.4, 4.2), a0: 0.075,
                    rise: 0.05, ...t
                });
            }
        },
        live() { return P.filter(p => p.live).length; }
    };
    field.dust = dust;

    // ---------------------------------------------------------------- camera: the blow carries
    // A small kick on the frame when steel lands, and a slow drift as if the view were held in a
    // hand rather than on a tripod. Both are offsets applied after the camera is placed, so the
    // finger that turns the view still owns it.
    const rig = { kx: 0, ky: 0, kz: 0, vx: 0, vy: 0, vz: 0, t: 0, roll: 0, rollV: 0, scale: 1 };
    field.kick = (strength) => {
        // a shake at 40 m out would be absurd: it falls off with how close the view is
        const k = strength * rig.scale;
        rig.vx += rand(-1, 1) * k;
        rig.vy += rand(-0.2, 1) * k * 0.7;
        rig.vz += rand(-1, 1) * k;
        rig.rollV += rand(-1, 1) * k * 0.06;
    };
    field.update = (dt, camera, cam) => {
        rig.t += dt;
        const dist = cam ? cam.dist : 14;
        rig.scale = Math.min(1, Math.max(0.12, 12 / Math.max(1, dist)));

        // dust
        let n = 0;
        const H = (opts.renderer?.domElement.height || opts.viewportHeight || 800) * 0.5;
        for (let i = 0; i < DUST_MAX; i++) {
            const p = P[i];
            if (!p.live) continue;
            p.age += dt;
            if (p.age >= p.life) { p.live = false; continue; }
            const k = p.age / p.life;
            // drag takes the speed out of it fast; the rise keeps it hanging, then it settles
            const drag = 1 - Math.min(1, dt * 1.9);
            p.vx = p.vx * drag + WIND.x * dt * 0.5;
            p.vz = p.vz * drag + WIND.z * dt * 0.5;
            p.vy = p.vy * drag + p.rise * dt * 0.6;
            p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
            if (p.y < groundHeight(p.x, p.z) + 0.03) { p.y = groundHeight(p.x, p.z) + 0.03; p.vy = Math.abs(p.vy) * 0.1; }
            const size = p.s0 + (p.s1 - p.s0) * Math.pow(k, 0.55);
            // in fast, out slow: dust appears with the blow and dissolves as it drifts
            const alpha = p.a0 * Math.min(1, k / 0.12) * Math.pow(1 - k, 1.35);
            position[n * 3] = p.x; position[n * 3 + 1] = p.y; position[n * 3 + 2] = p.z;
            aSize[n] = size; aAlpha[n] = alpha;
            aTint[n * 3] = p.r; aTint[n * 3 + 1] = p.g; aTint[n * 3 + 2] = p.b;
            n++;
        }
        geo.setDrawRange(0, n);
        geo.attributes.position.needsUpdate = true;
        geo.attributes.aSize.needsUpdate = true;
        geo.attributes.aAlpha.needsUpdate = true;
        geo.attributes.aTint.needsUpdate = true;
        mat.uniforms.uH.value = H / Math.tan((camera ? camera.fov : 46) * Math.PI / 360);

        // camera offset
        rig.vx += (-rig.kx * 46 - rig.vx * 9) * dt;
        rig.vy += (-rig.ky * 46 - rig.vy * 9) * dt;
        rig.vz += (-rig.kz * 46 - rig.vz * 9) * dt;
        rig.kx += rig.vx * dt; rig.ky += rig.vy * dt; rig.kz += rig.vz * dt;
        rig.rollV += (-rig.roll * 30 - rig.rollV * 8) * dt;
        rig.roll += rig.rollV * dt;
        if (camera && !cam?.manual && !cam?.freeze && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            // the drift is a hand, not a wave: two slow sines, a few centimetres, scaled with the view
            const s = rig.scale;
            const dx = (Math.sin(rig.t * 0.61) * 0.022 + Math.sin(rig.t * 1.37 + 1.2) * 0.008) * s * (dist / 8);
            const dy = (Math.sin(rig.t * 0.47 + 2.1) * 0.016 + Math.sin(rig.t * 1.11) * 0.006) * s * (dist / 8);
            camera.position.x += dx + rig.kx;
            camera.position.y += dy + rig.ky;
            camera.position.z += rig.kz;
            camera.rotation.z += rig.roll + Math.sin(rig.t * 0.29) * 0.0016;
        }
    };
    field.reset = () => {
        for (const p of P) p.live = false;
        geo.setDrawRange(0, 0);
        Object.assign(rig, { kx: 0, ky: 0, kz: 0, vx: 0, vy: 0, vz: 0, t: 0, roll: 0, rollV: 0 });
    };
    return field;
}
