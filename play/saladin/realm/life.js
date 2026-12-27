// The life of the land that is not people: fish in the river and the lakes, flocks of sheep and
// goats, camels in the dry country, fishing boats, clouds overhead and the winter rain.
// Everything here is instanced or a single mesh, so it costs a few draw calls.
import * as THREE from '../three.module.js?v=b11dec-a';
import { livingCurve, maritimeTexture, pelageTexture, surfaceCoords } from './habitat-art.js';
import { mergeGeos } from './world.js?v=vegetation-review2';

function colored(geo, hex) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv');
    return g;
}
const ball = (r, x, y, z, hex, sx = 1, sy = 1, sz = 1, det = 1) => { const g = new THREE.IcosahedronGeometry(r, det); g.scale(sx, sy, sz); g.translate(x, y, z); return colored(g, hex); };
const cyl = (r0, r1, h, y, hex, x = 0, z = 0, rx = 0) => { const g = new THREE.CylinderGeometry(r1, r0, h, 7); g.translate(0, -h / 2, 0); if (rx) g.rotateX(rx); g.translate(x, y, z); return colored(g, hex); };

// A cross-section loft keeps profiles continuous while allowing separate skin colours per side.
const rgb=c=>new THREE.Color(c);
function loft(rings,nu,paint){
    const points=[],color=[],index=[];
    for(let j=0;j<rings.length;j++)for(let i=0;i<=nu;i++){
        const [z,y,rx,ry,below=ry]=rings[j],a=i*Math.PI*2/nu,u=Math.sin(a),v=Math.cos(a),yy=y+(v<0?below:ry)*v;
        points.push(rx*u,yy,z);const c=paint(u,v,j/(rings.length-1),z,yy);color.push(c.r,c.g,c.b);
        if(j&&i){const n=j*(nu+1)+i;index.push(n,n-nu-1,n-1,n-1,n-nu-1,n-nu-2);}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.setAttribute('color',new THREE.Float32BufferAttribute(color,3));g.setIndex(index);
    g.computeVertexNormals();return g.toNonIndexed();
}
const blend=(a,b,t)=>a.clone().lerp(b,Math.min(1,Math.max(0,t)));
function taper(points,hex){
    const items=[];
    for(let i=1;i<points.length;i++){
        const a=points[i-1],b=points[i],u=new THREE.Vector3(...a.slice(0,3)),v=new THREE.Vector3(...b.slice(0,3)),d=new THREE.Vector3().subVectors(v,u);
        const g=new THREE.CylinderGeometry(b[3],a[3],d.length()+.015,10);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize()));g.translate(...u.add(v).multiplyScalar(.5).toArray());items.push(colored(g,hex));
        if(i<points.length-1)items.push(ball(a[3],a[0],a[1],a[2],hex,1,1,1,1));
    }
    return mergeGeos(items);
}
function fin(arr,hex){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(arr.flat(),3));g.computeVertexNormals();return colored(g,hex);}

// ---------------------------------------------------------------- fish
// small silver fish that swim in loops under the surface and now and then leap with a splash
export function createFish(scene, W, count = 90) {
    const silver=rgb('#ccd4b9'),belly=rgb('#efe0b3'),dorsal=rgb('#3a5646'),lateral=rgb('#71865e');
    const body = surfaceCoords(mergeGeos([
        loft([[-.39,0,.016,.026],[-.30,.001,.033,.057],[-.17,.012,.062,.102],[-.025,.012,.092,.145],[.12,.009,.099,.150],[.24,-.005,.078,.114],[.35,-.012,.052,.069],[.40,-.025,.009,.012]],12,
             (u,v,t)=>v>.08?blend(silver,dorsal,v*v):v>-.35?blend(silver,lateral,.45*(1-Math.abs(v+.15)*3)):blend(silver,belly,-v*.85)),
        fin([[0,-.052,-.30],[0,-.119,-.237],[0,-.099,-.127],[0,.071,-.33],[0,.117,-.24],[0,.071,-.18]],'#858b6f'),
        fin([[.072,-.075,.11],[.091,-.15,.01],[.067,-.089,-.06],[-.072,-.075,.11],[-.067,-.089,-.06],[-.091,-.15,.01]],'#919174'),
        fin([[0,.121,-.15],[0,.23,-.04],[0,.125,.12],[0,.121,-.15],[0,.16,-.20],[0,.23,-.04]],'#5d7465'),
        fin([[.098,0,.14],[.18,-.06,-.08],[.071,-.067,.075],[-.098,0,.14],[-.071,-.067,.075],[-.18,-.06,-.08]],'#798b75'),
        ball(.028,.066,.026,.275,'#b7a87a',.43,1,1,0),ball(.028,-.066,.026,.275,'#b7a87a',.43,1,1,0),
        ball(.017,.079,.028,.277,'#201f15',.47,1,1,0),ball(.017,-.079,.028,.277,'#201f15',.47,1,1,0)
    ]),'scales');
    const tail = surfaceCoords(mergeGeos([fin([[0,0,0],[0,.15,-.24],[0,.082,-.215],[0,0,0],[0,.082,-.215],[0,.012,-.15],[0,0,0],[0,.012,-.15],[0,-.072,-.20],[0,0,0],[0,-.072,-.20],[0,-.136,-.224]],'#7f9a80')]),'scales');
    const mat = new THREE.MeshStandardMaterial({map:pelageTexture('scales'),vertexColors:true,roughness:.36,metalness:.14,side:THREE.DoubleSide,emissive:'#505142',emissiveIntensity:.09});
    const mesh = new THREE.InstancedMesh(body,mat,count), tailMesh=new THREE.InstancedMesh(tail,mat,count);
    mesh.name='river-fish-bodies';tailMesh.name='river-fish-tails';mesh.frustumCulled=tailMesh.frustumCulled=false;scene.add(mesh,tailMesh);
    const fish = [];
    let tries = 0;
    while (fish.length < count && tries++ < 20000) {
        const x = (Math.random() - 0.5) * W.HALF * 1.9, z = (Math.random() - 0.5) * W.HALF * 1.9;
        if (W.groundHeight(x, z) > W.WATER_Y - 0.7) continue;   // deep enough water only
        fish.push({ x, z, cx: x, cz: z, r: 1 + Math.random() * 3, a: Math.random() * 6.28, sp: (0.4 + Math.random() * 0.6) * (Math.random() < 0.5 ? 1 : -1), jump: -1, depth: 0.25 + Math.random() * 0.3 });
    }
    mesh.count = tailMesh.count = fish.length;
    const m = new THREE.Matrix4(), m2=new THREE.Matrix4(), out=new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1), unit=new THREE.Vector3(1,1,1);
    fish.forEach((f,i)=>{f.scale=.55+(i%9)*.075;});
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
                e.set(-pitch,yaw+Math.sin(f.t)*.075,Math.sin(f.t*.5)*.04,'YXZ');q.setFromEuler(e);
                m.compose(v.set(f.x,y,f.z),q,s.setScalar(f.scale));mesh.setMatrixAt(i,m);
                q.setFromEuler(e.set(0,Math.sin(f.t)*.48,0));m2.compose(v.set(0,0,-.341),q,unit);tailMesh.setMatrixAt(i,out.multiplyMatrices(m,m2));
            }
            mesh.instanceMatrix.needsUpdate = tailMesh.instanceMatrix.needsUpdate = true;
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

let wakeAtlas;
// All trim around a hull is one mesh. Its path follows the existing dressed planking profile.
function strake(path,ink,thickness=.06){
    const points=[],color=[],idx=[];const c=new THREE.Color(ink);
    for(const side of [-1,1]){
        const base=points.length/3;
        for(let j=0;j<path.length;j++){
            const [x,y,z]=path[j];for(const [ox,oy] of [[-.017,-thickness],[.025,-thickness],[.031,0],[-.018,0]]){
                points.push(side*(x+ox),y+oy,z);color.push(c.r,c.g,c.b);
            }
            if(j)for(let i=0;i<4;i++){const a=base+(j-1)*4+i,b=base+(j-1)*4+(i+1)%4;idx.push(a,b,a+4,b,b+4,a+4);}
        }
    }
    const gi=new THREE.BufferGeometry();gi.setAttribute('position',new THREE.Float32BufferAttribute(points,3));gi.setAttribute('color',new THREE.Float32BufferAttribute(color,3));gi.setIndex(idx);gi.computeVertexNormals();
    return gi;
}
const trimMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.86,side:THREE.DoubleSide});
function addTrim(g,profiles){const m=new THREE.Mesh(mergeGeos(profiles.map(([path,color,h])=>strake(path,color,h))),trimMat.clone());m.receiveShadow=true;g.add(m);}
function addWake(g,len,width){
    if(!wakeAtlas){
        const c=document.createElement('canvas');c.width=128;c.height=256;
        const x=c.getContext('2d');x.lineCap='round';
        for(let j=0;j<7;j++)for(const sign of [-1,1]){
            const fade=x.createLinearGradient(64,18+j*5,64,242-j*7);fade.addColorStop(0,'rgba(239,253,255,.52)');fade.addColorStop(.46,'rgba(231,249,248,.20)');fade.addColorStop(1,'rgba(215,239,238,0)');
            x.strokeStyle=fade;x.lineWidth=5-j*.52;x.beginPath();x.moveTo(64+sign*(4+j*1.1),25+j*4);x.bezierCurveTo(64+sign*(11+j*1.9),65,64+sign*(24+j*3.1),140,64+sign*(38+j*3.1),243-j*7);x.stroke();
        }
        for(let i=0;i<78;i++){const y=22+(i*83%218),d=3+(i*17%Math.max(5,Math.floor(y*.2)));x.fillStyle=`rgba(240,252,250,${.19*(1-y/280)})`;x.fillRect(64+((i%2)?1:-1)*d,y,1+(i%3),1);}
        wakeAtlas=new THREE.CanvasTexture(c);wakeAtlas.colorSpace=THREE.SRGBColorSpace;
    }
    const mat=new THREE.MeshBasicMaterial({map:wakeAtlas,transparent:true,depthWrite:false,opacity:0,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1});
    const w=new THREE.Mesh(new THREE.PlaneGeometry(width,len),mat);w.rotation.x=-Math.PI/2;w.position.set(0,.13,-len*.43);w.castShadow=false;w.renderOrder=3;w.visible=false;g.add(w);
    let k=0;
    g.userData.wake=(dt,moving,t)=>{k+=((moving?1:0)-k)*Math.min(1,dt*1.7);w.visible=k>.025;w.material.opacity=k*(.58+.07*Math.sin(t*1.5));w.scale.set(.94+.12*k, .8+.2*k,1);};
}
// ---------------------------------------------------------------- boats
// a fishing boat: a hull of planks, a short mast, a furled sail, two men and a net
export function boatModel() {
    // a Levantine fishing boat of the Crusade era: a double-ended planked hull with a waterline
    // stain, benches, one mast with a lateen yard and a bellied triangular sail, rigging, oars,
    // a steering oar, a net and rope coil, a basket of fish, and two fishermen in tunics and headcloths
    const planks=maritimeTexture('wood');
    const wood = new THREE.MeshStandardMaterial({ map:planks, color: '#ab8054', roughness: 0.85, vertexColors: true, side: THREE.DoubleSide });
    const woodP = new THREE.MeshStandardMaterial({ color: '#7a5634', roughness: 0.85 });
    const dark = new THREE.MeshStandardMaterial({ color: '#45301d', roughness: 0.9 });
    const sailM = new THREE.MeshStandardMaterial({ color: '#f9efdd', map:maritimeTexture('linen'), roughness: 1, side: THREE.DoubleSide });
    const ropeM = new THREE.MeshStandardMaterial({ color: '#8a7a58', roughness: 1 });
    const g = new THREE.Group();
    const spar = (p0, p1, r, m) => { const d = p1.clone().sub(p0), len = d.length(); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), m || dark); c.position.copy(p0).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); c.castShadow = true; return c; };

    // the hull: eleven sections of a half-ellipse, swelling amidships, rising to bow and stern
    const SEC = 19, LEN = 4.4;
    const prof = (t) => {
        const w = Math.pow(Math.sin(Math.pow(t, 0.85) * Math.PI), 0.7) * 0.78;
        const sheer = 0.6 + Math.pow(Math.abs(t - 0.45) * 1.65, 2) * 0.6 + (t > 0.9 ? 0.16 : 0);
        const keel = -0.32 + Math.pow(Math.abs(t - 0.5) * 1.55, 2) * 0.38;
        return [w, sheer, keel];
    };
    const PTS = 7, pos = [], col = [], uv = [], idxA = [];
    for (let s = 0; s < SEC; s++) {
        const t = s / (SEC - 1), [w, sheer, keel] = prof(t), z = (t - 0.5) * LEN;
        const plank = .89 + .11*Math.cos(s*.7);
        for (let k = 0; k < PTS; k++) {
            const a = Math.PI * (k / (PTS - 1) - .5);
            const x = Math.sin(a) * w, y = keel + (1-Math.cos(a)) * (sheer - keel);
            pos.push(x, y, z);uv.push(t*1.5,Math.abs(k/(PTS-1)-.5)*1.8);
            const stain = y < -0.04 ? 0.52 : 1;const grain=(.93+.07*Math.sin(k*5.1+s*.73));
            col.push(plank*stain*grain,plank*stain*grain*.96,plank*stain*grain*.88);
        }
    }
    for (let s = 0; s < SEC - 1; s++) for (let k = 0; k < PTS - 1; k++) { const a = s * PTS + k, b = a + PTS; idxA.push(a, b, a + 1, a + 1, b, b + 1); }
    const hullGeo = new THREE.BufferGeometry();
    hullGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    hullGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    hullGeo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    hullGeo.setIndex(idxA); hullGeo.computeVertexNormals();
    const hull = new THREE.Mesh(hullGeo, wood); hull.castShadow = true; hull.receiveShadow = true; g.add(hull);

    // floor, benches, and the gunwale rail following the sheer
    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 3.4), dark); floor.position.y = 0.02; g.add(floor);
    for (const bz of [-1.0, 0.15, 1.2]) { const t = bz / LEN + 0.5, [w] = prof(t); const bench = new THREE.Mesh(new THREE.BoxGeometry(w * 1.72, 0.05, 0.3), woodP); bench.position.set(0, 0.34, bz); g.add(bench); }
    const rail=Array.from({length:SEC},(_,i)=>{const t=i/(SEC-1),[w,sh]=prof(t);return [w,sh+.047,(t-.5)*LEN];});
    const upper=rail.map(([w,sh,z])=>[w*.973,sh-.155,z]);
    addTrim(g,[[rail,'#473323',.095],[upper,'#8a9271',.048]]);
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
            p.setZ(i, Math.sin(along * Math.PI) * Math.min(1, perp / 1.4) * .39);
        }
        const uv=sailGeo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,(uv.getX(i)-tack[0])/(peak[0]-tack[0]),(uv.getY(i)-clew[1])/(peak[1]-clew[1]));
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

    g.userData.sail = rig; g.userData.net = net; g.userData.oars = oars;addWake(g,10,5.1);
    return g;
}

// ---------------------------------------------------------------- the sky: clouds, and rain in winter
// a transport galley of the period: a long planked hull with a raised stern castle and a deck, a row of
// oars a side, two masts with great square sails striped in the army's colours. The sails are furled up
// to their yards in harbour and let fall full when she sails (userData.setSail(0..1)); the oars sweep.
export function shipModel(stripe = '#2f5a3a') {
    const g = new THREE.Group();
    const planks=maritimeTexture('wood');
    const hullM = new THREE.MeshStandardMaterial({ map:planks, color: '#ae8054', roughness: 0.8, vertexColors: true, side: THREE.DoubleSide });
    const deckM = new THREE.MeshStandardMaterial({ color: '#a07a4a', roughness: 0.85 });
    const darkM = new THREE.MeshStandardMaterial({ color: '#3f2a18', roughness: 0.9 });
    const sailM = new THREE.MeshStandardMaterial({ color: '#fdf1dc', map:maritimeTexture('linen',stripe), roughness: 0.95, side: THREE.DoubleSide });
    const stripeM = new THREE.MeshStandardMaterial({ color: stripe, roughness: 0.95, side: THREE.DoubleSide });
    const ropeM = new THREE.MeshStandardMaterial({ color: '#8a7a58', roughness: 1 });
    const spar = (p0, p1, r, m) => { const d = p1.clone().sub(p0), len = d.length(); const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.85, len, 7), m || darkM); c.position.copy(p0).addScaledVector(d, 0.5); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); c.castShadow = true; return c; };
    // the hull: sections along its length, broad amidships, high and narrow at bow and stern
    const SEC = 23, LEN = 9.6, PTS = 17, pos = [], col = [], uv = [], idx = [];
    for (let s = 0; s < SEC; s++) {
        const t = s / (SEC - 1), z = (t - 0.5) * LEN;
        const w = Math.pow(Math.sin(Math.pow(t, 0.9) * Math.PI), 0.55) * 1.45 + 0.05;
        const sheer = 1.0 + Math.pow(Math.abs(t - 0.45) * 1.9, 2.2) * 0.9;
        const keel = -0.55 + Math.pow(Math.abs(t - 0.5) * 1.8, 2) * 0.5;
        for (let k = 0; k < PTS; k++) {
            const a = Math.PI * (k / (PTS - 1) - .5), x = Math.sin(a) * w, y = keel + (1-Math.cos(a)) * (sheer - keel);
            pos.push(x, y, z);uv.push(t*2.5,Math.abs(k/(PTS-1)-.5)*2.3);
            const band = y > sheer - .16 ? .79 : y < .02 ? .50 : (.90+(k%2)*.10)*(.95+Math.sin(s*.7+k*1.8)*.07);   // dark wale, tarred bottom, planks
            col.push(band, band, band);
        }
    }
    for (let s = 0; s < SEC - 1; s++) for (let k = 0; k < PTS - 1; k++) { const a = s * PTS + k, b = a + PTS; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); hg.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));hg.setIndex(idx); hg.computeVertexNormals();
    const hull = new THREE.Mesh(hg, hullM); hull.castShadow = true; hull.receiveShadow = true; g.add(hull);
    const rail=Array.from({length:SEC},(_,i)=>{const t=i/(SEC-1),w=Math.pow(Math.sin(Math.pow(t,.9)*Math.PI),.55)*1.45+.05;return [w,1.026+Math.pow(Math.abs(t-.45)*1.9,2.2)*.9,(t-.5)*LEN];});
    addTrim(g,[[rail,'#745031',.102],[rail.map(([w,y,z])=>[w*.983,y-.118,z]),stripe,.088],[rail.map(([w,y,z])=>[w*.958,y-.221,z]),'#b98e54',.037]]);
    const deckGeo=new THREE.BufferGeometry(), dp=[],di=[],dc=[],du=[];
    for(let j=0;j<23;j++){
        const t=j/22,w=Math.max(.055,Math.pow(Math.sin(Math.pow(t,.9)*Math.PI),.55)*1.40),y=.72+.24*Math.pow(Math.abs(t-.5)*2,2.4);
        for(const side of [-1,1]){dp.push(w*side,y,(t-.5)*LEN);du.push(t*2.2,side*w*.49+.8);const v=(j%3===0?.81:j%3===1?.92:1);dc.push(v,v,v*.95);}
        if(j){const n=j*2;di.push(n-2,n,n-1,n-1,n,n+1);}
    }
    deckGeo.setAttribute('position',new THREE.Float32BufferAttribute(dp,3));deckGeo.setAttribute('color',new THREE.Float32BufferAttribute(dc,3));deckGeo.setAttribute('uv',new THREE.Float32BufferAttribute(du,2));deckGeo.setIndex(di);deckGeo.computeVertexNormals();
    const deck=new THREE.Mesh(deckGeo,new THREE.MeshStandardMaterial({color:'#c09a67',map:planks,vertexColors:true,roughness:.88,side:THREE.DoubleSide}));deck.receiveShadow=true;g.add(deck);
    for(let j=1;j<22;j+=2){
        const t=j/22,w=Math.max(.055,Math.pow(Math.sin(Math.pow(t,.9)*Math.PI),.55)*1.39),y=1.02+Math.pow(Math.abs(t-.45)*1.9,2.2)*.9,z=(t-.5)*LEN;
        for(const side of [-1,1])g.add(spar(new THREE.Vector3(w*side,y-.22,z),new THREE.Vector3(w*side,y+.04,z),.019,darkM));
    }
    // the stern castle: a raised deck with a rail and a lantern
    const castle = new THREE.Mesh(new THREE.BoxGeometry(2.17,.64,1.86),new THREE.MeshStandardMaterial({color:'#977246',map:planks,roughness:.93})); castle.position.set(0, 1.15, -LEN * 0.38); castle.castShadow = true; g.add(castle);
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
        for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), y = pp.getY(i); pp.setZ(i, Math.cos(x / sw * Math.PI) * Math.sin(-y / H * Math.PI) * .78 + Math.sin(x*1.8+y*.58)*Math.sin(-y/H*Math.PI)*.07); }
        geo.computeVertexNormals();
        const cloth = new THREE.Mesh(geo, sailM); cloth.castShadow = true; sail.add(cloth);
        g.add(sail); sails.push(sail);
        // stays fore and aft
        g.add(spar(new THREE.Vector3(0, mh, mz), new THREE.Vector3(0, 1.0, mz + 3.2), 0.02, ropeM));
        g.add(spar(new THREE.Vector3(0, mh, mz), new THREE.Vector3(0, 1.0, mz - 3.2), 0.02, ropeM));
        for (const x of [-1.3, 1.3]) g.add(spar(new THREE.Vector3(0, mh - 0.6, mz), new THREE.Vector3(x, 1.0, mz), 0.018, ropeM));
    }
    // a pennant at the main masthead
    const flagGeo=new THREE.BufferGeometry();flagGeo.setAttribute('position',new THREE.Float32BufferAttribute([-.60,.175,0,-.60,-.175,0,.60,-.155,-.075,-.60,.175,0,.60,-.155,-.075,.34,0,-.04,-.60,.175,0,.34,0,-.04,.60,.17,.02],3));flagGeo.computeVertexNormals();
    const pen = new THREE.Mesh(flagGeo, stripeM); pen.position.set(0.6, 7.4, LEN * 0.12); g.add(pen);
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
    g.userData.setSail(0);addWake(g,19,9.8);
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
// 25 Dec 2026: each story city has its own look and size: stone of its place (basalt at Tiberias, pale sand at
// Ascalon), a mosque and a green banner where Saladin's men hold it, a church and a red banner where the crusaders
// do, the lighthouse at Alexandria, the harbour mole at Acre and Jaffa. Walls and houses are merged by material so
// a large city costs a handful of draw calls.
const CITY_STONE = { acre: '#cdbb92', tiberias: '#6f6a63', ascalon: '#dccca6', jaffa: '#d3c39d', alexandria: '#e4d8bc' };
export function cityModel(kind, w, d, groundAt, grand=false, holder=null) {
    const g = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({ color: CITY_STONE[kind] || '#d9ccae', roughness: 0.92 });
    const dark = new THREE.MeshStandardMaterial({ color: kind === 'tiberias' ? '#4a4641' : '#a8977a', roughness: 0.95 });
    const roof = new THREE.MeshStandardMaterial({ color: kind === 'tiberias' ? '#8a8378' : '#c7b896', roughness: 1 });
    const gold = new THREE.MeshStandardMaterial({ color: '#e3b448', metalness: 0.75, roughness: 0.3 });
    const lead = new THREE.MeshStandardMaterial({ color: '#7d8590', metalness: 0.4, roughness: 0.5 });
    const green = new THREE.MeshStandardMaterial({ color: '#3f7f52', roughness: 0.7 });
    const tile = new THREE.MeshStandardMaterial({ color: '#9b4a32', roughness: 0.9 });
    const box = (sx, sy, sz, m, x, z, y0 = 0) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); b.position.set(x, groundAt(x, z) + y0 + sy / 2 - 0.3, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; };
    const cyl = (r0, r1, h, m, x, z, y0 = 0, seg = 12) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m); c.position.set(x, groundAt(x, z) + y0 + h / 2 - 0.3, z); c.castShadow = true; g.add(c); return c; };
    const domeAt = (r, m, x, z, y) => { const dm = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), m); dm.position.set(x, groundAt(x, z) + y - 0.3, z); dm.castShadow = true; g.add(dm); return dm; };
    const hw = w / 2, hd = d / 2, H = grand ? (w > 44 ? 10 : 9) : 7;
    // the walls with merlons, a square tower every few metres
    const wallRun = (x0, z0, x1, z1) => {
        const len = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(len / 3);
        for (let i = 0; i < n; i++) {
            const t = (i + 0.5) / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t;
            box(Math.abs(x1 - x0) > 0.1 ? len / n + 0.05 : 1.8, H, Math.abs(z1 - z0) > 0.1 ? len / n + 0.05 : 1.8, stone, x, z);
            if (i % 2 === 0) box(0.7, 0.8, 0.7, stone, x, z, H);
            if (i % 5 === 0) { box(4.4, H + 3.5, 4.4, stone, x, z); box(4.8, 0.5, 4.8, dark, x, z, H + 3.5); }
        }
    };
    wallRun(-hw, -hd, hw, -hd); wallRun(hw, -hd, hw, hd); wallRun(hw, hd, -hw, hd); wallRun(-hw, hd, -hw, -hd);
    // a gate in the south wall
    box(6.5, H + 4, 4.5, stone, 0, hd); box(3, 4.2, 4.7, new THREE.MeshStandardMaterial({ color: '#2a2218' }), 0, hd + 0.05);
    let keepTop = null;
    if(grand){
        // A taller inner keep and gatehouse on the same city footprint, only in Story.
        const kw=Math.min(16,w*.34),kd=Math.min(13,d*.34),cx=w*.07,cz=-d*.16;
        box(kw+2,2,kd+2,dark,cx,cz);box(kw,14,kd,stone,cx,cz,1.5);box(kw+.65,1,kd+.65,dark,cx,cz,13.5);
        for(const i of [-1,1])for(const j of [-1,1]){
            const x=cx+i*(kw*.47),z=cz+j*(kd*.46);
            box(4.8,17.5,4.8,stone,x,z);box(5.3,.75,5.3,dark,x,z,17);
            for(const k of [-1,0,1]){box(.65,1.2,.65,stone,x+k*1.68,z-2.1,17.6);box(.65,1.2,.65,stone,x+k*1.68,z+2.1,17.6);}
        }
        for(const x of [-4.2,4.2]){
            box(4.3,H+6,4.3,stone,x,hd-.5);box(4.8,.8,4.8,dark,x,hd-.5,H+5.5);
            box(.44,2.8,.12,dark,x,hd+1.7,H+1.6);
        }
        keepTop=[cx+kw*.47,cz-kd*.46,18.3];
        g.userData.storyCitadelCity=true;
    }
    const keepClear = (x, z) => grand && Math.abs(x - w * .07) < w * .25 && Math.abs(z + d * .16) < d * .25;
    // the houses: flat roofs at different heights, a few small domes; more of them in a larger city
    let s = 7 + w;
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    const houses = kind === 'jerusalem' ? 70 : Math.min(130, Math.round(w * d / 24));
    const quarter = [];
    for (let i = 0; i < houses; i++) {
        const x = (r() - 0.5) * (w - 8), z = (r() - 0.5) * (d - 8);
        if (kind === 'jerusalem' && Math.hypot(x, z) < 8 || keepClear(x, z) || Math.hypot(x + w * .22, z - d * .18) < 6.5) continue;
        const sx = 2.5 + r() * 3, sz = 2.5 + r() * 3, sy = 3 + r() * 4;
        box(sx, sy, sz, r() < 0.5 ? roof : stone, x, z);
        if (r() < 0.2 && kind !== 'tiberias') domeAt(Math.min(sx, sz) * 0.38, roof, x, z, sy);
        quarter.push([x, z]);
    }
    // the house of prayer of whoever holds the city, in its own open square
    if (kind !== 'jerusalem' && holder) {
        const px = -w * .22, pz = d * .18;
        if (holder === 'ay') {
            box(9, 6, 9, stone, px, pz); cyl(3.6, 3.6, 1.2, stone, px, pz, 6, 16); domeAt(3.6, kind === 'alexandria' ? green : lead, px, pz, 7.2);
            cyl(.85, 1, 13, stone, px + 5.4, pz - 3.6, 0, 10); cyl(1.15, 1.15, .8, dark, px + 5.4, pz - 3.6, 12.2, 10);
            const cap = new THREE.Mesh(new THREE.ConeGeometry(.9, 2, 10), lead); cap.position.set(px + 5.4, groundAt(px + 5.4, pz - 3.6) + 14.5, pz - 3.6); g.add(cap);
        } else {
            box(6, 6.5, 12, stone, px, pz); const nave = new THREE.Mesh(new THREE.CylinderGeometry(0, 4.6, 2.6, 4, 1), tile); nave.rotation.y = Math.PI / 4; nave.scale.z = 2; nave.position.set(px, groundAt(px, pz) + 7.2, pz); g.add(nave);
            box(4, 13, 4, stone, px, pz - 7.5); const spire = new THREE.Mesh(new THREE.ConeGeometry(3, 4, 4), tile); spire.rotation.y = Math.PI / 4; spire.position.set(px, groundAt(px, pz - 7.5) + 14.7, pz - 7.5); g.add(spire);
        }
    }
    if (kind === 'alexandria') {
        // the great lighthouse on the seaward corner, three stages and a fire on top
        const lx = -hw + 5, lz = -hd + 5;
        box(7, 12, 7, stone, lx, lz); box(5, 9, 5, stone, lx, lz, 12); cyl(1.9, 2.2, 6, stone, lx, lz, 21, 8);
        const fire = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffb347', emissive: '#ff8a1e', emissiveIntensity: 1.4 }));
        fire.position.set(lx, groundAt(lx, lz) + 27.6, lz); g.add(fire);
    }
    if (kind === 'tiberias') {
        // the citadel tower by the lake
        box(9, 16, 9, stone, hw - 6, -hd + 6); box(9.8, 0.7, 9.8, dark, hw - 6, -hd + 6, 16);
    }
    // a banner over the keep in the colour of whoever holds the city
    if (holder && keepTop) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 5, 6), new THREE.MeshStandardMaterial({ color: '#4a3422' }));
        const [bx, bz, by] = keepTop; pole.position.set(bx, groundAt(bx, bz) + by + 2.2, bz); g.add(pole);
        const cloth = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.1), new THREE.MeshStandardMaterial({ color: holder === 'ay' ? '#2f7a43' : '#b3241e', side: THREE.DoubleSide, roughness: .85 }));
        cloth.position.set(bx + 1.75, groundAt(bx, bz) + by + 3.8, bz); g.add(cloth); cloth.userData.keepMesh = true; pole.userData.keepMesh = true;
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
    } else if (kind === 'acre' || kind === 'jaffa' || !kind) {
        // the tower of flies out on the harbour mole, the great tower of the citadel
        box(8, 16, 8, stone, -hw + 5, -hd + 6); box(8.8, 0.6, 8.8, dark, -hw + 5, -hd + 6, 16);
        for (let i = 0; i < 6; i++) box(3, 1.5, 3, dark, -hw - 4 - i * 3, 0, -1.2);
        box(5, 11, 5, stone, -hw - 20, 0, -1.5);
    }
    if (kind !== 'jerusalem') {
        // merge the stonework by material: hundreds of boxes become a few meshes
        const byMat = new Map(), keep = [];
        g.updateMatrixWorld(true);
        for (const m of [...g.children]) {
            if (!m.isMesh || m.userData.keepMesh) { keep.push(m); continue; }
            const geo = m.geometry.clone(); geo.applyMatrix4(m.matrix);
            if (!byMat.has(m.material)) byMat.set(m.material, []); byMat.get(m.material).push(geo);
            g.remove(m); m.geometry.dispose();
        }
        for (const [mat, geos] of byMat) { const one = new THREE.Mesh(mergeGeos(geos), mat); one.castShadow = one.receiveShadow = true; g.add(one); }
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
    const finish=spec.pace?'camel':spec.bound?'gazelle':null;
    const mat = new THREE.MeshStandardMaterial({ map:finish?pelageTexture(finish):null, vertexColors:true, roughness:.96 });
    const mk = (geo, n) => { const m = new THREE.InstancedMesh(finish?surfaceCoords(geo):geo, mat, n); m.castShadow = true; m.frustumCulled = false; m.count = 0; scene.add(m); return m; };
    const body=mk(spec.body,cap),head=mk(spec.head,cap),tail=mk(spec.tail,cap),up=mk(spec.upper,cap*4),lo=mk(spec.lower,cap*4);
    if(spec.pace||spec.bound)[body,head,tail,up,lo].forEach((m,i)=>m.name=(spec.pace?'dromedary-':'gazelle-')+['body','head','tail','upper-legs','lower-legs'][i]);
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
            e.set(a.dead?0:Math.sin(ph*2)*.03*w,a.rot,a.dead?Math.PI/2:spec.pace?Math.sin(ph)*.045*w:0,'YXZ'); q.setFromEuler(e);
            base.compose(v.set(a.x, a.y + bob + (a.dead ? spec.deadY : 0), a.z), q, sc.setScalar(a.size || 1));
            body.setMatrixAt(n, base);
            e.set(spec.headDown * graze - Math.sin(ph * 2) * 0.05 * w + (a.dead ? 0.4 : 0), Math.sin(clock * 0.6 + seed) * 0.15 * (1 - w), 0); q.setFromEuler(e);
            M.compose(v.fromArray(spec.neck), q, one); out.multiplyMatrices(base, M); head.setMatrixAt(n, out);
            e.set(spec.tailUp + Math.sin(clock * (fast ? 9 : 3) + seed) * 0.12, Math.sin(clock * 2.2 + seed) * spec.swish, 0); q.setFromEuler(e);
            M.compose(v.fromArray(spec.tailAt), q, one); out.multiplyMatrices(base, M); tail.setMatrixAt(n, out);
            for (let i = 0; i < 4; i++) {
                const offsets=spec.pace?[0,Math.PI,.24,Math.PI+.24]:spec.bound&&fast?[0,.3,Math.PI,Math.PI+.22]:OFF;const s=ph+offsets[i],front=i<2;
                let hip = a.dead ? (front ? -0.5 : 0.5) : Math.sin(s) * spec.swing * w * (1 + fast * 0.5) + (spec.pace ? (front?.045:-.115) : spec.bound ? (front?.038:-.13) : 0);
                // the knee folds as the foot comes forward; front knees bend back, hocks forward
                let fold = a.dead ? 0.3 : Math.max(0, Math.cos(s)) * spec.knee * w * (1 + fast * 0.4) + (spec.pace&&!front?.13:spec.bound&&!front?.11:0);
                if(!a.dead&&(spec.pace||spec.bound)){
                    // Fit the visible ankle to a walk cycle. No world position, route, or hitbox changes.
                    const l1=spec.upLen[front?0:1],l2=spec.pace?.767:.46;
                    const lift=Math.max(0,Math.cos(s))*w*(spec.pace?.17:.15)*(fast?1.6:1);
                    const z=Math.sin(s)*(spec.pace?.40:.31)*w*(fast?1.38:1)+(front?.038:-.06);
                    const y=Math.min(l1+l2-.008,spec.legs[i][1]+bob-.017-lift);
                    const dist=Math.min(l1+l2-.005,Math.hypot(y,z));
                    fold=Math.acos((dist*dist-l1*l1-l2*l2)/(2*l1*l2));
                    const bend=front?fold:-fold;
                    hip=Math.atan2(-z,y)-Math.atan2(l2*Math.sin(bend),l1+l2*Math.cos(bend));
                }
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
// Skin and shadow wrap continuously round the joint rather than reversing the cylinder taper.
function animalLimb(len,shoulder,joint,tip,tan,pale,pad=null,wide=1){
    const warm=rgb(tan), light=rgb(pale);
    const lower=!!pad;
    const g=livingCurve([[0,pad?.044:len*.23,-.018],[0,-len*.31,.013],[0,-len*.68,-.023],[0,-len,.003]],
        t=>t<.25?shoulder+(joint-shoulder)*t*4:joint+(tip-joint)*(t-.25)/.75,
        (t,k,d)=>blend(warm,light,.31+.39*k+.11*Math.cos(t*7+d*3)),8,4,wide);
    if(!lower)return g;
    const h=ball(1,0,-len+.042,.02,pad,tip*1.44,.042,tip*1.73,0);
    return mergeGeos([g,h]);
}
export function createBeasts(scene) {
    // Mountain gazelle: cream underside, narrow dark side stripe, long legs and paired horns.
    const top=rgb('#a4663f'),flank=rgb('#d1a176'),underside=rgb('#fff0d6'),line=rgb('#45291d');
    const H='#b18a63',B='#e6d5b2',D='#46362a';
    const horns=[],hornDark=rgb('#3c3128'),hornIvory=rgb('#8b7354'),deerSide=rgb('#ae784e'),deerBib=rgb('#ead4b9');
    for(const d of [-1,1]){
        horns.push(livingCurve([[d*.053,.50,.238],[d*.079,.65,.210],[d*.117,.785,.171],[d*.126,.908,.109],[d*.095,1.017,.074]],t=>.026*(1-t)**.75*(.9+.10*Math.cos(t*74))+.002,(t,k)=>blend(hornDark,hornIvory,.28+.24*Math.cos(t*74)+.16*k+.20*t),8,19));
        horns.push(ball(.072,d*.123,.524,.237,H,1.05,.77,.61,1),ball(.057,d*.145,.539,.251,'#f6dabc',.89,.68,.42,1));
        horns.push(ball(.031,d*.064,.437,.323,'#5e432b',.59,.82,1.21,1),ball(.018,d*.079,.44,.327,'#201b17',.48,.86,1.16,1),
            ball(.007,d*.086,.445,.332,'#cbb791',.5,.76,1,0),ball(.060,d*.052,.422,.361,'#e4cba7',.42,.58,1.29,1),ball(.031,d*.060,.421,.371,'#71452e',.38,.54,1.36,1),ball(.030,d*.046,.369,.410,'#e5c8a1',.40,.74,2.1,1));
        horns.push(rod(.016,.012,.15,d*.076,.37,.31,.8,-d*.08,'#765d45'));
    }
    const deer=beastKit(scene,{
        body:loft([[-.63,1.041,.010,.026,.02],[-.59,1.026,.108,.125,.13],[-.51,1.015,.159,.177,.164],[-.40,1.009,.184,.226,.19],[-.28,1.022,.177,.194,.18],[-.125,1.024,.160,.181,.16],[.052,1.009,.185,.198,.19],[.224,.998,.215,.229,.233],[.337,1.015,.181,.212,.206],[.454,1.053,.124,.142,.132],[.533,1.097,.015,.034,.029]],20,
            (u,v,t)=>{const stripeEdge=-.17+.19*Math.cos(t*6.28),s=(v-stripeEdge)*12;const stripe=Math.max(0,1-Math.abs(s))*.88*Math.sin(t*Math.PI)**.3;const coat=v<stripeEdge?blend(flank,underside,Math.min(1,Math.max(0,(stripeEdge-v)*6))):blend(flank,top,Math.max(0,v)**1.25);return blend(coat,line,stripe).multiplyScalar(.96+.071*Math.cos(t*19+u*12));}),
        head:mergeGeos([livingCurve([[0,-.122,-.065],[0,.067,.031],[0,.234,.151],[0,.419,.245]],t=>.128-.072*t,(t,k)=>blend(deerSide,deerBib,(k*.5+.5)**3*.78),12,12,.81),ball(.102,0,.442,.293,H,.76,.77,1.22,2),ball(.075,0,.385,.389,'#c69d75',.64,.61,1.30,1),ball(.034,0,.377,.475,D,.95,.67,1,1),...horns]),
        tail:mergeGeos([livingCurve([[0,.018,.02],[0,-.054,-.051],[0,-.101,-.109],[0,-.14,-.134]],t=>.046-.028*t,(t,k)=>blend(rgb(B),rgb(D),t**2),7,8,.79)]),
        upper:animalLimb(.425,.071,.049,.034,'#a77950','#d8b187',null,1.16),lower:animalLimb(.46,.035,.027,.016,'#a88364','#dfc9a9',D,.96),
        legs:[[.143,.912,.329],[-.143,.912,.329],[.141,.952,-.371],[-.141,.952,-.371]],upLen:[.425,.425],
        neck:[0,1.114,.426],tailAt:[0,1.075,-.586],headDown:1.14,tailUp:-.35,swish:.30,swing:.44,knee:.65,bob:.045,deadY:.25,bound:true
    },60);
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
    // Dromedary: a single broad hump and a long S-curved neck, with the head joined into the silhouette.
    const C='#b7906a',C2='#7d563c',dark=rgb('#8e6545'),light=rgb('#d6af84'),humpShade=rgb('#765237');
    const brows=[],neckTan=rgb('#b58a61'),neckShade=rgb('#78563e'),neckLight=rgb('#d9bb94');
    for(const d of [-1,1]){
        brows.push(ball(.047,d*.113,.957,.627,'#41362b',.34,.75,.8,1),ball(.078,d*.102,1.066,.506,C,.88,.97,.56,1),ball(.045,d*.118,1.074,.518,C2,.72,.95,.36,1));
        brows.push(ball(.018,d*.056,.864,.86,'#4f3a2d',.9,.76,.65,1),ball(.065,d*.058,.84,.805,'#96765a',.51,.37,1.01,1),
            ball(.018,d*.120,.957,.635,'#251d18',.36,.77,1,1),ball(.006,d*.128,.962,.642,'#debd92',.43,.9,1,0));
    }
    const camel=beastKit(scene,{
        body:loft([[-.88,1.68,.04,.12],[-.75,1.69,.255,.23],[-.51,1.78,.344,.325],[-.42,1.791,.36,.445,.303],[-.31,1.811,.391,.545,.318],[-.202,1.84,.409,.674,.344],[-.074,1.866,.421,.692,.355],[.042,1.854,.420,.644,.33],[.157,1.824,.401,.565,.325],[.297,1.791,.359,.446,.318],[.51,1.729,.270,.285],[.70,1.74,.192,.24],[.79,1.79,.044,.09]],20,
            (u,v,t)=>{const coat=blend(dark,light,.34+.56*(v+1)*.5+.092*Math.cos(t*25+u*7));return blend(coat,humpShade,.80*Math.exp(-(((t-.48)*5.1)**2))*Math.max(0,v)**3+.14*Math.max(0,-v));}),
        head:mergeGeos([livingCurve([[0,-.238,-.235],[0,-.150,-.049],[0,.053,.206],[0,.284,.384],[0,.515,.423],[0,.735,.461],[0,.905,.578],[0,.981,.637]],t=>.232-.143*Math.sin(t*Math.PI/2)+.023*t**8,(t,k,d)=>blend(neckTan,blend(neckShade,neckLight,k*.5+.5),.58+.14*Math.sin(t*25+d*6)),14,19,.76),
            ball(.150,0,.945,.65,C,.72,.63,1.37,2),ball(.106,0,.872,.789,'#b49072',.92,.56,1.14,2),ball(.066,0,.824,.817,C2,1.2,.46,1.1,1),...brows]),
        tail:mergeGeos([taper([[0,0,0,.044],[0,-.235,-.09,.032],[0,-.392,-.11,.024]],C),ball(.048,0,-.421,-.113,C2,.73,1.32,.69,1)]),
        upper:animalLimb(.635,.142,.103,.067,C2,'#d6a77c',null,1.12),lower:animalLimb(.767,.065,.048,.040,'#8f7259','#d1ad87','#6e5240',1.19),
        legs:[[.183,1.40,.52],[-.183,1.40,.52],[.172,1.409,-.55],[-.172,1.409,-.55]],upLen:[.635,.635],
        neck:[0,1.946,.642],tailAt:[0,1.78,-.76],headDown:.91,tailUp:-.15,swish:.18,swing:.28,knee:.52,bob:.045,deadY:.54,pace:true
    },40);
    return { deer, sheep, camel };
}
