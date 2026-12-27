// Banners on the field (Test 208): about one man in nine carries his side's banner, and each lord carries a
// big one (Saladin's green, Richard's red). Two instanced meshes for the whole field: the poles and the cloths.
// The cloth trails behind the bearer and flutters; nothing here touches the simulation.
import * as THREE from '../three.module.js?v=b11dec-a';

const MAX = 48;
export function makeBanners(scene) {
    const poleGeo = new THREE.CylinderGeometry(0.035, 0.05, 3.3, 5); poleGeo.translate(0, 1.65, 0);
    const clothGeo = new THREE.PlaneGeometry(1.15, 0.78, 5, 1); clothGeo.translate(0.575, -0.39, 0);   // hinged on the pole, hanging from its top
    // a fixed ripple along the cloth (the whole cloth also swings, so it reads as moving)
    const pos = clothGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) { const x = pos.getX(i); pos.setZ(i, Math.sin(x * 5.2) * 0.08 * x); }
    clothGeo.computeVertexNormals();
    const poles = new THREE.InstancedMesh(poleGeo, new THREE.MeshLambertMaterial({ color: '#5b3d22' }), MAX);
    const cloth = new THREE.InstancedMesh(clothGeo, new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), MAX);
    for (const m of [poles, cloth]) { m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = false; scene.add(m); }
    const mat = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), v = new THREE.Vector3(), col = new THREE.Color();
    cloth.setColorAt(0, col.set('#ffffff'));
    let seq = 0;
    return {
        // people: the field; colorOf(side) gives the side's colour; cx,cz,r: only banners near the view
        update(people, colorOf, t, cx, cz, r, on = true) {
            let n = 0;
            if (on) for (const p of people) {
                if (n >= MAX) break;
                if (p.dead || p.boarded || p.onWall || p.down || (p.fig && p.fig.visible === false)) continue;
                const lord = p.role === 'lord';
                if (!lord && p.role !== 'soldier') continue;
                if (p.flag === undefined) p.flag = !lord && (seq++ % 9 === 4);
                if (!lord && !p.flag) continue;
                if (Math.abs(p.x - cx) > r || Math.abs(p.z - cz) > r) continue;
                const k = lord ? 1.75 : 1, rot = p.rot || 0, y = (p.y || 0) + (p.troop === 'cav' ? 0.9 : 0);
                s.set(k, k, k);
                q.setFromEuler(e.set(0, rot, 0)); v.set(p.x - Math.sin(rot) * 0.25, y, p.z - Math.cos(rot) * 0.25); mat.compose(v, q, s); poles.setMatrixAt(n, mat);
                const flutter = Math.sin(t * (p.fig?.walk ? 5.5 : 2.4) + p.x * 0.7) * (p.fig?.walk ? 0.32 : 0.18);
                q.setFromEuler(e.set(0, rot + Math.PI / 2 + flutter, 0)); v.y = y + 3.25 * k; mat.compose(v, q, s); cloth.setMatrixAt(n, mat);
                cloth.setColorAt(n, col.set(colorOf(p.side)));
                n++;
            }
            poles.count = n; cloth.count = n;
            if (n) { poles.instanceMatrix.needsUpdate = true; cloth.instanceMatrix.needsUpdate = true; if (cloth.instanceColor) cloth.instanceColor.needsUpdate = true; }
        }
    };
}
