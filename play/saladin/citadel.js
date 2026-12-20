// The citadel from the 3D spike, carried into the game scene.
import * as THREE from './three.module.js?v=b140-box-recovery3';

function canvasTexture(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
}

function noise(ctx, w, h, amount, alpha) {
    const img = ctx.getImageData(0, 0, w, h);
    for (let i = 0; i < img.data.length; i += 4) {
        const n = (Math.random() - 0.5) * amount;
        img.data[i] += n;
        img.data[i + 1] += n;
        img.data[i + 2] += n;
    }
    ctx.putImageData(img, 0, 0);
    if (alpha) {
        ctx.fillStyle = `rgba(255,255,255,${alpha})`;
        ctx.fillRect(0, 0, w, h);
    }
}

const sandTexture = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#d3b586';
    ctx.fillRect(0, 0, w, h);
    // dune bands
    for (let i = 0; i < 26; i++) {
        ctx.strokeStyle = `rgba(${180 + Math.random() * 40},${150 + Math.random() * 30},${110 + Math.random() * 30},0.25)`;
        ctx.lineWidth = 2 + Math.random() * 8;
        ctx.beginPath();
        const y = Math.random() * h;
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(w * 0.3, y + 30, w * 0.6, y - 30, w, y + 10);
        ctx.stroke();
    }
    noise(ctx, w, h, 26, 0);
});
sandTexture.repeat.set(10, 10);

// one tile of masonry: 8 courses, blocks with real value spread, dark joints, staining
const STONE_ROWS = 8;
const STONE_BLOCK = 80;

const stoneTexture = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#6b563d';      // joint / mortar shows through the gaps
    ctx.fillRect(0, 0, w, h);
    const rowH = h / STONE_ROWS;
    for (let r = 0; r < STONE_ROWS; r++) {
        const offset = (r % 2) * (STONE_BLOCK / 2);
        for (let x = -STONE_BLOCK; x < w + STONE_BLOCK; x += STONE_BLOCK) {
            const shade = 0.60 + Math.random() * 0.58;   // per-block value spread
            const warm = 0.94 + Math.random() * 0.12;
            ctx.fillStyle = `rgb(${Math.round(198 * shade * warm)},${Math.round(180 * shade)},${Math.round(148 * shade)})`;
            ctx.fillRect(x + offset + 2.5, r * rowH + 2.5, STONE_BLOCK - 5, rowH - 5);
            // a worn highlight along the top edge of each block
            ctx.fillStyle = `rgba(255,244,222,${0.05 + Math.random() * 0.07})`;
            ctx.fillRect(x + offset + 2.5, r * rowH + 2.5, STONE_BLOCK - 5, 3);
        }
    }
    // soot / damp streaks running down the face
    for (let i = 0; i < 16; i++) {
        const x = Math.random() * w;
        const wdt = 6 + Math.random() * 26;
        const grd = ctx.createLinearGradient(0, 0, 0, h);
        grd.addColorStop(0, `rgba(70,54,38,${0.10 + Math.random() * 0.12})`);
        grd.addColorStop(1, 'rgba(70,54,38,0)');
        ctx.fillStyle = grd;
        ctx.fillRect(x, Math.random() * h * 0.5, wdt, h);
    }
    noise(ctx, w, h, 30, 0);
});

// matching height map so the joints and block edges catch the light
const stoneBump = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#3a3a3a';
    ctx.fillRect(0, 0, w, h);
    const rowH = h / STONE_ROWS;
    for (let r = 0; r < STONE_ROWS; r++) {
        const offset = (r % 2) * (STONE_BLOCK / 2);
        for (let x = -STONE_BLOCK; x < w + STONE_BLOCK; x += STONE_BLOCK) {
            const v = 190 + Math.random() * 50;
            ctx.fillStyle = `rgb(${v},${v},${v})`;
            ctx.fillRect(x + offset + 2.5, r * rowH + 2.5, STONE_BLOCK - 5, rowH - 5);
        }
    }
    noise(ctx, w, h, 24, 0);
});

// the rock the castle sits on: rougher, darker, cracked, nothing like the sand
const rockTexture = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#8a7556';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 220; i++) {
        const v = 0.7 + Math.random() * 0.55;
        ctx.fillStyle = `rgba(${Math.round(150 * v)},${Math.round(128 * v)},${Math.round(96 * v)},0.55)`;
        const s = 8 + Math.random() * 46;
        ctx.beginPath();
        ctx.ellipse(Math.random() * w, Math.random() * h, s, s * (0.4 + Math.random() * 0.5), Math.random() * 3, 0, 6.3);
        ctx.fill();
    }
    for (let i = 0; i < 40; i++) {   // cracks
        ctx.strokeStyle = `rgba(58,45,32,${0.3 + Math.random() * 0.4})`;
        ctx.lineWidth = 1 + Math.random() * 2;
        ctx.beginPath();
        let x = Math.random() * w, y = Math.random() * h;
        ctx.moveTo(x, y);
        for (let k = 0; k < 4; k++) { x += (Math.random() - 0.5) * 70; y += 20 + Math.random() * 40; ctx.lineTo(x, y); }
        ctx.stroke();
    }
    noise(ctx, w, h, 34, 0);
});

const rockBump = canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#8c8c8c';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
        const v = 90 + Math.random() * 140;
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        const s = 6 + Math.random() * 34;
        ctx.beginPath();
        ctx.ellipse(Math.random() * w, Math.random() * h, s, s * 0.6, Math.random() * 3, 0, 6.3);
        ctx.fill();
    }
    noise(ctx, w, h, 30, 0);
});

const sandMaterial = new THREE.MeshStandardMaterial({ map: sandTexture, roughness: 0.95, metalness: 0 });
const rockMaterial = new THREE.MeshStandardMaterial({
    map: rockTexture, bumpMap: rockBump, bumpScale: 0.14, color: '#7e6a4a', roughness: 1, metalness: 0,
});
// the plateau is a wide cylinder: repeat the rock around it so it does not stretch into bands
rockTexture.repeat.set(45, 4.4);
rockBump.repeat.set(45, 4.4);
// dark stone for the seams, the walk behind the merlons and the undersides of overhangs
const aoMaterial = new THREE.MeshStandardMaterial({ color: '#5b4a33', roughness: 1, metalness: 0 });

// a masonry material whose blocks stay roughly the same size on every piece
function stoneMaterialFor(w, h, tint = '#cbb08a') {
    const map = stoneTexture.clone();
    map.needsUpdate = true;
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(Math.max(1, w / 4.2), Math.max(1, h / 4.2));
    const bump = stoneBump.clone();
    bump.needsUpdate = true;
    bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
    bump.repeat.copy(map.repeat);
    return new THREE.MeshStandardMaterial({
        map, bumpMap: bump, bumpScale: 0.055, color: tint, roughness: 0.88, metalness: 0,
    });
}

const stoneMaterial = stoneMaterialFor(4.2, 4.2, '#c4ad8e');

// ---------------------------------------------------------------- ground



// ---------------------------------------------------------------- citadel

function merlonRing(group, radius, y, count, size = 0.5) {
    const geo = new THREE.BoxGeometry(size, size * 1.1, size);
    const mesh = new THREE.InstancedMesh(geo, stoneMaterial, count);
    const m = new THREE.Matrix4();
    for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        m.makeTranslation(Math.cos(a) * radius, y, Math.sin(a) * radius);
        mesh.setMatrixAt(i, m);
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
}

function buildCitadel() {
    const g = new THREE.Group();
    const wallH = 3.2;
    const half = 7.6;

    // curtain walls: four sides, thick, with a walk on top
    const wallMat = stoneMaterialFor(half * 2, wallH, '#c6b091');
    for (let i = 0; i < 4; i++) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(half * 2, wallH, 0.7), wallMat);
        const a = (i * Math.PI) / 2;
        wall.position.set(Math.sin(a) * half, wallH / 2 + 1.2, Math.cos(a) * half);
        wall.rotation.y = a;
        wall.castShadow = true;
        wall.receiveShadow = true;
        g.add(wall);
        // dark seam where the wall meets the rock and the courtyard floor
        const seam = new THREE.Mesh(new THREE.BoxGeometry(half * 2 + 0.06, 0.55, 0.92), aoMaterial);
        seam.position.set(Math.sin(a) * half, 1.53, Math.cos(a) * half);
        seam.rotation.y = a;
        seam.receiveShadow = true;
        g.add(seam);
        // shadow line at the foot of the crenellation row
        const foot = new THREE.Mesh(new THREE.BoxGeometry(half * 2, 0.3, 0.52), aoMaterial);
        foot.position.set(Math.sin(a) * half, wallH + 1.34, Math.cos(a) * half);
        foot.rotation.y = a;
        g.add(foot);
        // crenellations along the top
        for (let k = -6; k <= 6; k++) {
            const m = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.6, 0.45), stoneMaterial);
            m.position.set(
                Math.sin(a) * half + Math.cos(a) * k * 1.1,
                wallH + 1.5,
                Math.cos(a) * half - Math.sin(a) * k * 1.1,
            );
            m.rotation.y = a;
            m.castShadow = true;
            g.add(m);
        }
    }

    // round towers at the corners
    const towerPositions = [
        [half, half], [half, -half], [-half, -half],
    ];
    for (const [x, z] of towerPositions) {
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.6, 5.6, 18), stoneMaterialFor(9.6, 5.6, '#bda684'));
        drum.position.set(x, 4, z);
        drum.castShadow = true;
        drum.receiveShadow = true;
        g.add(drum);
        // dark seam at the foot of the drum
        const base = new THREE.Mesh(new THREE.CylinderGeometry(1.64, 1.7, 0.34, 18), aoMaterial);
        base.position.set(x, 1.36, z);
        g.add(base);
        // projecting gallery under the parapet
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(1.72, 1.66, 0.5, 18), stoneMaterialFor(10.6, 0.5, '#bfa077'));
        ring.position.set(x, 6.4, z);
        ring.castShadow = true;
        g.add(ring);
        // the overhang throws the gallery into shade
        const under = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 0.16, 18), aoMaterial);
        under.position.set(x, 6.12, z);
        g.add(under);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.62, 0.3, 18), stoneMaterial);
        cap.position.set(x, 6.95, z);
        cap.receiveShadow = true;
        g.add(cap);
        merlonRing(g, 1.55, 7.3, 14, 0.42);
        const grp = new THREE.Group();
        grp.position.set(x, 0, z);
        g.add(grp);
    }

    // gatehouse on the south face, with a pointed arch
    const gate = new THREE.Group();
    gate.position.set(0, 0, half);
    const block = new THREE.Mesh(new THREE.BoxGeometry(4.4, 6.4, 1.5), stoneMaterialFor(4.4, 6.4, '#c1ab8b'));
    block.position.y = 4.4;
    block.castShadow = true;
    block.receiveShadow = true;
    gate.add(block);
    // shade in the gate recess
    const recess = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.6, 0.3), aoMaterial);
    recess.position.set(0, 3.0, 0.62);
    gate.add(recess);

    const archShape = new THREE.Shape();
    archShape.moveTo(-1.05, 0);
    archShape.lineTo(-1.05, 1.7);
    archShape.quadraticCurveTo(0, 3.4, 1.05, 1.7);
    archShape.lineTo(1.05, 0);
    archShape.lineTo(-1.05, 0);
    const arch = new THREE.Mesh(
        new THREE.ExtrudeGeometry(archShape, { depth: 0.05, bevelEnabled: false }),
        new THREE.MeshStandardMaterial({ color: '#241a12', roughness: 1 }),
    );
    arch.position.set(0, 1.2, 0.74);
    gate.add(arch);
    // a planked door so the gate reads as a gate and not a hole
    const door = new THREE.Mesh(
        new THREE.BoxGeometry(1.92, 3.05, 0.08),
        new THREE.MeshStandardMaterial({ color: '#4a3524', roughness: 0.9, metalness: 0 }),
    );
    door.position.set(0, 2.72, 0.80);
    door.castShadow = true;
    gate.add(door);
    for (const y of [2.05, 3.35]) {
        const strap = new THREE.Mesh(
            new THREE.BoxGeometry(2.0, 0.13, 0.06),
            new THREE.MeshStandardMaterial({ color: '#2e2a25', roughness: 0.7, metalness: 0.5 }),
        );
        strap.position.set(0, y, 0.85);
        gate.add(strap);
    }

    for (const side of [-1, 1]) {
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1, 5.4, 14), stoneMaterialFor(6.2, 5.4, '#bda684'));
        drum.position.set(side * 2.5, 4, 0.2);
        drum.castShadow = true;
        gate.add(drum);
        merlonRing(gate, 1, 7.4, 9, 0.34);
    }
    g.add(gate);

    // keep inside the walls
    const keep = new THREE.Mesh(new THREE.BoxGeometry(4.6, 6.2, 4.6), stoneMaterialFor(4.6, 6.2, '#bfa987'));
    keep.position.set(-0.6, 4.3, -0.8);
    keep.castShadow = true;
    keep.receiveShadow = true;
    g.add(keep);
    const upper = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.6, 2.8), stoneMaterialFor(2.8, 2.6, '#c6b094'));
    upper.position.set(-0.6, 8.7, -0.8);
    upper.castShadow = true;
    upper.receiveShadow = true;
    g.add(upper);
    // the step from keep to tower block casts a shadow onto the keep roof
    const stepShade = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.2, 3.2), aoMaterial);
    stepShade.position.set(-0.6, 7.44, -0.8);
    g.add(stepShade);

    // a low hall along the inside of the west wall
    const hall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.2, 5), stoneMaterial);
    hall.position.set(-6.2, 2.3, 1.2);
    hall.castShadow = true;
    hall.receiveShadow = true;
    g.add(hall);

    // banner
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 6), new THREE.MeshStandardMaterial({ color: '#6a5540' }));
    pole.position.set(-0.6, 11.2, -0.8);
    g.add(pole);
    const flag = new THREE.Mesh(
        new THREE.PlaneGeometry(1.5, 0.85),
        new THREE.MeshStandardMaterial({ color: '#c8a13a', side: THREE.DoubleSide, roughness: 0.8 }),
    );
    flag.position.set(0.15, 12, -0.8);
    g.add(flag);

    return g;
}

// the outcrop: a drum pushed around by noise so its outline and face are not a cut slab
function rockGeometry() {
    const g = new THREE.CylinderGeometry(12.6, 20.5, 5.6, 56, 14);
    const pos = g.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const base = new THREE.Color('#8a7452');
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
        const r = Math.hypot(x, z);
        const a = Math.atan2(z, x);
        // three noise octaves around the drum plus one up the face
        const n = Math.sin(a * 3.0 + 0.7) * 0.62
                + Math.sin(a * 7.0 - 1.2) * 0.34
                + Math.sin(a * 13.0 + 2.1) * 0.20
                + Math.sin(a * 23.0 + 0.3) * 0.10
                + Math.sin(y * 11.0 + a * 5.0) * 0.16;
        if (r > 4.2) {                       // side wall and the top rim, not the flat cap
            const t = Math.min(1, Math.max(0, (2.8 - y) / 5.6));   // 0 at the top rim
            const k = 1 + (n * 0.055 + 0.02) * (0.45 + 0.55 * t);
            pos.setX(i, x * k);
            pos.setZ(i, z * k);
            if (t > 0) pos.setY(i, y + Math.sin(a * 9.0 + 1.4) * 0.10 * t);
        }
        const shade = 0.70 + 0.50 * (0.5 + 0.5 * Math.sin(a * 5.0 + y * 7.0));
        col[i * 3] = base.r * shade;
        col[i * 3 + 1] = base.g * shade;
        col[i * 3 + 2] = base.b * shade;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
}

const rockSide = new THREE.MeshStandardMaterial({
    map: rockTexture, bumpMap: rockBump, bumpScale: 0.16, vertexColors: true, roughness: 1, metalness: 0,
});

export function citadelScene() {
    const g = new THREE.Group();
    // the top of the outcrop is a darker, flatter rock than the cliff face
    const topRock = rockMaterial.clone();
    topRock.map = rockTexture.clone();
    topRock.map.needsUpdate = true;
    topRock.map.wrapS = topRock.map.wrapT = THREE.RepeatWrapping;
    topRock.map.repeat.set(5, 5);
    topRock.bumpMap = rockBump.clone();
    topRock.bumpMap.needsUpdate = true;
    topRock.bumpMap.wrapS = topRock.bumpMap.wrapT = THREE.RepeatWrapping;
    topRock.bumpMap.repeat.set(5, 5);
    topRock.color = new THREE.Color('#5f4d36');
    const plateau = new THREE.Mesh(rockGeometry(), [rockSide, topRock, topRock]);
    plateau.position.y = -1.6;   // rock runs 4.4 m below the sand: no underside from any orbit angle
    plateau.rotation.y = Math.PI / 8;
    plateau.castShadow = true;
    plateau.receiveShadow = true;
    g.add(plateau);
    // the courtyard floor is trodden sand, not rock: a different value from the cliff face
    const yard = sandMaterial.clone();
    yard.map = sandTexture.clone();
    yard.map.needsUpdate = true;
    yard.map.wrapS = yard.map.wrapT = THREE.RepeatWrapping;
    yard.map.repeat.set(7, 7);
    yard.color = new THREE.Color('#a98a5e');
    yard.roughness = 1;
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(7.45, 7.45, 0.1, 24), yard);
    floor.position.y = 1.22;
    floor.rotation.y = Math.PI / 8;
    floor.receiveShadow = true;
    g.add(floor);
    const c = buildCitadel();
    c.position.y = 1.2;
    g.add(c);
    return g;
}
