import {ageSurface} from './stage-surface-art.js';
import {tierFinishMaterials} from './tier-finish.js';
import { makeReviewBuilding, reviewBuildingMaterials } from './building-choice.js';
// The buildings, in two hands. Saladin's side builds in the Levant's own way: dressed sandstone
// and mud brick, flat roofs behind a parapet, a dome over the bread oven, pointed arches. The
// Crusaders build in pale limestone with timber and red tile, square towers and pitched roofs.
// Every building is a handful of meshes on shared, textured materials.
import * as THREE from '../three.module.js?v=b11dec-a';

// ---------------------------------------------------------------- textures
function tex(w, h, draw, rep = 1, finish = null) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx=c.getContext('2d');
    draw(ctx, w, h);
    if (finish) ageSurface(ctx,w,h,finish);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    t.repeat.set(rep, rep);
    return t;
}
function noiseFill(ctx, w, h, base, amt) {
    ctx.fillStyle = base; ctx.fillRect(0, 0, w, h);
    const img = ctx.getImageData(0, 0, w, h);
    for (let i = 0; i < img.data.length; i += 4) {
        const n = (Math.random() - 0.5) * amt;
        img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n;
    }
    ctx.putImageData(img, 0, 0);
}
// ashlar: courses of dressed blocks of uneven length, each a slightly different tone
function ashlar(base, mortar, rows = 8, tone = 18) {
    return tex(256, 256, (ctx, w, h) => {
        noiseFill(ctx, w, h, mortar, 14);
        const rh = h / rows;
        for (let r = 0; r < rows; r++) {
            let x = (r % 2) * -20;
            while (x < w) {
                const bw = 28 + Math.random() * 30;
                const c = new THREE.Color(base); c.offsetHSL(0, (Math.random() - 0.5) * 0.04, (Math.random() - 0.5) * tone / 255);
                ctx.fillStyle = '#' + c.getHexString();
                ctx.fillRect(x + 1.5, r * rh + 1.5, bw - 3, rh - 3);
                // tooling marks and a shadowed lower edge
                ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(x + 1.5, r * rh + rh - 4, bw - 3, 2.5);
                ctx.fillStyle = 'rgba(255,255,255,0.07)'; ctx.fillRect(x + 1.5, r * rh + 1.5, bw - 3, 2);
                x += bw;
            }
        }
        const img = ctx.getImageData(0, 0, w, h);
        for (let i = 0; i < img.data.length; i += 4) { const n = (Math.random() - 0.5) * 16; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
        ctx.putImageData(img, 0, 0);
    }, 1, 'stone');
}
function mudBrick() {
    return tex(256, 256, (ctx, w, h) => {
        noiseFill(ctx, w, h, '#b9946a', 18);
        for (let r = 0; r < 16; r++) for (let c = 0; c < 8; c++) {
            const x = c * 32 + (r % 2) * 16, y = r * 16;
            ctx.strokeStyle = 'rgba(90,60,35,0.35)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, 32, 16);
        }
        for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(230,210,180,${Math.random() * 0.12})`; ctx.fillRect(Math.random() * w, Math.random() * h, 30 + Math.random() * 60, 10 + Math.random() * 30); }
    }, 1, 'plaster');
}
function brickTex() {
    return tex(256, 256, (ctx, w, h) => {
        noiseFill(ctx, w, h, '#8e6a52', 12);
        for (let r = 0; r < 16; r++) for (let c = -1; c < 9; c++) {
            const x = c * 32 + (r % 2) * 16, y = r * 16;
            const t = new THREE.Color('#a8603e'); t.offsetHSL((Math.random() - 0.5) * 0.02, 0, (Math.random() - 0.5) * 0.12);
            ctx.fillStyle = '#' + t.getHexString(); ctx.fillRect(x + 1.5, y + 1.5, 29, 13);
        }
        const img = ctx.getImageData(0, 0, w, h);
        for (let i = 0; i < img.data.length; i += 4) { const n = (Math.random() - 0.5) * 18; img.data[i] += n; img.data[i + 1] += n; img.data[i + 2] += n; }
        ctx.putImageData(img, 0, 0);
    }, 1, 'stone');
}
function planks() {
    return tex(256, 256, (ctx, w, h) => {
        noiseFill(ctx, w, h, '#7a5a3c', 10);
        for (let x = 0; x < w; x += 32) {
            const c = new THREE.Color('#7a5a3c'); c.offsetHSL(0, 0, (Math.random() - 0.5) * 0.1);
            ctx.fillStyle = '#' + c.getHexString(); ctx.fillRect(x + 1, 0, 30, h);
            ctx.strokeStyle = 'rgba(40,25,15,0.25)';
            for (let i = 0; i < 6; i++) { ctx.beginPath(); const xx = x + 4 + Math.random() * 24; ctx.moveTo(xx, 0); ctx.bezierCurveTo(xx + 4, h * 0.3, xx - 4, h * 0.6, xx + 2, h); ctx.stroke(); }
            ctx.fillStyle = 'rgba(20,12,6,0.5)'; ctx.fillRect(x, 0, 1.5, h);
        }
    }, 1, 'wood');
}
function tiles() {
    return tex(256, 256, (ctx, w, h) => {
        noiseFill(ctx, w, h, '#7d3a26', 10);
        for (let r = 0; r < 12; r++) for (let c = 0; c < 12; c++) {
            const x = c * 22 + (r % 2) * 11, y = r * 22;
            const g = ctx.createLinearGradient(x, 0, x + 22, 0);
            const t = new THREE.Color('#a24a2e'); t.offsetHSL((Math.random() - 0.5) * 0.03, 0, (Math.random() - 0.5) * 0.12);
            g.addColorStop(0, 'rgba(0,0,0,0.25)'); g.addColorStop(0.5, '#' + t.getHexString()); g.addColorStop(1, 'rgba(0,0,0,0.3)');
            ctx.fillStyle = g; ctx.fillRect(x, y, 22, 24);
        }
    }, 1, 'stone');
}
function thatch() {
    return tex(256, 256, (ctx, w, h) => {
        noiseFill(ctx, w, h, '#9c8556', 16);
        for (let i = 0; i < 1600; i++) {
            const x = Math.random() * w, y = Math.random() * h;
            ctx.strokeStyle = `rgba(${60 + Math.random() * 90},${50 + Math.random() * 70},${30 + Math.random() * 30},0.5)`;
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (Math.random() - 0.5) * 3, y + 10 + Math.random() * 12); ctx.stroke();
        }
    }, 1, 'timber');
}
function plaster(base) {
    return tex(256, 256, (ctx, w, h) => {
        noiseFill(ctx, w, h, base, 14);
        for (let i = 0; i < 30; i++) { ctx.fillStyle = `rgba(120,95,65,${Math.random() * 0.08})`; ctx.beginPath(); ctx.arc(Math.random() * w, Math.random() * h, 10 + Math.random() * 40, 0, 7); ctx.fill(); }
        ctx.fillStyle = 'rgba(90,70,50,0.18)'; ctx.fillRect(0, h - 26, w, 26);
    }, 1, 'plaster');
}

let MAT = null;
function mats() {
    if (MAT) return MAT;
    const std = (map, extra = {}) => new THREE.MeshStandardMaterial({ map, roughness: 0.92, metalness: 0, ...extra });
    MAT = {
        sand: std(ashlar('#c4a47a', '#8f7556')),          // Ayyubid dressed sandstone
        lime: std(ashlar('#cbc4b2', '#8d8778', 7, 22)),   // Crusader limestone
        mud: std(mudBrick()),
        brick: std(brickTex()),
        wood: std(planks()),
        tile: std(tiles()),
        thatch: std(thatch()),
        plasterA: std(plaster('#d6c4a0')),
        plasterC: std(plaster('#d8d2c2')),
        dark: new THREE.MeshStandardMaterial({ color: '#2a2016', roughness: 1 }),
        soil: std(tex(128, 128, (c, w, h) => { noiseFill(c, w, h, '#6e5236', 30); for (let y = 0; y < h; y += 8) { c.fillStyle = 'rgba(40,28,16,0.35)'; c.fillRect(0, y, w, 3); } }, 1, 'soil')),
        clay: std(tex(128, 128, (c, w, h) => noiseFill(c, w, h, '#a35f3c', 34), 1, 'plaster')),
        cloth: new THREE.MeshStandardMaterial({ color: '#d8ccb0', roughness: 1, side: THREE.DoubleSide }),
        clothRed: new THREE.MeshStandardMaterial({ color: '#8e2a20', roughness: 1, side: THREE.DoubleSide }),
        clothGreen: new THREE.MeshStandardMaterial({ color: '#2f5a3a', roughness: 1, side: THREE.DoubleSide }),
        clothWhite: new THREE.MeshStandardMaterial({ color: '#efe9dd', roughness: 1, side: THREE.DoubleSide }),
        gold: new THREE.MeshStandardMaterial({ color: '#c9a043', roughness: 0.35, metalness: 0.7 }),
        iron: new THREE.MeshStandardMaterial({ color: '#4a4844', roughness: 0.5, metalness: 0.6 }),
        rock: new THREE.MeshStandardMaterial({ color: '#7e786c', roughness: 1, flatShading: true }),
        fire: new THREE.MeshBasicMaterial({ color: '#ffb050' }),
        campFlame: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
        wheat: new THREE.MeshStandardMaterial({ color: '#c8aa5a', roughness: 1 }),
        green: new THREE.MeshStandardMaterial({ color: '#6c7f3a', roughness: 1 }),
        water: new THREE.MeshStandardMaterial({ color: '#3f6a6e', roughness: 0.15 })
    };
    return MAT;
}

// ---------------------------------------------------------------- the kit
// a box whose texture is laid in metres, so a long wall shows more blocks instead of bigger ones
function block(w, h, d, mat, x = 0, y = 0, z = 0, ry = 0, scale = 0.42) {
    const g = new THREE.BoxGeometry(w, h, d);
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) {
        const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
        const X = p.getX(i), Y = p.getY(i) + h / 2, Z = p.getZ(i);
        if (ay > 0.5) uv.setXY(i, X * scale, Z * scale);
        else if (ax > 0.5) uv.setXY(i, Z * scale, Y * scale);
        else uv.setXY(i, X * scale, Y * scale);
    }
    g.translate(0, h / 2, 0);
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, y, z); m.rotation.y = ry;
    m.castShadow = true; m.receiveShadow = true;
    return m;
}
function cylinder(r0, r1, h, mat, x = 0, y = 0, z = 0, seg = 14, open = false) {
    const g = new THREE.CylinderGeometry(r1, r0, h, seg, 1, open);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * r0 * 6.28 * 0.42, uv.getY(i) * h * 0.42);
    g.translate(0, h / 2, 0);
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    return m;
}
function dome(r, mat, x, y, z, squash = 1) {
    const g = new THREE.SphereGeometry(r, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2);
    g.scale(1, squash, 1);
    const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    return m;
}
// a pitched roof over a w x d plan, ridge along x
function roof(w, d, h, mat, x = 0, y = 0, z = 0, over = 0.35) {
    const W = w / 2 + over, D = d / 2 + over;
    const v = [
        -W, 0, -D, W, 0, -D, W, h, 0, -W, h, 0,     // north slope
        -W, h, 0, W, h, 0, W, 0, D, -W, 0, D,       // south slope
        -W, 0, -D, -W, h, 0, -W, 0, D,              // gable west
        W, 0, -D, W, 0, D, W, h, 0                  // gable east
    ];
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array(v);
    const index = [0, 2, 1, 0, 3, 2, 4, 6, 5, 4, 7, 6, 8, 10, 9, 11, 13, 12];
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(index);
    const uv = new Float32Array(pos.length / 3 * 2);
    for (let i = 0; i < pos.length / 3; i++) { uv[i * 2] = pos[i * 3] * 0.45; uv[i * 2 + 1] = (pos[i * 3 + 2] + pos[i * 3 + 1]) * 0.45; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    return m;
}
// a row of merlons along the top of a wall: square for the Franks, rounded-stepped for Saladin
function merlons(len, y, mat, style, along = 'x', off = 0, thick = 0.5) {
    const g = new THREE.Group();
    const n = Math.max(2, Math.round(len / 0.9));
    for (let i = 0; i < n; i += 1) {
        if (i % 2) continue;
        const t = -len / 2 + (i + 0.5) * (len / n);
        const w = len / n;
        const m = block(along === 'x' ? w : thick, style === 'ay' ? 0.62 : 0.55, along === 'x' ? thick : w, mat);
        if (along === 'x') m.position.set(t, y, off); else m.position.set(off, y, t);
        g.add(m);
        if (style === 'ay') {
            const cap = new THREE.Mesh(new THREE.SphereGeometry(w * 0.5, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), mat);
            cap.scale.set(1, 0.6, thick / w);
            cap.position.copy(m.position); cap.position.y += 0.62; cap.castShadow = true;
            g.add(cap);
        }
    }
    return g;
}
function doorway(w, h, x, z, ry, style) {
    const g = new THREE.Group();
    const M = mats();
    const d = block(w, h, 0.08, M.dark, 0, 0, 0);
    g.add(d);
    if (style === 'ay') {   // a pointed arch over the door
        const a = new THREE.Mesh(new THREE.CircleGeometry(w / 2, 12, 0, Math.PI), M.dark);
        a.scale.set(1, 1.25, 1); a.position.set(0, h, 0.045); g.add(a);
    }
    g.position.set(x, 0, z); g.rotation.y = ry;
    return g;
}
function banner(color, x, y, z, h = 3) {
    const M = mats();
    const g = new THREE.Group();
    g.add(cylinder(0.05, 0.04, h, M.wood, 0, 0, 0, 6));
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.9, 6, 2), color);
    cloth.position.set(0.72, h - 0.5, 0);
    g.add(cloth);
    g.position.set(x, y, z);
    g.userData.flag = cloth;
    return g;
}
function pile(mat, x, z, n = 6, r = 0.5, h = 0.35) {
    const g = new THREE.Group();
    for (let i = 0; i < n; i++) {
        const b = block(r * (0.7 + Math.random() * 0.4), h, r * 0.6, mat, x + (Math.random() - 0.5) * 0.9, (i % 3) * h * 0.9, z + (Math.random() - 0.5) * 0.9, Math.random() * 3);
        g.add(b);
    }
    return g;
}
function logs(x, z, n = 5) {
    const M = mats();
    const g = new THREE.Group();
    for (let i = 0; i < n; i++) {
        const c = cylinder(0.16, 0.16, 1.9, M.wood, 0, 0, 0, 7);
        c.rotation.z = Math.PI / 2; c.position.set(x + 0.95, 0.16 + Math.floor(i / 3) * 0.28, z + (i % 3) * 0.34 - 0.34 + (Math.floor(i / 3) * 0.17));
        g.add(c);
    }
    return g;
}
function smokeSpot(g, x, y, z) {
    g.userData.smoke = g.userData.smoke || [];
    g.userData.smoke.push(new THREE.Vector3(x, y, z));
}

// ---------------------------------------------------------------- the buildings
// every builder takes the side's style ('ay' or 'cr') and returns a group whose origin is the
// centre of the footprint on the ground
const B = {};
B.keep = (s) => {
    const M = mats(), wall = s === 'ay' ? M.sand : M.lime;
    const g = new THREE.Group();
    // a raised platform and the great tower on it, with four corner turrets
    g.add(block(11.5, 1.0, 11.5, wall));
    g.add(block(8.4, 11, 8.4, wall, 0, 1, 0));
    g.add(merlons(8.4, 12, wall, s, 'x', 4.0)); g.add(merlons(8.4, 12, wall, s, 'x', -4.0));
    g.add(merlons(8.4, 12, wall, s, 'z', 4.0)); g.add(merlons(8.4, 12, wall, s, 'z', -4.0));
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        if (s === 'ay') {
            g.add(cylinder(1.6, 1.45, 13.4, wall, a * 4.6, 0.5, b * 4.6, 16));
            g.add(merlons(3, 13.9, wall, s, 'x', 0).translateX(a * 4.6).translateZ(b * 4.6));
        } else {
            g.add(block(3.0, 14, 3.0, wall, a * 4.4, 0.5, b * 4.4));
            g.add(merlons(3, 14.5, wall, s, 'x', 1.3).translateX(a * 4.4).translateZ(b * 4.4));
            g.add(merlons(3, 14.5, wall, s, 'x', -1.3).translateX(a * 4.4).translateZ(b * 4.4));
            g.add(roof(2.6, 2.6, 2.2, M.tile, a * 4.4, 14.6, b * 4.4, 0.25));
        }
    }
    // the stair up to the door, on the south face
    g.add(block(2.4, 0.5, 3.4, wall, 0, 1, 5.6));
    g.add(block(2.4, 0.5, 2.4, wall, 0, 1.5, 5.1));
    g.add(doorway(1.8, 3.0, 0, 4.22, 0, s));
    // windows: narrow slits
    for (const x of [-2.4, 2.4]) for (const y of [5, 8.5]) g.add(block(0.32, 1.3, 0.06, M.dark, x, y, 4.22));
    if (s === 'ay') g.add(dome(2.2, M.plasterA, 0, 12, 0, 0.8));
    else g.add(block(2.6, 2.6, 2.6, wall, 0, 12, 0)), g.add(roof(2.6, 2.6, 1.6, M.tile, 0, 14.6, 0, 0.2));
    const fl = banner(s === 'ay' ? M.clothGreen : M.clothRed, 0, s === 'ay' ? 14.2 : 16.2, 0, 4);
    g.add(fl);
    g.userData.flags = [fl.userData.flag];
    return g;
};
B.campfire = () => {
    const M = mats();
    const g = new THREE.Group();
    for (let i = 0; i < 8; i++) { const r = block(0.35, 0.25, 0.3, M.rock, Math.cos(i / 8 * 6.28) * 0.75, 0, Math.sin(i / 8 * 6.28) * 0.75, i); g.add(r); }
    for (let i = 0; i < 4; i++) { const l = cylinder(0.07, 0.07, 1.0, M.wood, 0, 0.1, 0, 6); l.rotation.z = Math.PI / 2; l.rotation.y = i * 0.8; l.position.y = 0.15; g.add(l); }
    // Use the same campfire mesh and draw count. Its higher segments make room for a glowing core.
    const flame = new THREE.ConeGeometry(.4, 1.02, 5, 2);
    const p = flame.attributes.position, colours = new Float32Array(p.count * 3);
    const coal=new THREE.Color('#f45116'),core=new THREE.Color('#fff09e'),tip=new THREE.Color('#f78b26'),c=new THREE.Color();
    for(let i=0;i<p.count;i++){
        const y=p.getY(i), t=(y+.51)/1.02, x=p.getX(i), z=p.getZ(i);
        p.setXYZ(i,x+Math.sin(t*2.88)*.12, y,z+(t*t)*.075);
        if(t<=.55)c.copy(coal).lerp(core,t/.55);else c.copy(core).lerp(tip,(t-.55)/.45);
        colours[i*3]=c.r;colours[i*3+1]=c.g;colours[i*3+2]=c.b;
    }
    flame.setAttribute('color',new THREE.BufferAttribute(colours,3));
    const f = new THREE.Mesh(flame, M.campFlame); f.position.y = .55; g.add(f);
    g.userData.fire = f;
    smokeSpot(g, 0, 0.9, 0);
    // logs to sit on
    for (const a of [0.5, 2.1, 3.7, 5.2]) { const l = cylinder(0.16, 0.16, 1.4, M.wood, Math.cos(a) * 2, 0.16, Math.sin(a) * 2, 7); l.rotation.z = Math.PI / 2; l.rotation.y = a + Math.PI / 2; l.position.y = 0.16; g.add(l); }
    return g;
};
// a plain house, the shape every workshop starts from
function house(s, w, d, h, opts = {}) {
    const M = mats();
    const g = new THREE.Group();
    const wall = opts.wall || (s === 'ay' ? M.mud : M.plasterC);
    g.add(block(w, h, d, wall));
    g.add(doorway(0.9, 1.7, opts.doorX || 0, d / 2 + 0.02, 0, s));
    if (s === 'ay') {
        // flat roof on beams that stick out, a low parapet
        g.add(block(w + 0.1, 0.18, d + 0.1, M.wood, 0, h, 0));
        g.add(block(w, 0.4, 0.15, wall, 0, h + 0.18, d / 2 - 0.08)); g.add(block(w, 0.4, 0.15, wall, 0, h + 0.18, -d / 2 + 0.08));
        g.add(block(0.15, 0.4, d, wall, w / 2 - 0.08, h + 0.18, 0)); g.add(block(0.15, 0.4, d, wall, -w / 2 + 0.08, h + 0.18, 0));
        for (let i = 0; i < 4; i++) { const b = cylinder(0.06, 0.06, 0.5, M.wood, -w / 2 + 0.4 + i * (w - 0.8) / 3, h - 0.25, d / 2 + 0.1, 5); b.rotation.x = Math.PI / 2; g.add(b); }
    } else {
        g.add(roof(w, d, h * 0.6, opts.thatch ? M.thatch : M.tile, 0, h, 0));
        // half-timbering
        for (let i = 0; i < 3; i++) g.add(block(0.12, h, 0.04, M.wood, -w / 2 + 0.1 + i * (w - 0.2) / 2, 0, d / 2 + 0.01));
        g.add(block(w, 0.12, 0.04, M.wood, 0, h * 0.55, d / 2 + 0.01));
    }
    return g;
}
B.house = (s) => {
    const g = house(s, 3.2, 3.0, 2.6);
    const M = mats();
    if (s === 'ay') { g.add(block(1.2, 1.0, 1.2, M.mud, 1.0, 2.8, -0.7)); }   // a little upper room
    else g.add(block(0.4, 1.4, 0.4, M.lime, 1.0, 3.2, -0.6));                  // chimney
    smokeSpot(g, s === 'ay' ? 1.0 : 1.0, 4.4, -0.6);
    return g;
};
B.woodcutter = (s) => {
    const M = mats();
    const g = house(s, 2.6, 2.2, 2.2, { wall: M.wood, thatch: true });
    g.children[0].position.x = -0.6;
    g.add(logs(0.6, 1.4, 6));
    const blk = cylinder(0.3, 0.3, 0.5, M.wood, 1.3, 0, -0.6, 8); g.add(blk);
    return g;
};
B.claypit = (s) => {
    const M = mats();
    const g = new THREE.Group();
    const pit = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.2, 0.3, 14), M.clay); pit.position.y = 0.02; pit.receiveShadow = true; g.add(pit);
    for (let i = 0; i < 5; i++) { const m = dome(0.45 + Math.random() * 0.2, M.clay, Math.cos(i * 1.3) * 1.5, 0, Math.sin(i * 1.3) * 1.5, 0.6); g.add(m); }
    // a shade of reed mats on four posts
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(cylinder(0.05, 0.05, 2.0, M.wood, a * 1.4, 0, b * 1.4, 5));
    const shade = block(3.2, 0.06, 3.2, M.thatch, 0, 2.0, 0); g.add(shade);
    return g;
};
B.kiln = (s) => {
    // the brick works: a beehive kiln of fired brick with its stoke hole, a drying yard of green
    // bricks in rows, and the stacks of finished brick
    const M = mats();
    const g = new THREE.Group();
    g.add(cylinder(1.4, 1.25, 1.6, M.brick, -0.4, 0, -0.3, 16));
    g.add(dome(1.25, M.brick, -0.4, 1.6, -0.3, 0.9));
    g.add(cylinder(0.25, 0.22, 1.6, M.brick, -0.4, 2.3, -0.3, 8));
    const mouth = block(0.6, 0.6, 0.1, M.dark, -0.4, 0.1, 1.12); g.add(mouth);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.35), M.fire); glow.position.set(-0.4, 0.35, 1.18); g.add(glow);
    g.userData.fire = glow;
    smokeSpot(g, -0.4, 4.0, -0.3);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) g.add(block(0.32, 0.12, 0.2, M.mud, 0.8 + c * 0.3, 0, -1.4 + r * 0.35));
    g.add(pile(M.brick, 1.3, 1.1, 9, 0.5, 0.22));
    return g;
};
B.mine = (s) => {
    const M = mats();
    const g = new THREE.Group();
    for (let i = 0; i < 6; i++) { const r = block(1 + Math.random(), 0.8 + Math.random() * 1.2, 1 + Math.random(), M.rock, (Math.random() - 0.5) * 3, 0, -1 + Math.random() * 0.5, Math.random() * 3); g.add(r); }
    // the timbered mouth of the shaft
    g.add(block(0.18, 2.0, 0.18, M.wood, -0.7, 0, 0.6)); g.add(block(0.18, 2.0, 0.18, M.wood, 0.7, 0, 0.6));
    g.add(block(1.7, 0.2, 0.25, M.wood, 0, 2.0, 0.6));
    g.add(block(1.2, 1.8, 0.1, M.dark, 0, 0, 0.5));
    g.add(pile(M.iron, 1.2, 1.3, 6, 0.45, 0.28));
    const cart = block(0.8, 0.45, 0.55, M.wood, -1.2, 0.2, 1.3); g.add(cart);
    return g;
};
B.farm = (s) => {
    // a field of eight metres with a small shed in one corner. The rows of wheat grow from
    // bare tilled soil to gold, and are cut back to soil at the harvest
    const M = mats();
    const g = new THREE.Group();
    const soil = block(7.6, 0.1, 7.6, M.soil, 0, -0.05, 0); g.add(soil);
    const crop = new THREE.Group();
    const stalkG = new THREE.ConeGeometry(0.09, 0.9, 4); stalkG.translate(0, 0.45, 0);
    const rows = 10, per = 16;
    const im = new THREE.InstancedMesh(stalkG, M.wheat.clone(), rows * per);
    const m4 = new THREE.Matrix4();
    let n = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < per; c++) {
        m4.makeTranslation(-3.4 + r * 0.68 + (Math.random() - 0.5) * 0.1, 0.05, -3.5 + c * 0.42 + (Math.random() - 0.5) * 0.1);
        im.setMatrixAt(n++, m4);
    }
    im.castShadow = true;
    crop.add(im);
    g.add(crop);
    g.userData.crop = crop; g.userData.cropMat = im.material;
    const shed = house(s, 1.8, 1.6, 1.8, { thatch: true });
    shed.position.set(-3.0, 0, 3.0); shed.scale.setScalar(0.85);
    g.add(shed);
    // a low fence along two sides
    for (let i = 0; i < 9; i++) g.add(block(0.1, 0.8, 0.1, M.wood, -3.8 + i * 0.95, 0, -3.85));
    g.add(block(7.7, 0.08, 0.06, M.wood, 0, 0.6, -3.85));
    return g;
};
B.mill = (s) => {
    // a tower windmill on the wind-swept plain, as the Franks and the Levant both built: a round
    // stone tower, a conical cap and four canvas sails that turn while the miller works
    const M = mats();
    const g = new THREE.Group();
    g.add(cylinder(1.6, 1.2, 5.5, s === 'ay' ? M.sand : M.lime, 0, 0, 0, 16));
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.5, 1.6, 14), s === 'ay' ? M.wood : M.thatch); cap.position.y = 6.3; cap.castShadow = true; g.add(cap);
    g.add(doorway(0.8, 1.6, 0, 1.58, 0, s));
    const hub = new THREE.Group(); hub.position.set(0, 5.4, 1.5);
    for (let i = 0; i < 4; i++) {
        const arm = new THREE.Group(); arm.rotation.z = i * Math.PI / 2;
        arm.add(block(0.1, 3.4, 0.08, M.wood, 0, 0, 0));
        const sail = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 2.8), M.cloth); sail.position.set(0.48, 1.85, 0.02); arm.add(sail);
        hub.add(arm);
    }
    g.add(hub);
    g.userData.sails = hub;
    g.add(pile(M.cloth, 1.6, 1.4, 4, 0.5, 0.35));
    return g;
};
B.bakery = (s) => {
    const M = mats();
    const g = house(s, 3.0, 2.6, 2.4);
    g.children[0].position.x = -0.4;
    // the bread oven: a clay dome against the house, with its fire
    g.add(dome(1.0, M.mud, 1.1, 0, 0.2, 1.0));
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.28, 10), M.dark); mouth.position.set(1.1, 0.35, 1.18); g.add(mouth);
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.18, 10), M.fire); glow.position.set(1.1, 0.32, 1.19); g.add(glow);
    g.userData.fire = glow;
    g.add(cylinder(0.14, 0.12, 1.4, M.mud, 1.1, 0.8, 0.0, 8));
    smokeSpot(g, 1.1, 2.4, 0.0);
    g.add(block(0.9, 0.7, 0.5, M.wood, -1.3, 0, 1.5));
    return g;
};
B.hunter = (s) => {
    const M = mats();
    const g = house(s, 2.4, 2.2, 2.2, { wall: M.wood, thatch: true });
    // hides stretched to dry on a frame
    g.add(block(0.08, 1.6, 0.08, M.wood, 1.2, 0, 1.2)); g.add(block(0.08, 1.6, 0.08, M.wood, 1.2, 0, -0.2));
    const hide = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.0), new THREE.MeshStandardMaterial({ color: '#8a6440', side: THREE.DoubleSide, roughness: 1 }));
    hide.position.set(1.22, 1.0, 0.5); hide.rotation.y = Math.PI / 2; g.add(hide);
    return g;
};
B.fisher = (s) => {
    const M = mats();
    const g = house(s, 2.4, 2.0, 2.0, { wall: M.wood, thatch: true });
    // nets on poles and a small boat pulled up
    for (const x of [-1.0, 0.2, 1.4]) g.add(block(0.07, 1.5, 0.07, M.wood, x, 0, 1.6));
    const net = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.0, 8, 4), new THREE.MeshStandardMaterial({ color: '#6a6a5a', wireframe: true }));
    net.position.set(0.2, 1.0, 1.6); g.add(net);
    const boat = new THREE.Mesh(new THREE.SphereGeometry(0.6, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.wood);
    boat.scale.set(1, 0.5, 2.1); boat.position.set(-1.2, 0.3, -0.2); boat.castShadow = true; g.add(boat);
    return g;
};
function workshop(s, deco) {
    // an open-fronted workshop under an awning, with a bench in front
    const M = mats();
    const g = house(s, 3.0, 2.4, 2.4);
    g.children[0].position.z = -0.4;
    const aw = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 1.4), s === 'ay' ? M.cloth : M.clothRed);
    aw.rotation.x = -Math.PI / 2 + 0.35; aw.position.set(0, 2.1, 1.3); aw.castShadow = true; g.add(aw);
    for (const x of [-1.4, 1.4]) g.add(block(0.08, 2.1, 0.08, M.wood, x, 0, 1.9));
    g.add(block(1.4, 0.8, 0.5, M.wood, 0.4, 0, 1.4));
    deco(g, M);
    return g;
}
B.bowyer = (s) => workshop(s, (g, M) => {
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.02, 4, 12, Math.PI * 0.7), M.wood); b.position.set(-1.0 + i * 0.25, 0.9, 1.6); b.rotation.set(0, Math.PI / 2, Math.PI * 0.15); g.add(b); }
});
B.spearmaker = (s) => workshop(s, (g, M) => {
    for (let i = 0; i < 6; i++) { const sp = cylinder(0.02, 0.02, 2.6, M.wood, -1.2 + i * 0.12, 0, 1.0, 5); sp.rotation.x = -0.15; g.add(sp); }
});
B.smith = (s) => workshop(s, (g, M) => {
    // the forge with its fire, the anvil, the quench tub
    g.add(block(1.0, 0.9, 0.8, M.brick, -0.9, 0, 1.3));
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.3), M.fire); glow.rotation.x = -Math.PI / 2; glow.position.set(-0.9, 0.92, 1.3); g.add(glow);
    g.userData.fire = glow;
    g.add(block(0.5, 0.6, 0.25, M.iron, 0.6, 0, 1.9));
    g.add(cylinder(0.3, 0.3, 0.5, M.wood, 1.3, 0, 0.6, 10));
    g.add(cylinder(0.12, 0.1, 1.2, M.brick, -0.9, 2.4, -0.6, 8));
    smokeSpot(g, -0.9, 3.8, -0.6);
});
// ---------------------------------------------------------------- stores that show what is in them
// Every store keeps a set of piles for each of its goods, hidden until the goods arrive: a log
// stack that grows log by log, brick stacks, ingots, sheaves, sacks, loaves, racks of arms.
let SM = null;
function storeMats() {
    if (SM) return SM;
    const c = (color, r = 0.9, m = 0) => new THREE.MeshStandardMaterial({ color, roughness: r, metalness: m });
    SM = { bark: c('#6a4a2e'), cut: c('#c9a46c'), sack: c('#e2d8c0'), bread: c('#b97a3a'), meat: c('#8e3a2c', 0.7), fish: c('#9aa8a6', 0.4, 0.3),
        basket: c('#8a6a3e'), steel: c('#b9bab4', 0.3, 0.8), bow: c('#5a3a20') };
    return SM;
}
const SG = {};   // shared shapes
function sg(key, make) { return SG[key] || (SG[key] = make()); }
function stockOf(g) { g.userData.stock = g.userData.stock || {}; g.userData.per = g.userData.per || {}; return g.userData.stock; }
// fill a bay with n meshes made by f(i), each standing for `per` units of the good
function bay(g, res, n, per, f) {
    const list = stockOf(g)[res] = [];
    g.userData.per[res] = per;
    for (let i = 0; i < n; i++) { const m = f(i); m.visible = false; m.castShadow = true; g.add(m); list.push(m); }
}
export function setStock(g, res, amount) {
    const list = g.userData.stock && g.userData.stock[res];
    if (!list) return;
    const k = Math.min(list.length, Math.ceil(amount / g.userData.per[res] - 0.001));
    for (let i = 0; i < list.length; i++) list[i].visible = i < k;
}
const mesh = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.receiveShadow = true; return m; };

B.stockpile = (s) => {
    const M = mats(), K = storeMats();
    const g = new THREE.Group();
    g.add(block(5.7, 0.14, 5.7, s === 'ay' ? M.sand : M.lime, 0, 0, 0));       // paved yard
    // a fence of posts and rails on three sides, open at the front
    for (let i = 0; i <= 6; i++) {
        const t = -2.75 + i * 0.916;
        g.add(block(0.14, 1.1, 0.14, M.wood, t, 0, -2.75)); g.add(block(0.14, 1.1, 0.14, M.wood, -2.75, 0, t)); g.add(block(0.14, 1.1, 0.14, M.wood, 2.75, 0, t));
    }
    for (const y of [0.45, 0.9]) { g.add(block(5.6, 0.08, 0.06, M.wood, 0, y, -2.75)); g.add(block(0.06, 0.08, 5.6, M.wood, -2.75, y, 0)); g.add(block(0.06, 0.08, 5.6, M.wood, 2.75, y, 0)); }
    // the long shed over the back bays
    for (const x of [-2.5, -0.85, 0.85, 2.5]) { g.add(block(0.2, 2.7, 0.2, M.wood, x, 0, -2.5)); g.add(block(0.2, 2.25, 0.2, M.wood, x, 0, -0.55)); }
    const roof = block(5.6, 0.14, 2.5, s === 'ay' ? M.thatch : M.tile, 0, 2.38, -1.5); roof.rotation.x = 0.18; g.add(roof);
    g.add(block(5.6, 0.16, 0.16, M.wood, 0, 2.6, -2.5)); g.add(block(5.6, 0.16, 0.16, M.wood, 0, 2.2, -0.55));
    // a little board over the gate
    g.add(block(0.16, 2.2, 0.16, M.wood, -1.1, 0, 2.75)); g.add(block(0.16, 2.2, 0.16, M.wood, 1.1, 0, 2.75)); g.add(block(2.4, 0.3, 0.12, M.wood, 0, 2.05, 2.75));
    // wood: logs stacked in a pyramid, five on the bottom
    const log = sg('log', () => { const c = new THREE.CylinderGeometry(0.13, 0.13, 1.35, 8); c.rotateX(Math.PI / 2); return c; });
    const LOGS = []; for (let r = 0; r < 5; r++) for (let i = 0; i < 5 - r; i++) LOGS.push([(i - (4 - r) / 2) * 0.27, 0.27 + r * 0.23]);
    bay(g, 'wood', 15, 8, i => mesh(log, i % 3 ? K.bark : M.wood, -1.75 + LOGS[i][0], LOGS[i][1], -1.55));
    // bricks: bundles three high on a 3 x 2 floor
    const bun = sg('bricks', () => new THREE.BoxGeometry(0.42, 0.22, 0.5));
    bay(g, 'bricks', 18, 3, i => { const L = Math.floor(i / 6), k = i % 6; return mesh(bun, M.brick, -0.46 + (k % 3) * 0.46, 0.25 + L * 0.23, -1.95 + Math.floor(k / 3) * 0.56, 0, (k % 2) * 0.06); });
    // iron: ingots in crossed layers
    const ingot = sg('ingot', () => new THREE.BoxGeometry(0.34, 0.1, 0.13));
    bay(g, 'iron', 18, 1, i => { const L = Math.floor(i / 6), k = i % 6; const turn = L % 2; return mesh(ingot, M.iron, 1.75 + (turn ? (k % 3 - 1) * 0.16 : (k % 2 - 0.5) * 0.36), 0.2 + L * 0.1, -1.6 + (turn ? (Math.floor(k / 3) - 0.5) * 0.36 : (Math.floor(k / 2) - 1) * 0.16), 0, turn * Math.PI / 2); });
    // clay: dug lumps heaped in the open
    const lump = sg('lump', () => new THREE.IcosahedronGeometry(0.26, 0));
    bay(g, 'clay', 12, 3, i => { const a = i * 2.4, r = i < 6 ? 0.42 : 0.2; const m = mesh(lump, M.clay, -1.75 + Math.cos(a) * r, 0.24 + (i < 6 ? 0 : 0.22) + (i >= 10 ? 0.2 : 0), 1.35 + Math.sin(a) * r, a, a * 2); m.scale.set(1.2, 0.75, 1); return m; });
    // wheat: sheaves standing on end
    const sheaf = sg('sheaf', () => { const c = new THREE.CylinderGeometry(0.17, 0.11, 0.78, 7); c.translate(0, 0.39, 0); return c; });
    bay(g, 'wheat', 12, 2, i => mesh(sheaf, M.wheat, -0.45 + (i % 4) * 0.3, 0.14, 1.0 + Math.floor(i / 4) * 0.34, 0.08 * ((i % 3) - 1), 0, 0.1 * ((i % 2) - 0.5)));
    // flour: sacks two high
    const sack = sg('sack', () => { const c = new THREE.SphereGeometry(0.24, 9, 7); c.scale(1, 1.15, 0.8); return c; });
    bay(g, 'flour', 12, 2, i => { const L = Math.floor(i / 6), k = i % 6; return mesh(sack, K.sack, 1.3 + (k % 3) * 0.42 + L * 0.2, 0.36 + L * 0.42, 1.05 + Math.floor(k / 3) * 0.5 - L * 0.25, 0, k * 0.5); });
    // the yard is 4 x 4 cells (8 m): draw it at 5.7 m and scale it up, inside a holder the game can raise
    const holder = new THREE.Group();
    g.scale.setScalar(1.38); holder.add(g); holder.userData = g.userData;
    return holder;
};
B.granary = (s, stockOnly = false) => {
    const M = mats(), K = storeMats();
    const g = new THREE.Group();
    if (!stockOnly) {
    const wall = s === 'ay' ? M.mud : M.plasterC;
    g.add(block(5.0, 2.8, 3.6, wall, 0, 0, -1.0));
    if (s === 'ay') { g.add(dome(1.2, M.plasterA, -1.2, 2.8, -1.0, 0.8)); g.add(dome(1.2, M.plasterA, 1.2, 2.8, -1.0, 0.8)); }
    else g.add(roof(5.0, 3.6, 1.8, M.tile, 0, 2.8, -1.0));
    g.add(doorway(1.2, 1.9, 0, 0.82, 0, s));
    g.add(block(5.6, 0.12, 2.0, s === 'ay' ? M.sand : M.lime, 0, 0, 1.75));
    // an awning over the yard where the food is laid out
    for (const x of [-2.6, 2.6]) g.add(block(0.14, 2.1, 0.14, M.wood, x, 0, 2.6));
    const aw = block(5.4, 0.06, 1.9, s === 'ay' ? M.clothGreen : M.clothRed, 0, 2.05, 1.7); aw.rotation.x = -0.14; g.add(aw);
    // tables for meat and fish, baskets for the bread
    g.add(block(1.5, 0.08, 1.0, M.wood, 0, 0.7, 1.75)); g.add(block(1.5, 0.08, 1.0, M.wood, 1.85, 0.7, 1.75));
    for (const x of [-0.65, 0.65, 1.2, 2.5]) for (const z of [1.35, 2.15]) g.add(block(0.08, 0.7, 0.08, M.wood, x, 0, z));
    }
    const basket = sg('basket', () => { const c = new THREE.CylinderGeometry(0.2, 0.15, 0.2, 9); c.translate(0, 0.1, 0); return c; });
    const loaf = sg('loaf', () => { const c = new THREE.SphereGeometry(0.11, 8, 6); c.scale(1.4, 0.6, 1); return c; });
    bay(g, 'bread', 12, 4, i => {
        const grp = new THREE.Group(); grp.position.set(-2.25 + (i % 3) * 0.46, 0.12, 1.15 + Math.floor(i / 3) * 0.42);
        const b = mesh(basket, K.basket, 0, 0, 0); b.castShadow = true; grp.add(b);
        for (let k = 0; k < 3; k++) { const l = mesh(loaf, K.bread, (k - 1) * 0.09, 0.22 + (k % 2) * 0.05, (k % 2) * 0.06, 0, k); grp.add(l); }
        return grp;
    });
    const joint = sg('joint', () => { const c = new THREE.SphereGeometry(0.15, 8, 6); c.scale(1.5, 0.7, 1); return c; });
    bay(g, 'meat', 10, 3, i => mesh(joint, K.meat, -0.5 + (i % 5) * 0.25, 0.82 + Math.floor(i / 5) * 0.1, 1.55 + Math.floor(i / 5) * 0.35, 0, i * 0.7));
    const tomG = sg('tomato', () => { const c = new THREE.SphereGeometry(0.09, 7, 5); return c; });
    const K2 = storeMats(); K2.tom = K2.tom || new THREE.MeshStandardMaterial({ color: '#c8402c', roughness: 0.5 });
    bay(g, 'veg', 12, 2, i => {
        const grp = new THREE.Group(); grp.position.set(1.0 + (i % 4) * 0.38, 0, 1.02);
        if (i % 4 === 0 || i === 0) { /* crates along the front edge */ }
        const cr = mesh(sg('crate', () => new THREE.BoxGeometry(0.34, 0.16, 0.26)), mats().wood, 0, -0.08, 0); grp.add(cr);
        for (let k = 0; k < 4; k++) grp.add(mesh(tomG, i % 3 === 2 ? K2.sack : K2.tom, (k % 2 - 0.5) * 0.14, 0.04, (Math.floor(k / 2) - 0.5) * 0.1));
        grp.position.y = 0.12 + Math.floor(i / 4) * 0.2;
        return grp;
    });
    const fishG = sg('fish', () => { const c = new THREE.SphereGeometry(0.1, 8, 5); c.scale(2.6, 0.55, 0.9); return c; });
    bay(g, 'fish', 12, 2, i => mesh(fishG, K.fish, 1.45 + (i % 3) * 0.3, 0.8 + Math.floor(i / 6) * 0.07, 1.42 + (Math.floor(i / 3) % 2) * 0.62 + (i % 2) * 0.08, 0, 0.2 * (i % 3) - 0.2));
    return g;
};
B.armory = (s) => {
    const M = mats(), K = storeMats();
    const g = new THREE.Group();
    const wall = s === 'ay' ? M.sand : M.lime;
    g.add(block(5.0, 3.4, 3.8, wall, 0, 0, -0.9));
    g.add(merlons(5.0, 3.4, wall, s, 'x', 1.0)); g.add(merlons(5.0, 3.4, wall, s, 'x', -2.8));
    g.add(doorway(1.2, 2.2, 0, 1.02, 0, s));
    g.add(block(5.6, 0.12, 1.8, s === 'ay' ? M.sand : M.lime, 0, 0, 1.85));
    // three racks in the yard: bows hung on pegs, spears stood upright, swords on a bench
    g.add(block(1.5, 0.1, 0.1, M.wood, -1.8, 1.55, 1.6)); g.add(block(0.1, 1.6, 0.1, M.wood, -2.5, 0, 1.6)); g.add(block(0.1, 1.6, 0.1, M.wood, -1.1, 0, 1.6));
    const bowG = sg('bow', () => { const cv = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, 0.6, 0), new THREE.Vector3(0, 0, 0.3), new THREE.Vector3(0, -0.6, 0)); return new THREE.TubeGeometry(cv, 8, 0.025, 4); });
    bay(g, 'bow', 10, 1, i => mesh(bowG, K.bow, -2.4 + (i % 5) * 0.28, 0.9 - Math.floor(i / 5) * 0.06, 1.68 + Math.floor(i / 5) * 0.16));
    g.add(block(1.5, 0.1, 0.12, M.wood, 0, 1.2, 2.3)); g.add(block(1.5, 0.1, 0.12, M.wood, 0, 0.12, 2.0));
    const spearG = sg('spearS', () => { const a = new THREE.CylinderGeometry(0.018, 0.018, 2.3, 5); a.translate(0, 1.15, 0); return a; });
    const tipG = sg('tip', () => { const a = new THREE.ConeGeometry(0.04, 0.22, 5); a.translate(0, 2.4, 0); return a; });
    bay(g, 'spear', 10, 1, i => { const grp = new THREE.Group(); grp.position.set(-0.65 + i * 0.145, 0.12, 2.05); grp.rotation.x = -0.12; grp.add(mesh(spearG, M.wood, 0, 0, 0), mesh(tipG, K.steel, 0, 0, 0)); return grp; });
    g.add(block(1.4, 0.08, 0.7, M.wood, 1.85, 0.7, 2.0)); for (const x of [1.25, 2.45]) g.add(block(0.1, 0.7, 0.6, M.wood, x, 0, 2.0));
    const blade = sg('blade', () => new THREE.BoxGeometry(0.05, 0.02, 0.85));
    bay(g, 'sword', 10, 1, i => mesh(blade, K.steel, 1.3 + (i % 5) * 0.27, 0.8 + Math.floor(i / 5) * 0.03, 2.0 + Math.floor(i / 5) * 0.06, 0, Math.floor(i / 5) * 0.1));
    return g;
};
B.barracks = (s) => {
    const M = mats();
    const g = new THREE.Group();
    const wall = s === 'ay' ? M.sand : M.lime;
    g.add(block(7.4, 3.6, 3.0, wall, 0, 0, -1.4));
    if (s === 'ay') g.add(merlons(7.4, 3.6, wall, s, 'x', 0.0)); else g.add(roof(7.4, 3.0, 1.6, M.tile, 0, 3.6, -1.4));
    for (const x of [-2.4, 0, 2.4]) g.add(doorway(1.0, 2.0, x, 0.12, 0, s));
    // the yard: training posts and a rack of shields
    for (const x of [-2.5, -0.8, 0.9]) { g.add(cylinder(0.12, 0.12, 1.7, M.wood, x, 0, 1.7, 7)); g.add(block(0.8, 0.1, 0.1, M.wood, x, 1.3, 1.7)); }
    g.add(banner(s === 'ay' ? M.clothGreen : M.clothRed, 3.2, 0, 1.6, 4.2));
    return g;
};
// 24 Dec 2026: a curtain wall for a great castle: a battered stone foot wider than the wall, the wall itself,
// a moulded course under the walk and the parapet with merlons on both faces (one material, so a piece stays one
// draw call after merging). The height of the
// walk (4.6 m, where the archers stand) is unchanged.
B.wall = (s) => {
    const M = mats(), wall = s === 'ay' ? M.sand : M.lime;
    const g = new THREE.Group();
    g.add(block(2.04, 0.55, 2.7, wall));                  // foot
    g.add(block(2.04, 0.55, 2.42, wall, 0, 0.55, 0));      // battered step
    g.add(block(2.04, 4.6, 2.04, wall));
    g.add(block(2.04, 0.2, 2.3, wall, 0, 3.75, 0));        // course under the walk
    g.add(block(2.04, 0.16, 2.2, wall, 0, 4.44, 0));       // walk edge
    g.add(merlons(2.04, 4.6, wall, s, 'x', 0.86, 0.36));
    g.add(merlons(2.04, 4.6, wall, s, 'x', -0.86, 0.36));
    return g;
};
B.tower = (s) => {
    const M = mats(), wall = s === 'ay' ? M.sand : M.lime;
    const g = new THREE.Group();
    if (s === 'ay') {
        g.add(cylinder(2.1, 1.85, 8.0, wall, 0, 0, 0, 16));
        for (let i = 0; i < 10; i += 2) { const a = i / 10 * Math.PI * 2; const m = block(0.7, 0.7, 0.4, wall, Math.cos(a) * 1.7, 8, Math.sin(a) * 1.7, -a); g.add(m); }
    } else {
        g.add(block(4.0, 8.4, 4.0, wall));
        g.add(merlons(4, 8.4, wall, s, 'x', 1.8)); g.add(merlons(4, 8.4, wall, s, 'x', -1.8));
        g.add(merlons(4, 8.4, wall, s, 'z', 1.8)); g.add(merlons(4, 8.4, wall, s, 'z', -1.8));
    }
    for (const y of [3, 5.6]) g.add(block(0.2, 1.0, 0.05, M.dark, 0, y, s === 'ay' ? 1.88 : 2.02));
    g.add(banner(s === 'ay' ? M.clothGreen : M.clothRed, 0, 8.2, 0, 2.6));
    return g;
};
B.gate = (s) => {
    const M = mats(), wall = s === 'ay' ? M.sand : M.lime;
    const g = new THREE.Group();
    // a gatehouse: two flanking towers and an arched passage
    g.add(block(1.3, 6.4, 4.0, wall, -1.35, 0, 0)); g.add(block(1.3, 6.4, 4.0, wall, 1.35, 0, 0));
    g.add(block(1.4, 2.0, 4.0, wall, 0, 4.4, 0));
    g.add(merlons(4.0, 6.4, wall, s, 'x', 1.7, 0.5)); g.add(merlons(4.0, 6.4, wall, s, 'x', -1.7, 0.5));
    const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 4.02, 12, 1, false, 0, Math.PI), wall);
    arch.rotation.z = Math.PI / 2; arch.rotation.y = Math.PI / 2; arch.position.y = 4.35; g.add(arch);
    // an iron portcullis: a grid of bars with spiked feet, raised into the arch to open and dropped to shut,
    // with heavy timber doors behind it
    const iron = new THREE.MeshStandardMaterial({ color: '#3e3f42', metalness: 0.75, roughness: 0.45 });
    const port = new THREE.Group();
    for (let i = 0; i < 6; i++) { const bar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 3.7, 0.07), iron); bar.position.set(-0.6 + i * 0.24, 1.85, 0); bar.castShadow = true; port.add(bar); const sp = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 5), iron); sp.rotation.x = Math.PI; sp.position.set(-0.6 + i * 0.24, -0.08, 0); port.add(sp); }
    for (let k = 0; k < 6; k++) { const cross = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.06, 0.08), iron); cross.position.set(0, 0.35 + k * 0.62, 0); port.add(cross); }
    port.position.set(0, 0, 1.72); g.add(port);
    const doors = block(1.38, 3.6, 0.12, M.wood, 0, 0.0, 1.35); g.add(doors);
    g.userData.doors = doors; g.userData.port = port;
    return g;
};


// ---------------------------------------------------------------- heavy arms of the defence
// a mangonel: a timber frame, a throwing arm on an axle, a sling cup; the arm swings when it shoots
B.mangonel = (s) => {
    const M = mats();
    const g = new THREE.Group();
    g.add(block(3.4, 0.14, 3.4, s === 'ay' ? M.sand : M.lime, 0, 0, 0));
    for (const x of [-0.7, 0.7]) { g.add(block(0.22, 0.25, 3.0, M.wood, x, 0.14, 0)); const up = block(0.2, 1.9, 0.2, M.wood, x, 0.35, 0); g.add(up); const br = block(0.14, 1.6, 0.14, M.wood, x, 0.35, -0.7); br.rotation.x = 0.45; g.add(br); }
    g.add(block(1.6, 0.18, 0.18, M.wood, 0, 2.15, 0));
    const arm = new THREE.Group(); arm.position.set(0, 2.24, 0);
    const beam = block(0.16, 0.16, 3.4, M.wood, 0, -0.08, 0.4); arm.add(beam);
    const cup = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M.wood); cup.position.set(0, 0.1, 2.05); arm.add(cup);
    const stone = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 0), M.rock); stone.position.set(0, 0.18, 2.05); arm.add(stone);
    const weight = block(0.7, 0.6, 0.7, M.wood, 0, -0.65, -1.2); arm.add(weight);
    arm.rotation.x = -0.55;
    g.add(arm);
    for (let i = 0; i < 4; i++) { const r = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 0), M.rock); r.position.set(1.2, 0.3, -1 + i * 0.45); g.add(r); }
    g.userData.arm = arm; g.userData.ammo = stone;
    return g;
};
// the shipyard: a broad timber slipway on the shore with a hull on its stocks and a crane
B.shipyard = (s) => {
    const M = mats(), g = new THREE.Group();
    g.add(block(5.8, 0.16, 5.8, M.wood, 0, 0.08, 0));
    for (const x of [-2.6, 2.6]) for (const z of [-2.6, 0, 2.6]) g.add(block(0.22, 2.6, 0.22, M.dark, x, 1.3, z));
    g.add(block(5.6, 0.18, 0.2, M.wood, 0, 2.6, -2.6)); g.add(block(5.6, 0.18, 0.2, M.wood, 0, 2.6, 2.6));
    g.add(block(0.2, 0.18, 5.6, M.wood, -2.6, 2.6, 0)); g.add(block(0.2, 0.18, 5.6, M.wood, 2.6, 2.6, 0));
    const hull = block(1.6, 0.9, 4.2, M.wood, 0, 0.75, 0.2); g.add(hull);
    g.add(block(1.2, 0.5, 0.6, M.wood, 0, 1.0, 2.5)); g.add(block(0.12, 2.4, 0.12, M.dark, 0, 2.3, 0.4));
    g.add(block(0.14, 3.4, 0.14, M.dark, 2.2, 1.7, -2.2)); g.add(block(2.6, 0.12, 0.12, M.dark, 1.0, 3.35, -2.2));
    g.add(banner(s === 'ay' ? M.clothGreen : M.clothRed, -2.6, 2.7, -2.6, 1.6));
    return g;
};
// the catapult tower: a broad square tower of stone with a mangonel on its roof, built as one; only the engine turns
function siegeTowerRoof(s, weapon) {
    const M = mats(), wall = s === 'ay' ? M.sand : M.lime;
    const g = new THREE.Group();
    g.add(block(5.6, 5.2, 5.6, wall));
    g.add(merlons(5.6, 5.2, wall, s, 'x', 2.6)); g.add(merlons(5.6, 5.2, wall, s, 'x', -2.6));
    g.add(merlons(5.6, 5.2, wall, s, 'z', 2.6)); g.add(merlons(5.6, 5.2, wall, s, 'z', -2.6));
    for (const y of [1.6, 3.4]) for (const [x, z] of [[0, 2.82], [2.82, 0], [0, -2.82], [-2.82, 0]]) g.add(block(z ? 0.25 : 0.06, 0.9, z ? 0.06 : 0.25, M.dark, x, y, z));
    const top = B[weapon](s); top.name=weapon+'-roof-weapon'; top.position.y = 5.2; top.scale.setScalar(1.05);
    g.add(top);
    g.add(banner(s === 'ay' ? M.clothGreen : M.clothRed, 2.4, 5.2, 2.4, 2.2));
    g.userData.arm = top.userData.arm; g.userData.ammo = top.userData.ammo; g.userData.turn = top;
    return g;
}
B.mangtower=s=>siegeTowerRoof(s,'mangonel');
B.volleytower=s=>siegeTowerRoof(s,'springald');
// a ballista: a great crossbow on a turning stand
B.ballista = (s) => {
    const M = mats();
    const g = new THREE.Group();
    g.add(block(3.2, 0.14, 3.2, s === 'ay' ? M.sand : M.lime, 0, 0, 0));
    g.add(cylinder(0.25, 0.3, 1.1, M.wood, 0, 0.14, 0, 8));
    const head = new THREE.Group(); head.position.set(0, 1.25, 0);
    head.add(block(0.32, 0.22, 2.6, M.wood, 0, 0, 0));
    const bowGeo = new THREE.TorusGeometry(1.25, 0.06, 6, 18, Math.PI * 0.85);
    const bow = new THREE.Mesh(bowGeo, M.wood); bow.rotation.set(Math.PI / 2, 0, Math.PI * 0.075 + Math.PI); bow.position.set(0, 0.12, 0.65); bow.scale.set(1, 0.55, 1); head.add(bow);
    const bolt = cylinder(0.035, 0.035, 2.0, M.wood, 0, 0, 0, 6); bolt.rotation.x = Math.PI / 2; bolt.position.set(0, 0.2, 0.3); head.add(bolt);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3, 6), M.iron); tip.rotation.x = Math.PI / 2; tip.position.set(0, 0.2, 1.45); head.add(tip);
    head.add(block(0.5, 0.3, 0.3, M.wood, 0, -0.05, -1.2));
    g.add(head);
    for (let i = 0; i < 5; i++) { const b = cylinder(0.03, 0.03, 1.8, M.wood, -1.1 + i * 0.1, 0.15, -1.1, 5); b.rotation.x = Math.PI / 2; g.add(b); }
    g.userData.aim = head; g.userData.ammo = bolt;
    return g;
};
// a moat: a dug trench of muddy water with earth banks; it does not stop a man, it slows him
// a timber bridge section: a plank deck on two beams, carried by posts driven into the bed, with a low rail
B.bridge = (s) => {
    const M = mats(), g = new THREE.Group();
    const deck = block(2.76, 0.20, 2.05, M.wood, 0, 0.32, 0); deck.receiveShadow = true; g.add(deck);
    for (let i = 0; i < 5; i++) g.add(block(2.74, 0.024, 0.035, M.dark, 0, 0.43, -0.82 + i * 0.41));
    for (const x of [-1.02, 1.02]) {
        g.add(block(0.24, 0.25, 2.05, M.dark, x, 0.14, 0));
        g.add(block(0.22, 2.55, 0.35, M.dark, x, -1.17, 0));
        g.add(block(0.14, 0.21, 2.05, M.wood, x*1.25, 0.92, 0));
        for (const z of [-0.8, 0.8]) g.add(block(0.14, 0.7, 0.16, M.dark, x*1.25, 0.65, z));
    }
    for (const sign of [-1,1]) {
        const ramp = block(2.62, 0.16, 0.96, M.wood, 0, 0.23, sign*1.38);
        ramp.rotation.x = sign*.22; ramp.name = sign < 0 ? 'bridge-ramp-in' : 'bridge-ramp-out';
        ramp.visible = false; g.add(ramp);
    }
    return g;
};
B.moat = (s) => {
    // one square of a straight ditch: earth banks along both sides, deep blue water filling it edge to edge,
    // so the pieces join into one long rectangular moat
    const M = mats();
    const g = new THREE.Group();
    const pit = block(2.0, 0.06, 2.0, M.soil, 0, -0.04, 0); g.add(pit);
    const w = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 2.0), new THREE.MeshStandardMaterial({ color: '#2f6f8f', roughness: 0.08, metalness: 0.25 }));
    w.rotation.x = -Math.PI / 2; w.position.y = 0.035; g.add(w);
    for (const x of [-0.92, 0.92]) g.add(block(0.16, 0.16, 2.0, M.soil, x, 0, 0));
    return g;
};

// ---------------------------------------------------------------- siege engines on wheels
// the same engines as on the castle's platforms, but on a wheeled frame that the crew push
function wheels(g, M, w = 1.0, l = 1.2, r = 0.42) {
    for (const x of [-w, w]) for (const z of [-l, l]) {
        const wh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.14, 14), M.wood); wh.rotation.z = Math.PI / 2; wh.position.set(x, r, z); wh.castShadow = true; g.add(wh);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.18, 8), M.iron); hub.rotation.z = Math.PI / 2; hub.position.set(x, r, z); g.add(hub);
        for (let k = 0; k < 3; k++) { const sp = block(0.05, r * 1.8, 0.05, M.wood, x, r - r * 0.9, z); sp.rotation.x = k * Math.PI / 3; sp.position.y = r; sp.geometry.translate(0, -r * 0.9, 0); g.add(sp); }
    }
    g.userData.wheels = g.children.filter(c => c.geometry && c.geometry.type === 'CylinderGeometry' && c.rotation.z);
}
function onWheels(make, M) {
    const g = make('ay');
    g.remove(g.children[0]);                       // no stone platform
    const lift = new THREE.Group(); lift.position.y = 0.42;
    while (g.children.length) lift.add(g.children[0]);
    const out = new THREE.Group(); out.add(lift); out.userData = g.userData;
    out.add(block(1.9, 0.14, 2.9, M.wood, 0, 0.42, 0));
    wheels(out, M);
    return out;
}
B.cartMangonel = () => onWheels(B.mangonel, mats());
B.cartBallista = () => onWheels(B.ballista, mats());
// the springald: a frame with a rack of a dozen arrows let fly together
B.springald = () => {
    const M = mats();
    const g = new THREE.Group();
    g.add(block(1.9, 0.14, 2.6, M.wood, 0, 0.42, 0));
    wheels(g, M, 1.0, 1.0);
    for (const x of [-0.75, 0.75]) g.add(block(0.14, 1.3, 0.14, M.wood, x, 0.56, -0.3));
    const head = new THREE.Group(); head.position.set(0, 1.55, 0);
    head.add(block(1.7, 0.6, 0.18, M.wood, 0, -0.3, 0.2));
    const bolts = new THREE.Group();
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
        const b = cylinder(0.02, 0.02, 1.2, M.wood, -0.5 + c * 0.25, -0.2 + r * 0.18, -0.4, 5); b.rotation.x = Math.PI / 2; b.position.z = 0.2; bolts.add(b);
        const t = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 5), M.iron); t.rotation.x = Math.PI / 2; t.position.set(-0.5 + c * 0.25, -0.2 + r * 0.18, 0.85); bolts.add(t);
    }
    head.add(bolts);
    const arm = block(0.12, 1.1, 0.12, M.wood, 0, -0.55, -0.5); arm.rotation.x = 0.4; head.add(arm);
    g.add(head);
    g.userData.aim = head; g.userData.ammo = bolts;
    return g;
};

// a vegetable garden: rows of leafy plants on tilled soil, tomatoes reddening as the season goes
B.garden = (s) => {
    const M = mats();
    const g = new THREE.Group();
    g.add(block(5.6, 0.1, 5.6, M.soil, 0, -0.05, 0));
    const crop = new THREE.Group(), fruitG = new THREE.Group();
    const leafG = new THREE.IcosahedronGeometry(0.26, 1); leafG.scale(1, 0.7, 1); leafG.translate(0, 0.2, 0);
    const leafMat = new THREE.MeshStandardMaterial({ color: '#4f7a2e', roughness: 0.9 });
    const tomMat = new THREE.MeshStandardMaterial({ color: '#c0392b', roughness: 0.5 });
    const rows = 6, per = 9;
    const leaves = new THREE.InstancedMesh(leafG, leafMat, rows * per), toms = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 6, 5), tomMat, rows * per * 3);
    const m4 = new THREE.Matrix4();
    let n = 0, t = 0;
    for (let r = 0; r < rows; r++) for (let c = 0; c < per; c++) {
        const x = -2.3 + r * 0.92, z = -2.4 + c * 0.6;
        m4.makeTranslation(x, 0.02, z); leaves.setMatrixAt(n++, m4);
        if (r % 2 === 0) for (let k = 0; k < 3; k++) { m4.makeTranslation(x + Math.cos(k * 2.1) * 0.2, 0.28 + (k % 2) * 0.08, z + Math.sin(k * 2.1) * 0.2); toms.setMatrixAt(t++, m4); }
    }
    toms.count = t;
    leaves.castShadow = true;
    crop.add(leaves); fruitG.add(toms);
    g.add(crop, fruitG);
    // a few stakes and a basket at the end of the rows
    for (let r = 0; r < rows; r += 2) g.add(block(0.04, 0.7, 0.04, M.wood, -2.3 + r * 0.92, 0, -2.75));
    const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.3, 10), M.wood); basket.position.set(2.5, 0.15, 2.5); g.add(basket);
    g.userData.crop = crop; g.userData.fruit = fruitG; g.userData.fruitMat = tomMat; g.userData.leafy = true;
    return g;
};
// a house of prayer: a small mosque with a dome and minaret, or a chapel with a bell gable
B.worship = (s, plainRoof=false) => {
    const M = mats();
    const g = new THREE.Group();
    const wall = s === 'ay' ? M.plasterA : M.lime;
    g.add(block(5.0, 3.2, 4.4, wall, 0, 0, -0.2));
    if (s === 'ay') {
        g.add(dome(plainRoof?1.45:1.6, M.plasterA, 0, 3.2, -0.2, plainRoof?.57:.9));
        g.add(cylinder(0.45, 0.4, 6.6, wall, 2.1, 0, -1.9, 12));
        g.add(cylinder(0.55, 0.55, 0.3, M.wood, 2.1, 5.2, -1.9, 12));
        g.add(dome(plainRoof?.35:.42, M.plasterA, 2.1, 6.6, -1.9, plainRoof?.57:1.3));
        if(!plainRoof)g.add(cylinder(0.03, 0.03, 0.5, M.gold, 2.1, 7.1, -1.9, 6));
    } else {
        g.add(roof(5.0, 4.4, 2.0, M.tile, 0, 3.2, -0.2));
        g.add(block(1.2, 2.4, 0.5, wall, 0, 4.4, 2.0));
        g.add(block(0.12, 0.7, 0.1, M.dark, 0, 6.8, 2.0)); g.add(block(0.45, 0.12, 0.1, M.dark, 0, 7.15, 2.0));
    }
    g.add(doorway(1.2, 2.1, 0, 2.02, 0, s));
    return g;
};

// the stable: a long stall under a roof, a horse or two looking out, hay and a trough
B.stable = (s) => {
    const M = mats();
    const g = new THREE.Group();
    g.add(block(5.4, 0.1, 3.6, M.soil, 0, -0.04, 0));
    for (const x of [-2.5, -0.8, 0.8, 2.5]) { g.add(block(0.16, 2.2, 0.16, M.wood, x, 0, 1.4)); g.add(block(0.16, 2.6, 0.16, M.wood, x, 0, -1.6)); }
    const r = block(5.6, 0.12, 3.6, s === 'ay' ? M.thatch : M.tile, 0, 2.4, -0.1); r.rotation.x = -0.12; g.add(r);
    g.add(block(5.2, 1.2, 0.12, M.wood, 0, 0, -1.6));
    for (const x of [-1.6, 0, 1.6]) g.add(block(0.08, 1.1, 2.4, M.wood, x + 0.8, 0, -0.3));
    const hc = ['#6b4a32', '#3a2a1e', '#c9b9a0'];
    for (let i = 0; i < 3; i++) {
        const hm = new THREE.MeshStandardMaterial({ color: hc[i], roughness: 0.8 });
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), hm); body.scale.set(0.9, 1, 2.1); body.position.set(-1.6 + i * 1.6, 1.2, -0.4); g.add(body);
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 0.8, 8), hm); neck.position.set(-1.6 + i * 1.6, 1.6, 0.45); neck.rotation.x = 0.6; g.add(neck);
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.5), hm); head.position.set(-1.6 + i * 1.6, 1.85, 0.8); head.rotation.x = 0.4; g.add(head);
    }
    g.add(block(1.6, 0.4, 0.5, M.wood, -1.4, 0, 2.0));
    const hay = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.9, 10), M.wheat); hay.rotation.z = Math.PI / 2; hay.position.set(1.6, 0.5, 2.0); g.add(hay);
    return g;
};
// the potter of fire pots: clay jars filled with naphtha and sealed, stacked by a small kiln
B.potter = (s) => workshop(s, (g, M) => {
    g.add(cylinder(0.55, 0.4, 1.1, M.brick, -1.0, 0, 1.3, 10));
    const glow = new THREE.Mesh(new THREE.CircleGeometry(0.3, 10), M.fire); glow.rotation.x = -Math.PI / 2; glow.position.set(-1.0, 1.12, 1.3); g.add(glow);
    g.userData.fire = glow;
    for (let i = 0; i < 6; i++) { const j = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), M.clay); j.scale.y = 1.25; j.position.set(0.2 + (i % 3) * 0.32, 0.98 + Math.floor(i / 3) * 0.3, 1.4); g.add(j); }
    smokeSpot(g, -1.0, 1.6, 1.3);
});

// a fishing jetty: planks on posts running out over the water, nets drying on a frame
B.dock = (s) => {
    const M = mats();
    const g = new THREE.Group();
    g.add(block(3.6, 0.12, 3.6, M.wood, 0, 0.05, 0));
    const pier = block(1.4, 0.12, 5.0, M.wood, 0, 0.1, -3.6); g.add(pier);
    for (const z of [-1.6, -3.4, -5.4]) for (const x of [-0.6, 0.6]) g.add(cylinder(0.08, 0.08, 1.8, M.wood, x, -1.6, z, 6));
    for (const x of [-1.4, 1.4]) g.add(block(0.08, 1.8, 0.08, M.wood, x, 0, 1.4));
    g.add(block(2.9, 0.06, 0.06, M.wood, 0, 1.75, 1.4));
    const net = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.4, 8, 4), new THREE.MeshStandardMaterial({ color: '#8a7a5a', roughness: 1, wireframe: true, side: THREE.DoubleSide }));
    net.position.set(0, 1.05, 1.4); g.add(net);
    for (let i = 0; i < 3; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.2, 0.35, 10), M.wood); b.position.set(-1.1 + i * 0.5, 0.3, -0.6); g.add(b); }
    return g;
};
// a sheepfold: a low stone wall round a pen, a shelter and a trough
B.sheepfold = (s) => {
    const M = mats();
    const g = new THREE.Group();
    const wall = s === 'ay' ? M.sand : M.lime;
    g.add(block(7.4, 0.06, 7.4, M.soil, 0, -0.02, 0));
    for (const [x, z, w, d] of [[0, -3.6, 7.4, 0.3], [-3.6, 0, 0.3, 7.4], [3.6, 0, 0.3, 7.4], [-2.4, 3.6, 2.6, 0.3], [2.4, 3.6, 2.6, 0.3]]) g.add(block(w, 0.7, d, wall, x, 0, z));
    const sh = house(s, 2.4, 2.2, 1.8, { thatch: true }); sh.position.set(-2.0, 0, -2.0); sh.scale.setScalar(0.8); g.add(sh);
    g.add(block(1.6, 0.35, 0.4, M.wood, 2.0, 0, -2.8));
    return g;
};

// the ram: a roofed frame on four wheels, a great iron-capped log hung on chains inside
B.ram = () => {
    const M = mats();
    const g = new THREE.Group();
    g.add(block(1.8, 0.14, 3.4, M.wood, 0, 0.42, 0));
    wheels(g, M, 1.0, 1.25);
    for (const x of [-0.82, 0.82]) for (const z of [-1.5, 0, 1.5]) g.add(block(0.14, 1.5, 0.14, M.wood, x, 0.56, z));
    // a pitched roof of hides, wet against fire
    const hide = new THREE.MeshStandardMaterial({ color: '#6b4a30', roughness: 1 });
    for (const s of [-1, 1]) { const r = block(1.15, 0.08, 3.7, hide, s * 0.48, 2.25, 0); r.rotation.z = s * -0.62; g.add(r); }
    const log = new THREE.Group(); log.position.set(0, 1.35, 0);
    const trunk = cylinder(0.2, 0.2, 3.9, M.wood, 0, 0, 0, 10); trunk.geometry.translate(0, -1.95, 0); trunk.rotation.x = Math.PI / 2;
    log.add(trunk);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.5, 8), M.iron); cap.rotation.x = Math.PI / 2; cap.position.z = 2.15; log.add(cap);
    for (const z of [-0.8, 0.8]) { const ch = block(0.04, 0.8, 0.04, M.iron, 0, 0.05, z); log.add(ch); }
    g.add(log);
    g.userData.log = log;
    return g;
};
// the siege tower: three storeys of timber on wheels, covered in hides, a drawbridge at the top
B.siegetower = () => {
    const M = mats();
    const g = new THREE.Group();
    g.add(block(2.6, 0.16, 2.6, M.wood, 0, 0.42, 0));
    wheels(g, M, 1.35, 1.0, 0.48);
    const hide = new THREE.MeshStandardMaterial({ color: '#7a5636', roughness: 1 });
    for (let s = 0; s < 3; s++) {
        const y = 0.58 + s * 2.0, w = 2.4 - s * 0.18;
        g.add(block(w, 1.9, w, hide, 0, y, 0));
        g.add(block(w + 0.12, 0.12, w + 0.12, M.wood, 0, y + 1.9, 0));
        for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(block(0.14, 2.0, 0.14, M.wood, x * w / 2, y, z * w / 2));
    }
    // arrow slits and the bridge folded up against the front
    for (let s = 0; s < 3; s++) g.add(block(0.5, 0.18, 0.05, M.dark, 0, 1.4 + s * 2.0, 1.22 - s * 0.09));
    const bridge = new THREE.Group(); bridge.position.set(0, 6.6, 1.0);
    bridge.add(block(1.6, 1.9, 0.1, M.wood, 0, 0, 0));
    g.add(bridge); g.userData.bridge = bridge;
    // merlons on the top deck
    for (const [x, z] of [[-0.9, -0.9], [0, -0.9], [0.9, -0.9], [-0.9, 0.9], [0.9, 0.9]]) g.add(block(0.34, 0.45, 0.34, M.wood, x, 6.64, z));
    return g;
};
// ladders carried by two men; set against a wall they stay there
B.ladder = () => {
    const M = mats();
    const g = new THREE.Group();
    const lad = new THREE.Group(); lad.position.set(0, 1.45, 0);
    for (const x of [-0.28, 0.28]) { const r = cylinder(0.045, 0.045, 5.4, M.wood, x, 0, 0, 6); r.geometry.translate(0, -2.7, 0); r.rotation.x = Math.PI / 2; lad.add(r); }
    for (let i = 0; i < 12; i++) { const r = cylinder(0.03, 0.03, 0.56, M.wood, -0.28, 0, -2.5 + i * 0.44, 5); r.rotation.z = Math.PI / 2; r.position.x = 0.28; lad.add(r); }
    g.add(lad); g.userData.ladder = lad;
    return g;
};

// the caravanserai: a walled yard with an arched gate, a shaded gallery, bales and a trough for the camels
B.khan = (s) => {
    const M = mats();
    const g = new THREE.Group();
    const wall = s === 'ay' ? M.sand : M.lime;
    g.add(block(5.8, 0.06, 5.8, M.soil, 0, -0.02, 0));
    for (const [x, z, w, d] of [[0, -2.8, 5.8, 0.4], [-2.8, 0, 0.4, 5.8], [2.8, 0, 0.4, 5.8], [-1.9, 2.8, 2.0, 0.4], [1.9, 2.8, 2.0, 0.4]]) g.add(block(w, 2.0, d, wall, x, 0, z));
    g.add(block(1.9, 0.6, 0.5, wall, 0, 2.0, 2.8));
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.16, 6, 12, Math.PI), wall); arch.position.set(0, 2.0, 2.8); g.add(arch);
    const shade = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.8), M.cloth); shade.rotation.x = -Math.PI / 2 + 0.25; shade.position.set(0, 1.9, -1.9); g.add(shade);
    for (const x of [-2.2, -0.7, 0.7, 2.2]) g.add(block(0.12, 1.9, 0.12, M.wood, x, 0, -1.1));
    for (let i = 0; i < 5; i++) { const b = block(0.7, 0.5, 0.5, i % 2 ? M.cloth : M.wood, -1.8 + i * 0.85, 0, -2.2); g.add(b); }
    g.add(block(1.6, 0.35, 0.45, M.wood, 1.6, 0, 1.4));
    return g;
};

const buildingQuery = new URLSearchParams(location.search);
// Test 228: online matches and raids (mode=raid, online, oncastle+mode) drew the old keep and houses while the
// castle itself used the new ones. Every mode of the full game now uses the same new building art.
const buildingReview = /^https:\/\/(appassets\.androidplatform\.net|(www\.)?boxgames\.online)$/.test(location.origin) && !buildingQuery.has('story');
export const BUILDERS = B;
export function makeGranaryStock() { return B.granary('ay',true); }
export function makeBuilding(kind, style, plainDistrictRoofs=false, tier=1, useTestDefenderArt=false) {
    const preview=(buildingReview||useTestDefenderArt) && style==='ay' && (kind==='house'||kind==='keep');
    const g = preview ? makeReviewBuilding(kind,tier) : kind==='worship'?B.worship(style,plainDistrictRoofs):(B[kind] || B.house)(style);
    if(preview && kind==='house') smokeSpot(g,-.60,3.71,-.54);
    if(preview && kind==='keep'){
        const fl=banner(mats().linen||mats().plasterA,-2.36,5.90,-1.00,1.55);
        g.add(fl);g.userData.flags=[fl.userData.flag];
    }
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    return g;
}
export function releaseBuildingAssets(root) {
    // The model kit shares textures, palettes and stock geometry between buildings. Never release these.
    const shared = new Set([...Object.values(MAT || {}), ...Object.values(SM || {}), ...Object.values(SG), ...reviewBuildingMaterials(), ...tierFinishMaterials()]);
    const own = new Set();
    root.traverse(o => {
        if (!o.isMesh) return;
        if (o.geometry && !shared.has(o.geometry)) own.add(o.geometry);
        for (const mat of (Array.isArray(o.material) ? o.material : [o.material])) if (mat && !shared.has(mat)) own.add(mat);
    });
    for (const resource of own) resource.dispose();
}
export function materials() { return mats(); }
