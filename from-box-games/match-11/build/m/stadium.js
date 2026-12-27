// الاستاد: أرضية، خطوط، مدرجات، جمهور، مرمى، إضاءة
import * as THREE from 'three';

export const PITCH = { L: 105, W: 68 };
export const BOX = { d: 16.5, w: 20.16, sd: 5.5, sw: 9.16, spot: 11, c: 9.15 };
export const GOAL = { w: 7.32, h: 2.44, r: 0.06, depth: 2.2 };

const rnd = (() => { let s = 1337; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

/* ---------- العشب ---------- */
function grassTexture() {
  const S = 512, [c, g] = canvas(S, S);
  g.fillStyle = '#808080'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 26000; i++) {
    const x = rnd() * S, y = rnd() * S, l = 4 + rnd() * 9, a = -Math.PI / 2 + (rnd() - .5) * 1.5;
    const v = 88 + rnd() * 90 | 0;
    g.strokeStyle = `rgba(${v},${v},${v},.55)`; g.lineWidth = .7 + rnd() * .9;
    for (const ox of [0, S, -S]) {
      if (x + ox < -12 || x + ox > S + 12) continue;
      g.beginPath(); g.moveTo(x + ox, y); g.lineTo(x + ox + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

function makePitch(scene) {
  const W = PITCH.L + 18, H = PITCH.W + 15;
  const geo = new THREE.PlaneGeometry(W, H).rotateX(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .93, metalness: 0 });
  const U = { uPat: { value: 0 }, uWet: { value: 0 }, uDry: { value: 0 } };
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.uniforms.uBlade = { value: grassTexture() };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vW; uniform sampler2D uBlade; uniform float uPat,uWet,uDry;
      float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <map_fragment>', `
      float sw=${(PITCH.L / 18).toFixed(4)};
      float u=(vW.x+${(PITCH.L / 2).toFixed(1)})/sw;
      float fw=fwidth(u)*.75+.012;
      float tri=abs(fract(u*.5)-.5)*2.;
      float stripe=smoothstep(.5-fw,.5+fw,tri);
      float u2=(vW.z+34.)/5.667,f2=fwidth(u2)*.75+.012,st2=smoothstep(.5-f2,.5+f2,abs(fract(u2*.5)-.5)*2.);
      if(uPat>.5&&uPat<1.5)stripe=stripe*.55+st2*.45; else if(uPat>1.5&&uPat<2.5){float rr=length(vW.xz)/5.2,f3=fwidth(rr)*.75+.012;stripe=smoothstep(.5-f3,.5+f3,abs(fract(rr*.5)-.5)*2.);} else if(uPat>2.5)stripe=.5+.12*vn(vW.xz*.2);
      float b1=texture2D(uBlade,vW.xz*.42).r, b2=texture2D(uBlade,vW.zx*.13+.37).r, b3=texture2D(uBlade,vW.xz*1.35).r;
      float dist=length(cameraPosition-vW);
      float nearF=1.-smoothstep(14.,46.,dist);
      float blade=mix(b2,mix(b1,b3,.45),nearF);
      float macro=vn(vW.xz*.09)*.45+vn(vW.xz*.31)*.3+vn(vW.xz*1.9)*.15+vn(vW.zx*4.7)*.10;
      float grain=(texture2D(uBlade,vW.xz*.055).r-.5)*1.15+(vn(vW.xz*vec2(9.,5.))-.5)*.22*(1.-smoothstep(25.,60.,dist));
      vec3 lo=mix(vec3(.030,.088,.018),vec3(.062,.098,.026),uDry), hi=mix(vec3(.058,.140,.030),vec3(.100,.140,.042),uDry);
      vec3 col=mix(lo,hi,stripe);
      col*=clamp(.12+1.72*blade+grain,.2,1.9);
      col*=.72+.56*macro;
      // بهتان خفيف قدام المرمى ونص الملعب
      float gx=abs(vW.x)-${(PITCH.L / 2 - 2.5).toFixed(1)};
      float wear=exp(-(gx*gx)/9.-(vW.z*vW.z)/16.)*.55*(.5+vn(vW.xz*1.7)*.9);
      col=mix(col,vec3(.105,.115,.040)*(.3+1.3*blade),clamp(wear,0.,.5));
      // برا الخطوط أغمق
      float outF=max(step(${(PITCH.L / 2).toFixed(1)}+2.4,abs(vW.x)),step(${(PITCH.W / 2).toFixed(1)}+2.4,abs(vW.z)));
      col=mix(col,lo*(.62+.6*blade),outF*.7);
      col*=1.-.34*uWet; diffuseColor.rgb=col;`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(roughness,.50+.30*vn(vW.xz*1.7),uWet);`);
  };
  const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; scene.add(m);

  // خطوط الملعب
  const lm = new THREE.MeshStandardMaterial({ color: 0xf2f5ee, roughness: .9, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, transparent: true, opacity: .93 });
  const parts = [], t = .12, L = PITCH.L / 2, Z = PITCH.W / 2;
  const box = (x0, z0, x1, z1) => {
    const g = new THREE.PlaneGeometry(Math.abs(x1 - x0) || t, Math.abs(z1 - z0) || t).rotateX(-Math.PI / 2);
    g.translate((x0 + x1) / 2, .012, (z0 + z1) / 2); parts.push(g);
  };
  const ring = (x, z, r, a0, a1) => { const g = new THREE.RingGeometry(r - t / 2, r + t / 2, 72, 1, a0, a1).rotateX(-Math.PI / 2); g.translate(x, .013, z); parts.push(g); };
  const dot = (x, z, r) => { const g = new THREE.CircleGeometry(r, 20).rotateX(-Math.PI / 2); g.translate(x, .013, z); parts.push(g); };
  box(-L - t / 2, -Z, L + t / 2, -Z); box(-L - t / 2, Z, L + t / 2, Z); box(-L, -Z, -L, Z); box(L, -Z, L, Z); box(0, -Z, 0, Z);
  ring(0, 0, BOX.c, 0, Math.PI * 2); dot(0, 0, .16);
  for (const s of [-1, 1]) {
    const g = s * L;
    box(g, -BOX.w, g - s * BOX.d, -BOX.w); box(g, BOX.w, g - s * BOX.d, BOX.w); box(g - s * BOX.d, -BOX.w, g - s * BOX.d, BOX.w);
    box(g, -BOX.sw, g - s * BOX.sd, -BOX.sw); box(g, BOX.sw, g - s * BOX.sd, BOX.sw); box(g - s * BOX.sd, -BOX.sw, g - s * BOX.sd, BOX.sw);
    dot(g - s * BOX.spot, 0, .14);
    const a = Math.acos((BOX.d - BOX.spot) / BOX.c);
    ring(g - s * BOX.spot, 0, BOX.c, s > 0 ? Math.PI - a : -a, a * 2);
    for (const q of [-1, 1]) ring(g, q * Z, 1, s > 0 ? (q > 0 ? Math.PI / 2 : Math.PI) : (q > 0 ? 0 : -Math.PI / 2), Math.PI / 2);
  }
  const lines = new THREE.Mesh(merge(parts), lm); lines.receiveShadow = true; lines.renderOrder = 1; scene.add(lines); return U;
}

export function merge(list) {
  let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
  const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), u = new Float32Array(nv * 2), idx = new Uint32Array(ni);
  let ov = 0, oi = 0;
  for (const g of list) {
    p.set(g.attributes.position.array, ov * 3); n.set(g.attributes.normal.array, ov * 3); if (g.attributes.uv) u.set(g.attributes.uv.array, ov * 2);
    const c = g.attributes.position.count;
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[oi++] = g.index.array[i] + ov; else for (let i = 0; i < c; i++) idx[oi++] = i + ov;
    ov += c;
  }
  const r = new THREE.BufferGeometry();
  r.setAttribute('position', new THREE.BufferAttribute(p, 3)); r.setAttribute('normal', new THREE.BufferAttribute(n, 3)); r.setAttribute('uv', new THREE.BufferAttribute(u, 2));
  r.setIndex(new THREE.BufferAttribute(idx, 1)); return r;
}

/* ---------- المدرجات: مقطع بيلف حوالين الملعب ---------- */
const PX = PITCH.L / 2 + 8.2, PZ = PITCH.W / 2 + 6.2, CR = 9;
// نقطة على مستطيل مدوّر على مسافة d من حافة الملعب، s من 0 لـ 1
function pathAt(d, n) {
  const pts = [], hx = PX - CR, hz = PZ - CR, r = CR + d;
  const seg = [[hx, hz, 0], [-hx, hz, 1], [-hx, -hz, 2], [hx, -hz, 3]];
  const arcN = 10, sideN = n;
  for (let k = 0; k < 4; k++) {
    const [cx, cz] = seg[k], a0 = k * Math.PI / 2;
    for (let i = 0; i <= arcN; i++) { const a = a0 + i / arcN * Math.PI / 2; pts.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); }
    const [nx, nz] = seg[(k + 1) % 4], a = a0 + Math.PI / 2;
    for (let i = 1; i < sideN; i++) { const q = i / sideN; pts.push([cx + (nx - cx) * q + Math.cos(a) * r, cz + (nz - cz) * q + Math.sin(a) * r, Math.cos(a), Math.sin(a)]); }
  }
  pts.push(pts[0].slice()); return pts;
}
function sweep(profile, uScale = 1) {
  const P = profile.map(([d]) => pathAt(d, 14)), n = P[0].length, m = profile.length;
  const pos = [], uv = [], idx = []; let len = [0];
  for (let i = 1; i < n; i++) len[i] = len[i - 1] + Math.hypot(P[0][i][0] - P[0][i - 1][0], P[0][i][1] - P[0][i - 1][1]);
  let vlen = 0;
  for (let j = 0; j < m - 1; j++) {
    const [d0, y0] = profile[j], [d1, y1] = profile[j + 1], base = pos.length / 3, dl = Math.hypot(d1 - d0, y1 - y0);
    for (let i = 0; i < n; i++) {
      pos.push(P[j][i][0], y0, P[j][i][1], P[j + 1][i][0], y1, P[j + 1][i][1]);
      uv.push(len[i] * uScale, vlen, len[i] * uScale, vlen + dl);
    }
    vlen += dl;
    for (let i = 0; i < n - 1; i++) { const a = base + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}

let LOW = { d: 1.6, y: 1.5, rows: 19, tread: .82, rise: .43 };
let UP = { d: LOW.d + 19 * .82 + 1.2, y: 1.5 + 19 * .43 + 3.4, rows: 17, tread: .8, rise: .56 };

function crowdAtlas(team) {
  const C = 8, R = 4, S = 128, [c, g] = canvas(C * S, R * S);
  const shirts = team ? [team[0], team[1], '#1b1d22', team[0], team[0], '#dfe2e8', team[2], team[0]] : ['#c4141f', '#d8dbe0', '#1b1d22', '#b3101a', '#7d1620', '#e6e8ec', '#28324a', '#c9252c'];
  const skins = ['#a5714c', '#8a5a3a', '#c08a62', '#70452b', '#b57d55'];
  for (let r = 0; r < R; r++) for (let q = 0; q < C; q++) {
    g.save(); g.translate(q * S, r * S); g.beginPath(); g.rect(2, 2, S - 4, S - 4); g.clip();
    const sh = shirts[(q + r * 3) % 8], sk = skins[(q * 3 + r) % 5], up = r === 2 || (r === 3 && q % 2), cx = 64;
    g.lineCap = 'round';
    // أذرع
    g.strokeStyle = sh; g.lineWidth = 15; g.beginPath();
    if (up) { g.moveTo(44, 66); g.lineTo(30, 42); g.moveTo(84, 66); g.lineTo(98, 42); } else { g.moveTo(42, 68); g.lineTo(34, 96); g.moveTo(86, 68); g.lineTo(94, 96); }
    g.stroke(); g.strokeStyle = sk; g.lineWidth = 11; g.beginPath();
    if (up) { g.moveTo(29, 40); g.lineTo(34, 14); g.moveTo(99, 40); g.lineTo(94, 14); } else { g.moveTo(35, 98); g.lineTo(50, 108); g.moveTo(93, 98); g.lineTo(78, 108); }
    g.stroke();
    // جسم
    g.fillStyle = sh; g.beginPath(); g.moveTo(38, 66); g.quadraticCurveTo(64, 50, 90, 66); g.lineTo(88, 126); g.lineTo(40, 126); g.fill();
    g.fillStyle = 'rgba(0,0,0,.22)'; g.fillRect(40, 104, 48, 24);
    if (r === 1 && q % 2) { g.fillStyle = q % 4 === 1 ? '#f1f1f1' : team ? team[1] : '#c4141f'; g.fillRect(48, 57, 32, 9); g.fillRect(52, 62, 9, 34); }
    // راس وشعر
    g.fillStyle = sk; g.fillRect(57, 46, 14, 14); g.beginPath(); g.ellipse(cx, 37, 13, 16, 0, 0, 7); g.fill();
    g.fillStyle = q === 5 ? (team ? team[0] : '#c4141f') : '#17120f'; g.beginPath(); g.ellipse(cx, 29, 14, 11, 0, Math.PI, 0); g.fill(); g.fillRect(50, 27, 28, 4);
    g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(57, 36, 4, 2); g.fillRect(67, 36, 4, 2); if (up) g.fillRect(60, 44, 8, 4);
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function makeStands(scene, q, V) {
  LOW = { d: 1.6, y: 1.5, rows: V.low, tread: .82, rise: .43 }; UP = { d: LOW.d + V.low * .82 + 1.2, y: 1.5 + V.low * .43 + 3.4, rows: V.up, tread: .8, rise: .56 };
  const step = (T) => { const p = []; for (let i = 0; i < T.rows; i++) { p.push([T.d + i * T.tread, T.y + i * T.rise]); p.push([T.d + (i + 1) * T.tread, T.y + i * T.rise]); } p.push([T.d + T.rows * T.tread, T.y + T.rows * T.rise]); return p; };
  const conc = new THREE.MeshStandardMaterial({ color: V.conc || 0x23262d, roughness: .95, side: THREE.DoubleSide });
  const dark = new THREE.MeshStandardMaterial({ color: 0x101216, roughness: .9, side: THREE.DoubleSide });
  const red = new THREE.MeshStandardMaterial({ color: 0x5c0c12, roughness: .8, side: THREE.DoubleSide });
  scene.add(new THREE.Mesh(sweep([[LOW.d - .1, 0], [LOW.d - .1, LOW.y + .9]]), red));
  scene.add(new THREE.Mesh(sweep(step(LOW)), conc));
  const lt = LOW.d + LOW.rows * LOW.tread, ly = LOW.y + LOW.rows * LOW.rise;
  if (V.up) scene.add(new THREE.Mesh(sweep([[lt, ly], [lt, UP.y - .9]]), dark)); else scene.add(new THREE.Mesh(sweep([[lt, ly], [lt, ly + 1.3], [lt + .25, ly + 1.3], [lt + .25, -.5]]), conc));
  const ut = UP.d + UP.rows * UP.tread, uy = UP.y + UP.rows * UP.rise; if (V.up) {
  scene.add(new THREE.Mesh(sweep([[lt, UP.y - 1.6], [UP.d - .1, UP.y - 1.6], [UP.d - .1, UP.y + .9]]), red));
  scene.add(new THREE.Mesh(sweep(step(UP)), conc));
  scene.add(new THREE.Mesh(sweep([[ut, uy], [ut, uy + 7]]), dark));
  scene.add(new THREE.Mesh(sweep([[ut, uy + 7], [UP.d - 7, uy + 8.8], [UP.d - 7, uy + 9.8], [ut, uy + 8.4]]), new THREE.MeshStandardMaterial({ color: 0x1b1f27, roughness: .7, metalness: .3, side: THREE.DoubleSide })));
  // شريط نور تحت السقف
  const strip = new THREE.Mesh(sweep([[UP.d - 6.4, uy + 8.55], [UP.d - 5.6, uy + 8.35]]), new THREE.MeshBasicMaterial({ color: 0xfafcff, side: THREE.DoubleSide, toneMapped: false })); scene.add(strip); }
  // إعلانات LED
  const ads = adTexture(), adM = new THREE.MeshBasicMaterial({ map: ads, side: THREE.DoubleSide });
  const mk = (d, y, h) => { const g = sweep([[d, y], [d + .05, y + h]]); const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 24, (i % 2)); return new THREE.Mesh(g, adM); };
  scene.add(mk(-2.2, .05, .95));
  const back = new THREE.Mesh(sweep([[-2.12, .05], [-2.12, .98]]), dark); scene.add(back);
  if (V.up) { const rib = mk(UP.d - .16, UP.y - 1.35, .85); scene.add(rib); }

  // الجمهور
  const uni = { uT: { value: 0 }, uJ: { value: .12 }, uL: { value: V.crowdL || .62 } };
  const spots = [];
  const fill = (T, keep) => {
    for (let i = 0; i < T.rows; i++) {
      const d = T.d + (i + .42) * T.tread, y = T.y + i * T.rise, P = pathAt(d, 14); let acc = 0;
      for (let k = 1; k < P.length; k++) {
        const [x0, z0, nx, nz] = P[k - 1], [x1, z1] = P[k], L = Math.hypot(x1 - x0, z1 - z0); let s = acc;
        for (; s < L; s += .62) {
          const f = s / L, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f;
          // الناحية اللي ورا الكاميرا مش بتظهر، فبنخففها
          if (nz > .8 && rnd() > q.nearCrowd) continue; if (nx < -.8 && rnd() > .55) continue;
          const aisle = Math.abs(((nx * nx > .5 ? z : x) + 300) % 13) < 1.15; if (aisle) continue;
          if (rnd() > keep) continue;
          spots.push([x + (rnd() - .5) * .14, y, z + (rnd() - .5) * .14, Math.atan2(-nx, -nz)]);
        }
        acc = s - L;
      }
    }
  };
  fill(LOW, V.full * q.crowd); if (V.up) fill(UP, .9 * q.crowd);
  const geo = new THREE.PlaneGeometry(.78, 1.12).translate(0, .52, 0), N = spots.length;
  const off = new Float32Array(N * 4), inf = new Float32Array(N * 4);
  spots.forEach(([x, y, z, a], i) => { off.set([x, y, z, a], i * 4); inf.set([rnd() * 8 | 0, rnd() * 4 | 0, rnd(), .62 + rnd() * .5], i * 4); });
  const ig = new THREE.InstancedBufferGeometry(); ig.index = geo.index; ig.setAttribute('position', geo.attributes.position); ig.setAttribute('uv', geo.attributes.uv);
  ig.setAttribute('aO', new THREE.InstancedBufferAttribute(off, 4)); ig.setAttribute('aI', new THREE.InstancedBufferAttribute(inf, 4)); ig.instanceCount = N;
  const cm = new THREE.ShaderMaterial({
    uniforms: { ...uni, uMap: { value: crowdAtlas() } }, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 aO,aI;uniform float uT,uJ;varying vec2 vU;varying float vB;
      void main(){float row=aI.y;float ph=aI.z*6.283;
        float ex=step(aI.z,uJ*1.15);                      // نسبة اللي واقفين بيهيّصوا
        if(ex>.5&&uJ>.4)row=2.;
        float j=ex*max(0.,sin(uT*(6.+aI.z*4.)+ph))*.34*uJ+sin(uT*1.4+ph)*.015;
        vec3 p=position;p.x+=sin(uT*(1.1+aI.z)+ph)*.03*p.y;p.y*=mix(.9,1.06,ex);
        float c=cos(aO.w),s=sin(aO.w);
        vec3 w=vec3(p.x*c+p.z*s,p.y+j,-p.x*s+p.z*c)+aO.xyz;
        vU=(vec2(aI.x,3.-row)+uv*.985+.0075)/vec2(8.,4.);vB=aI.w*(.45+.55*uv.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `uniform sampler2D uMap;uniform float uL;varying vec2 vU;varying float vB;
      void main(){vec4 t=texture2D(uMap,vU);if(t.a<.45)discard;gl_FragColor=vec4(t.rgb*vB*uL,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`
  });
  const crowd = new THREE.Mesh(ig, cm); crowd.frustumCulled = false; scene.add(crowd);
  return { uni, ads, wall: red, dress(a, b, o, w) { cm.uniforms.uMap.value.dispose(); cm.uniforms.uMap.value = crowdAtlas([a, b, o]); red.color.set(w); }, count: N, roofY: V.up ? uy + 8.5 : 24, roofD: V.up ? UP.d - 6.4 : lt + 3 };
}

function adTexture() {
  const W = 2048, H = 80, [c, g] = canvas(W, H);
  const blocks = [['#0b1c48', '#ffffff', 'BOX GAMES'], ['#c4141f', '#ffffff', 'بوكس جيمز'], ['#f2f4f7', '#0b1c48', 'boxgames.online'], ['#0b1c48', '#ffb400', 'العب دلوقتي']];
  blocks.forEach(([b, f, t], i) => {
    const w = W / 4; g.fillStyle = b; g.fillRect(i * w, 0, w + 1, H); g.fillStyle = f; g.font = '800 54px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, (i + .5) * w, H / 2 + 3, w - 40);
  });
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/* ---------- المرمى والشبكة ---------- */
function makeGoal(scene, side) {
  const G = new THREE.Group(), { w, h, r, depth } = GOAL, hw = w / 2;
  const pm = new THREE.MeshStandardMaterial({ color: 0xf7f8fa, roughness: .35, metalness: .1 });
  const bar = (a, b, rad = r, m = pm) => {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
    const me = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, L, 14), m); me.position.copy(A).add(B).multiplyScalar(.5);
    me.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize()); me.castShadow = true; G.add(me);
  };
  bar([0, 0, -hw - r], [0, h + r * 2, -hw - r]); bar([0, 0, hw + r], [0, h + r * 2, hw + r]); bar([0, h + r, -hw - r], [0, h + r, hw + r]);
  const gm = new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: .6 });
  bar([depth, .03, -hw - .1], [depth, .03, hw + .1], .035, gm); bar([0, .03, -hw - r], [depth, .03, -hw - .1], .035, gm); bar([0, .03, hw + r], [depth, .03, hw + .1], .035, gm);
  // شبكة سداسية
  const S = 128, [c, g] = canvas(S, S); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 17; g.strokeRect(0, 0, S, S);
  const nt = new THREE.CanvasTexture(c); nt.wrapS = nt.wrapT = THREE.RepeatWrapping; nt.anisotropy = 8; nt.colorSpace = THREE.SRGBColorSpace;
  const nm = new THREE.MeshStandardMaterial({ map: nt, transparent: true, side: THREE.DoubleSide, depthWrite: false, roughness: .9, opacity: .95, emissive: 0x666666, emissiveMap: nt });
  const panel = (nu, nv, f, su, sv, fixed) => {
    const geo = new THREE.PlaneGeometry(1, 1, nu, nv), p = geo.attributes.position, uv = geo.attributes.uv, rest = [], fix = [];
    for (let i = 0; i < p.count; i++) { const u = uv.getX(i), v = uv.getY(i), q = f(u, v); rest.push(new THREE.Vector3(...q)); p.setXYZ(i, ...q); fix.push(fixed(u, v)); uv.setXY(i, u * su / .15, v * sv / .15); }
    geo.computeVertexNormals(); const m = new THREE.Mesh(geo, nm); m.frustumCulled = false; m.renderOrder = 3; G.add(m);
    return { m, rest, fix, disp: rest.map(() => new THREE.Vector3()), vel: rest.map(() => new THREE.Vector3()), nu: nu + 1, nv: nv + 1 };
  };
  const top = .95, e = (u, v) => Math.min(1, 5 * Math.min(u, 1 - u)) * Math.min(1, 5 * Math.min(v, 1 - v));
  const prof = v => v < .72 ? [depth - (v / .72) ** 2 * (depth - top) * .55, v / .72 * h] : [THREE.MathUtils.lerp(depth - (depth - top) * .55, 0, (v - .72) / .28), h + r - Math.sin((v - .72) / .28 * Math.PI) * .07];
  const back = panel(30, 18, (u, v) => { const [x, y] = prof(v); return [x, y, (u - .5) * (w + .14)]; }, w, h + 2.2, e);
  const sidep = s => panel(8, 10, (u, v) => { const [bx] = prof(v * .72); return [u * bx, v * h, s * (hw + .07)]; }, depth, h, e);
  const panels = [back, sidep(-1), sidep(1)];
  G.position.set(side * PITCH.L / 2 + side * r, 0, 0); if (side < 0) G.rotation.y = Math.PI; scene.add(G);
  let active = 0;
  return {
    group: G,
    // خبطة الكورة في الشبكة: نقطة وقوة بإحداثيات المرمى
    hit(pt, v) { active = 2.6; for (const P of panels) P.rest.forEach((q, i) => { const d = q.distanceTo(pt), k = Math.exp(-(d * d) / .5) * P.fix[i]; if (k > .01) P.vel[i].addScaledVector(v, k * .62); }); },
    step(dt) {
      if (active <= 0) return; active -= dt; const n = 2, h2 = dt / n;
      for (const P of panels) {
        const { disp: D, vel: V, nu, nv, fix } = P;
        for (let s = 0; s < n; s++) {
          for (let i = 0; i < D.length; i++) {
            const x = i % nu, y = (i / nu) | 0; if (!x || !y || x === nu - 1 || y === nv - 1) continue;
            const a = D[i], l = D[i - 1], r2 = D[i + 1], u = D[i - nu], d = D[i + nu], v = V[i], k = 520, k0 = 34;
            v.x += ((l.x + r2.x + u.x + d.x - 4 * a.x) * k - a.x * k0) * h2; v.y += ((l.y + r2.y + u.y + d.y - 4 * a.y) * k - a.y * k0) * h2; v.z += ((l.z + r2.z + u.z + d.z - 4 * a.z) * k - a.z * k0) * h2;
            v.multiplyScalar(Math.exp(-5.2 * h2));
          }
          for (let i = 0; i < D.length; i++) { D[i].addScaledVector(V[i], h2); const L = D[i].length(), mx = .75 * fix[i]; if (L > mx) { D[i].multiplyScalar(mx / (L || 1)); V[i].multiplyScalar(.5); } }
        }
        const p = P.m.geometry.attributes.position; for (let i = 0; i < D.length; i++) p.setXYZ(i, P.rest[i].x + D[i].x, P.rest[i].y + D[i].y, P.rest[i].z + D[i].z); p.needsUpdate = true;
      }
    }
  };
}

// الملاعب: كل ملعب بوقته وجوّه
export const VENUES = [
  { id: 'nile', name: 'استاد النيل', note: 'ليل، مدرجين وسقف', low: 19, up: 17, full: .95, sky: 'night', pat: 0 },
  { id: 'sand', name: 'استاد الرمال', note: 'نهار، مفتوح وسط الصحرا', low: 17, up: 0, full: .93, sky: 'day', pat: 1, conc: 0xb9a27c, crowdL: 1.05, around: 'desert', dry: .55 },
  { id: 'port', name: 'ملعب الميناء', note: 'وقت الغروب على البحر', low: 11, up: 0, full: .9, sky: 'sunset', pat: 2, conc: 0x6d6470, crowdL: .85, around: 'sea' },
  { id: 'hood', name: 'ملعب الحي', note: 'نهار، مفتوح وسط البيوت', low: 4, up: 0, full: .75, sky: 'day', pat: 3, conc: 0x8f8f8c, crowdL: 1.0, around: 'city', dry: .8 },
  { id: 'storm', name: 'ليلة المطر', note: 'ليل ومطر وأرض مبلولة', low: 19, up: 17, full: .9, sky: 'storm', pat: 1, crowdL: .5, rain: true }
];
const SKY = {
  night: { g: ['#05070d', '#0a1020', '#1a2439', '#0c0f16'], hemi: [0xdfe9ff, 0x22381a, .95], key: [0xfff6e8, 3.0], fill: 1.15, rim: .9, dir: [-14, 40, 18], glow: 1, exp: 1.06, four: 1 },
  storm: { g: ['#04050a', '#0a0e18', '#161c2a', '#0a0c12'], hemi: [0xc9d6f2, 0x1a2a1c, .8], key: [0xeaf0ff, 2.5], fill: 1.2, rim: 1.1, dir: [-12, 40, 16], glow: 1.25, exp: 1.02, four: 1 },
  day: { g: ['#2d6fc4', '#6fa9e6', '#cfe4f5', '#d9d2bf'], hemi: [0xcfe4ff, 0x6b7a45, 1.55], key: [0xfff3d8, 4.1], fill: .55, rim: .35, dir: [-24, 34, 15], glow: 0, exp: .96, four: 0 },
  sunset: { g: ['#27365f', '#b0607a', '#ffb469', '#6d4a45'], hemi: [0xffc9a6, 0x3c4a2c, 1.05], key: [0xffb26b, 3.7], fill: .8, rim: .9, dir: [-34, 19, 9], glow: .55, exp: 1.03, four: 0 }
};
function makeSky(scene, k) {
  const [c, g] = canvas(16, 256), gr = g.createLinearGradient(0, 0, 0, 256); SKY[k].g.forEach((q, i) => gr.addColorStop([0, .40, .505, 1][i], q));
  g.fillStyle = gr; g.fillRect(0, 0, 16, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.SphereGeometry(420, 24, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, toneMapped: false })); scene.add(m);
  if (k === 'day' || k === 'sunset') { // شمس وسحاب
    const [d, q] = canvas(256, 256), r = q.createRadialGradient(128, 128, 0, 128, 128, 128), col = k === 'day' ? '255,250,230' : '255,214,150'; r.addColorStop(0, `rgba(${col},1)`); r.addColorStop(.12, `rgba(${col},.95)`); r.addColorStop(.2, `rgba(${col},.35)`); r.addColorStop(1, `rgba(${col},0)`); q.fillStyle = r; q.fillRect(0, 0, 256, 256); const sm = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(d), depthWrite: false, toneMapped: false, transparent: true })); const D = new THREE.Vector3(...SKY[k].dir).normalize(); sm.position.set(D.x * 380, Math.max(46, D.y * 330), -Math.abs(D.z) * 380 - 120); sm.scale.setScalar(k === 'day' ? 90 : 130); scene.add(sm);
    const [e, w] = canvas(512, 128); for (let i = 0; i < 46; i++) { const x = 90 + rnd() * 332, y = 66 + (rnd() - .5) * 30, z = 30 + rnd() * 34, a = w.createRadialGradient(x, y, 0, x, y, z); a.addColorStop(0, k === 'day' ? 'rgba(255,255,255,.16)' : 'rgba(255,196,160,.15)'); a.addColorStop(1, 'rgba(255,255,255,0)'); w.fillStyle = a; w.fillRect(x - z, y - z, z * 2, z * 2); } const ct = new THREE.CanvasTexture(e), cm = new THREE.SpriteMaterial({ map: ct, transparent: true, depthWrite: false, toneMapped: false }); for (let i = 0; i < 9; i++) { const a = -2.9 + i * .72, p = new THREE.Sprite(cm); p.position.set(Math.cos(a) * 350, 62 + (i * 37 % 60), Math.sin(a) * 350); p.scale.set(170 + (i * 53 % 90), 40, 1); scene.add(p); }
  }
}
// حوالين الملعب: كثبان ونخل، بحر، بيوت
function makeAround(scene, k, d) {
  if (!k) return; const G = { desert: 0xcaa772, sea: 0x8d7d6a, city: 0x8b8d86 }[k], ground = new THREE.Mesh(new THREE.RingGeometry(40, 400, 64, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: G, roughness: 1 })); ground.position.y = -.6; scene.add(ground); const R = i => ((Math.sin(i * 91.7) * 43758.5) % 1 + 1) % 1, put = (a, r) => [Math.cos(a) * (r + 24), Math.sin(a) * r];
  if (k === 'desert') { const g = new THREE.PlaneGeometry(800, 800, 70, 70).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x * .8, z), q = Math.max(0, (r - 105) / 90); p.setY(i, -.8 + Math.min(1, q) * (10 + 9 * Math.sin(x * .021 + z * .013) + 6 * Math.sin(z * .035 - x * .017))); } g.computeVertexNormals(); scene.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xd2ab70, roughness: 1 }))); }
  if (k === 'sea') { const m = new THREE.Mesh(new THREE.PlaneGeometry(900, 420).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2a4a63, roughness: .22, metalness: .35 })); m.position.set(0, -.5, -285); scene.add(m); }
  // شجر ونخل: صورتين متقاطعتين
  const [c, g] = canvas(256, 256); if (k === 'city') { for (let i = 0; i < 260; i++) { const a = rnd() * 6.28, r = Math.sqrt(rnd()) * 88, v = 60 + rnd() * 70 | 0; g.fillStyle = `rgb(${v * .55 | 0},${v},${v * .4 | 0})`; g.beginPath(); g.arc(128 + Math.cos(a) * r, 96 + Math.sin(a) * r * .86, 9 + rnd() * 11, 0, 7); g.fill(); } g.fillStyle = '#4b3826'; g.fillRect(119, 150, 18, 106); } else { g.strokeStyle = '#6b5136'; g.lineWidth = 13; g.beginPath(); g.moveTo(134, 256); g.quadraticCurveTo(120, 160, 128, 78); g.stroke(); for (let i = 0; i < 13; i++) { const a = -Math.PI * (i / 12), L = 92 + rnd() * 26, ex = 128 + Math.cos(a) * L, ey = 78 + Math.sin(a) * L * .55 + 26; g.strokeStyle = i % 2 ? '#3f6a2b' : '#548038'; g.lineWidth = 3; g.beginPath(); g.moveTo(128, 78); g.quadraticCurveTo(128 + Math.cos(a) * L * .55, 78 + Math.sin(a) * L * .75, ex, ey); g.stroke(); g.lineWidth = 2; for (let t = .2; t < 1; t += .055) { const x = (1 - t) * (1 - t) * 128 + 2 * t * (1 - t) * (128 + Math.cos(a) * L * .55) + t * t * ex, y = (1 - t) * (1 - t) * 78 + 2 * t * (1 - t) * (78 + Math.sin(a) * L * .75) + t * t * ey; g.beginPath(); g.moveTo(x - 7, y + 13); g.lineTo(x, y); g.lineTo(x + 7, y + 13); g.stroke(); } } }
  const tt = new THREE.CanvasTexture(c); tt.colorSpace = THREE.SRGBColorSpace; const pg = merge([new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), new THREE.PlaneGeometry(1, 1).translate(0, .5, 0).rotateY(Math.PI / 2)]), T = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ map: tt, alphaTest: .4, side: THREE.DoubleSide, roughness: 1 }), 70), M = new THREE.Matrix4(); for (let i = 0; i < 70; i++) { const [x, z] = put(i / 70 * 6.283 + R(i) * .08, d + 12 + R(i + 9) * 26), h = 8 + R(i + 5) * 6; M.makeRotationY(R(i) * 3).scale(new THREE.Vector3(h, h, h)).setPosition(x, -.6, z); T.setMatrixAt(i, M); } T.frustumCulled = false; scene.add(T);
  if (k !== 'desert') { const [e, w] = canvas(128, 256); w.fillStyle = '#d8cbb6'; w.fillRect(0, 0, 128, 256); for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { w.fillStyle = (x * 7 + y * 3) % 5 ? '#46505c' : '#f3d58a'; w.fillRect(12 + x * 30, 14 + y * 30, 16, 18); w.fillStyle = 'rgba(0,0,0,.12)'; w.fillRect(8 + x * 30, 34 + y * 30, 24, 3); } const bt = new THREE.CanvasTexture(e); bt.colorSpace = THREE.SRGBColorSpace; const B = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), new THREE.MeshStandardMaterial({ map: bt, roughness: .95 }), 64), col = new THREE.Color(); for (let i = 0; i < 64; i++) { const a = i / 64 * 6.283, far = k === 'sea' && Math.sin(a) < -.1; const [x, z] = put(a, d + 44 + R(i) * 40), h = far ? .01 : 12 + R(i + 3) * 26; M.makeRotationY(-a + R(i) * .3).scale(new THREE.Vector3(11 + R(i + 1) * 9, h, 11 + R(i + 2) * 9)).setPosition(x, -.6, z); B.setMatrixAt(i, M); B.setColorAt(i, col.setHSL(.07 + R(i + 4) * .04, .22 + R(i) * .2, .62 + R(i + 7) * .3)); } B.frustumCulled = false; scene.add(B); }
}
// مطر: خطوط بتلف حوالين الكاميرا
function makeRain(scene) { const N = 1500, p = new Float32Array(N * 6), a = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const x = (rnd() - .5) * 60, y = rnd() * 24, z = (rnd() - .5) * 60; p.set([x, y, z, x, y, z], i * 6); a[i * 2 + 1] = 1; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('e', new THREE.BufferAttribute(a, 1)); const u = { uT: { value: 0 }, uC: { value: new THREE.Vector3() } }, m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, vertexShader: 'attribute float e;uniform float uT;uniform vec3 uC;varying float a;void main(){vec3 p=position;p.y=mod(p.y-uT*17.,24.);p.xz=mod(p.xz-uC.xz+30.,60.)-30.+uC.xz;p.y+=e*.55;p.x+=e*.06;a=.10+.22*e;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(.78,.85,1.,a);}' })); m.frustumCulled = false; m.renderOrder = 6; scene.add(m); return u; }

function makeLights(scene, q) {
  const hemi = new THREE.HemisphereLight(0xdfe9ff, 0x22381a, .95); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff6e8, 3.0); key.castShadow = q.shadow > 0; if (q.shadow) key.shadow.mapSize.set(q.shadow, q.shadow);
  const s = key.shadow.camera; s.left = -27; s.right = 27; s.top = 20; s.bottom = -20; s.near = 10; s.far = 100; key.shadow.bias = -.0005; key.shadow.normalBias = .035; key.shadow.radius = 2.5;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0xcfe0ff, 1.15); fill.position.set(-40, 34, -36); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffffff, .9); rim.position.set(46, 30, -40); scene.add(rim); const dir = new THREE.Vector3(-14, 40, 18);
  return { key, set(k) { const S = SKY[k]; hemi.color.set(S.hemi[0]); hemi.groundColor.set(S.hemi[1]); hemi.intensity = S.hemi[2]; key.color.set(S.key[0]); key.intensity = S.key[1]; fill.intensity = S.fill; rim.intensity = S.rim; dir.set(...S.dir); this.exp = S.exp; this.four = S.four; }, focus(x, z) { const st = 54 / (q.shadow || 1024); x = Math.round(x / st) * st; z = Math.round(z / st) * st; key.target.position.set(x, 0, z); key.position.set(x + dir.x, dir.y, z + dir.z); } };
}
// كشافات السقف أو الأبراج
function makeGlow(scene, st, V) {
  const k = SKY[V.sky].glow; if (!k) return; const [c, g] = canvas(128, 128), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.13, 'rgba(240,246,255,.85)'); gr.addColorStop(.4, 'rgba(190,212,255,.16)'); gr.addColorStop(1, 'rgba(160,190,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const gt = new THREE.CanvasTexture(c), pos = [];
  if (V.up) pathAt(st.roofD, 14).forEach(([x, z], i) => { if (i % 2 === 0) pos.push(x, st.roofY + .1, z); }); else { const pm = new THREE.MeshStandardMaterial({ color: 0x5a5f68, roughness: .7 }); for (const a of [-1, 1]) for (const b of [-1, 1]) { const x = a * (PX + st.roofD - 2), z = b * (PZ + st.roofD - 4), m = new THREE.Mesh(new THREE.CylinderGeometry(.35, .6, 26, 8).translate(0, 13, 0), pm); m.position.set(x, 0, z); scene.add(m); for (let i = 0; i < 6; i++) pos.push(x + (i % 3 - 1) * 1.5, 25.5 + (i > 2 ? 1.6 : 0), z); } }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); scene.add(new THREE.Points(pg, new THREE.PointsMaterial({ map: gt, size: (V.up ? 9 : 6) * k, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
}
// ظلال الكشافات الأربعة تحت كل لاعب
function makeFour(scene, n = 23) {
  const [c, g] = canvas(64, 128), r = g.createRadialGradient(32, 22, 2, 32, 40, 62); r.addColorStop(0, 'rgba(0,0,0,.9)'); r.addColorStop(.5, 'rgba(0,0,0,.42)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.setTransform(.62, 0, 0, 1, 12, 0); g.fillStyle = r; g.fillRect(-20, 0, 110, 128); const D = [[.8, .62], [-.72, -.7], [.75, -.68]], m = new THREE.InstancedMesh(new THREE.PlaneGeometry(.62, 1.7).translate(0, -.72, 0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), n * 3), M = new THREE.Matrix4(); m.frustumCulled = false; m.renderOrder = 2; scene.add(m); m.visible = false;
  return (on, L) => { m.visible = on && L.length > 0; if (!m.visible) return; let i = 0; for (const a of L) for (const [x, z] of D) { if (i >= n * 3) break; M.makeRotationY(Math.atan2(x, z)); M.setPosition(a[0], .016, a[1]); m.setMatrixAt(i++, M); } m.count = i; m.instanceMatrix.needsUpdate = true; };
}
// عشب بارز قدام الكاميرا القريبة
function makeBlades(scene) {
  const N = 9000, o = new Float32Array(N * 4); for (let i = 0; i < N; i++) o.set([(rnd() - .5) * 13, (rnd() - .5) * 13, rnd() * 6.28, .55 + rnd() * .75], i * 4); const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute([-.006, 0, 0, .006, 0, 0, .004, .034, .006, .012, 0, .01, .022, 0, .004, .024, .026, .016, -.02, 0, -.008, -.01, 0, -.012, -.024, .03, -.004], 3)); const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', b.attributes.position); g.setAttribute('a', new THREE.InstancedBufferAttribute(o, 4)); g.instanceCount = N; const u = { uF: { value: new THREE.Vector3() }, uL: { value: new THREE.Color(1, 1, 1) } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: u, side: THREE.DoubleSide, vertexShader: 'attribute vec4 a;uniform vec3 uF;varying float h;varying float s;void main(){vec2 q=mod(a.xy-uF.xz+6.5,13.)-6.5;float r=length(q),k=a.w*(1.-smoothstep(4.2,6.4,r));float c=cos(a.z),n=sin(a.z);vec3 p=position;p=vec3(p.x*c+p.z*n,p.y*k,-p.x*n+p.z*c);p.xz+=q+uF.xz;h=position.y*30.;float w=(p.x+52.5)/5.8333;s=step(.5,abs(fract(w*.5)-.5)*2.);if(abs(p.x)>52.3||abs(p.z)>33.8)p.y=-1.;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: 'uniform vec3 uL;varying float h;varying float s;void main(){vec3 c=mix(vec3(.050,.150,.030),vec3(.095,.235,.050),s)*(.75+.8*h);gl_FragColor=vec4(c*uL,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; m.visible = false; scene.add(m);
  return (on, x, z) => { m.visible = on; if (on) u.uF.value.set(x, 0, z); };
}

function makeFlags(scene) {
  const pm = new THREE.MeshStandardMaterial({ color: 0xf4f4f4, roughness: .5 }), fm = new THREE.MeshStandardMaterial({ color: 0xd9161f, side: THREE.DoubleSide, roughness: .8 }), out = [];
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, 1.55, 8), pm); p.position.set(a * PITCH.L / 2, .77, b * PITCH.W / 2); p.castShadow = true; scene.add(p);
    const g = new THREE.PlaneGeometry(.46, .34, 8, 3).translate(.23, 0, 0), f = new THREE.Mesh(g, fm); f.position.set(a * PITCH.L / 2, 1.36, b * PITCH.W / 2); f.rotation.y = .6; scene.add(f); out.push(f);
  }
  return t => out.forEach((f, k) => { const p = f.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(t * 6 + p.getX(i) * 11 + k) * .05 * p.getX(i) / .46); p.needsUpdate = true; });
}

export function buildStadium(scene, q, id) {
  const grass = makePitch(scene), goals = [makeGoal(scene, 1), makeGoal(scene, -1)], lights = makeLights(scene, q), flags = makeFlags(scene), four = makeFour(scene), blades = makeBlades(scene); let want = .12, G = null, st = null, V = null, rain = null, last = null;
  const drop = o => { o.traverse(m => { m.geometry?.dispose(); for (const k of [].concat(m.material || [])) { k.map?.dispose(); k.uniforms?.uMap?.value?.dispose(); k.dispose(); } }); o.removeFromParent(); };
  const S = {
    goals, lights, four, blades, get venue() { return V; }, get crowdCount() { return st.count; }, dress(...a) { last = a; st.dress(...a); },
    set(id) { V = VENUES.find(v => v.id === id) || VENUES[0]; this.id = V.id; if (G) drop(G); G = new THREE.Group(); scene.add(G); makeSky(G, V.sky); st = makeStands(G, q, V); makeAround(G, V.around, st.roofD + 34); makeGlow(G, st, V); rain = V.rain ? makeRain(G) : null; lights.set(V.sky); grass.uPat.value = V.pat; grass.uWet.value = V.rain ? 1 : 0; grass.uDry.value = V.dry || 0; if (last) st.dress(...last); },
    cheer(v) { want = v; },
    step(dt, t, cam) { st.uni.uT.value = t; st.uni.uJ.value += (want - st.uni.uJ.value) * Math.min(1, dt * 3); st.ads.offset.x = (t * .012) % 1; goals.forEach(g => g.step(dt)); flags(t); if (rain) { rain.uT.value = t; if (cam) rain.uC.value.copy(cam); } }
  }; S.set(id); return S;
}
