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
            // a rein is a straight-ish leather from the hand forward to the bit, with one
            // small sag; it must never arc up over the neck
            const h0 = hand.clone().add(V(0, -0.015, 0.015));
            const sag = h0.clone().lerp(bit, 0.45).add(V(sx * 0.03, -0.075, 0));
            const pts = [h0, sag, bit];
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
            const foot = P(`Bip01 ${sx < 0 ? 'L' : 'R'} Foot`);
            // the stirrup iron hangs directly under the sole, and the leather runs from the
            // saddle's side straight down to it, so the boot sits in the iron
            const ironC = foot ? foot.clone().add(V(sx * 0.012, -0.085, 0.035)) : spine.clone().add(V(sx * 0.24, -0.55, 0.02));
            const top = spine.clone().add(V(sx * 0.215, 0.075, 0.03));
            g.add(tubeBetween(top, ironC.clone().add(V(0, 0.052, 0)), 0.011, strap));
            const iron = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.012, 6, 18), M.steelWorn);
            iron.position.copy(ironC);
            iron.rotation.set(0, Math.PI / 2, 0);
            iron.scale.set(1, 0.85, 1);
            iron.castShadow = true;
            g.add(iron);
            // the tread: a flat bar under the boot sole
            const tread = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.012, 0.042), M.steelWorn);
            tread.position.copy(ironC).add(V(0, -0.048, 0));
            tread.castShadow = true;
            g.add(tread);
        }
    }
    return g;

    // ---- mane: the model's own mane is a flat card, so build a ragged crest with real
    // thickness along the neck bones, plus a forelock over the brow
    const poll = P('horse Head'), withers = P('horse Spine2') || spine;
    if (poll && withers) {
        const n1 = P('horse Neck1'), n2 = P('horse Neck2');
        const crest = new THREE.CatmullRomCurve3(
            [withers, n1, n2, poll].filter(Boolean).map(v => v.clone().add(V(0, 0.075, 0)))
        );
        const hair = new THREE.MeshStandardMaterial({ color: '#4a3524', roughness: 0.92 });
        for (let i = 0; i < 22; i++) {
            const t = i / 21;
            const p = crest.getPoint(t);
            const tan = crest.getTangent(t);
            const h = 0.16 - t * 0.055;
            const strand = new THREE.Mesh(new THREE.BoxGeometry(0.042, h, 0.075), hair);
            strand.position.copy(p).add(V(0, h * 0.30, 0));
            strand.rotation.set(-0.35 + Math.sin(i * 2.1) * 0.10, Math.sin(i * 1.7) * 0.10, Math.sin(i * 2.7) * 0.14);
            strand.castShadow = true;
            g.add(strand);
        }
        // forelock between the ears
        const fl = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.05), hair);
        fl.position.copy(poll).add(V(0, 0.05, -0.04));
        fl.rotation.x = -0.5;
        fl.castShadow = true;
        g.add(fl);
    }
    return g;
}
