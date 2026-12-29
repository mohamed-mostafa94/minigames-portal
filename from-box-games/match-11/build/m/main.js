// الشاشات والتحكم والكاميرا
import * as THREE from 'three';
import { buildStadium, VENUES } from './stadium.js';
import { loadClips, loadMoves, Actor } from './anim.js';
import { loadModel, badge, shirt, loadFace, kitQ } from './kit.js';
import { build, NATIONS, CLUBS, LEGENDS, MINE, newTeam, rate, squad, keeperKit, shadeOf, lum, dist, applyEdits, allFaces } from './teams.js';
import { com, setLang, setNames, getLang, hush, slot, li } from './lines.js';
import { Ref, Tape, Entry, Champ, Fin, cheer } from './show.js';
import { setupPad } from './pad.js?v=20261229k';
import { setupFront, Opening, SET, saveSet, record, loadTac, saveTac, saveCup, cupOf } from './front.js?v=20261228d';
import { index as keyIndex, onKeys, index2 as keyIndex2 } from './keys.js?v=20261229a';
import { Ball, R } from './ball.js';
import { Match, FORMS, HL, HW } from './match.js';
import * as snd from './sound.js';
import { setupEditor } from './editor.js';
import { TRICK } from './tricks.js';
import { setupNet, Ghost, level } from './net.js?v=20261229a';
import { buildHall, setupFilm } from './hall.js';
const $ = i => document.getElementById(i), cl = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp, sfx = snd.sfx, V3 = THREE.Vector3;
const el = (t, c = '', x = '') => { const e = document.createElement(t); if (c) e.className = c; if (x !== '') e.textContent = x; return e; };

/* ---------- العرض ---------- */
// كل ما الموبايل يقفل الرسوم أو اللعبة ما تكمّلش تحميل، الفتحة اللي بعدها بتبقى أخف درجة (0 عادي، 3 أخف حاجة)
const mem = { get: k => { try { return +localStorage.getItem(k) || 0; } catch { return 0; } }, set: (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch { } } };
const LITE = (() => { let l = mem.get('koora-lite'); if (mem.get('koora-boot')) mem.set('koora-lite', l = Math.min(3, l + 1)); mem.set('koora-boot', 1); return l; })(); let booted = false;
const stage = $('stage'), mobile = matchMedia('(pointer:coarse)').matches, ren = (() => { for (const o of [{ antialias: LITE < 2, powerPreference: 'high-performance' }, { antialias: false }, { antialias: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: false }]) try { return new THREE.WebGLRenderer({ canvas: $('view'), ...o }); } catch (e) { if (o.powerPreference === 'high-performance' || o.powerPreference === undefined) continue; if ($('view').getContext('webgl2')?.isContextLost()) throw e; { window.oops?.('الجهاز مش قادر يشغّل رسوم اللعبة', /Xbox/i.test(navigator.userAgent || '') ? 'الرسوم مش شغالة على متصفح الإكس بوكس دلوقتي. اقفل المتصفح أو اعمل ريستارت للجهاز وافتح اللعبة تاني.' : 'اقفل البرامج المفتوحة وجرّب متصفح تاني (كروم أو سفاري أو إيدج)، وبعدها جرّب تاني.', e.message); throw e; } } })();
// الموبايل قفل الرسوم (ذاكرة، أو رجوع من برنامج تاني): بنوقف الماتش، نستنى الرسوم ترجع، ونكمّل من نفس المكان بجودة أخف. رسالة الخطأ آخر حل
let lostT = 0, lost = false;
const gpu = (() => { try { const g = ren.getContext(), x = g.getExtension('WEBGL_debug_renderer_info'); return g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER); } catch { return ''; } })(); let falls = 0;
const gaveUp = w => window.oops?.('الرسوم وقفت', 'الموبايل قفل رسوم اللعبة عشان يوفّر ذاكرة. اقفل البرامج المفتوحة ودوس جرّب تاني. خطتك والكاس محفوظين.', `${w} L${LITE} ${gpu}`);
// الرسوم وقفت واللعبة لسه بتحمّل: نفتح من الأول بدرجة أخف، من غير ما الشاشة ترعش
let again = 0; const reopen = () => { if (again) return; again = 1; let n = 9; try { n = +sessionStorage.getItem('koora-try') || 0; sessionStorage.setItem('koora-try', n + 1); } catch { } if (n > 3) { mem.set('koora-boot', 0); try { sessionStorage.removeItem('koora-try'); } catch { } return gaveUp('boot'); } location.reload(); };
$('view').addEventListener('webglcontextlost', e => { e.preventDefault(); if (window.noGL || again) return; lost = true; falls++; if (!booted) { window.reopening = true; setTimeout(reopen, 2500); return; } $('stage').classList.add('lost'); let left = 9; clearInterval(lostT); lostT = setInterval(() => { if (document.hidden) return; if (--left > 0) return; clearInterval(lostT); gaveUp('play'); }, 1000); });
$('view').addEventListener('webglcontextrestored', () => { if (!booted) return void setTimeout(reopen, 300); clearInterval(lostT); mem.set('koora-lite', Math.min(3, Math.max(LITE, mem.get('koora-lite')) + (falls < 3 ? 1 : 0))); setTimeout(revive, 30); });
ren.debug.checkShaderErrors = false; ren.toneMapping = THREE.NeutralToneMapping; ren.toneMappingExposure = 1.4; ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 2, .3, 600); let ratio = Math.min(devicePixelRatio || 1, mobile ? 1.6 : 2), W = 1, H = 1, turned = false;
function resize() { if (/INPUT|TEXTAREA/.test(document.activeElement?.tagName) && mobile) return; const w = innerWidth, h = innerHeight; turned = mobile && h > w * 1.05; W = turned ? h : w; H = turned ? w : h; stage.style.width = W + 'px'; stage.style.height = H + 'px'; stage.style.transform = turned ? `translateX(${w}px) rotate(90deg)` : 'none'; stage.classList.toggle('turned', turned); stage.classList.toggle('short', H < 352); ren.setPixelRatio(ratio); ren.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); }
const local = e => turned ? [e.clientY, innerWidth - e.clientX] : [e.clientX, e.clientY]; addEventListener('resize', resize); resize();

/* ---------- التحكم ---------- */
const inp = { x: 0, z: 0, sprint: false }, sinp = { get x() { return S.rot ? inp.x * Math.cos(S.rot) + inp.z * Math.sin(S.rot) : inp.x * (S.side || 1); }, get z() { return S.rot ? inp.z * Math.cos(S.rot) - inp.x * Math.sin(S.rot) : inp.z * (S.side || 1); }, get sprint() { return inp.sprint; } }, hold = { pass: -1, shoot: -1, thru: -1 }, keys = {};
const inp2 = { x: 0, z: 0, sprint: false }, sinp2 = { get x() { return S.rot ? inp2.x * Math.cos(S.rot) + inp2.z * Math.sin(S.rot) : inp2.x * (S.side || 1); }, get z() { return S.rot ? inp2.z * Math.cos(S.rot) - inp2.x * Math.sin(S.rot) : inp2.z * (S.side || 1); }, get sprint() { return inp2.sprint; } }, hold2 = { pass: -1, shoot: -1, thru: -1 }, keys2 = {};
let M = null, paused = false;
const press = k => { hold[k] = 0; if (M && M.owner?.t !== 0 && !(!M.owner && M.H[0]?.recv && M.phase === 'play')) { if (k === 'shoot') { M.fire(0); hold.shoot = -1; } if (k === 'thru') { M.call(true); hold.thru = -1; } } }, lift = (k, min = 0) => { if (k === 'thru') M?.call(false); if (hold[k] < 0) return; const v = Math.max(hold[k], min); hold[k] = -1; if (!M || paused || S.show) return; if (k === 'pass') M.pass(v); else if (k === 'thru') M.thru(v); else M.fire(cl(v / .8, 0, 1)); };
// اللاعب التاني: نفس أوامر اللاعب الأول بس على الفريق التاني
const press2 = k => { hold2[k] = 0; if (M && M.H[1] && M.owner?.t !== 1 && !(!M.owner && M.H[1]?.recv && M.phase === 'play')) { if (k === 'shoot') { M.fire(0, 1); hold2.shoot = -1; } if (k === 'thru') { M.call(true, 1); hold2.thru = -1; } } };
const lift2 = (k, min = 0) => { if (k === 'thru') M?.call(false, 1); if (hold2[k] < 0) return; const v = Math.max(hold2[k], min); hold2[k] = -1; if (!M || paused || S.show) return; if (k === 'pass') M.pass(v, 1); else if (k === 'thru') M.thru(v, 1); else M.fire(cl(v / .8, 0, 1), 1); };
{
  // عصاية اللاعب: بتشتغل للاعب الأول وللاعب التاني على نفس الشاشة
  const stickOn = (Z, base, nub, target) => { if (!Z || !base || !nub) return; let id = null, ox = 0, oy = 0; const RAD = 50;
    const mv = e => { const [x, y] = local(e); let dx = x - ox, dy = y - oy; const l = Math.hypot(dx, dy) || 1; if (l > RAD) { ox += dx * (1 - RAD / l) * .35; oy += dy * (1 - RAD / l) * .35; dx *= RAD / l; dy *= RAD / l; } nub.style.transform = `translate(${dx}px,${dy}px)`; const m = cl((l / RAD - .12) / .8, 0, 1); target.x = dx / Math.min(l, RAD) * m; target.z = dy / Math.min(l, RAD) * m; };
    Z.addEventListener('pointerdown', e => { if (id !== null) return; id = e.pointerId; try { Z.setPointerCapture(id); } catch { } [ox, oy] = local(e); base.style.left = ox + 'px'; base.style.top = oy + 'px'; base.classList.add('on'); mv(e); }); Z.addEventListener('pointermove', e => e.pointerId === id && mv(e));
    const up = e => { if (e.pointerId !== id) return; id = null; target.x = target.z = 0; nub.style.transform = ''; base.classList.remove('on'); base.style.left = base.style.top = ''; }; Z.addEventListener('pointerup', up); Z.addEventListener('pointercancel', up); };
  stickOn($('zone'), $('stick'), $('nub'), inp);
  stickOn($('zone2'), $('stick2'), $('nub2'), inp2);
  const btn = (b, dn, u) => { b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('down'); dn(); }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => { b.classList.remove('down'); u(); }); };
  btn($('shoot'), () => press('shoot'), () => lift('shoot')); btn($('pass'), () => press('pass'), () => lift('pass')); btn($('thru'), () => press('thru'), () => lift('thru')); btn($('run'), () => inp.sprint = true, () => inp.sprint = false);
  // أزرار اللاعب التاني (نفس الجهاز)
  btn($('shoot2'), () => press2('shoot'), () => lift2('shoot')); btn($('pass2'), () => press2('pass'), () => lift2('pass')); btn($('thru2'), () => press2('thru'), () => lift2('thru')); btn($('run2'), () => inp2.sprint = true, () => inp2.sprint = false);
  { let id = null, x0 = 0, y0 = 0, k = '', tm = 0; const B = $('skill'), F = $('fan'), mark = () => { for (const s of F.children) s.classList.toggle('sel', s.dataset.k === k); };
    B.addEventListener('pointerdown', e => { if (id !== null) return; e.preventDefault(); id = e.pointerId; B.setPointerCapture(id); [x0, y0] = local(e); k = ''; mark(); B.classList.add('down'); tm = setTimeout(() => F.classList.add('on'), 130); });
    B.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const [x, y] = local(e), dx = x - x0, dy = y - y0; if (Math.hypot(dx, dy) < 22) k = ''; else { k = Math.abs(dx) > Math.abs(dy) ? dx > 0 ? 'nut' : 'elas' : dy > 0 ? 'spin' : 'rain'; F.classList.add('on'); } mark(); });
    const end = go => e => { if (e.pointerId !== id) return; id = null; clearTimeout(tm); F.classList.remove('on'); B.classList.remove('down'); if (go && M && !paused) M.skill(k); }; B.addEventListener('pointerup', end(true)); B.addEventListener('pointercancel', end(false)); }
  // أزرار الكمبيوتر بتيجي من m/keys.js، واللاعب بيغيّرها من الإعدادات
  let KB = keyIndex(); onKeys(() => { KB = keyIndex(); });
  // لاعب تاني على نفس الجهاز: مدخلات وأزرار منفصلة عن اللاعب الأول
  let KB2 = keyIndex2();
  const key2 = (e, v) => { if (/INPUT|TEXTAREA/.test(e.target.tagName) || !M || paused || !M.H[1]) return; const b = KB2[e.code]; if (!b) return; if (b.d) { keys2[b.d] = v; e.preventDefault(); const x = (keys2.r ? 1 : 0) - (keys2.l ? 1 : 0), z = (keys2.d ? 1 : 0) - (keys2.u ? 1 : 0), l = Math.hypot(x, z) || 1; inp2.x = x / l; inp2.z = z / l; } if (b.run) inp2.sprint = v; if (v && !e.repeat && b.skill !== undefined) M.skill(b.skill, 1); if (b.a) { e.preventDefault(); if (v && !e.repeat) press2(b.a); if (!v) lift2(b.a); } };
  addEventListener('keydown', e => key2(e, true)); addEventListener('keyup', e => key2(e, false));
  const key = (e, v) => { if (/INPUT|TEXTAREA/.test(e.target.tagName) || !M || paused) return; const b = KB[e.code]; if (!b) return; if (b.d) { keys[b.d] = v; e.preventDefault(); const x = (keys.r ? 1 : 0) - (keys.l ? 1 : 0), z = (keys.d ? 1 : 0) - (keys.u ? 1 : 0), l = Math.hypot(x, z) || 1; inp.x = x / l; inp.z = z / l; } if (b.run) inp.sprint = v; if (v && !e.repeat && b.skill !== undefined) M.skill(b.skill); if (b.a) { e.preventDefault(); if (v && !e.repeat) press(b.a); if (!v) lift(b.a); } };
  addEventListener('keydown', e => key(e, true)); addEventListener('keyup', e => key(e, false)); addEventListener('contextmenu', e => { if (!/INPUT|TEXTAREA/.test(e.target.tagName)) e.preventDefault(); });
}

/* ---------- صوت المعلّق ---------- */
// التطبيق بيقفل صوت المعلّق مع كل فتحة، وصاحب الموبايل بس اللي يفتحه. فبنطلبها مرة واحدة في شاشة البداية، والدوسة نفسها بتبدأ اللعبة
let vReady = false, vOn = false; const vAsk = () => { $('stage').classList.toggle('vask', !!getLang()); if (vReady && !$('boot').classList.contains('off')) $('go').textContent = $('stage').classList.contains('nosnd') && getLang() ? 'ابدأ من غير صوت المعلّق' : 'ابدأ'; };
addEventListener('voice', e => { const v = e.detail.drawn && e.detail.on; vAsk(); if (v && !vOn) { vOn = true; const go = () => { if ($('boot').classList.contains('off')) return; vReady ? $('go').click() : setTimeout(go, 200); }; setTimeout(go, 260); } if (!v) vOn = false; }); slot($('tts'));
addEventListener('pointerdown', () => { try { snd.start(); } catch { } }, { capture: true, once: true });

/* ---------- التحميل ---------- */
kitQ.atlas = Math.min(LITE ? 512 : 1024, { high: 1024, mid: 768, low: 512 }[SET.q] || (mobile ? 640 : 1024)); setLang(SET.lang); setNames(SET.names); vAsk();
applyEdits(); const st = buildStadium(scene, { shadow: mobile ? 1024 : 2048, crowd: mobile ? LITE > 1 ? .45 : .72 : 1, nearCrowd: .12 }, SET.ven); let done = 0; const tick = () => { done++; window.bx?.(done / 26); $('bar').style.width = Math.min(100, done / 26 * 100) + '%'; };
const hall = buildHall(ren), film = setupFilm($('film')), filmed = SET.open ? film.load('open', 'art/open.mp4').then(tick) : null;
const [lib, kit] = await Promise.all([loadClips('assets/clips.json').then(async l => { await loadMoves('assets/moves.json', l); tick(); return l; }), loadModel('assets/', tick), hall.load().then(tick)]);
await Promise.all(allFaces().map(loadFace)); const star = new Actor(kit.make('p'), lib), ball = new Ball(scene, st.goals), models = [0, 1].map(t => Array.from({ length: 11 }, (_, i) => kit.light(i ? 'p' : 'k'))); star.idleClip = lib.clips.idle; scene.add(star.root); const refM = kit.light('k'), ref = new Ref(refM, lib), tape = new Tape(), REF = { a: '#15171d', b: '#f2d21b', pat: 'plain', sh: '#15171d', so: '#15171d', ref: true }, REFL = { skin: 1, hair: 0, style: 1, beard: 0 }; refM.userData.dress(REF, REFL, ''); let roots = [];
const lamp = new THREE.DirectionalLight(0xfff4e6, 0); scene.add(lamp, lamp.target);
// علامة اللاعب المتحكم فيه
const ring = (c, r) => { const m = new THREE.Mesh(new THREE.RingGeometry(r - .07, r, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .9, depthWrite: false, toneMapped: false })); m.renderOrder = 3; m.visible = false; scene.add(m); return m; }, r1 = ring(0xffc928, .55), r2 = ring(0xffffff, .5);
const cone = new THREE.Mesh(new THREE.ConeGeometry(.17, .3, 4).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xffc928, toneMapped: false })); cone.visible = false; scene.add(cone);

/* ---------- الاختيارات ---------- */
const G = { me: NATIONS[0], op: NATIONS[1], sq: squad(NATIONS[0]), osq: squad(NATIONS[1]), sel: 9, form: '4-3-3', ment: 0, level: SET.lvl, half: SET.len, cup: null, pickOp: false, mode: 'match' }, S = { t: 0, scene: 'menu', slow: 1, spin: 0 };
let tab = NATIONS; const show = (id, v = true) => $(id).classList.toggle('off', !v), only = (...a) => { versus(a.includes('pre')); S.near = a.includes('menu') || a.includes('pick'); $('stage').classList.toggle('over', a.length > 0); ['menu', 'pre', 'tac', 'stop', 'editor', 'help', 'pick', 'home', 'set', 'net', 'boot', 'ass'].forEach(i => show(i, a.includes(i))); if (!a.includes('ass')) window.__assClose?.(); };
// طقم المنافس: لازم يبان عن طقمك وعن العشب
const GRASS = '#4c8a3a', away = (t, vs) => [t, { ...t, a: t.b, b: t.a, pat: 'plain', sh: t.b, so: t.b }, { ...t, a: '#f3f4f6', b: lum(t.a) > .8 ? t.b : t.a, pat: 'plain', sh: '#f3f4f6', so: '#f3f4f6' }, { ...t, a: '#1c1f27', b: lum(t.a) < .2 ? '#f3f4f6' : t.a, pat: 'plain', sh: '#1c1f27', so: '#1c1f27' }].find(k => dist(k.a, vs.a) > 125 && (dist(k.a, GRASS) > 95 || k === t && lum(vs.a) > .55)) || t;
// نجم المنافس بيقف قدام نجمك في شاشة ما قبل الماتش
let rival = null; function versus(v) {
  v = v && !!S.hall && !M; if (!v && !S.vs) return; const was = S.vs; S.vs = v; $('pre').classList.toggle('flat', !S.hall); hall.vs(v); if (rival) rival.root.removeFromParent(); if (!v) { snap = true; return; }
  const m = G.osq[9], k = away(G.op, G.me), md = models[1][9]; md.userData.dress(k, m.look, m.no, m.name); rival = new Actor(md, lib); rival.idleClip = lib.clips.rest; rival.idleT = 2.4; rival.yaw = .30; build(rival, m); hall.scene.add(rival.root); rival.root.visible = true; if (!was) snap = true;
}
const dressStar = () => { const m = G.sq[G.sel]; star.model.userData.dress(m.pos === 'حارس' ? { ...keeperKit(G.me, G.op), of: G.me } : G.me, m.look, m.no, m.name); build(star, m); };
function dressCrowd() { const t = G.me, w = lum(t.a) > .72 ? t.b : t.a; st.dress(t.a, t.b, G.op.a, shadeOf(w, .42)); }
function drawGrid() {
  $('grid').replaceChildren(...tab.map(t => { const cur = G.pickOp ? G.op : G.me, b = el('button', 'tm' + (t === cur ? ' sel' : '')); b.append(badge(t, 144, 108), el('span', '', t.name)); b.onclick = () => { if (!drag.moved) choose(t); }; b._t = t; return b; })); $('tn').classList.toggle('sel', tab === NATIONS); $('tc').classList.toggle('sel', tab === CLUBS); $('tl').classList.toggle('sel', tab === LEGENDS); $('tm').classList.toggle('sel', tab === MINE); if (tab === MINE) { const b = el('button', 'tm'); b.append(el('b', 'plus', '+'), el('span', '', 'فريق جديد')); b.onclick = () => { if (!drag.moved) S.create(); }; $('grid').append(b); } $('grid').style.transform = ''; drag.y = 0; $('mt').textContent = G.pickOp ? (G.mode === 'local2' ? 'اللاعب التاني يختار فريقه' : 'اختار المنافس') : 'اختار فريقك'; $('next').textContent = G.pickOp && G.mode === 'local2' ? 'يلا نبدأ' : 'التالي';
}
function choose(t) { if (G.pickOp) { G.op = t; G.osq = squad(t); } else { if (t === G.op) { G.op = G.me; G.osq = squad(G.op); } G.me = t; G.sq = squad(t); G.sel = 9; loadTac(G); try { localStorage.setItem('koora-team', t.id); } catch { } dressCrowd(); dressStar(); } for (const b of $('grid').children) b.classList.toggle('sel', b._t === t); card(); }
function card() { const m = G.sq[G.sel]; $('tname').textContent = G.pickOp ? G.op.name : G.me.name; $('pno').textContent = m.no; $('pname').textContent = m.name; $('ppos').textContent = m.pos; for (const k of ['speed', 'power', 'aim', 'def']) $('b-' + k).style.transform = `scaleX(${cl(m[k], .1, 1)})`; $('man').hidden = G.pickOp; }
const drag = { y: 0, moved: false, id: null };
export function scroller(box, inner) {
  const D = box._d = { y: 0 }; let id = null, y0 = 0, s0 = 0, v = 0, ly = 0; const mv = y => { drag.y = D.y = cl(y, Math.min(0, box.clientHeight - inner.scrollHeight), 0); inner.style.transform = `translateY(${D.y}px)`; bar(); };
  // للدراع: انزل بالقايمة، أو هات العنصر ده قدام العين
  box._by = d => { if (!inner.style.transform) D.y = 0; mv(D.y + d); }; box._see = b => { if (!inner.contains(b)) return; let y = 0; for (let e = b; e && e !== inner; e = e.offsetParent) { y += e.offsetTop; if (e.offsetParent && !inner.contains(e.offsetParent) && e.offsetParent !== inner) { y -= inner.offsetTop; break; } } if (!inner.style.transform) D.y = 0; const h = b.offsetHeight, H = box.clientHeight, t = y + D.y; if (t < 14) mv(-y + 14); else if (t + h > H - 14) mv(H - 14 - h - y); };
  // مؤشر بيبان لما يبقى فيه كلام تحت
  const th = document.createElement('i'); th.className = 'sbar'; box.append(th); const bar = () => { const h = box.clientHeight, H = inner.scrollHeight; if (!inner.style.transform) D.y = 0; th.style.display = H > h + 4 && h ? 'block' : 'none'; if (H <= h + 4) return; const k = Math.max(28, h * h / H); th.style.height = k + 'px'; th.style.transform = `translateY(${-D.y / (H - h) * (h - k)}px)`; }; try { const ro = new ResizeObserver(() => { if (D.y < Math.min(0, box.clientHeight - inner.scrollHeight)) mv(D.y); else bar(); }); ro.observe(box); ro.observe(inner); } catch { }
  for (const k of ['focusin', 'pointerover']) box.addEventListener(k, e => { if (e.target.type === 'range') e.target._v = +e.target.value; }); box.addEventListener('change', e => { if (e.target.type === 'range') e.target._v = +e.target.value; }); box.addEventListener('click', e => { if (drag.moved) { e.stopPropagation(); e.preventDefault(); } }, true);
  // لو السحبة بدأت من على شريط قيمة: بالطول تحرّك القايمة والقيمة ترجع زي ما كانت
  let rg = null, rv = 0, x0 = 0; const undo = () => { if (rg && drag.moved && +rg.value !== rv) { rg.value = rv; rg.dispatchEvent(new Event('input')); } };
  box.addEventListener('pointerdown', e => { rg = e.target.type === 'range' ? e.target : null; rv = rg ? +(rg._v ?? rg.value) : 0; x0 = local(e)[0]; id = e.pointerId; drag.moved = false; y0 = ly = local(e)[1]; if (!inner.style.transform) D.y = 0; s0 = D.y; v = 0; }); addEventListener('pointermove', e => { if (e.pointerId !== id) return; const y = local(e)[1]; if (rg && !drag.moved && Math.abs(local(e)[0] - x0) > 9) { id = null; rg = null; return; } if (Math.abs(y - y0) > 8) drag.moved = true; undo(); v = v * .6 + (y - ly) * .4; ly = y; if (drag.moved) mv(s0 + y - y0); });
  const end = e => { if (e.pointerId !== id) return; id = null; if (rg && drag.moved) { undo(); const q = rg; setTimeout(() => { if (+q.value !== rv) { q.value = rv; q.dispatchEvent(new Event('input')); q.dispatchEvent(new Event('change')); } }, 0); } rg = null; const go = () => { if (id !== null || Math.abs(v) < .4) return; mv(D.y + v * 1.6); v *= .93; requestAnimationFrame(go); }; go(); setTimeout(() => drag.moved = false, 40); }; addEventListener('pointerup', end); addEventListener('pointercancel', end); box.addEventListener('wheel', e => { if (!inner.style.transform) D.y = 0; mv(D.y - e.deltaY); e.preventDefault(); }, { passive: false });
  inner.addEventListener('focusin', e => { const r = e.target, t = r.offsetTop + D.y; if (t < 0 || t + r.offsetHeight > box.clientHeight) mv(-r.offsetTop + 20); });
}
scroller($('gbox'), $('grid')); scroller($('hbx'), $('hb'));
$('tn').onclick = () => { tab = NATIONS; drawGrid(); }; $('tc').onclick = () => { tab = CLUBS; drawGrid(); }; $('tl').onclick = () => { tab = LEGENDS; drawGrid(); }; $('tm').onclick = () => { tab = MINE; drawGrid(); }; const turn = d => { G.sel = (G.sel + d + 18) % 18; dressStar(); card(); }; $('pp').onclick = () => turn(-1); $('pn').onclick = () => turn(1);
const tabOf = t => t.mine ? MINE : t.legend ? LEGENDS : t.club ? CLUBS : NATIONS;
const cycle = (id, list, get, set) => { const f = () => { const [k, v] = list.find(l => l[0] === get())[1].split(': '); $(id).replaceChildren(el('span', '', k), el('b', '', v)); }; $(id).onclick = () => { set(list[(list.findIndex(l => l[0] === get()) + 1) % list.length][0]); f(); }; f(); return f; };
cycle('lang', [['ar', 'المعلّق: عربي'], ['en', 'المعلّق: إنجليزي'], ['', 'المعلّق: من غير']], getLang, v => { setLang(v); SET.lang = v; saveSet(); }); cycle('venb', [...VENUES.map(v => [v.id, 'الملعب: ' + v.name]), ['any', 'الملعب: عشوائي']], () => SET.ven, v => { SET.ven = v; saveSet(); if (v !== 'any') st.set(v); }); cycle('lvl', [[.25, 'الصعوبة: سهل'], [.5, 'الصعوبة: متوسط'], [.85, 'الصعوبة: صعب']], () => G.level, v => { G.level = SET.lvl = v; saveSet(); }); cycle('len', [[90, 'المدة: 3 دقايق'], [150, 'المدة: 5 دقايق'], [240, 'المدة: 8 دقايق']], () => G.half, v => { G.half = SET.len = v; saveSet(); });
$('next').onclick = () => { if (G.mode === 'local2' && !G.pickOp) { G.pickOp = true; tab = tabOf(G.op); only('menu'); drawGrid(); card(); return; } if (G.mode === 'net' && !G.pickOp) return S.net(); if (!G.pickOp && G.me === G.op) return; const p = G.pickOp; G.pickOp = false; if (G.mode === 'cup' && !p) return cup(); if (G.mode === 'local2' && (assPads().length || (pad && pad.padSeen))) return assOpen(); pre(); }; // مين بيلعب بإيه: كل واحد يدوس على جهازه قبل الماتش
const ASS = { open: false, d: { 1: null, 2: null }, was: new Map(), raf: 0 };
const assPads = () => { try { return [...(navigator.getGamepads?.() || [])].filter(p => p && p.connected).sort((a, b) => a.index - b.index); } catch { return []; } };
const devTxt = d => !d ? 'مستني…' : d.t === 'pad' ? 'دراع ' + d.n : d.t === 'kb' ? 'كيبورد' : 'لمس';
const sameDev = (a, b) => !!a && !!b && a.t === 'pad' && b.t === 'pad' && a.i === b.i;   // نفس الدراع ما ياخدش الاتنين؛ الكيبورد واللمس ينفعوا للاتنين
function assPaint() { for (const k of [1, 2]) { $('ad' + k).textContent = devTxt(ASS.d[k]); $('ar' + k).classList.toggle('on', !!ASS.d[k]); } $('ago').disabled = !(ASS.d[1] && ASS.d[2]); $('ahint').textContent = ASS.d[1] && ASS.d[2] ? 'تمام. دوس أي زرار على أي دراع للبدء، أو «يلا نبدأ».' : 'كل واحد يدوس أي زرار على الدراع بتاعه، أو على الكيبورد. اللي على اللمس يدوس «لمس».'; }
function assClaim(d) {
  if (!ASS.open) return false;
  const A = ASS.d, mine = k => A[k] && A[k].t === 'pad' && d.t === 'pad' && A[k].i === d.i;
  if (d.t === 'pad') {
    if (mine(1) || mine(2)) return false;                  // نفس الدراع ما ياخدش الاتنين
    if (A[1] && A[1].t !== 'pad') { A[1] = d; assPaint(); return true; }   // الدراع بيكسب على كيبورد/لمس
    if (A[2] && A[2].t !== 'pad') { A[2] = d; assPaint(); return true; }
    if (!A[1]) { A[1] = d; assPaint(); return true; }
    if (!A[2]) { A[2] = d; assPaint(); return true; }
    return false;
  }
  if (!A[1]) { A[1] = d; assPaint(); return true; }
  if (!A[2]) { A[2] = d; assPaint(); return true; }
  return false;
}
function assLoop() {
  if (!ASS.open) return;
  try {
  const ready = !!(ASS.d[1] && ASS.d[2]);
  for (const [k, q] of assPads().entries()) {
    const B = Array.from(q.buttons || []).map(b => b.pressed || b.value > .5), w = ASS.was.get(q.index) || [];
    ASS.was.set(q.index, B);
    if (!(B.some((v, i) => v && !w[i]) || Math.hypot(q.axes[0] || 0, q.axes[1] || 0) > .6)) continue;
    // دوسة على دراع لسه ما اتسجلش: بيسجّل نفسه الأول (حتى لو المكان كان مكتوب كيبورد)
    if (assClaim({ t: 'pad', i: q.index, id: q.id, n: k + 1 })) continue;
    if (ready) return assStart();          // الاتنين اتحددوا: الدوسة الجديدة بتبدأ
  }
  } catch (e) { }
  try { assLive(); } catch (e) { }
  ASS.raf = requestAnimationFrame(assLoop);
}
const assStart = () => { if (!ASS.d[1] || !ASS.d[2]) return; G.dev = { p1: ASS.d[1], p2: ASS.d[2] }; assClose(); pre(); };
// مؤشر حي: بيوري إن الدراع بيوصل وبيتحرك فعلاً
function assLive() {
  const pads = assPads();
  for (const k of [1, 2]) {
    const el = $('ai' + k), d = ASS.d[k]; if (!el) continue;
    const q = d && d.t === 'pad' ? pads.find(z => z.index === d.i) || pads.find(z => d.id && z.id === d.id) : null;
    if (!q) { el.textContent = d && d.t === 'pad' ? 'الدراع مش واصل' : ''; continue; }
    const A = q.axes || [], stick = Math.hypot(A[0] || 0, A[1] || 0) > .4 || Math.hypot(A[2] || 0, A[3] || 0) > .4;
    const btn = Array.from(q.buttons || []).some(b => b.pressed || b.value > .5);
    el.textContent = stick ? 'العصاية شغالة ✓' : btn ? 'الأزرار شغالة ✓' : 'واصل ✓' + (q.mapping === 'standard' ? '' : ' · نوع مختلف');
  }
}
const assOpen = () => { ASS.open = true; ASS.d = { 1: null, 2: null }; ASS.was.clear(); assPaint(); only('ass'); cancelAnimationFrame(ASS.raf); assLoop(); };
const assClose = () => { ASS.open = false; cancelAnimationFrame(ASS.raf); };
window.__assClose = () => { if (ASS.open) assClose(); };
addEventListener('keydown', e => { if (!ASS.open) return; if (/^(F5|F12|Tab|Escape|Enter|NumpadEnter)$/.test(e.code)) return; assClaim({ t: 'kb' }); }, true);
$('ago').onclick = () => assStart();
$('aback').onclick = () => { assClose(); G.dev = null; pre(); };
for (const b of document.querySelectorAll('#ass [data-kb]')) b.onclick = () => assClaim({ t: 'kb' });
for (const b of document.querySelectorAll('#ass [data-touch]')) b.onclick = () => assClaim({ t: 'touch' });
$('chop').onclick = () => { if (G.cup) { G.cup = null; saveCup(null); return teams(); } G.pickOp = true; tab = tabOf(G.op); only('menu'); drawGrid(); card(); }; const teams = () => { G.pickOp = false; only('menu'); tab = tabOf(G.me); drawGrid(); card(); }; $('back').onclick = () => { G.cup = null; teams(); }; $('tmx').onclick = () => { if (G.pickOp) { const two = G.mode === 'local2'; G.pickOp = false; return two ? teams() : pre(); } front.home(); };
const put = (i, t) => $(i).replaceChildren(badge(t)), ROUNDS = ['دور الـ16', 'ربع النهائي', 'نصف النهائي', 'النهائي'];
const power = q => 'القوة ' + Math.round(q.slice(0, 11).reduce((s, m) => s + rate(m), 0) / 11);
function pre() { $('var').textContent = power(G.sq); $('vbr').textContent = power(G.osq); put('va', G.me); put('vb', G.op); $('van').textContent = G.me.name; $('vbn').textContent = G.op.name; $('vr').textContent = G.cup ? 'الكاس: ' + ROUNDS[G.cup.round] : 'ماتش ودي'; $('chop').textContent = G.cup ? 'كاس جديد' : G.mode === 'local2' ? 'غيّر فريق اللاعب التاني' : 'غيّر المنافس'; only('pre'); }
const cup = () => { const p = (G.me.club ? CLUBS : NATIONS).filter(t => t !== G.me), top = t => 'br ar fr es gb-eng de pt nl ma it hr be uy co'.split(' ').includes(t.id) ? 1 : 0; p.forEach(t => t.k = Math.random()); p.sort((a, b) => a.k - b.k); G.cup = { opps: p.slice(0, 4).sort((a, b) => top(a) - top(b)), round: 0 }; G.op = G.cup.opps[0]; G.osq = squad(G.op); keepCup(); pre(); };
const ALL = () => [...NATIONS, ...CLUBS, ...LEGENDS, ...MINE], keepCup = () => saveCup(G.cup && { me: G.me.id, opps: G.cup.opps.map(t => t.id), round: G.cup.round }), cupBack = () => { const c = cupOf(), f = i => ALL().find(t => t.id === i), me = c && f(c.me), opps = c && c.opps.map(f); return me && opps.every(Boolean) ? { me, opps, round: c.round } : null; };
const cupInfo = () => { const c = cupBack(); return c ? `${c.me.name}، ${ROUNDS[c.round]}` : ''; }, cupGo = () => { const c = cupBack(); if (!c) return false; G.pickOp = false; if (G.op === c.me || c.me !== G.me) { G.op = c.opps[c.round]; choose(c.me); } G.cup = { opps: c.opps, round: c.round }; G.op = c.opps[c.round]; G.osq = squad(G.op); pre(); return true; };

/* ---------- الخطة والتبديل ---------- */
let tacFrom = 'pre'; scroller($('tacb2'), $('tacp'));
// دوس على لاعبين عشان يبدّلوا
function tap(i, pick) {
  if (pick === null || pick === i) return pick === i ? null : i; const a = Math.min(pick, i), b = Math.max(pick, i), say = t => { setTimeout(() => S.tacNote(t), 0); return null; }; if ((a === 0) !== (G.sq[b].pos === 'حارس') && (a === 0 || G.sq[b].pos === 'حارس')) return say('الحارس بيتبدّل بحارس بس.');
  if (M && b > 10) { if (a > 10) return i; if (G.sq[a].red) return say('اللاعب ده مطرود، وما ينفعش يتبدّل.'); if (G.subs >= 5) return say('خلّصت الـ5 تبديلات.'); G.subs++; G.sq[a].out = true; }
  [G.sq[a], G.sq[b]] = [G.sq[b], G.sq[a]]; if (!M) saveTac(G); if (M && b > 10) com.ev('sub', null, M); if (M) for (const k of [a, b]) if (k < 11) { const m = M.swap(0, k, G.sq[k]); m.model.userData.dress(k ? G.me : { ...G.k0, of: G.me }, m.info.look, m.info.no, m.info.name); } if (M && S.nt) net.swap(a, b); return null;
}
// صاحبك بدّل عنده
function foeSwap(a, b) { if (!M || !(a >= 0 && a < 11 && b > a && b < 18)) return; const A = G.osq[a], B = G.osq[b], k = 'حارس'; if (A.red || B.red || (a === 0) !== (B.pos === k) && (a === 0 || B.pos === k)) return; if (b > 10) { if (B.out || (G.osubs || 0) >= 5) return; G.osubs = (G.osubs || 0) + 1; A.out = true; } [G.osq[a], G.osq[b]] = [B, A]; for (const i of [a, b]) if (i < 11) { const m = M.swap(1, i, G.osq[i]); m.model.userData.dress(i ? G.kit1 : { ...G.k1, of: G.op }, m.info.look, m.info.no, m.info.name); } }
const openTac = f => { tacFrom = f; only('tac'); S.tactics(); }; $('tacb').onclick = () => openTac('pre'); $('tact').onclick = () => openTac('stop'); $('tacx').onclick = () => { only(tacFrom); net.tactic(); };

/* ---------- الماتش ---------- */
const msg = (t, c = '') => { const m = $('msg'); m.textContent = t; m.className = 'show ' + c; clearTimeout(msg.t); msg.t = setTimeout(() => m.className = c, 1900); };
// لوحة ضربات الترجيح
const soBoard = L => { const n = Math.max(5, L[0].length, L[1].length); $('so').replaceChildren(...L.map((l, t) => { const r = el('div'); r.append(badge(t ? G.op : G.me, 96, 72)); for (let i = 0; i < n; i++) r.append(el('i', l[i] === undefined ? '' : l[i] ? 'y' : 'n')); return r; })); $('so').classList.add('on'); }, won = () => M ? M.winner !== undefined ? (M.winner ? -1 : 1) : M.score[0] - M.score[1] : 0;
const hud = () => { $('sa').textContent = M.score[0]; $('sb').textContent = M.score[1]; };
// نفَس بين كل لاعب والتاني عشان الصورة والصوت يفضلوا ماشيين
const breath = () => new Promise(r => setTimeout(r, 0)), dressMan = (t, i, k, g, m) => { const u = models[t][i].userData; u.dress(i ? k : { ...g, of: t ? G.op : G.me }, m.look, m.no, m.name); if (!ren.getContext().isContextLost()) try { ren.initTexture(u.tex); } catch { } };
// الرسوم رجعت بعد ما الموبايل قفلها: نلوّن كل اللاعيبة من جديد ونكمّل
async function revive() {
  if (ren.getContext().isContextLost()) return; dressStar(); if (rival && S.vs) versus(true); refM.userData.dress(REF, REFL, '');
  if (M || S.load) for (const [t, sq, k, g] of [[0, G.sq, G.me, G.k0], [1, G.osq, G.kit1, G.k1]]) for (let i = 0; i < 11; i++) dressMan(t, i, k, g, sq[i]);
  S.dressed = null; lost = false; quality(); ratio = Math.min(ratio, 1.3); resize(); slowN = fast = frames = 0; last = performance.now(); $('stage').classList.remove('lost'); if (M && !S.nt && !paused && !S.show && (M.phase === 'play' || M.phase === 'ready')) stopScreen('pause');
}
async function begin() {
    const N = S.nt, L2 = !N && (G.mode === 'local2' || !!G.dev);   // لو شاشة توزيع الأجهزة اشتغلت، يبقى ماتش اتنين مهما كان المود S.hold = S.left = false; if (N) { G.cup = null; if (!G.op.net) S.op0 = G.op; G.op = N.foe.team; G.osq = N.foe.sq; level(G.sq); level(G.osq); if (VENUES.some(v => v.id === N.cfg.ven)) st.set(N.cfg.ven); } else if (SET.ven === 'any' && !G.train) st.set(VENUES[Math.random() * VENUES.length | 0].id);
  try { snd.start(); } catch { } snd.stadium(!G.train); only(); $('wipe').classList.add('on'); await new Promise(r => setTimeout(r, 260)); const walk = !N && !G.train && !S.noShow && SET.entry ? walkOut() : null; G.kit1 = away(G.op, G.me); G.k0 = keeperKit(G.me, G.kit1); G.k1 = keeperKit(G.op, G.me); if (G.k1.a === G.k0.a) G.k1 = { ...G.k1, a: '#b9bec9' };
  { const f = (l, no) => l.find(c => dist(c, '#28502f') > 95 && (!no || dist(c, no) > 130)) || '#ffffff', c0 = f([G.me.a, G.me.b, '#ffffff']); G.rc = [c0, f([G.kit1.a, G.kit1.b, '#ffffff', '#111318', '#3aa0ff'], c0)]; }
  S.load = true; G.subs = G.osubs = 0; for (const m of [...G.sq, ...G.osq]) Object.assign(m, { energy: 1, out: false, goals: 0, cards: 0, red: false });
  for (const [t, sq, k, g] of [[0, G.sq, G.me, G.k0], [1, G.osq, G.kit1, G.k1]]) for (let i = 0; i < 11; i++) { dressMan(t, i, k, g, sq[i]); await breath(); }
  for (const m of G.sq.slice(1, 11)) if (star.model.userData.warm(m.look)) await breath();
  roots.forEach(r => r.removeFromParent()); dressCrowd(); const forms = Object.keys(FORMS); G.goals = []; if (N && S.nt !== N) { S.load = false; return; }
  const on = N?.host ? function (k, d) { net.push(this, k, d); event(k, d); } : event;
  M = new (N && !N.host ? Ghost : Match)({ lib, models, ball, duo: !!N || L2, tx: net.act, foeSwap, teams: [{ squad: G.sq, form: G.form, pts: G.pts, ment: G.ment, tac: G.tac, takers: G.takers }, N ? { squad: G.osq, ...N.foe.tac } : { squad: G.osq, form: forms[Math.random() * 6 | 0], ment: 0, tac: { press: 1, width: Math.random() * 3 | 0, pass: Math.random() * 3 | 0 }, p0: Math.random() < .3 ? 2 : 1 }], human: true, level: N ? .6 : cl(G.level * 1.12 - .19 + (G.cup ? G.cup.round * .06 : 0), 0, 1), half: N ? N.cfg.len : G.half, golden: !!G.cup, first: N ? N.cfg.first : Math.random() < .5 ? 0 : 1, on }); M.inp = sinp; if (L2 && M.H[1]) M.H[1].inp = sinp2; S.load = false; $('stage').classList.toggle('duo2', !!L2);
  M.all.forEach(m => { m.idleClip = m.i ? lib.clips.rest : lib.clips.gkIdle; m.idleT = Math.random() * 8; m.stT = 0; }); roots = [...M.all.map(m => m.root), ref.root]; ref.reset(); tape.clear(); S.side = 1; S.heat = 0; S.shake = 0; com.setup(G); if (!G.train && !S.noShow && (N ? N.cfg.entry : SET.entry)) com.intro(M, 0); scene.add(...roots); inHall(false); star.root.visible = false; S.scene = 'match'; S.slow = 1; paused = false; snap = true; window.M = M;
  put('ba', G.me); put('bb', G.op); $('na').textContent = G.me.name; $('nb').textContent = G.op.name; $('sda').style.setProperty('--k', G.rc[0]); $('sdb').style.setProperty('--k', G.rc[1]); $('who2').style.setProperty('--k', G.me.a); $('who2').style.setProperty('--ki', lum(G.me.a) > .55 ? '#12141b' : '#fff'); hud(); if (!walk) $('wipe').classList.remove('on');
  if (L2) msg('اللاعب التاني: دراع تاني لو موصول، أو T F G H حركة، R جري، Y تمرير، U تسديد، O بينية، 6 7 8 9 0 مهارات');
  if (G.train) { const P = [[8, -6], [15, 5], [22, -10], [22, 10], [28, 0], [33, -7], [33, 7], [37, 0], [12, -16], [12, 16]]; M.idle = true; M.men[1].forEach(m => { if (m.i) { [m.hx, m.hz] = P[m.i - 1]; m.x = m.hx; m.z = m.hz; } }); play(); S.hint2 = 'عدّي من المدافعين: اسحب زرار المهارة فوق أو تحت أو يمين أو شمال'; return; }
  $('stage').classList.toggle('guest', !!N && !N.host); if (S.noShow || !(N ? N.cfg.entry : SET.entry)) return play(); if (walk) { const m = M; await walk; $('wipe').classList.remove('on'); if (M !== m) return; await flash(); if (M !== m) return; if (S.left) { S.left = false; play(); if (paused) $('hud').classList.remove('on'); return; } } S.show = 'entry'; entry = new Entry(M, ref, !!walk); $('hud').classList.remove('on'); $('skip').classList.add('on'); sfx.crowd(.5, .3, 3);
}
// فيديو النفق قبل ما الفريقين يظهروا. الماتش بيتجهّز وراه
function walkOut() { if (!film.ready('walk')) return null; const v = VENUES.find(q => q.id === st.id) || {}, dark = /night|storm/.test(v.sky); S.show = 'film'; $('fcap').replaceChildren(badge(G.me), el('b', '', G.me.name), el('em', '', 'ضد'), el('b', '', G.op.name), badge(G.op), el('span', '', (G.cup ? 'الكاس، ' + ROUNDS[G.cup.round] : 'ماتش ودي') + '، ' + (v.name || ''))); $('skip').classList.add('on'); sfx.crowd(.62, 4.6, 3); return film.play('walk', { to: dark ? 3.9 : 3.0, show: () => { $('fcap').classList.add('on'); $('wipe').classList.remove('on'); } }); }
const flash = () => { $('flash').classList.add('on'); $('fcap').classList.remove('on'); return new Promise(r => setTimeout(() => { film.hide(); $('flash').classList.remove('on'); r(); }, 170)); };
let entry = null; const go = () => { snap = true; sfx.whistle(); com.ev('kick', null, M); }, play = () => { S.show = ''; $('skip').classList.remove('on'); $('hud').classList.add('on'); if (S.nt?.host && !net.ready()) { S.hold = true; snap = true; return; } if (S.nt) net.loaded(); go(); };
const wipe = f => { $('wipe').classList.add('on'); setTimeout(() => { f(); $('wipe').classList.remove('on'); }, 230); };
let opening = null; const openEnd = () => { if (S.ending) return; S.ending = true; wipe(() => { S.ending = false; S.show = ''; opening = null; film.stop(); film.hide(); $('ttl').classList.remove('on'); $('skip').classList.remove('on'); stand(); front.home(); }); };
function skip() { if (!S.show || S.ending) return false; if (S.show === 'open') { openEnd(); return true; } if (S.show === 'film') { film.stop(); return true; } S.ending = true; wipe(() => { S.ending = false; if (S.show === 'entry') { entry.done(); entry = null; ref.reset(); play(); } else if (S.show === 'champ') { champ.done(); champ = null; S.show = ''; $('cht').textContent = ''; $('skip').classList.remove('on'); S.champed = true; snap = true; goals(); } else if (S.show === 'fin') { fin.done(); fin = null; S.show = ''; $('skip').classList.remove('on'); goals(); } else if (S.show === 'best') goalsEnd(); else if (S.show === 'replay') { tape.done(M, ball); S.show = ''; $('rep').classList.remove('on'); $('skip').classList.remove('on'); $('hud').classList.add('on'); if (M.phase === 'goal') M.pt = Math.max(M.pt, 5.45); snap = true; } }); return true; }
const userSkip = () => S.nt && !/fin|best/.test(S.show) ? net.skip() && skip() : skip(); $('skip').onclick = userSkip;
// بطل الكاس: لقطة الرفع وبعدها النتيجة
let champ = null; function lift3() { const best = [...G.sq].slice(0, 11).filter(m => !m.red).sort((a, b) => (b.self ? 9 : 0) + (b.goals || 0) * 3 + b.aim - (a.self ? 9 : 0) - (a.goals || 0) * 3 - a.aim)[0]; wipe(() => { if (!M) return; star.model.userData.dress(best.pos === 'حارس' ? { ...G.k0, of: G.me } : G.me, best.look, best.no, best.name); build(star, best); champ = new Champ(M, star, ref, scene, G.me, best); S.show = 'champ'; snap = true; $('hud').classList.remove('on'); $('skip').classList.add('on'); sfx.crowd(1, .2, 6); st.cheer(1); S.champed = true; com.end('cup', M, best.name); $('cht').textContent = 'أبطال الكاس'; }); }

// نهاية المباراة: فرحة الكسبان، وبعدها أهداف المباراة كلها، وبعدها النتيجة
let fin = null, best = null, now11 = null; const mvp = w => [...(w < 0 ? G.osq : G.sq)].slice(0, 11).filter(m => !m.red).sort((a, b) => (b.goals || 0) * 3 + b.aim - (a.goals || 0) * 3 - a.aim)[0];
const endTalk = () => { if (S.champed) return; S.champed = true; const w = won(); com.end(w > 0 ? (G.cup?.round === 3 ? 'cup' : G.cup ? 'next' : 'win') : w < 0 ? 'lose' : 'draw', M, mvp(w)?.name); };
const keepRes = () => { if (!M || M.saved) return; M.saved = true; const w = won(), last = G.cup && G.cup.round === 3; record(M, G, last && w > 0); if (G.cup && w > 0 && !S.nt) last ? saveCup(null) : saveCup({ me: G.me.id, opps: G.cup.opps.map(t => t.id), round: G.cup.round + 1 }); };
function fullTime() {
  if (S.noShow) return stopScreen('full'); keepRes(); $('stage').classList.remove('guest'); $('so').classList.remove('on'); const w = won(); if (G.cup?.round === 3 && w > 0) return lift3(); if (!w) { endTalk(); return wipe(() => { if (M) goals(); }); }
  const b = mvp(w), t = w > 0 ? 0 : 1, kp = b.pos === 'حارس'; wipe(() => { if (!M) return; star.model.userData.dress(kp ? { ...(t ? G.k1 : G.k0), of: t ? G.op : G.me } : t ? G.kit1 : G.me, b.look, b.no, b.name); build(star, b); fin = new Fin(M, star, ref, t, b); S.show = 'fin'; snap = true; $('hud').classList.remove('on'); $('skip').classList.add('on'); sfx.crowd(t ? .5 : 1, .2, t ? 3 : 6); st.cheer(t ? .15 : 1); endTalk(); });
}
// لو لاعب اتبدّل بعد الهدف، بيلبس مكانه اللي سجّل
const wear = who => who.forEach((q, j) => { const m = M.all[j]; if (now11[j] === q) return; now11[j] = q; dressMan(m.t, m.i, m.t ? G.kit1 : G.me, m.t ? G.k1 : G.k0, q); build(m, q); });
const clips = () => G.goals.filter(g => g[4]);
function goals(back = '') {
  const L = clips(); if (!L.length || !back && !(S.nt ? S.nt.cfg.rep : SET.rep)) { stopScreen('full'); return; }
  best = { L, i: -1, back, ring: false }; now11 = M.all.map(m => m.info); tape.hold(M); star.root.visible = false; ref.root.visible = false; only(); paused = false; S.show = 'best'; $('hud').classList.remove('on'); $('skip').classList.add('on'); $('rep').textContent = 'أهداف المباراة'; $('rep').classList.add('on'); nextGoal();
}
function nextGoal() { const B = best, g = B.L[++B.i]; wear(g[4].who); tape.load(g[4], B.i); B.g = g[4].g; B.ring = false; snap = true; S.cap = `هدف ${li(g[0] ? G.op.name : G.me.name)}: ${g[1]}، الدقيقة ${g[2]}` + (g[3] ? ' (في مرماه)' : ''); $('gl').textContent = S.cap; if (!B.i) com.replay(0, M); }
function goalsStep(dt) {
  const B = best, i = tape.i, r = tape.play(dt, M, ball); if (tape.i !== i) B.ring = false; else if (!B.ring && tape.p >= B.g) { B.ring = true; const p = ball.p, s = p.x > 0 ? 1 : -1, mine = !B.L[B.i][0]; sfx.net(); sfx.crowd(mine ? .9 : .4, .08, 2.2); st.cheer(mine ? 1 : .2); ball.goals[s > 0 ? 0 : 1].hit(new V3(.3, p.y, p.z * s), new V3(9, 1, ball.v.z * s * .3)); }
  if (r) return; if (B.i + 1 >= B.L.length) return void skip(); S.ending = true; wipe(() => { S.ending = false; if (M && S.show === 'best') nextGoal(); });
}
function goalsEnd() { const B = best; best = null; wear(M.men.flat().map(m => m.info)); tape.done(M, ball); tape.clear(); ref.root.visible = true; S.show = ''; $('rep').classList.remove('on'); $('rep').textContent = 'إعادة'; $('skip').classList.remove('on'); $('gl').classList.remove('on'); snap = true; if (B.back) { paused = true; only('stop'); } else stopScreen('full'); }
$('goals').onclick = () => { if (M && !S.show && !S.ending) { S.ending = true; wipe(() => { S.ending = false; if (M) goals(S.stop); }); } };

$('start').onclick = begin;
const buzz = p => { if (SET.vib && mobile) try { navigator.vibrate?.(p); } catch { } };
const thrill = { shot: d => { S.punch = 1; S.shake = Math.max(S.shake || 0, .02 + .07 * (d.p || .5)); if (d.m?.t === 0) buzz(18); }, post: () => { S.shake = .2; buzz(60); }, save: d => { S.shake = .1; buzz(35); }, goal: d => { S.shake = .3; buzz(d.t === 0 ? [70, 40, 70, 40, 160] : 90); }, slide: () => { S.shake = Math.max(S.shake || 0, .035); }, foul: d => { S.shake = .08; if (d.o?.t === 0) buzz(50); }, block: () => { S.shake = Math.max(S.shake || 0, .06); buzz(20); } };
function event(k, d) {
  thrill[k]?.(d);
  com.ev(k, d, M);
  if (k === 'touch') sfx.touch(); else if (k === 'pass') sfx.kick(.15); else if (k === 'shot') { sfx.kick(d.p); sfx.crowd(.45, .1, 1.2); st.cheer(.45); }
  else if (k === 'goal') { hud(); const mine = d.t === 0; G.goals.push([d.t, d.m.info.name, d.min, d.own]); msg(mine ? 'جووول!' : 'جول ' + li(G.op.name), mine ? 'gold' : ''); sfx.crowd(mine ? 1 : .4, .1, mine ? 3.2 : 1.5); st.cheer(mine ? 1 : .08); S.dressed = null; $('gl').textContent = `${d.m.info.name}، الدقيقة ${d.min}` + (d.own ? ' (في مرماه)' : ''); S.replayed = false; }
  else if (k === 'save') { sfx.crowd(.8, .06, 1.6); st.cheer(.6); } else if (k === 'glove') sfx.glove(); else if (k === 'post') { sfx.post(); sfx.crowd(.9, .04, 1.9); st.cheer(.7); } else if (k === 'net') sfx.net(); else if (k === 'bounce') sfx.bounce(d);
  else if (k === 'over' || k === 'wide' || k === 'postout') { sfx.crowd(.78, .07, 1.7); st.cheer(.55); } else if (k === 'block') sfx.crowd(.4, .06, .9); else if (k === 'tackle') sfx.touch(); else if (k === 'skill') { sfx.touch(); if (d.beat) { sfx.crowd(.4, .06, 1.1); st.cheer(.35); if (d.m.t === 0) msg(TRICK[d.id].name + '!', 'mini'); } }
  else if (k === 'head') sfx.kick(.12); else if (k === 'corner') msg('ركنية'); else if (k === 'out') msg('رمية تماس'); else if (k === 'offside') { sfx.whistle(); msg('تسلل'); }
  else if (k === 'foul') { sfx.whistle(); ref.whistle(d.m, d.card); msg(d.pen ? 'ضربة جزاء!' : d.how === 'slide' || d.how === 'back' ? 'فاول من ورا!' : 'فاول!', d.pen ? 'gold' : ''); if (d.card) setTimeout(() => msg({ yellow: 'كارت أصفر', second: 'أصفر تاني: طرد!', red: 'كارت أحمر: طرد!' }[d.card], d.card === 'yellow' ? 'gold' : 'redc'), 1900); }
  else if (k === 'wipe') $('wipe').classList.toggle('on', d); else if (k === 'ready') { st.cheer(.12); snap = true; star.root.visible = false; if (G.train && M) M.men[1].forEach(m => { if (m.i) { m.x = m.hx ?? m.x; m.z = m.hz ?? m.z; } }); for (const m of M?.all || []) m.root.visible = !m.off; if (d.type === 'kick' || d.type === 'pen') sfx.whistle(); S.hint = d.t === 0 ? { corner: 'حرّك السهم ودوس تسديد. تمرير خفيف: قصيرة', free: d.ind ? 'ضربة غير مباشرة: مرّر لزميلك' : 'وجّه وسدد أو مرّر', goalkick: 'وجّه ودوس تمرير، أو تسديد لكورة طويلة', pen: 'وجّه لفوق أو تحت وسدد', throw: 'وجّه ومرّر', kick: 'ابدأ اللعب' }[d.type] : d.type === 'pen' ? 'حرّك العصاية فوق أو تحت، وحارسك هينط ناحيتها' : ''; }
  else if (k === 'half' || k === 'full') { sfx.whistle(); setTimeout(sfx.whistle, 420); if (k === 'full') setTimeout(sfx.whistle, 840); { const m = M; setTimeout(() => { if (M === m && M) k === 'full' ? fullTime() : stopScreen(k); }, 1500); } } else if (k === 'extra' || k === 'xhalf') { const m = M; sfx.whistle(); setTimeout(sfx.whistle, 420); msg(k === 'extra' ? 'وقت إضافي: شوطين!' : 'الشوط الإضافي التاني', 'gold'); setTimeout(() => { if (M === m) { m.second(); ends(); sfx.whistle(); } }, 2300); }
  else if (k === 'added') msg('وقت بدل ضايع: ' + d, 'mini'); else if (k === 'adv') msg('فاول، والحكم سايب الهجمة تكمّل!', 'mini'); else if (k === 'volley') { msg('مقصية!', 'mini'); sfx.crowd(.8, .1, 1.8); st.cheer(.7); } else if (k === 'nogoal') { sfx.whistle(); msg('مش محسوب: لازم حد تاني يلمسها'); }
  else if (k === 'shootout') { sfx.whistle(); msg('ضربات الترجيح!', 'gold'); soBoard([[], []]); setTimeout(() => { if (M && M.part === 5) { S.side = 1; snap = true; M.shootout(); } }, 2000); } else if (k === 'so') { soBoard(d.log); msg(d.ok ? 'جوّه!' : 'ضاعت!', (d.ok ? d.t === 0 : d.t === 1) ? 'gold' : 'redc'); sfx.crowd(d.ok === (d.t === 0) ? .9 : .4, .1, 1.6); if (d.ok === (d.t === 0)) st.cheer(.8); }
}
function stats() { const [a, b] = M.stats, p = a.poss + b.poss || 1, pc = s => s.pass ? Math.round(s.good / s.pass * 100) + '%' : '0%'; $('sts').replaceChildren(...[['الاستحواذ', Math.round(a.poss / p * 100) + '%', Math.round(b.poss / p * 100) + '%'], ['التسديد', a.shots, b.shots], ['على المرمى', a.on, b.on], ['دقة التمرير', pc(a), pc(b)], ['ركنيات', a.corners, b.corners], ['فاولات', a.fouls, b.fouls]].map(r => { const d = el('div'), u = el('u'), n = [parseFloat(r[1]) || 0, parseFloat(r[2]) || 0], q = String(r[1]).includes('%') ? 100 : Math.max(1, n[0] + n[1]); u.append(...n.map((v, i) => { const e = el('i'); e.style.setProperty('--v', v / q); e.style.setProperty('--c', G.rc[i]); return e; })); d.append(el('b', '', r[1]), el('span', '', r[0]), el('b', '', r[2]), u); return d; })); }
// المنافس بيبدّل المرهقين بين الشوطين
function rest() { const L = G.osq.slice(1, 11).map((m, i) => [m, i + 1]).filter(([m]) => !m.red).sort((a, b) => a[0].energy - b[0].energy).slice(0, 2); for (const [m, i] of L) { const j = G.osq.findIndex((q, k) => k > 11 && q.pos === m.pos && !q.out); if (m.energy > .55 || j < 0) continue; m.out = true; [G.osq[i], G.osq[j]] = [G.osq[j], G.osq[i]]; const q = M.swap(1, i, G.osq[i]); q.model.userData.dress(G.kit1, q.info.look, q.info.no, q.info.name); } }
function stopScreen(k) {
  const w = won(); $('so').classList.remove('on'); paused = !(S.nt && k === 'pause'); $('cont').disabled = false; $('hud').classList.remove('on'); stats(); $('sna').textContent = G.me.name; $('snb').textContent = G.op.name; $('stt').textContent = { pause: 'وقفة', half: 'بين الشوطين', full: w > 0 ? 'كسبت!' : w < 0 ? 'خسرت' : 'تعادل' }[k]; put('sba', G.me); put('sbb', G.op); $('ssc').replaceChildren(...[M.score[0], '-', M.score[1]].map(v => el('span', '', String(v)))); $('sgo').textContent = (M.winner !== undefined ? `الترجيح ${M.so.g[0]} مقابل ${M.so.g[1]}. ` : '') + G.goals.map(g => `${g[1]} ${g[2]}`).join('، ');
  const last = G.cup && G.cup.round === 3; if (k === 'half' && !S.nt) rest(); if (k === 'full') { keepRes(); if (G.cup && w > 0 && last) $('stt').textContent = 'بطل الكاس!'; endTalk(); S.champed = false; }
  $('cont').textContent = k === 'pause' ? 'كمّل' : S.nt ? (k === 'half' ? 'جاهز للشوط التاني' : 'ماتش تاني ضده') : k === 'half' ? 'الشوط التاني' : G.cup ? (w > 0 ? (last ? 'كاس جديد' : 'الدور اللي بعده') : 'العب الدور تاني') : 'ماتش تاني'; $('tact').hidden = k === 'full'; $('goals').hidden = !clips().length || k !== 'full' && (k !== 'half' || !!S.nt); S.stop = k; S.won = w > 0; $('stop').classList.toggle('cupbg', k === 'full' && !!G.cup && last && w > 0); only('stop');
}
// كل شوط الفريقين بيبدّلوا النص: الكاميرا بتتقلب، والتحكم معاها
const ends = () => { S.side = SET.ends && !S.nt && M.part % 2 === 0 && M.part < 5 ? -1 : 1; snap = true; if (S.side < 0) msg('هجومك دلوقتي شمال', 'mini'); };
const second = () => { only(); paused = false; $('hud').classList.add('on'); M.second(); ends(); sfx.whistle(); snap = true; com.ev('kick', null, M); };
$('cont').onclick = () => { const k = S.stop; if (S.nt && k === 'half') { $('cont').textContent = 'مستني صاحبك…'; $('cont').disabled = true; return net.half(); } if (S.nt && k === 'full') return net.again(); only(); paused = false; if (k === 'pause') return void $('hud').classList.add('on'); if (k === 'half') return second(); leave(); if (G.cup && S.won) { if (G.cup.round === 3) { G.cup = null; front.home(); return; } G.cup.round++; G.op = G.cup.opps[G.cup.round]; G.osq = squad(G.op); } pre(); };
$('quit').onclick = () => { net.leave(); leave(); G.train = false; G.cup = null; front.home(); }; $('pause').onclick = () => { if (M && !paused && !S.show && !S.hold && M.phase !== 'end') stopScreen('pause'); };
function leave() { $('stage').classList.remove('duo2'); com.stop(); snd.stadium(false); $('so').classList.remove('on'); if (champ) { champ.done(); champ = null; $('cht').textContent = ''; } fin = best = null; S.champed = false; ref.root.visible = true; $('rep').textContent = 'إعادة'; $('gl').classList.remove('on'); S.show = ''; S.hold = false; $('stage').classList.remove('guest'); if (G.op.net) G.op = S.op0 && S.op0 !== G.me ? S.op0 : NATIONS.find(t => t !== G.me); entry = null; $('skip').classList.remove('on'); $('rep').classList.remove('on'); M = null; window.M = null; paused = false; $('hud').classList.remove('on'); roots.forEach(r => r.removeFromParent()); roots = []; ball.held = null; ball.inNet = false; r1.visible = r2.visible = cone.visible = false; G.sq = squad(G.me); G.osq = squad(G.op); G.sel = 9; loadTac(G); stand(); }
const inHall = v => { if (v && !hall.ok) return; S.hall = v; (v ? hall.scene : scene).add(star.root, ball.mesh, ball.blob); };
function stand() { inHall(true); S.scene = 'menu'; S.slow = 1; snap = true; star.root.visible = true; Object.assign(star, { x: 36, z: 4, yaw: -.15, speed: 0, act: null, lean: 0, pitch: 0, rel: 0 }); dressStar(); ball.p.set(36.42, R, 4.5); ball.v.set(0, 0, 0); st.cheer(.12); }
let mt = false, zoom = 0; $('snd').onclick = () => { mt = !mt; snd.mute(mt); hush(mt); $('snd').classList.toggle('mut', mt); $('snd').setAttribute('aria-label', mt ? 'شغّل الصوت' : 'اقفل الصوت'); }; $('cam').onclick = () => { zoom = SET.cam = (zoom + 1) % 3; saveSet(); }; zoom = SET.cam;

/* ---------- الكاميرا والرادار ---------- */
const FILL = 1; let snap = true, fov = 28; const cp = new V3(), ct = new V3(), wp = new V3(), wt = new V3(), lead = new V3();
function camera(dt, t) {
  S.turn?.(dt); const FC = S.face && !S.body;
  let f = 28, k = 3.2; const b = ball.p; if (S.show === 'open' && opening) { f = opening.camera(wp, wt); k = 12; if (opening.snap) { opening.snap = false; snap = true; } if (opening.t > 6.6) $('ttl').classList.add('on'); } else if (S.show === 'entry' && entry) { f = entry.camera(wp, wt); k = 9; if (entry.snap) { entry.snap = false; snap = true; } } else if (S.show === 'champ' && champ) { f = champ.camera(wp, wt); k = 6; if (champ.snap) { champ.snap = false; snap = true; } } else if (S.show === 'fin' && fin) { f = fin.camera(wp, wt); k = 6; if (fin.snap) { fin.snap = false; snap = true; } } else if ((S.show === 'replay' || S.show === 'best') && tape.shots) { f = tape.camera(wp, wt, ball); k = 7; if (tape.snap) { tape.snap = false; snap = true; } } else
   if (S.hall) f = hall.camera(star, wp, wt, t, FC, S.face ? 2 : S.near); else if (S.scene === 'menu') { const a = Math.sin(t * .2) * .5 + .15, n = Math.cos(a), q = Math.sin(a), face = FC ? 1 : 0; if (face) { const h = star.root.scale.y; wp.set(star.x + .05, 1.70 * h, star.z + 1.75); wt.set(star.x + .30, 1.60 * h, star.z); f = 23; } else { wp.set(star.x - q * 7.2, 1.35, star.z + n * 7.2); wt.set(star.x + 1.95 * n, .42, star.z + 1.95 * q); f = 33; } }
  else if (M?.phase === 'dead' && ref.show?.card && ref.show.at !== undefined) { const o = ref.show.m, x = (ref.x + o.x) / 2, z = (ref.z + o.z) / 2; if (!S.cardCam) { S.cardCam = true; snap = true; } let dx = ref.x - o.x, dz = ref.z - o.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; let px = dz, pz = -dx; if (pz < 0) { px = -px; pz = -pz; } wp.set(x + px * 3.9 - dx * 2.3, 1.7, z + pz * 3.9 - dz * 2.3); wt.set(x + dx * .3, 1.45, z + dz * .3); f = 32; k = 4; }
  else if (M?.phase === 'goal' && M.scorer?.t === 0 && M.pt > 1.0) { const m = M.scorer, a = .45 + M.pt * .08; wp.set(m.x + Math.sin(a) * 5.4, 1.7, m.z + Math.cos(a) * 5.4); wt.set(m.x, 1.08, m.z); f = 32; k = 4; if (M.pt < 1.06) snap = true; }
  else { S.cardCam = false; const q = S.side || 1, bx = b.x * q, bz = b.z * q, hot = M?.phase === 'play' ? cl((Math.abs(b.x) - 26) / 16, 0, 1) * cl(1.5 - Math.abs(b.z) / 24, 0, 1) : 0; S.zm = (S.zm || 0) + (hot - (S.zm || 0)) * Math.min(1, 1.5 * dt); let z = [.92, .74, 1.14][zoom] * (1 - .15 * S.zm); lead.lerp(wp.set(cl(ball.v.x * q * .28, -6, 6), 0, cl(ball.v.z * q * .12, -2, 2)), Math.min(1, 2 * dt)); let fx = cl(bx + lead.x, -HL + 8 * z, HL - 8 * z), fz = cl(bz * (bz > 0 ? 1 : .80) + lead.z, -HW + 7, HW - 1.5);
wp.set(fx * q, 15.2 * z, (fz + 25.5 * z) * q); wt.set(fx * q, .4, (fz - 1.2 * z) * q); f = cl(28 * Math.sqrt(2.1 / cam.aspect), 24, 40) - (S.punch || 0) * 2.6; S.rot = 0;
    // الركنية: الكاميرا ورا اللاعب عند الراية، وشايفة المنطقة كلها. العصاية بتمشي مع الكاميرا
    if (M?.dead?.type === 'corner' && (M.phase === 'ready' || M.phase === 'play' && M.pt < .25)) { const D = M.dead, sx = Math.sign(D.x), sz = Math.sign(D.z), tx = sx * (HL - 9), tz = sz * 3, a = Math.atan2(tx - D.x, tz - D.z); const L = 12, o = sx * sz * 2.8; wp.set(D.x - Math.sin(a) * L + Math.cos(a) * o, 5.6, D.z - Math.cos(a) * L - Math.sin(a) * o); wt.set(D.x + (tx - D.x) * .30, .2, D.z + (tz - D.z) * .30); f = 33; k = 5; S.rot = a - Math.PI || .0001; } else if (M?.dead?.type === 'corner' && M.phase === 'play' && M.pt < 2) k = 2.4; }
  const near = S.scene === 'menu' || !!S.show && !(S.show === 'entry' && entry?.k === 0) || (M?.phase === 'goal' && M.scorer?.t === 0 && M.pt > 1) || S.cardCam; st.blades(near, wt.x, wt.z); { const L = []; if (M && st.lights.four) { for (const m of M.all) if (!m.off) L.push([m.wx, m.wz]); L.push([ref.x, ref.z]); } else if (st.lights.four) L.push([star.x, star.z]); st.four(!!st.lights.four, L); }
  const lit = S.scene === 'menu' || star.root.visible || S.show === 'entry' || S.show === 'fin' || S.cardCam; lamp.intensity = lit ? 1.5 : FILL; if (!lit) { lamp.position.set(cp.x, cp.y * .62, cp.z); lamp.target.position.set(ct.x, 1, ct.z); lamp.target.updateMatrixWorld(); } else { lamp.position.copy(cp).y += 1.2; S.show === 'entry' || S.show === 'fin' || S.cardCam ? lamp.target.position.copy(wt) : lamp.target.position.set(star.x, 1.4, star.z); lamp.target.updateMatrixWorld(); } star.idleClip = S.hall && !S.face && !S.vs && S.near ? lib.clips.hips : lib.clips.rest; if (S.face) star.yaw = (S.body ? .16 : -.02) + S.spin; else if (S.scene === 'menu') star.yaw = S.vs ? -.30 : S.hall ? .16 : -.15;
  const s = snap ? 1 : 1 - Math.exp(-k * dt); cp.lerp(wp, s); ct.lerp(wt, s); fov += (f - fov) * (snap ? 1 : Math.min(1, 3 * dt)); snap = false; cam.position.copy(cp); { S.punch = Math.max(0, (S.punch || 0) - dt * 2.2); S.shake = Math.max(0, (S.shake || 0) - dt * .42); const h = S.shake; if (h > 0) { cam.position.x += Math.sin(t * 61) * h; cam.position.y += Math.cos(t * 53) * h * .7; } } cam.lookAt(ct); if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); } S.scene === 'menu' ? st.lights.focus(star.x, star.z) : st.lights.focus(ct.x, ct.z);
}
const rg = $('radar').getContext('2d'); let rn = 0;
function radar() { if (!SET.map || rn++ % 4 || !M) return; const w = 236, h = 152, q = S.side || 1, X = x => (x * q / HL * .5 + .5) * (w - 12) + 6, Y = z => (z * q / HW * .5 + .5) * (h - 12) + 6; rg.clearRect(0, 0, w, h); rg.strokeStyle = 'rgba(255,255,255,.5)'; rg.lineWidth = 2; rg.strokeRect(6, 6, w - 12, h - 12); rg.beginPath(); rg.moveTo(w / 2, 6); rg.lineTo(w / 2, h - 6); rg.stroke(); for (const m of M.all) { if (m.off) continue; rg.fillStyle = m.t ? G.rc[1] : m === M.active ? '#ffc928' : G.rc[0]; rg.beginPath(); rg.arc(X(m.wx), Y(m.wz), m === M.active ? 7 : 5.5, 0, 7); rg.fill(); rg.lineWidth = 1.4; rg.strokeStyle = 'rgba(0,0,0,.6)'; rg.stroke(); } rg.fillStyle = '#fff'; rg.beginPath(); rg.arc(X(ball.p.x), Y(ball.p.z), 4, 0, 7); rg.fill(); }

/* ---------- الدورة ---------- */
let T = 0, last = 0, slowN = 0, frames = 0, hintO = '';
// وقفة كل لاعب حسب الموقف: مستعد والكورة قريبة، وسايب جسمه أو إيديه على وسطه واللعب واقف
function stances(dt) { const C = lib.clips, p = ball.p, ph = M.phase; for (const m of M.all) { if (!m.i || m.off) continue; m.stT = (m.stT || 0) - dt; const d = Math.hypot(p.x - m.wx, p.z - m.wz), k = (m.info.id ?? m.i) % 4, w = ph === 'play' ? d < 38 ? C.alert : C.rest : ph === 'ready' ? d < 15 || m === M.taker ? C.alert : k === 1 ? C.hips : C.rest : k === 1 || m.info.energy < .34 ? C.hips : C.rest; if (w !== m.idleClip && (m.stT <= 0 || w === C.alert && ph === 'play')) { m.idleClip = w; m.stT = 1.2 + Math.random() * 1.6; } } }
function step(dt) {
  T += dt; if (S.show === 'film') return; if (S.show === 'open') { if (opening && !opening.step(dt)) openEnd(); return; } if (S.scene === 'menu') { star.update(dt); if (S.vs && rival) { rival.x = star.x - hall.vsX(); rival.z = star.z; rival.update(dt); } ball.v.set(0, 0, 0); return; } if (!M || paused || S.hold) return;
  if (S.show === 'entry') { const t = entry.t; if (!S.ending && !entry.step(dt)) skip(); else for (const [i, at] of [[1, 2.3]]) if (t < at && entry.t >= at) com.intro(M, i); return; }
  if (S.show === 'champ') { if (!S.ending && !champ.step(dt)) skip(); return; }
  if (S.show === 'fin') { if (!S.ending && !fin.step(dt)) skip(); return; }
  if (S.show === 'best') { if (!S.ending) goalsStep(dt); return; }
  if (S.show === 'replay') { if (S.ending) return; const r = tape.play(dt, M, ball); if (r === 'cut') com.replay(tape.i, M); if (!r) skip(); return; }
  stances(dt); M.update(dt); if (!M) return; M.limbs(); ref.step(dt, M); com.tick(dt, M); { const O = M.owner, X = Math.abs(ball.p.x), up = O ? ball.p.x * O.d > 0 : ball.v.x * ball.p.x > 0, h = M.phase === 'play' ? up ? cl((X - 12) / 26, 0, 1) : .1 : .2; S.heat += (h - S.heat) * Math.min(1, (h > S.heat ? 2.4 : .8) * dt); snd.swell(S.heat); if (S.heat > .8 && !S.buzzed) { S.buzzed = true; sfx.crowd(.42, .5, 1.6); st.cheer(.4); } else if (S.heat < .35) S.buzzed = false; } if (M.phase !== 'dead' && (M.phase !== 'goal' || M.pt < 1.1)) tape.rec(dt, M, ball); if (M.phase === 'goal' && M.pt > 1.12) { const g = G.goals[G.goals.length - 1]; if (g && g[4] === undefined) g[4] = clips().length < 12 ? tape.save(M) : null; } if (M.phase === 'ready' && M.pt < .05) tape.clear();
  for (const k of ['pass', 'shoot', 'thru']) if (hold[k] >= 0) hold[k] = Math.min(k === 'shoot' ? .8 : 2, hold[k] + dt);
  if (M.phase === 'goal') {
    const s = M.scorer, late = s?.info.cel === 'sajda' ? 1.7 : 0; if (s?.t === 0 && M.pt > .94) { if (S.dressed !== s) { S.dressed = s; star.model.userData.dress(s.i ? G.me : { ...G.k0, of: G.me }, s.info.look, s.info.no, s.info.name); build(star, s.info); } s.root.visible = false; star.root.visible = true; star.x = s.wx; star.z = s.wz; star.yaw = s.yaw + (s.flip ? Math.PI : 0); star.pose.copy(s.pose); star.lean = s.lean; star.pitch = s.pitch; star.apply(); star.act = null; if (!(s.act && /sajda|slide/.test(s.act.key))) cheer(star, s.info.cel, M.pt); } else if (s) cheer(s, s.info.cel, M.pt); if (s?.info.cel !== 'sajda') for (const m of M.men[s?.t ?? 0]) if (m !== s && m.i && !m.off && Math.hypot(m.x - s.x, m.z - s.z) < 4) cheer(m, '', M.pt, true);
    if (M.pt > 4.3 + late && !S.replayed && !S.noShow && (S.nt ? S.nt.cfg.rep : SET.rep) && !G.train) { S.replayed = true; if (tape.f.length > 40) wipe(() => { if (!M || M.phase !== 'goal') return; if (!tape.cut(M)) return; star.root.visible = false; S.show = 'replay'; $('hud').classList.remove('on'); $('skip').classList.add('on'); $('rep').classList.add('on'); com.replay(0, M); }); }
  }
}
function ui() {
  { const c = !!S.show || !!M && (M.phase === 'goal' || M.phase === 'end' || M.phase === 'dead' && !!ref.show?.card); if (c !== S.cine) { S.cine = c; $('stage').classList.toggle('cine', c); } }
  if (!M) return; const own = M.owner?.t === 0, A = M.active, mine = own && M.owner === A; $('pow').style.transform = `scaleX(${hold.pass > .2 ? Math.min(1, (hold.pass - .2) / .75) : Math.max(0, hold.shoot) / .8})`; $('powb').classList.toggle('on', hold.shoot > .02 || mine && hold.pass > .2); $('hud').classList.toggle('rest', M.phase === 'goal' || M.phase === 'end' || (M.phase === 'dead' && !!ref.show?.card)); $('gl').classList.toggle('on', M.phase === 'goal' && M.pt > 1 || S.show === 'best');
  const own2 = own || M.phase === 'play' && !M.owner && !!M.H[0]?.recv; const a = own2 ? 'تسديد' : 'قطع', b = own2 ? hold.pass > .2 ? 'رفعية' : 'تمرير' : 'تبديل', c = own2 ? 'بينية' : 'اضغط'; if ($('thru').textContent !== c) $('thru').textContent = c; if ($('shoot').textContent !== a) $('shoot').textContent = a; if ($('pass').textContent !== b) $('pass').textContent = b; { const own3 = M.owner?.t === 1 || M.phase === 'play' && !M.owner && !!M.H[1]?.recv, a2 = own3 ? 'تسديد' : 'قطع', b2 = own3 ? hold2.pass > .2 ? 'رفعية' : 'تمرير' : 'تبديل', c2 = own3 ? 'بينية' : 'اضغط'; if ($('thru2').textContent !== c2) $('thru2').textContent = c2; if ($('shoot2').textContent !== a2) $('shoot2').textContent = a2; if ($('pass2').textContent !== b2) $('pass2').textContent = b2; } $('skill').classList.toggle('no', !(mine && M.phase === 'play')); { const n = A ? TRICK[A.info.move]?.name || '' : ''; if ($('skn').textContent !== n) $('skn').textContent = n; } const mm = M.stamp(); if ($('clk').textContent !== mm) $('clk').textContent = mm;
  if (A && M.phase !== 'goal' && !S.show && !(M.phase === 'dead' && ref.show?.card)) { r1.visible = cone.visible = true; r1.position.set(A.wx, .02, A.wz); cone.position.set(A.wx, 2.22 + Math.sin(T * 5) * .05, A.wz); cone.rotation.y = T * 2; const e = A.info.energy; if ($('an').textContent !== A.info.name) { $('an').textContent = A.info.name; $('ano').textContent = A.info.no; } $('en').style.transform = `scaleX(${e})`; $('en').classList.toggle('low', e < .32); } else r1.visible = cone.visible = false;
  const rv = M.H[0]?.recv, R2 = rv && rv !== A ? rv : null, CA = M.phase === 'ready' && M.dead?.type === 'corner' && M.dead.t === 0 && !S.nt ? M.dead.aim : null; r2.visible = !!R2 || !!CA; if (!CA) cone.scale.setScalar(1); r2.scale.setScalar(CA ? 2 + Math.sin(T * 6) * .15 : 1); if (CA) { r2.position.set(CA.x, .03, CA.z); cone.visible = true; cone.position.set(CA.x, 2.9 + Math.sin(T * 5) * .12, CA.z); cone.scale.setScalar(2.6); r1.visible = false; } else if (R2) r2.position.set(R2.x, .02, R2.z); const mg = M.men[0][0], h = S.hold ? 'مستني صاحبك يحمّل الماتش…' : M.owner === mg && M.phase === 'play' && !mg.kick && !mg.act && !mg.order ? 'وجّه ودوس تمرير، أو تسديد لكورة طويلة' : G.train ? S.hint2 : M.phase === 'ready' && (M.taker?.t === 0 || M.dead?.type === 'pen') ? S.hint : ''; if (h !== hintO) { hintO = h; $('hint').textContent = h; $('hint').classList.toggle('on', !!h); } $('hint').classList.toggle('low', !!CA); radar();
}
const pad = setupPad({ S, inp, press, lift, live: () => !!M && !paused && !S.show, on: v => { S.pad = v; $('stage').classList.toggle('gpad', v); }, swap: () => { if (M && M.owner?.t !== 0) M.pass(0); }, skill: k => M?.skill(k), pause: () => $('pause').click(), skip: () => S.show ? userSkip() || true : false, inp2, press2, lift2, skill2: k => M?.skill(k, 1), duo: () => !!(M && M.H && M.H[1]), pick2: () => G.mode === 'local2' && !!G.pickOp, dev: () => G.mode === 'local2' ? G.dev || null : null, ass: () => !$('ass').classList.contains('off') });

// شاشة تشخيص للدراعات: تظهر بس لما العنوان يكون فيه ?diag=1
if (/[?&]diag=1/.test(location.search)) {
  const d = document.createElement('div');
  d.style.cssText = 'position:fixed;left:6px;top:6px;z-index:99;background:rgba(0,0,0,.75);color:#8ef;font:12px/1.5 monospace;padding:6px 8px;border-radius:6px;white-space:pre;direction:ltr;pointer-events:none';
  document.body.append(d);
  const gp = () => { try { return [...(navigator.getGamepads?.() || [])].filter(q => q && q.connected); } catch { return []; } };
  setInterval(() => {
    const g = gp(), D = G.dev || {}, nm = x => x && x.t === 'pad' ? 'pad' + x.i : x ? x.t : '-';
    const line = q => q ? 'pad' + q.index + ' ' + (q.mapping === 'standard' ? 'std' : 'RAW') + ' ax[' + [0, 1, 2, 3].map(k => (q.axes[k] || 0).toFixed(2)).join(',') + '] btn' + Array.from(q.buttons).filter(b => b.pressed).length : 'none';
    const rows = ['pads ' + g.length + '  dev ' + nm(D.p1) + ' / ' + nm(D.p2)];
    for (let k = 0; k < 4; k++) rows.push('p' + k + ' ' + line(g[k]));
    rows.push('H1 ' + (M && M.H[1] ? 1 : 0) + '  act ' + (M?.H[0]?.active?.i ?? '-') + '/' + (M?.H[1]?.active?.i ?? '-'));
    rows.push('inp1 ' + inp.x.toFixed(2) + ',' + inp.z.toFixed(2) + '  inp2 ' + inp2.x.toFixed(2) + ',' + inp2.z.toFixed(2));
    d.textContent = rows.join('\n');
  }, 250);
}
function render(raw, draw = true) { pad(raw); net.tick(); com.pump(paused || S.show ? null : M); const d = paused ? 0 : raw * S.slow, n = Math.ceil(d / .0175); for (let i = 0; i < n; i++) step(d / n); if (S.hall) hall.step(raw, T, star, cam.aspect, S.face && !S.body); else st.step(raw, T, cam.position); ren.toneMappingExposure = S.hall ? 1.3 : st.lights.exp * 1.32; ball.draw(d); camera(raw, T); ui(); if (!draw || film.on || lost) return; if (S.hall) hall.draw(star, cam, S.face && !S.body); else ren.render(scene, cam); }
// لو الموبايل بيتقل: ننزّل الدقة الأول، وبعدها الظل. ولو مرتاح بنعلّي الدقة واحدة واحدة
let deg = 0, top = 2.3, fast = 0, upAt = 0; function ease() { slowN = fast = 0; top = Math.min(top, ratio * .95); const k = st.lights.key; if (ratio > 1.15 || deg > 1 && ratio > .85) { ratio = Math.max(.8, ratio * .84); resize(); } else if (!deg && k.castShadow) { deg = 1; k.shadow.mapSize.set(1024, 1024); k.shadow.map?.dispose(); k.shadow.map = null; } else if (deg < 2) { deg = 2; k.castShadow = false; } }
let fpN = 0, fpT = 0, back = false;
// الأونلاين محتاج كلود: في أي نسخة تانية الكارت بيستخبى
const solo = () => $('stage').classList.toggle('solo', !window.claude?.use && !window.__kooraOnline); solo(); setTimeout(solo, 2500);
function loop(now) { requestAnimationFrame(loop); const raw = Math.min(.1, (now - last) / 1000); last = now; if (document.hidden) { back = true; return; } if (back) { back = false; slowN = fast = 0; frames = 0; } snd.beat(); if (SET.fps) { fpN++; fpT += raw; if (fpT > .5) { $('fps').textContent = `${Math.round(fpN / fpT)} fps  ${Math.round(ren.info.render.triangles / 1000)}k  x${ratio.toFixed(1)}`; fpN = fpT = 0; } } if (++frames > 90) { slowN = slowN * .97 + (raw > .026 ? .03 : 0); if (slowN > .55) ease(); else if (M && !paused && mobile && SET.q === 'auto' && !deg) { fast = fast * .985 + (raw < .0205 ? .015 : 0); if (fast > .94 && frames - upAt > 300 && (M.phase === 'ready' || M.phase === 'dead') && ratio < Math.min(top, devicePixelRatio || 1) - .05) { ratio = Math.min(top, devicePixelRatio || 1, ratio * 1.16); upAt = frames; fast = 0; resize(); } } } render(raw); }
addEventListener('gamesleep', () => { hush(true); hush(mt); }); document.addEventListener('visibilitychange', () => { if (!document.hidden || S.nt) return; if (S.show === 'film' || S.load) S.left = true; if (!M || paused || M.phase !== 'play' && M.phase !== 'ready') return; if (S.show === 'entry' && entry) { entry.done(); entry = null; ref.reset(); play(); } stopScreen('pause'); });

setupEditor({ $, el, G, star, S, squad, dressStar, dressCrowd, card, drawGrid, only, scroller, drag, local, dist, choose, hi: kit.hi, tab: t => { tab = t; } });
/* ---------- الجودة ---------- */
const quality = () => { const q = SET.q, sh = Math.min(LITE + falls > 1 ? 0 : LITE + falls ? 1024 : 2048, { high: 2048, mid: 1536, low: 0 }[q] ?? (mobile ? 1024 : 2048)), k = st.lights.key; deg = 0; ratio = Math.min(devicePixelRatio || 1, [9, 1.3, 1.1, .9][Math.min(3, LITE + falls)], { high: 2, mid: 1.35, low: 1 }[q] ?? (mobile ? LITE ? 1.3 : 1.6 : 2)); k.castShadow = sh > 0; if (sh && k.shadow.mapSize.x !== sh) { k.shadow.mapSize.set(sh, sh); k.shadow.map?.dispose(); k.shadow.map = null; } resize(); };
let helpFrom = 'home'; const help = f => { helpFrom = f; only('help'); }; $('helpx').onclick = () => helpFrom === 'home' ? front.home() : only(helpFrom);
const front = setupFront({ $, el, G, S, only, scroller, drag, local, badge, rate, shirt, kitOf: i => i ? G.me : keeperKit(G.me, G.op), tap, help, M: () => M, starName: () => { const m = G.sq[G.sel]; return `${m.no} ${m.name}، ${m.pos}`; }, teams, mine: () => { G.pickOp = false; only('menu'); tab = MINE; drawGrid(); card(); }, train: () => { G.train = true; begin(); }, cupInfo, cupGo, quality, cam: v => { zoom = v; }, names: setNames, lang: setLang, vol: v => snd.volume(v) });
const net = setupNet({ $, el, G, S, only, badge, inp, begin: nt => { S.nt = nt; begin(); }, go, M: () => M, ask: (...a) => S.ask(...a), msg, skip, second, foeSwap, back: () => teams(), tactics: () => openTac('net'), frozen: () => paused || !!S.show || S.hold, paused: () => paused, quiet: () => !$('stop').classList.contains('off') || !$('tac').classList.contains('off'), venue: () => SET.ven === 'any' ? VENUES[Math.random() * VENUES.length | 0].id : SET.ven, rep: () => !!SET.rep && !S.noShow, entry: () => !!SET.entry && !S.noShow, quit: leave, solo: () => { if (S.stop === 'half' && paused) { $('cont').disabled = false; $('cont').textContent = 'الشوط التاني'; } } }); S.net = net.open;
// الرئيسية: أونلاين على طول، واتنين على نفس الجهاز
$('ho').onclick = () => { G.mode = 'net'; G.cup = null; S.net(); };
$('h2').onclick = () => { G.mode = 'local2'; G.cup = null; teams(); };
// لينك الدعوة: اللعبة تفتح على غرفة صاحبك على طول بعد ما يدوس ابدأ
{ const rm = (location.search.match(/[?&]room=(\d{4})/) || [])[1];
  if (rm) { let n = 0; const t = setInterval(() => { n++; if (!$('home').classList.contains('off')) { clearInterval(t); try { G.mode = 'net'; S.net(); } catch { } setTimeout(() => { try { history.replaceState(null, '', location.pathname); } catch { } }, 15000); } else if (n > 300) clearInterval(t); }, 400); } }
$('setp').onclick = () => S.settings('stop'); { let id = null; try { id = localStorage.getItem('koora-team'); } catch { } const t = [...NATIONS, ...CLUBS, ...LEGENDS, ...MINE].find(t => t.id === id); if (t) { G.me = t; if (G.op === t) G.op = NATIONS[0]; G.sq = squad(t); G.osq = squad(G.op); } loadTac(G); }
// نرفع الخامات واحدة واحدة ونجهّز الألوان قبل أول صورة، بدل ما كله ينزل على كارت الشاشة في لحظة. لو الرسوم وقفت بنستنى الفتح من جديد
const rest1 = () => new Promise(r => setTimeout(() => { if (!lost) r(); }, 0)), feed = async (sc, c) => { const T = new Set(); sc.traverse(o => { for (const m of [o.material].flat()) if (m) for (const k in m) if (m[k]?.isTexture && !m[k].isRenderTargetTexture && m[k].image) T.add(m[k]); }); for (const t of T) { try { ren.initTexture(t); } catch { } await rest1(); } await Promise.race([ren.compileAsync(sc, c).catch(() => { }), new Promise(r => setTimeout(r, 6000))]); await rest1(); };
dressStar(); dressCrowd(); quality(); { const c = cam.clone(); c.position.set(20, 9, 34); c.lookAt(36, 1, 0); star.root.visible = true; star.x = 36; star.z = 4; star.apply(); st.step(.016, 0, c.position); await feed(scene, c); ren.render(scene, c); await rest1(); } stand(); drawGrid(); card(); snd.volume(SET.vol / 100);
if (filmed) { await Promise.race([filmed, new Promise(r => setTimeout(r, 400))]); film.warm('open'); } setTimeout(() => film.load('walk', 'art/walk.mp4'), 1500);
$('go').textContent = $('stage').classList.contains('nosnd') && getLang() ? 'ابدأ من غير صوت المعلّق' : 'ابدأ'; vReady = booted = true; mem.set('koora-boot', 0); try { sessionStorage.removeItem('koora-try'); } catch { } window.gameUp?.(); window.bxEnd?.(); { const b = $('go'); b.disabled = false; $('load').classList.add('off'); b.onclick = () => { try { snd.start(); } catch { } let first = false; try { first = !localStorage.getItem('koora-help'); localStorage.setItem('koora-help', '1'); } catch { } if (SET.open && !S.noShow) { S.show = 'open'; $('skip').classList.add('on'); const own = () => { only(); inHall(false); opening = new Opening(star, ball, st, sfx); snap = true; }; if (film.ready('open')) { film.play('open', { show: () => { only(); sfx.crowd(.5, 4.2, 4); }, tick: t => { if (t > 5.9) $('ttl').classList.add('on'); } }).then(ok => { if (S.show !== 'open' || S.ending) return; if (!ok) { film.hide(); return own(); } setTimeout(() => S.show === 'open' && openEnd(), 1100); }); } else own(); } else front.home(); if (first) S.first = true; }; }
// زرار الرجوع بتاع الأندرويد: يقفل اللي مفتوح، وفي الماتش يعمل وقفة. false معناها إحنا في الرئيسية
window.gameBack = () => { if (window.kbCancel?.()) return true; const v = b => b && !b.hidden && b.offsetParent !== null; const s = [...document.querySelectorAll('.scr:not(.off)')].pop(); const b = s && [...s.querySelectorAll('[data-back],#pkx,#nbk,#pno2,#edx,#cont')].find(v); if (b) { b.click(); return true; } if (M && v($('pause'))) { $('pause').click(); return true; } return !!M; };
window.K = { film, hall, ease, net, front, SET, kit, st, VENUES, G, S, star, ball, inp, step, render, cam, ren, scene, begin, only, get M() { return M; }, get paused() { return paused; }, press, lift, NATIONS, CLUBS, choose, pre };
if (!/manual/.test(location.hash)) requestAnimationFrame(t => { last = t; loop(t); });
