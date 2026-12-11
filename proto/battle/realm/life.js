// The life of the land that is not people: fish in the river and the lakes, flocks of sheep and
// goats, camels in the dry country, fishing boats, clouds overhead and the winter rain.
// Everything here is instanced or a single mesh, so it costs a few draw calls.
import * as THREE from '../three.module.js?v=b11dec-a';
import { mergeGeos } from './world.js?v=b25';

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
    const body = mergeGeos([ball(0.12, 0, 0, 0, '#9fb0aa', 0.45, 0.5, 1.6, 1), (() => { const t = new THREE.ConeGeometry(0.08, 0.14, 4); t.rotateX(-Math.PI / 2); t.translate(0, 0, -0.24); return colored(t, '#7e8e88'); })()]);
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
                e.set(-pitch, yaw, 0, 'YXZ'); q.setFromEuler(e);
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
    const wood = new THREE.MeshStandardMaterial({ color: '#7a5634', roughness: 0.85 });
    const dark = new THREE.MeshStandardMaterial({ color: '#4a3422', roughness: 0.9 });
    const sailM = new THREE.MeshStandardMaterial({ color: '#e6dcc4', roughness: 1, side: THREE.DoubleSide });
    const g = new THREE.Group();
    const hullShape = new THREE.Shape();
    hullShape.moveTo(0, -1.9); hullShape.quadraticCurveTo(0.85, -1.1, 0.8, 0.6); hullShape.quadraticCurveTo(0.7, 1.6, 0, 2.0);
    hullShape.quadraticCurveTo(-0.7, 1.6, -0.8, 0.6); hullShape.quadraticCurveTo(-0.85, -1.1, 0, -1.9);
    const hull = new THREE.Mesh(new THREE.ExtrudeGeometry(hullShape, { depth: 0.55, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }), wood);
    hull.rotation.x = Math.PI / 2; hull.position.y = 0.45; hull.castShadow = true; g.add(hull);
    const deck = new THREE.Mesh(new THREE.ShapeGeometry(hullShape), dark); deck.rotation.x = -Math.PI / 2; deck.position.y = 0.32; deck.scale.set(0.9, 0.9, 1); g.add(deck);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.6, 6), dark); mast.position.set(0, 1.6, 0.4); g.add(mast);
    const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 6), dark); yard.rotation.z = Math.PI / 2 - 0.35; yard.position.set(0, 2.6, 0.4); g.add(yard);
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.5), sailM); sail.position.set(0.05, 1.9, 0.45); sail.rotation.set(0, Math.PI / 2, 0.2); g.add(sail);
    for (const [x, z, c] of [[0.25, -0.9, '#8a6a4a'], [-0.2, 1.1, '#6a5a3a']]) {
        const man = new THREE.Group();
        const cm = new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 }), skin = new THREE.MeshStandardMaterial({ color: '#b98a62' });
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.6, 8), cm); b.position.y = 0.6; man.add(b);
        const h = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), skin); h.position.y = 1.0; man.add(h);
        const t = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 5), new THREE.MeshStandardMaterial({ color: '#e0d6c0' })); t.scale.y = 0.6; t.position.y = 1.07; man.add(t);
        man.position.set(x, 0.3, z); g.add(man);
    }
    const net = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 5), new THREE.MeshStandardMaterial({ color: '#9a8a6a', roughness: 1, wireframe: true })); net.scale.y = 0.4; net.position.set(0, 0.45, -0.3); g.add(net);
    g.userData.sail = sail;
    return g;
}

// ---------------------------------------------------------------- the sky: clouds, and rain in winter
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
