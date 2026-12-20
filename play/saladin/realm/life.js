// The life of the land that is not people: fish in the river and the lakes, flocks of sheep and
// goats, camels in the dry country, fishing boats, clouds overhead and the winter rain.
// Everything here is instanced or a single mesh, so it costs a few draw calls.
import * as THREE from '../three.module.js?v=b140-box-recovery3';
import { mergeGeos } from './world.js?v=b140-box-recovery3';

function colored(geo, hex) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv');
    return g;
}
const ball = (r, x, y, z, hex, sx = 1, sy = 1, sz = 1, det = 1) => { const g = new THREE.IcosahedronGeometry(r, det); g.scale(sx, sy, sz); g.translate(x, y, z); return colored(g, hex); };
const cyl = (r0, r1, h, y, hex, x = 0, z = 0, rx = 0) => { const g = new THREE.CylinderGeometry(r1, r0, h, 7); g.translate(0, -h / 2, 0); if (rx) g.rotateX(rx); g.translate(x, y, z); return colored(g, hex); };

// ---------------------------------------------------------------- fish
// small silver fish that swim in loops under the surface and now and then leap with a splash
export function createFish(scene, W, count = 90) {
    const body = mergeGeos([ball(0.12, 0, 0, 0, '#a9b9b2', 0.42, 0.5, 1.7, 1), ball(0.1, 0, 0.03, 0, '#4f6660', 0.32, 0.3, 1.5, 1),
        (() => { const t = new THREE.ConeGeometry(0.09, 0.16, 4); t.rotateX(-Math.PI / 2); t.scale(0.35, 1, 1); t.translate(0, 0, -0.26); return colored(t, '#6c7f79'); })(),
        (() => { const t = new THREE.ConeGeometry(0.05, 0.08, 3); t.translate(0, 0.07, -0.02); t.scale(0.3, 1, 1.6); return colored(t, '#55665f'); })()]);
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.35 });
    const mesh = new THREE.InstancedMesh(body, mat, count);
    mesh.frustumCulled = false; scene.add(mesh);
    const fish = [];
    let tries = 0;
    while (fish.length < count && tries++ < 20000) {
        const x = (Math.random() - 0.5) * W.HALF * 1.9, z = (Math.random() - 0.5) * W.HALF * 1.9;
        if (W.groundHeight(x, z) > W.WATER_Y - 0.7) continue;   // deep enough water only
        fish.push({ x, z, cx: x, cz: z, r: 1 + Math.random() * 3, a: Math.random() * 6.28, sp: (0.4 + Math.random() * 0.6) * (Math.random() < 0.5 ? 1 : -1), jump: -1, depth: 0.25 + Math.random() * 0.3 });
    }
    mesh.count = fish.length;
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
    return {
        fish,
        tick(dt, onSplash) {
            for (let i = 0; i < fish.length; i++) {
                const f = fish[i];
                f.a += f.sp * dt / f.r;
                const nx = f.cx + Math.cos(f.a) * f.r, nz = f.cz + Math.sin(f.a) * f.r;
                if (W.groundHeight(nx, nz) < W.WATER_Y - 0.4) { f.x = nx; f.z = nz; } else f.sp = -f.sp;
                let y = W.WATER_Y - f.depth, pitch = 0;
                if (f.jump >= 0) {
                    f.jump += dt * 1.6;
                    y = W.WATER_Y - 0.1 + Math.sin(f.jump * Math.PI) * 0.7; pitch = Math.cos(f.jump * Math.PI) * 0.9;
                    if (f.jump >= 1) { f.jump = -1; onSplash && onSplash(f.x, f.z); }
                } else if (Math.random() < dt * 0.012) { f.jump = 0; onSplash && onSplash(f.x, f.z); }
                const sg = Math.sign(f.sp), yaw = Math.atan2(-Math.sin(f.a) * sg, Math.cos(f.a) * sg);
                f.t = (f.t || Math.random() * 9) + dt * (f.jump >= 0 ? 14 : 7);
                e.set(-pitch, yaw + Math.sin(f.t) * 0.22, Math.sin(f.t * 0.5) * 0.08, 'YXZ'); q.setFromEuler(e);
                m.compose(v.set(f.x, y, f.z), q, s); mesh.setMatrixAt(i, m);
            }
            mesh.instanceMatrix.needsUpdate = true;
        },
        // a fisherman's catch thins the water for a while
        near(x, z, r) { return fish.filter(f => Math.hypot(f.x - x, f.z - z) < r).length; }
    };
}

// ---------------------------------------------------------------- four-legged flocks
// one renderer for any beast that walks on four legs: a body and four swinging legs
function quadruped(scene, bodyGeo, legGeo, legs, cap) {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
    const bodies = new THREE.InstancedMesh(bodyGeo, mat, cap), legM = new THREE.InstancedMesh(legGeo, mat, cap * 4);
    bodies.castShadow = legM.castShadow = true; bodies.frustumCulled = legM.frustumCulled = false;
    scene.add(bodies, legM);
    const base = new THREE.Matrix4(), part = new THREE.Matrix4(), out = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
    return function draw(list) {
        let n = 0;
        for (const a of list) {
            if (n >= cap || a.gone) continue;
            e.set(0, a.rot, a.dead ? Math.PI / 2 : 0, 'YXZ'); q.setFromEuler(e);
            base.compose(v.set(a.x, a.y + (a.walk ? Math.abs(Math.sin(a.phase)) * 0.03 : 0), a.z), q, s.setScalar(a.size || 1));
            bodies.setMatrixAt(n, base);
            legs.forEach((L, i) => {
                const sw = a.dead ? 0 : Math.sin(a.phase + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * 0.45 * a.walk;
                e.set(sw, 0, 0); q.setFromEuler(e);
                part.compose(v.set(L[0], L[1], L[2]), q, s.set(1, 1, 1));
                out.multiplyMatrices(base, part); legM.setMatrixAt(n * 4 + i, out);
            });
            n++;
        }
        bodies.count = n; legM.count = n * 4;
        bodies.instanceMatrix.needsUpdate = true; legM.instanceMatrix.needsUpdate = true;
    };
}
export function createFlocks(scene) {
    // a sheep: a woolly barrel, a dark face; goats share it, darker
    const sheepBody = mergeGeos([ball(0.34, 0, 0.62, 0, '#e8e2d4', 1, 0.85, 1.45, 2), ball(0.13, 0, 0.72, 0.5, '#2a2420', 0.85, 1, 1.4), ball(0.05, -0.1, 0.8, 0.46, '#2a2420'), ball(0.05, 0.1, 0.8, 0.46, '#2a2420')]);
    const sheepLeg = mergeGeos([cyl(0.04, 0.035, 0.42, 0.42, '#2a2420')]);
    const drawSheep = quadruped(scene, sheepBody, sheepLeg, [[0.15, 0.42, 0.3], [-0.15, 0.42, 0.3], [0.15, 0.42, -0.3], [-0.15, 0.42, -0.3]], 160);
    // a camel: long legs, a hump, a curved neck
    const cc = '#c4a072';
    const camelBody = mergeGeos([ball(0.42, 0, 1.55, 0, cc, 0.9, 0.8, 1.7, 2), ball(0.3, 0, 1.95, -0.05, cc, 0.9, 0.9, 1.1, 1),
        (() => { const g = new THREE.CylinderGeometry(0.12, 0.17, 0.95, 8); g.rotateX(0.55); g.translate(0, 1.85, 0.85); return colored(g, cc); })(),
        ball(0.15, 0, 2.25, 1.22, cc, 0.8, 0.8, 1.6), ball(0.04, 0, 1.4, -0.75, '#8a6a48', 1, 3, 1)]);
    const camelLeg = mergeGeos([cyl(0.08, 0.05, 1.2, 1.25, cc), cyl(0.07, 0.07, 0.06, 0.06, '#6a5038')]);
    const drawCamels = quadruped(scene, camelBody, camelLeg, [[0.2, 1.25, 0.5], [-0.2, 1.25, 0.5], [0.2, 1.25, -0.5], [-0.2, 1.25, -0.5]], 40);
    return { drawSheep, drawCamels };
}
// grazing: each beast wanders round its home spot, and walks off if a stranger comes close
export function graze(list, dt, W, people) {
    for (const a of list) {
        if (a.dead || a.gone) continue;
        a.t -= dt;
        if (a.t <= 0) {
            a.t = 4 + Math.random() * 8;
            const ang = Math.random() * 6.28, r = Math.random() * (a.range || 6);
            const tx = a.hx + Math.cos(ang) * r, tz = a.hz + Math.sin(ang) * r;
            if (!W.isWater(tx, tz)) { a.tx = tx; a.tz = tz; }
        }
        const dx = a.tx - a.x, dz = a.tz - a.z, dd = Math.hypot(dx, dz);
        if (dd > 0.3) {
            const st = Math.min(dd, (a.speed || 0.8) * dt);
            a.x += dx / dd * st; a.z += dz / dd * st; a.walk = 1; a.phase += st * 4;
            const want = Math.atan2(dx, dz), d2 = Math.atan2(Math.sin(want - a.rot), Math.cos(want - a.rot));
            a.rot += d2 * Math.min(1, dt * 4);
        } else a.walk = Math.max(0, a.walk - dt * 3);
        a.y = W.groundHeight(a.x, a.z);
    }
}

// ---------------------------------------------------------------- boats
// a fishing boat: a hull of planks, a short mast, a furled sail, two men and a net
export function boatModel() {
    // a Levantine fishing boat of the Crusade era: a double-ended planked hull with a waterline
    // stain, benches, one mast with a lateen yard and a bellied triangular sail, rigging, oars,
    // a steering oar, a net and rope coil, a basket of fish, and two fishermen in tunics and headcloths
    const wood = new THREE.MeshStandardMaterial({ color: '#8a6238', roughness: 0.85, vertexColors: true, side: THREE.DoubleSide });
    const woodP = new THREE.MeshStandardMaterial({ color: '#7a5634', roughness: 0.85 });
    const dark = new THREE.MeshStandardMaterial({ color: '#45301d', roughness: 0.9 });
    const sailM = new THREE.MeshStandardMaterial({ color: '#e8dfc6', roughness: 1, side: THREE.DoubleSide });
    const ropeM = new THREE.MeshStandardMaterial({ color: '#8a7a58', roughness: 1 });
    const g = new THREE.Group();
    const spar = (p0, p1, r, m) => { const d = p1.clone().sub(p0), len = d.length(); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), m || dark); c.position.copy(p0).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); c.castShadow = true; return c; };

    // the hull: eleven sections of a half-ellipse, swelling amidships, rising to bow and stern
    const SEC = 11, LEN = 4.4;
    const prof = (t) => {
        const w = Math.pow(Math.sin(Math.pow(t, 0.85) * Math.PI), 0.7) * 0.78;
        const sheer = 0.6 + Math.pow(Math.abs(t - 0.45) * 1.65, 2) * 0.6 + (t > 0.9 ? 0.16 : 0);
        const keel = -0.32 + Math.pow(Math.abs(t - 0.5) * 1.55, 2) * 0.38;
        return [w, sheer, keel];
    };
    const PTS = 7, pos = [], col = [], idxA = [];
    for (let s = 0; s < SEC; s++) {
        const t = s / (SEC - 1), [w, sheer, keel] = prof(t), z = (t - 0.5) * LEN;
        const plank = 0.88 + (s % 2) * 0.12;
        for (let k = 0; k < PTS; k++) {
            const a = Math.PI * k / (PTS - 1);
            const x = -Math.cos(a) * w, y = keel + Math.sin(a) * (sheer - keel);
            pos.push(x, y, z);
            const stain = y < -0.04 ? 0.5 : 1;
            col.push(plank * stain, plank * stain, plank * stain);
        }
    }
    for (let s = 0; s < SEC - 1; s++) for (let k = 0; k < PTS - 1; k++) { const a = s * PTS + k, b = a + PTS; idxA.push(a, b, a + 1, a + 1, b, b + 1); }
    const hullGeo = new THREE.BufferGeometry();
    hullGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    hullGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    hullGeo.setIndex(idxA); hullGeo.computeVertexNormals();
    const hull = new THREE.Mesh(hullGeo, wood); hull.castShadow = true; hull.receiveShadow = true; g.add(hull);

    // floor, benches, and the gunwale rail following the sheer
    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 3.4), dark); floor.position.y = 0.02; g.add(floor);
    for (const bz of [-1.0, 0.15, 1.2]) { const t = bz / LEN + 0.5, [w] = prof(t); const bench = new THREE.Mesh(new THREE.BoxGeometry(w * 1.72, 0.05, 0.3), woodP); bench.position.set(0, 0.34, bz); g.add(bench); }
    for (let s = 0; s < SEC - 1; s++) {
        const t0 = s / (SEC - 1), t1 = (s + 1) / (SEC - 1);
        const [w0, sh0] = prof(t0), [w1, sh1] = prof(t1);
        const z0 = (t0 - 0.5) * LEN, z1 = (t1 - 0.5) * LEN;
        for (const sd of [-1, 1]) {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, Math.hypot(z1 - z0, w1 - w0) + 0.05), dark);
            rail.position.set(sd * (w0 + w1) / 2, (sh0 + sh1) / 2 + 0.03, (z0 + z1) / 2);
            rail.rotation.y = sd * Math.atan2(w1 - w0, z1 - z0);
            g.add(rail);
        }
    }
    for (const [zz, dir] of [[LEN / 2 - 0.04, 1], [-LEN / 2 + 0.04, -1]]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.55, 0.13), dark);
        post.position.set(0, prof(zz > 0 ? 0.985 : 0.015)[1] + 0.18, zz); post.rotation.x = dir * 0.32; g.add(post);
    }

    // mast, lateen yard, and the bellied sail (drawn fore-and-aft, the period rig of this coast)
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 2.9, 7), dark);
    mast.position.set(0, 1.65, 0.5); mast.rotation.x = -0.05; mast.castShadow = true; g.add(mast);
    const tack = [-1.3, 1.85], peak = [1.55, 3.45], clew = [-1.1, 0.72];
    const rig = new THREE.Group();
    rig.add(spar(new THREE.Vector3(tack[0], tack[1], 0), new THREE.Vector3(peak[0], peak[1], 0), 0.032, dark));
    const sh = new THREE.Shape();
    sh.moveTo(tack[0], tack[1]); sh.lineTo(peak[0], peak[1]);
    sh.quadraticCurveTo(0.7, 1.35, clew[0], clew[1]);
    sh.quadraticCurveTo(-1.25, 1.15, tack[0], tack[1]);
    const sailGeo = new THREE.ShapeGeometry(sh, 10);
    {   // a light belly in the sail
        const p = sailGeo.attributes.position, ex = peak[0] - tack[0], ey = peak[1] - tack[1], ll = ex * ex + ey * ey;
        for (let i = 0; i < p.count; i++) {
            const vx = p.getX(i) - tack[0], vy = p.getY(i) - tack[1];
            const along = Math.min(1, Math.max(0, (vx * ex + vy * ey) / ll));
            const perp = Math.abs(vx * ey - vy * ex) / Math.sqrt(ll);
            p.setZ(i, Math.sin(along * Math.PI) * Math.min(1, perp / 1.4) * 0.2);
        }
        sailGeo.computeVertexNormals();
    }
    const sail = new THREE.Mesh(sailGeo, sailM); sail.castShadow = true; rig.add(sail);
    // sheets from the clew down to the stern bench
    rig.add(spar(new THREE.Vector3(clew[0], clew[1], 0), new THREE.Vector3(clew[0] - 0.15, 0.45, 0), 0.012, ropeM));
    rig.rotation.y = -Math.PI / 2; rig.position.set(0.05, 0, 0.45);
    g.add(rig);
    g.add(spar(new THREE.Vector3(0, 3.02, 0.62), new THREE.Vector3(0, prof(0.985)[1] + 0.32, LEN / 2), 0.012, ropeM));
    g.add(spar(new THREE.Vector3(0, 3.02, 0.62), new THREE.Vector3(0, prof(0.015)[1] + 0.28, -LEN / 2), 0.012, ropeM));

    // steering oar over the stern quarter
    g.add(spar(new THREE.Vector3(0.3, 0.95, -1.95), new THREE.Vector3(0.55, -0.35, -2.7), 0.032, woodP));
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.6, 0.26), woodP); blade.position.set(0.56, -0.5, -2.78); blade.rotation.x = 0.5; g.add(blade);

    // oars at the gunwale
    const oars = [];
    for (const sd of [-1, 1]) {
        const t = 0.15 / LEN + 0.5, [w, shY] = prof(t);
        const pivot = new THREE.Group(); pivot.position.set(sd * w, shY, 0.15);
        pivot.add(spar(new THREE.Vector3(0, 0, 0), new THREE.Vector3(sd * 1.7, -0.72, -0.55), 0.028, woodP));
        const ob = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.55, 0.24), woodP); ob.position.set(sd * 1.82, -0.8, -0.58); ob.rotation.z = sd * 0.9; ob.rotation.x = 0.3; pivot.add(ob);
        g.add(pivot); oars.push(pivot);
    }

    // two fishermen: tunics, sashes, wrapped headcloths; one at the oar, one minding the net
    const man = (x, y, z, tunic, wrap, ry) => {
        const m = new THREE.Group();
        const tm = new THREE.MeshStandardMaterial({ color: tunic, roughness: 0.95 });
        const skin = new THREE.MeshStandardMaterial({ color: '#b0805a', roughness: 0.8 });
        const wrapM = new THREE.MeshStandardMaterial({ color: wrap, roughness: 1 });
        const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.62, 8), tm); torso.position.y = 0.31; m.add(torso);
        const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.175, 0.09, 8), new THREE.MeshStandardMaterial({ color: '#7a3020', roughness: 0.9 })); sash.position.y = 0.42; m.add(sash);
        for (const sd of [-1, 1]) { const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.42, 6), tm); arm.position.set(sd * 0.2, 0.48, 0.16); arm.rotation.x = -0.9; arm.rotation.z = sd * 0.25; m.add(arm); }
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8), skin); head.position.y = 0.75; m.add(head);
        const scarf = new THREE.Mesh(new THREE.SphereGeometry(0.125, 10, 8), wrapM); scarf.scale.set(1, 0.62, 1); scarf.position.y = 0.8; m.add(scarf);
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.22, 0.03), wrapM); tail.position.set(0, 0.72, -0.11); tail.rotation.x = 0.25; m.add(tail);
        const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.075, 0.5, 7), tm); legs.rotation.x = Math.PI / 2 - 0.15; legs.position.set(0, 0.06, 0.22); m.add(legs);
        m.position.set(x, y, z); m.rotation.y = ry; m.traverse(o => { if (o.isMesh) o.castShadow = true; });
        return m;
    };
    g.add(man(0.16, 0.35, 0.15, '#7a6a4a', '#e8e0cc', Math.PI / 2));
    g.add(man(-0.12, 0.35, -1.0, '#5a6a52', '#d8cfae', -Math.PI / 2));

    // net, rope coil, and a basket with the morning's fish
    const net = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 6), new THREE.MeshStandardMaterial({ color: '#a89878', roughness: 1, wireframe: true, transparent: true, opacity: 0.85 }));
    net.scale.set(1, 0.45, 1.25); net.position.set(-0.08, 0.34, -1.6); net.rotation.x = -0.4; g.add(net);
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 6, 12), ropeM); coil.rotation.x = Math.PI / 2; coil.position.set(0.3, 0.3, -1.25); g.add(coil);
    const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.22, 9), new THREE.MeshStandardMaterial({ color: '#9a7a4a', roughness: 1 }));
    basket.position.set(0.18, 0.32, 1.15); g.add(basket);
    for (let i = 0; i < 3; i++) {
        const f = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 5), new THREE.MeshStandardMaterial({ color: '#b9c4c2', roughness: 0.5, metalness: 0.3 }));
        f.scale.set(1, 0.35, 2.2); f.position.set(0.13 + i * 0.05, 0.44, 1.08 + i * 0.07); f.rotation.y = i * 1.3; g.add(f);
    }

    g.userData.sail = rig; g.userData.net = net; g.userData.oars = oars;
    return g;
}

// ---------------------------------------------------------------- the sky: clouds, and rain in winter
// a transport galley of the period: a long planked hull with a raised stern castle and a deck, a row of
// oars a side, two masts with great square sails striped in the army's colours. The sails are furled up
// to their yards in harbour and let fall full when she sails (userData.setSail(0..1)); the oars sweep.
export function shipModel(stripe = '#2f5a3a') {
    const g = new THREE.Group();
    const hullM = new THREE.MeshStandardMaterial({ color: '#7a5230', roughness: 0.8, vertexColors: true, side: THREE.DoubleSide });
    const deckM = new THREE.MeshStandardMaterial({ color: '#a07a4a', roughness: 0.85 });
    const darkM = new THREE.MeshStandardMaterial({ color: '#3f2a18', roughness: 0.9 });
    const sailM = new THREE.MeshStandardMaterial({ color: '#efe4c6', roughness: 0.95, side: THREE.DoubleSide });
    const stripeM = new THREE.MeshStandardMaterial({ color: stripe, roughness: 0.95, side: THREE.DoubleSide });
    const ropeM = new THREE.MeshStandardMaterial({ color: '#8a7a58', roughness: 1 });
    const spar = (p0, p1, r, m) => { const d = p1.clone().sub(p0), len = d.length(); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.85, len, 7), m || darkM); c.position.copy(p0).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); c.castShadow = true; return c; };
    // the hull: sections along its length, broad amidships, high and narrow at bow and stern
    const SEC = 15, LEN = 9.6, PTS = 9, pos = [], col = [], idx = [];
    for (let s = 0; s < SEC; s++) {
        const t = s / (SEC - 1), z = (t - 0.5) * LEN;
        const w = Math.pow(Math.sin(Math.pow(t, 0.9) * Math.PI), 0.55) * 1.45 + 0.05;
        const sheer = 1.0 + Math.pow(Math.abs(t - 0.45) * 1.9, 2.2) * 0.9;
        const keel = -0.55 + Math.pow(Math.abs(t - 0.5) * 1.8, 2) * 0.5;
        for (let k = 0; k < PTS; k++) {
            const a = Math.PI * k / (PTS - 1), x = -Math.cos(a) * w, y = keel + Math.sin(a) * (sheer - keel);
            pos.push(x, y, z);
            const band = y > sheer - 0.18 ? 0.62 : y < 0.02 ? 0.45 : (0.85 + (k % 2) * 0.12);   // dark wale, tarred bottom, planks
            col.push(band, band, band);
        }
    }
    for (let s = 0; s < SEC - 1; s++) for (let k = 0; k < PTS - 1; k++) { const a = s * PTS + k, b = a + PTS; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); hg.setIndex(idx); hg.computeVertexNormals();
    const hull = new THREE.Mesh(hg, hullM); hull.castShadow = true; hull.receiveShadow = true; g.add(hull);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, LEN * 0.78), deckM); deck.position.y = 0.72; deck.receiveShadow = true; g.add(deck);
    // the stern castle: a raised deck with a rail and a lantern
    const castle = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 1.9), deckM); castle.position.set(0, 1.15, -LEN * 0.38); castle.castShadow = true; g.add(castle);
    for (const x of [-1.05, 1.05]) g.add(spar(new THREE.Vector3(x, 1.5, -LEN * 0.47), new THREE.Vector3(x, 1.5, -LEN * 0.29), 0.04));
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), new THREE.MeshStandardMaterial({ color: '#ffcf70', emissive: '#ff9a30', emissiveIntensity: 0.8 })); lamp.position.set(0, 2.0, -LEN * 0.5); g.add(lamp);
    g.add(spar(new THREE.Vector3(0, 1.4, -LEN * 0.5), new THREE.Vector3(0, 2.0, -LEN * 0.5), 0.035));
    // the bowsprit and a steering oar
    g.add(spar(new THREE.Vector3(0, 1.7, LEN * 0.46), new THREE.Vector3(0, 2.6, LEN * 0.64), 0.07));
    g.add(spar(new THREE.Vector3(1.2, 1.4, -LEN * 0.42), new THREE.Vector3(1.5, -0.4, -LEN * 0.55), 0.06));
    // two masts, each with a yard and a great square sail made of strips that roll up to the yard
    const sails = [];
    for (const [mz, mh, sw] of [[LEN * 0.12, 9.6, 6.4], [-LEN * 0.18, 7.6, 5.0]]) {
        g.add(spar(new THREE.Vector3(0, 0.7, mz), new THREE.Vector3(0, mh, mz), 0.11));
        g.add(spar(new THREE.Vector3(-sw / 2 - 0.2, mh - 0.35, mz + 0.12), new THREE.Vector3(sw / 2 + 0.2, mh - 0.35, mz + 0.12), 0.07));
        const top = mh - 0.45, H = mh - 1.7;
        const sail = new THREE.Group(); sail.position.set(0, top, mz + 0.2);
        // a bellied sail: a grid bent forward in the middle, with the army's stripes down it
        const geo = new THREE.PlaneGeometry(sw, H, 8, 8); geo.translate(0, -H / 2, 0);
        const pp = geo.attributes.position;
        for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i); pp.setZ(i, Math.cos(x / sw * Math.PI) * Math.sin(-y / H * Math.PI) * 0.55); }
        geo.computeVertexNormals();
        const cloth = new THREE.Mesh(geo, sailM); cloth.castShadow = true; sail.add(cloth);
        for (const sx of [-sw * 0.22, sw * 0.22]) { const sg = new THREE.PlaneGeometry(sw * 0.14, H, 1, 8); sg.translate(sx, -H / 2, 0); const sp = sg.attributes.position; for (let i = 0; i < sp.count; i++) { const x = sp.getX(i), y = sp.getY(i); sp.setZ(i, Math.cos(x / sw * Math.PI) * Math.sin(-y / H * Math.PI) * 0.55 + 0.015); } sg.computeVertexNormals(); sail.add(new THREE.Mesh(sg, stripeM)); }
        g.add(sail); sails.push(sail);
        // stays fore and aft
        g.add(spar(new THREE.Vector3(0, mh, mz), new THREE.Vector3(0, 1.0, mz + 3.2), 0.02, ropeM));
        g.add(spar(new THREE.Vector3(0, mh, mz), new THREE.Vector3(0, 1.0, mz - 3.2), 0.02, ropeM));
        for (const x of [-1.3, 1.3]) g.add(spar(new THREE.Vector3(0, mh - 0.6, mz), new THREE.Vector3(x, 1.0, mz), 0.018, ropeM));
    }
    // a pennant at the main masthead
    const pen = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.35), stripeM); pen.position.set(0.6, 7.4, LEN * 0.12); g.add(pen);
    // the oars: eight a side, sweeping together
    const oars = [];
    for (const side of [-1, 1]) for (let i = 0; i < 8; i++) {
        const piv = new THREE.Group(); piv.position.set(side * 1.35, 0.85, (i - 3.5) * 0.85);
        const oar = spar(new THREE.Vector3(0, 0, 0), new THREE.Vector3(side * 2.4, -1.25, 0), 0.035, darkM);
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.45, 0.22), darkM); blade.position.set(side * 2.35, -1.22, 0); piv.add(oar, blade);
        piv.userData.side = side; g.add(piv); oars.push(piv);
    }
    let full = 0;
    g.userData.setSail = (k) => { full = k; for (const s of sails) { s.scale.y = 0.08 + k * 0.92; s.scale.z = 0.3 + k * 0.7; } };
    g.userData.row = (t, on) => { for (const o of oars) { const a = on ? Math.sin(t * 2.6) * 0.35 : 0; o.rotation.y = a * o.userData.side; o.rotation.z = on ? Math.max(0, Math.cos(t * 2.6)) * 0.18 * o.userData.side : 0; } };
    g.userData.setSail(0);
    return g;
}
export function createWeather(scene) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    for (let i = 0; i < 9; i++) {
        const gx = 30 + Math.random() * 68, gy = 40 + Math.random() * 48, r = 22 + Math.random() * 22;
        const gr = x.createRadialGradient(gx, gy, 2, gx, gy, r); gr.addColorStop(0, 'rgba(255,255,255,0.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    }
    const tex = new THREE.CanvasTexture(c);
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.8, fog: false });
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    const clouds = new THREE.InstancedMesh(geo, mat, 26);
    clouds.frustumCulled = false; clouds.renderOrder = 6; scene.add(clouds);
    const cl = [];
    for (let i = 0; i < 26; i++) cl.push({ x: (Math.random() - 0.5) * 600, z: (Math.random() - 0.5) * 600, y: 70 + Math.random() * 30, s: 60 + Math.random() * 70, r: Math.random() * 6 });
    // rain: streaks that fall round the camera
    const RN = 1800, rp = new Float32Array(RN * 3);
    for (let i = 0; i < RN; i++) { rp[i * 3] = (Math.random() - 0.5) * 120; rp[i * 3 + 1] = Math.random() * 50; rp[i * 3 + 2] = (Math.random() - 0.5) * 120; }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(rp, 3));
    const rain = new THREE.Points(rg, new THREE.PointsMaterial({ color: '#c8d4e0', size: 0.12, transparent: true, opacity: 0.55, depthWrite: false }));
    rain.frustumCulled = false; rain.visible = false; scene.add(rain);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3();
    return {
        tick(dt, camX, camZ, wet, cover) {
            for (let i = 0; i < cl.length; i++) {
                const c2 = cl[i];
                c2.x += dt * 2.2; if (c2.x > 300) c2.x -= 600;
                e.set(0, c2.r, 0); q.setFromEuler(e);
                const k = i < cl.length * cover ? 1 : 0;
                m.compose(v.set(c2.x, c2.y, c2.z), q, s.set(c2.s * k + 0.001, 1, c2.s * 0.6 * k + 0.001)); clouds.setMatrixAt(i, m);
            }
            clouds.instanceMatrix.needsUpdate = true;
            mat.opacity = 0.55 + wet * 0.3;
            mat.color.setScalar(1 - wet * 0.35);
            rain.visible = wet > 0.05;
            if (rain.visible) {
                rain.position.set(camX, 0, camZ);
                const p = rg.attributes.position;
                for (let i = 0; i < RN; i++) { let y = p.getY(i) - dt * 26; if (y < 0) y += 50; p.setY(i, y); }
                p.needsUpdate = true;
                rain.material.opacity = 0.55 * wet;
            }
        }
    };
}

// ---------------------------------------------------------------- the cities on the named fields
// Jerusalem: a ring of pale walls and square towers round a crowd of flat roofs, a golden dome in the
// middle. Acre: walls along the shore, a harbour tower, the port. Built once, as scenery.
export function cityModel(kind, w, d, groundAt) {
    const g = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({ color: kind === 'acre' ? '#cdbb92' : '#d9ccae', roughness: 0.92 });
    const dark = new THREE.MeshStandardMaterial({ color: '#a8977a', roughness: 0.95 });
    const roof = new THREE.MeshStandardMaterial({ color: '#c7b896', roughness: 1 });
    const gold = new THREE.MeshStandardMaterial({ color: '#e3b448', metalness: 0.75, roughness: 0.3 });
    const lead = new THREE.MeshStandardMaterial({ color: '#7d8590', metalness: 0.4, roughness: 0.5 });
    const box = (sx, sy, sz, m, x, z, y0 = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); b.position.set(x, groundAt(x, z) + y0 + sy / 2 - 0.3, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
    const hw = w / 2, hd = d / 2, H = 7;
    // the walls with merlons, a square tower every few metres
    const wallRun = (x0, z0, x1, z1) => {
        const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 3);
        for (let i = 0; i < n; i++) {
            const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
            const seg = box(Math.abs(x1 - x0) > 0.1 ? len / n + 0.05 : 1.6, H, Math.abs(z1 - z0) > 0.1 ? len / n + 0.05 : 1.6, stone, x, z);
            if (i % 2 === 0) box(0.7, 0.8, 0.7, stone, x, z, H);
            if (i % 6 === 0) { box(4, H + 3, 4, stone, x, z); box(4.4, 0.5, 4.4, dark, x, z, H + 3); }
        }
    };
    wallRun(-hw, -hd, hw, -hd); wallRun(hw, -hd, hw, hd); wallRun(hw, hd, -hw, hd); wallRun(-hw, hd, -hw, -hd);
    // a gate in the south wall
    box(6, H + 4, 4, stone, 0, hd); const arch = box(3, 4, 4.2, new THREE.MeshStandardMaterial({ color: '#2a2218' }), 0, hd + 0.05);
    // the houses: flat roofs at different heights, a few small domes
    let s = 7;
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 70; i++) {
        const x = (r() - 0.5) * (w - 8), z = (r() - 0.5) * (d - 8);
        if (kind === 'jerusalem' && Math.hypot(x, z) < 8) continue;
        const sx = 2.5 + r() * 3, sz = 2.5 + r() * 3, sy = 3 + r() * 4;
        box(sx, sy, sz, r() < 0.5 ? roof : stone, x, z);
        if (r() < 0.2) { const dm = new THREE.Mesh(new THREE.SphereGeometry(Math.min(sx, sz) * 0.38, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), roof); dm.position.set(x, groundAt(x, z) + sy - 0.3, z); g.add(dm); }
    }
    if (kind === 'jerusalem') {
        // the golden dome on its eight-sided hall, on a raised platform
        box(18, 1.5, 18, dark, 0, 0);
        const oct = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.2, 5, 8), new THREE.MeshStandardMaterial({ color: '#3f6fa8', roughness: 0.6 }));
        oct.position.set(0, groundAt(0, 0) + 1.2 + 2.5, 0); oct.castShadow = true; g.add(oct);
        const drum = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 2, 16), stone); drum.position.set(0, oct.position.y + 3.5, 0); g.add(drum);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), gold); dome.position.set(0, drum.position.y + 1, 0); dome.scale.y = 1.15; dome.castShadow = true; g.add(dome);
        // a grey dome to the south, the great church to the west
        const d2 = new THREE.Mesh(new THREE.SphereGeometry(2.6, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), lead); d2.position.set(2, groundAt(2, 12) + 6, 12); g.add(d2); box(8, 6, 6, stone, 2, 12);
        box(7, 8, 10, stone, -14, -4); const d3 = new THREE.Mesh(new THREE.SphereGeometry(2.4, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), lead); d3.position.set(-14, groundAt(-14, -4) + 7.7, -4); g.add(d3);
        // the citadel tower by the west gate
        box(6, 14, 6, stone, -hw + 4, hd - 6); box(6.6, 0.6, 6.6, dark, -hw + 4, hd - 6, 14);
        // banners over the holy places and the citadel: the colour of whoever holds the city
        const cloth = new THREE.MeshStandardMaterial({ color: '#b3241e', roughness: 0.85, side: THREE.DoubleSide });
        const pole = new THREE.MeshStandardMaterial({ color: '#4a3422', roughness: 1 });
        const flags = [];
        const flag = (x, z, y, h, w) => {
            const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, h, 6), pole); p.position.set(x, y + h / 2, z); g.add(p);
            const f = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.62, 6, 1), cloth); f.position.set(x + w / 2, y + h - w * 0.33, z); g.add(f); flags.push(f);
        };
        flag(-hw + 4, hd - 6, groundAt(-hw + 4, hd - 6) + 14.6, 5, 3.2);
        for (const [x, z] of [[-8.5, -8.5], [8.5, 8.5], [8.5, -8.5], [-8.5, 8.5]]) flag(x, z, groundAt(x, z) + 1.5, 6, 2.6);
        flag(5, 12, groundAt(5, 12) + 6, 4.5, 2.6);
        g.userData.flags = flags;
        // whoever takes the city raises his own colour over it
        g.userData.setOwner = (col) => cloth.color.set(col);
    } else {
        // the tower of flies out on the harbour mole, the great tower of the citadel
        box(8, 16, 8, stone, -hw + 5, -hd + 6); box(8.8, 0.6, 8.8, dark, -hw + 5, -hd + 6, 16);
        for (let i = 0; i < 6; i++) box(3, 1.5, 3, dark, -hw - 4 - i * 3, 0, -1.2);
        box(5, 11, 5, stone, -hw - 20, 0, -1.5);
    }
    return g;
}

// ---------------------------------------------------------------- the sandstorm
// a wall of blowing sand round the camera: streaks of dust driven sideways, and the fog closes in
export function createDust(scene) {
    const N = 2400, pos = new Float32Array(N * 3), spd = new Float32Array(N);
    for (let i = 0; i < N; i++) { pos[i * 3] = (Math.random() - 0.5) * 160; pos[i * 3 + 1] = Math.random() * 22; pos[i * 3 + 2] = (Math.random() - 0.5) * 160; spd[i] = 14 + Math.random() * 16; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const x = c.getContext('2d'), gr = x.createRadialGradient(16, 16, 1, 16, 16, 15);
    gr.addColorStop(0, 'rgba(226,196,140,0.9)'); gr.addColorStop(1, 'rgba(226,196,140,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
    const mat = new THREE.PointsMaterial({ size: 1.4, map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, depthWrite: false, color: '#e2c48c' });
    const pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.visible = false; scene.add(pts);
    return {
        tick(dt, k, camX, camZ, groundY) {
            pts.visible = k > 0.02;
            if (!pts.visible) return;
            mat.opacity = 0.55 * k;
            pts.position.set(camX, groundY, camZ);
            const p = geo.attributes.position;
            for (let i = 0; i < N; i++) {
                let px = p.getX(i) + spd[i] * dt, pz = p.getZ(i) + spd[i] * 0.25 * dt;
                if (px > 80) px -= 160; if (pz > 80) pz -= 160;
                p.setX(i, px); p.setZ(i, pz);
            }
            p.needsUpdate = true;
        }
    };
}

// ---------------------------------------------------------------- beasts with joints
// Deer, sheep and camels drawn from body, neck-and-head, tail and two-part legs, every part instanced.
// The legs swing at the hip and fold at the knee in a four-beat walk, the body rises and dips with the
// steps, a beast standing still lowers its head to graze now and then, and the tail flicks.
function beastKit(scene, spec, cap) {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
    const mk = (geo, n) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); return m; };
    const body = mk(spec.body, cap), head = mk(spec.head, cap), tail = mk(spec.tail, cap), up = mk(spec.upper, cap * 4), lo = mk(spec.lower, cap * 4);
    const base = new THREE.Matrix4(), M = new THREE.Matrix4(), M2 = new THREE.Matrix4(), out = new THREE.Matrix4();
    const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), sc = new THREE.Vector3();
    const OFF = [0, Math.PI, Math.PI * 1.5, Math.PI * 0.5];   // front left, front right, hind left, hind right
    let clock = 0;
    return function draw(list, dt = 0.016) {
        clock += dt;
        let n = 0;
        for (const a of list) {
            if (n >= cap || a.gone) continue;
            const w = a.dead ? 0 : Math.min(1, a.walk || 0), ph = a.phase || 0, seed = (a.seed = a.seed || Math.random() * 100);
            const fast = a.flee > 0 ? 1 : 0;
            const bob = w * Math.abs(Math.sin(ph)) * spec.bob * (1 + fast);
            // standing still, the head goes down to the grass and comes up again
            const graze = a.dead ? 0 : (1 - w) * Math.max(0, Math.sin(clock * 0.35 + seed) * 1.4 - 0.4);
            e.set(a.dead ? 0 : Math.sin(ph * 2) * 0.03 * w, a.rot, a.dead ? Math.PI / 2 : 0, 'YXZ'); q.setFromEuler(e);
            base.compose(v.set(a.x, a.y + bob + (a.dead ? spec.deadY : 0), a.z), q, sc.setScalar(a.size || 1));
            body.setMatrixAt(n, base);
            e.set(spec.headDown * graze - Math.sin(ph * 2) * 0.05 * w + (a.dead ? 0.4 : 0), Math.sin(clock * 0.6 + seed) * 0.15 * (1 - w), 0); q.setFromEuler(e);
            M.compose(v.fromArray(spec.neck), q, one); out.multiplyMatrices(base, M); head.setMatrixAt(n, out);
            e.set(spec.tailUp + Math.sin(clock * (fast ? 9 : 3) + seed) * 0.12, Math.sin(clock * 2.2 + seed) * spec.swish, 0); q.setFromEuler(e);
            M.compose(v.fromArray(spec.tailAt), q, one); out.multiplyMatrices(base, M); tail.setMatrixAt(n, out);
            for (let i = 0; i < 4; i++) {
                const s = ph + OFF[i], front = i < 2;
                const hip = a.dead ? (front ? -0.5 : 0.5) : Math.sin(s) * spec.swing * w * (1 + fast * 0.5);
                // the knee folds as the foot comes forward; front knees bend back, hocks forward
                const fold = a.dead ? 0.3 : Math.max(0, Math.cos(s)) * spec.knee * w * (1 + fast * 0.4);
                e.set(hip, 0, 0); q.setFromEuler(e);
                M.compose(v.fromArray(spec.legs[i]), q, one); out.multiplyMatrices(base, M); up.setMatrixAt(n * 4 + i, out);
                e.set(front ? fold : -fold, 0, 0); q.setFromEuler(e);
                M2.compose(v.set(0, -spec.upLen[front ? 0 : 1], 0), q, one);
                out.multiplyMatrices(base, M.multiply(M2)); lo.setMatrixAt(n * 4 + i, out);
            }
            n++;
        }
        body.count = head.count = tail.count = n; up.count = lo.count = n * 4;
        for (const m of [body, head, tail, up, lo]) m.instanceMatrix.needsUpdate = true;
    };
}
// a rod from a joint: along +y from the joint, tipped forward by rx and sideways by rz
const rod = (r0, r1, len, x, y, z, rx, rz, hex) => { const g = new THREE.CylinderGeometry(r1, r0, len, 6); g.translate(0, len / 2, 0); g.rotateZ(rz || 0); g.rotateX(rx || 0); g.translate(x, y, z); return colored(g, hex); };
const legSeg = (r0, r1, len, hex, hoof) => { const parts = [cyl(r0, r1, len, 0, hex)]; if (hoof) parts.push(cyl(r1 * 1.05, r1 * 1.15, 0.07, -len + 0.06, hoof)); return mergeGeos(parts); };
export function createBeasts(scene) {
    // the deer: slim, red-brown with a pale belly and rump, the stag with branching antlers
    const H = '#8a5a34', B = '#d8c09a', D = '#3a2a1c';
    const antler = [];
    for (const s of [-1, 1]) {
        antler.push(rod(0.03, 0.02, 0.36, s * 0.05, 0.56, 0.26, -0.25, -s * 0.45, '#cdb894'));
        antler.push(rod(0.02, 0.012, 0.2, s * 0.17, 0.82, 0.2, 0.6, -s * 0.3, '#cdb894'));
        antler.push(rod(0.02, 0.012, 0.18, s * 0.21, 0.88, 0.18, -0.5, -s * 0.9, '#cdb894'));
    }
    const deer = beastKit(scene, {
        body: mergeGeos([ball(0.3, 0, 1.0, 0, H, 0.95, 0.85, 1.9, 2), ball(0.2, 0, 0.9, 0, B, 0.9, 0.7, 1.6), ball(0.15, 0, 1.05, -0.5, B, 1, 1, 0.5)]),
        head: mergeGeos([rod(0.12, 0.075, 0.5, 0, -0.05, 0, 0.45, 0, H), ball(0.1, 0, 0.47, 0.32, H, 0.85, 0.85, 1.7), ball(0.045, 0, 0.44, 0.5, D), ball(0.04, 0.08, 0.57, 0.22, H, 0.5, 1.4, 0.5), ball(0.04, -0.08, 0.57, 0.22, H, 0.5, 1.4, 0.5), ...antler]),
        tail: mergeGeos([rod(0.05, 0.03, 0.16, 0, 0, 0, 2.6, 0, B)]),
        upper: legSeg(0.05, 0.035, 0.42, H), lower: legSeg(0.03, 0.022, 0.46, H, D),
        legs: [[0.13, 0.92, 0.45], [-0.13, 0.92, 0.45], [0.12, 0.95, -0.45], [-0.12, 0.95, -0.45]], upLen: [0.42, 0.42],
        neck: [0, 1.12, 0.48], tailAt: [0, 1.08, -0.6], headDown: 1.1, tailUp: -0.3, swish: 0.25, swing: 0.5, knee: 0.9, bob: 0.04, deadY: 0.3
    }, 60);
    // the sheep: a round fleece on thin dark legs, a dark face
    const W2 = '#ebe4d4', F = '#2b241f';
    const sheep = beastKit(scene, {
        body: mergeGeos([ball(0.36, 0, 0.62, 0, W2, 1, 0.85, 1.4, 2), ball(0.22, 0, 0.72, 0.32, W2, 1, 0.9, 1), ball(0.2, 0, 0.66, -0.36, W2)]),
        head: mergeGeos([ball(0.13, 0, 0.02, 0.18, F, 0.85, 0.95, 1.4), ball(0.12, 0, 0.1, 0.06, W2, 1, 0.8, 0.9), ball(0.05, 0.12, 0.04, 0.12, F, 1.4, 0.5, 0.7), ball(0.05, -0.12, 0.04, 0.12, F, 1.4, 0.5, 0.7)]),
        tail: mergeGeos([ball(0.07, 0, -0.06, 0, W2, 1, 1.3, 1)]),
        upper: legSeg(0.045, 0.035, 0.22, W2), lower: legSeg(0.028, 0.024, 0.26, F, '#1a1612'),
        legs: [[0.14, 0.48, 0.3], [-0.14, 0.48, 0.3], [0.14, 0.48, -0.3], [-0.14, 0.48, -0.3]], upLen: [0.22, 0.22],
        neck: [0, 0.72, 0.5], tailAt: [0, 0.68, -0.52], headDown: 0.9, tailUp: 0.2, swish: 0.35, swing: 0.45, knee: 0.7, bob: 0.03, deadY: 0.2
    }, 160);
    // the camel: long legs with knobbly knees, one hump, a long neck curving up to the head
    const C = '#c39a68', C2 = '#a57d50';
    const camel = beastKit(scene, {
        body: mergeGeos([ball(0.5, 0, 1.72, 0, C, 0.88, 0.76, 1.7, 2), ball(0.36, 0, 2.12, -0.08, C, 0.95, 0.9, 1.25), ball(0.24, 0, 1.62, 0.62, C2, 1, 1, 1), ball(0.2, 0, 1.6, -0.66, C, 1, 1, 0.9)]),
        head: mergeGeos([rod(0.2, 0.11, 0.95, 0, -0.1, -0.05, 0.42, 0, C), ball(0.13, 0, 0.86, 0.46, C, 0.85, 0.8, 1.8), ball(0.065, 0, 0.82, 0.7, C2), ball(0.035, 0.08, 0.98, 0.36, C2, 0.6, 1.3, 0.6), ball(0.035, -0.08, 0.98, 0.36, C2, 0.6, 1.3, 0.6)]),
        tail: mergeGeos([rod(0.04, 0.025, 0.5, 0, 0, 0, 2.9, 0, C2)]),
        upper: mergeGeos([legSeg(0.13, 0.075, 0.62, C), ball(0.085, 0, -0.62, 0, C2)]), lower: legSeg(0.07, 0.055, 0.66, C, '#6a5038'),
        legs: [[0.17, 1.38, 0.55], [-0.17, 1.38, 0.55], [0.17, 1.4, -0.55], [-0.17, 1.4, -0.55]], upLen: [0.62, 0.62],
        neck: [0, 1.95, 0.7], tailAt: [0, 1.8, -0.72], headDown: 1.25, tailUp: -0.1, swish: 0.2, swing: 0.4, knee: 0.75, bob: 0.05, deadY: 0.6
    }, 40);
    return { deer, sheep, camel };
}
