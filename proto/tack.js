// Own-art tack: bridle, reins from the rider's hands to the bit, girth and
// stirrup leathers. Built from the posed bone positions of both skeletons.
import * as THREE from './three.module.js';
import { M } from './units.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function tubeBetween(a, b, r, mat, seg = 8) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg, 1, false), mat);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), dir.normalize());
    m.castShadow = true;
    return m;
}

export function dressTack(horse) {
    const g = new THREE.Group();
    const b = {};
    horse.traverse(o => { if (o.isBone) b[o.name.replace(/_/g, ' ').trim()] = o; });
    const P = n => (b[n] ? b[n].getWorldPosition(new THREE.Vector3()) : null);

    const mouth = P('horse Xtra Mouth');
    const headB = P('horse Head');
    const spine = P('horse Spine2') || P('horse Spine1');
    const leather = M.leather;
    const strap = new THREE.MeshStandardMaterial({ color: '#4a3220', roughness: 0.66, metalness: 0.02 });

    // ---- bridle: noseband, cheek pieces, browband, bit
    if (mouth && headB) {
        const fwd = new THREE.Vector3().subVectors(mouth, headB).normalize();
        const nose = new THREE.Mesh(new THREE.TorusGeometry(0.083, 0.011, 6, 22), strap);
        nose.quaternion.setFromUnitVectors(V(0, 0, 1), fwd);
        nose.position.copy(mouth).addScaledVector(fwd, -0.055);
        nose.castShadow = true;
        g.add(nose);
        const brow = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.011, 6, 22), strap);
        brow.quaternion.setFromUnitVectors(V(0, 0, 1), fwd);
        brow.position.copy(headB).addScaledVector(fwd, 0.03).add(V(0, 0.045, 0));
        brow.castShadow = true;
        g.add(brow);
        const poll = headB.clone().add(V(0, 0.085, -0.02));
        for (const sx of [-1, 1]) {
            const side = mouth.clone().add(V(sx * 0.062, 0.01, 0));
            g.add(tubeBetween(side, poll.clone().add(V(sx * 0.04, 0, 0)), 0.0085, strap));
        }
        // bit: a short bar through the mouth with a ring at each end
        const bitBar = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.15, 8), M.steelWorn);
        bitBar.rotation.z = Math.PI / 2;
        bitBar.position.copy(mouth);
        g.add(bitBar);
        for (const sx of [-1, 1]) {
            const ring = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.007, 5, 14), M.steelWorn);
            ring.position.copy(mouth).add(V(sx * 0.082, 0, 0));
            ring.rotation.y = Math.PI / 2;
            g.add(ring);
        }
    }

    // ---- reins: hand to bit, with a little sag so they hang like leather
    if (mouth) {
        const n1 = P('horse Neck1'), n2 = P('horse Neck2');
        for (const s of ['L', 'R']) {
            const hand = P(`Bip01 ${s} Hand`);
            if (!hand) continue;
            const sx = s === 'L' ? -1 : 1;
            const bit = mouth.clone().add(V(sx * 0.082, 0, 0));
            const pts = [hand.clone().add(V(0, -0.015, 0.015))];
            // the rein rides along the near side of the neck instead of arcing over it
            if (n1) pts.push(n1.clone().add(V(sx * 0.135, -0.085, 0.02)));
            if (n2) pts.push(n2.clone().add(V(sx * 0.090, -0.065, 0.02)));
            pts.push(bit);
            const curve = new THREE.CatmullRomCurve3(pts);
            const rein = new THREE.Mesh(new THREE.TubeGeometry(curve, 26, 0.0075, 6, false), strap);
            rein.castShadow = true;
            g.add(rein);
        }
    }

    // ---- girth round the barrel, and stirrup leathers down to the boots
    if (spine) {
        const girth = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.019, 8, 26), strap);
        girth.rotation.y = Math.PI / 2;
        girth.scale.set(1, 1.05, 1);
        girth.position.copy(spine).add(V(0, -0.02, 0.02));
        girth.castShadow = true;
        g.add(girth);
        for (const sx of [-1, 1]) {
            const top = spine.clone().add(V(sx * 0.20, 0.10, 0.02));
            const foot = P(`Bip01 ${sx < 0 ? 'L' : 'R'} Foot`);
            const low = foot ? foot.clone().add(V(sx * 0.045, 0.06, 0.10)) : spine.clone().add(V(sx * 0.24, -0.55, 0.02));
            g.add(tubeBetween(top, low, 0.010, strap));
            const iron = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.011, 6, 16), M.steelWorn);
            iron.position.copy(low).add(V(0, -0.05, 0));
            iron.rotation.y = Math.PI / 2;
            iron.castShadow = true;
            g.add(iron);
        }
    }
    return g;
}
