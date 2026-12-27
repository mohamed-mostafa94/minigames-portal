import { styleOf } from './hair.js';
// الأعلام من flag-icons 7.9.0 (Copyright (c) 2013 Panayiotis Lipiridis, MIT License)
// المنتخبات: ألوان تقليدية من غير شعارات اتحادات. الأندية: من تأليفنا.
// [كود العلم، الاسم، لون التيشيرت، اللون التاني، النقشة، الشورت، الشراب، المنطقة]
const N = `eg|مصر|c8102e|ffffff|plain|ffffff|111111|ar
ma|المغرب|c1272d|006233|plain|006233|c1272d|ar
dz|الجزائر|ffffff|0a7a3f|plain|ffffff|ffffff|ar
tn|تونس|ffffff|e70013|band|ffffff|ffffff|ar
sa|السعودية|006c35|ffffff|plain|006c35|006c35|ar
qa|قطر|8a1538|ffffff|plain|8a1538|8a1538|ar
iq|العراق|007a3d|ffffff|plain|ffffff|007a3d|ar
jo|الأردن|ffffff|c8102e|plain|ffffff|ffffff|ar
ps|فلسطين|ffffff|111111|half|ffffff|111111|ar
ae|الإمارات|ffffff|c8102e|plain|ffffff|ffffff|ar
kw|الكويت|0b5cad|ffffff|plain|0b5cad|0b5cad|ar
bh|البحرين|ce1126|ffffff|plain|ffffff|ce1126|ar
om|عُمان|d0142c|ffffff|plain|d0142c|d0142c|ar
ye|اليمن|ce1126|ffffff|plain|ffffff|111111|ar
sy|سوريا|0b6b3a|ffffff|plain|ffffff|0b6b3a|ar
lb|لبنان|d8232a|ffffff|plain|ffffff|d8232a|ar
ly|ليبيا|c8102e|111111|plain|111111|c8102e|ar
sd|السودان|d21034|ffffff|plain|ffffff|111111|ar
mr|موريتانيا|0a8f4e|ffd700|plain|0a8f4e|0a8f4e|ar
so|الصومال|4189dd|ffffff|plain|4189dd|ffffff|af
dj|جيبوتي|5aa9e6|0a8f4e|plain|ffffff|5aa9e6|af
km|جزر القمر|0a7f45|ffffff|plain|0a7f45|0a7f45|af
br|البرازيل|f7d417|0a8f3c|plain|1f4aa8|ffffff|la
ar|الأرجنتين|ffffff|74acdf|stripes|1a1a1f|ffffff|la
uy|أوروغواي|7db8e8|111111|plain|111118|111118|la
co|كولومبيا|fcd116|12307e|plain|12307e|c8102e|la
ec|الإكوادور|ffd100|12307e|plain|12307e|c8102e|la
py|باراغواي|ffffff|d52b1e|stripes|1b3f94|1b3f94|la
mx|المكسيك|0a6b43|ffffff|plain|ffffff|c8102e|la
us|أمريكا|ffffff|1c2b5e|plain|1c2b5e|ffffff|eu
ca|كندا|d2122e|ffffff|plain|d2122e|d2122e|eu
pa|بنما|d2122e|ffffff|plain|d2122e|d2122e|la
ht|هايتي|1a3f9c|d21034|plain|d21034|1a3f9c|af
cw|كوراساو|12358f|f9d616|plain|12358f|12358f|af
fr|فرنسا|1d2f63|ffffff|plain|ffffff|c8102e|eu
es|إسبانيا|c60b1e|ffc400|plain|1b2a57|c60b1e|eu
de|ألمانيا|ffffff|111111|plain|111118|ffffff|eu
gb-eng|إنجلترا|ffffff|1b2a57|plain|1b2a57|ffffff|eu
gb-sct|اسكتلندا|14264f|ffffff|plain|ffffff|14264f|eu
pt|البرتغال|c4122f|0a6b43|plain|0a6b43|c4122f|eu
nl|هولندا|f36c21|ffffff|plain|ffffff|f36c21|eu
be|بلجيكا|c8102e|111111|plain|c8102e|c8102e|eu
hr|كرواتيا|ffffff|d5202c|checks|ffffff|1b3f94|eu
ch|سويسرا|d8232a|ffffff|plain|ffffff|d8232a|eu
at|النمسا|d8232a|ffffff|plain|ffffff|d8232a|eu
no|النرويج|c8202f|14264f|plain|ffffff|14264f|eu
se|السويد|fecc02|0a5aa0|plain|0a5aa0|fecc02|eu
tr|تركيا|ffffff|e30a17|band|ffffff|ffffff|eu
cz|التشيك|d7141a|ffffff|plain|ffffff|11457e|eu
ba|البوسنة|13388f|f6d32d|plain|13388f|13388f|eu
it|إيطاليا|0c5cb3|ffffff|plain|ffffff|0c5cb3|eu
jp|اليابان|12257f|ffffff|plain|ffffff|12257f|ea
kr|كوريا الجنوبية|d7263d|111111|plain|111118|d7263d|ea
au|أستراليا|ffcd00|00553d|plain|00553d|ffffff|eu
ir|إيران|ffffff|d21034|plain|ffffff|ffffff|wa
uz|أوزبكستان|ffffff|0a7ec2|plain|0a7ec2|ffffff|wa
nz|نيوزيلندا|ffffff|111111|plain|ffffff|ffffff|eu
sn|السنغال|ffffff|0a853f|plain|ffffff|ffffff|af
ci|ساحل العاج|f77f00|ffffff|plain|ffffff|0a9a5b|af
gh|غانا|ffffff|111111|plain|ffffff|ffffff|af
ng|نيجيريا|0a8751|ffffff|plain|ffffff|0a8751|af
za|جنوب أفريقيا|ffb81c|0a7749|plain|0a7749|ffffff|af
cv|الرأس الأخضر|14358f|ffffff|plain|14358f|14358f|af
cd|الكونغو الديمقراطية|2f8fdc|d8232a|plain|2f8fdc|2f8fdc|af`;
const C = `نجوم النيل|1650b8|ffc928|plain|ffffff|1650b8|ar|star
تماسيح أسوان|0c6b3a|f2f2f2|hoops|111118|0c6b3a|ar|bolt
فرسان الدلتا|7b1e3a|f3e3c0|half|f3e3c0|7b1e3a|ar|tower
صقور سينا|d9a860|14264f|sash|14264f|d9a860|ar|sun
موج إسكندرية|0e8f97|ffffff|hoops|ffffff|0e8f97|ar|wave
برق الدار|ffd21f|1a1a1f|sash|1a1a1f|ffd21f|ar|bolt
نخيل نجد|5b2a86|ffffff|band|ffffff|5b2a86|ar|tree
لؤلؤ الخليج|f7f7f7|0fa3a3|band|0fa3a3|f7f7f7|ar|moon
ياسمين الشام|f4f7ee|4f9d46|stripes|4f9d46|f4f7ee|ar|tree
قمر بغداد|1c1f2b|c9ccd6|plain|1c1f2b|c9ccd6|ar|moon
ضباب التايمز|5b6b86|ff7a1a|plain|1b2333|ff7a1a|eu|wave
مبارزين إشبيلية|e8641b|1a1a1f|half|1a1a1f|e8641b|la|sun
أقنعة البندقية|3b1f5c|e2b94a|checks|3b1f5c|e2b94a|eu|moon
غابات بافاريا|1f5a34|d8c79a|stripes|d8c79a|1f5a34|eu|tree
فجر ليون|f08aa5|1b2a57|plain|1b2a57|f08aa5|eu|sun
رياح بيونس|1a1a1f|66c5e8|sash|1a1a1f|66c5e8|la|wave`;
const h = s => '#' + s;
export const NATIONS = N.split('\n').map((l, i) => { const [code, name, a, b, pat, sh, so, reg] = l.split('|'); return { id: code, name, a: h(a), b: h(b), pat, sh: h(sh), so: h(so), reg, flag: i }; });
export const CLUBS = C.split('\n').map((l, i) => { const [name, a, b, pat, sh, so, reg, icon] = l.split('|'); return { id: 'c' + i, club: true, name, a: h(a), b: h(b), pat, sh: h(sh), so: h(so), reg, icon }; });
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); export const lum = c => { const [r, g, b] = rgb(c); return (.299 * r + .587 * g + .114 * b) / 255; };
export const dist = (a, b) => { const A = rgb(a), B = rgb(b); return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]); };
export const shadeOf = (c, k) => '#' + rgb(c).map(v => Math.round(Math.min(255, v * k)).toString(16).padStart(2, '0')).join('');
// طقم الحارس بيختلف عن الفريقين
export function keeperKit(t, vs) { const o = ['#f5cf1e', '#17a85a', '#e8641b', '#23b5d3', '#b9bec9', '#7a3fb0'].map(c => [c, Math.min(dist(c, t.a), dist(c, vs.a), dist(c, vs.b) + 60)]).sort((a, b) => b[1] - a[1]); return { a: o[0][0], b: '#16181f', pat: 'plain', sh: '#181a21', so: '#181a21', gk: true }; }

/* لاعيبة من تأليفنا: مفيش لاعب حقيقي */
const FIRST = {
  ar: 'ياسر طارق هشام سامي وائل زياد مازن فارس بلال أنس رامي نادر حازم شادي عادل ماهر كريم باسم جمال رائد سيف ثامر غسان لؤي نبيل وليد', eu: 'توم يوناس فيكتور نيلز أوسكار بيتر ستيفان ماركو إيفان أليكس هوغو فيليب سيمون ماكس يان إيريك دانييل كارل أنتون لارس بول ميلان روبن جوناس',
  la: 'برونو ماتياس سانتي رافا إيميليو فاكوندو غونزالو إستيبان رامون خواكين بينيتو أوتافيو ليساندرو كايو ريناتو أندريس فابيو هيكتور ماورو تونيو سيرجيو إدواردو', af: 'كوفي موسى أداما عيسى كوامي سيكو جوزيف بابا تشيدي أومار دانسو كيتا يايا سوري كاليفا بوبكر إيمانويل دجيبي لامين مودو تييرنو كوبينا',
  ea: 'كينجي هيرو تاكيشي أكيرا دايسكي مين جون سوهو ريو كازو يوكي هارو كينتا تارو شين جي دونغ سونغ كيوشي نوبو رين ماساو', wa: 'رضا بهرام فرهاد تيمور رستم جمشيد سهراب كامران آرش بابك داريوش إلياس شهاب نويد أمير بهزاد عظيم فرخ جاويد كيوان سامان أومِد'
};
export const SKINS = ['#ffe9dc', '#f4d3bd', '#e8c3a6', '#cf9f7e', '#a57656', '#77513b'], HAIRS = ['#15110f', '#2c1d14', '#5a3a22', '#a8763e', '#d9b56e', '#8d8f94'];
const HS = { ar: [1, 1, 0, 0, 1, 0, 0, 1, 2, 1], eu: [0, 0, 1, 0, 0, 1, 9, 0, 2, 0], la: [0, 1, 9, 0, 1, 0, 1, 0, 9, 2], af: [1, 1, 1, 1, 0, 1, 1, 1, 2, 1], ea: [0, 0, 0, 1, 0, 0, 9, 1, 0, 0], wa: [0, 1, 0, 0, 1, 0, 9, 0, 2, 1] };
const SKW = { ar: [1, 2, 2, 3, 1, 2], eu: [0, 1, 0, 1, 4, 2], la: [1, 2, 3, 1, 4, 2], af: [4, 5, 4, 5, 3, 5], ea: [0, 1, 1, 0, 1, 1], wa: [1, 2, 1, 2, 1, 1] }, HRW = { ar: [0, 0, 1, 1, 0], eu: [1, 2, 3, 4, 2], la: [0, 1, 1, 2, 0], af: [0, 0, 0, 0, 1], ea: [0, 0, 0, 1, 0], wa: [0, 0, 1, 1, 0] };
// 18 لاعب: 11 أساسي و7 بدلاء. pos: الترتيب من الدفاع للهجوم
const NUMS = [1, 2, 5, 4, 3, 6, 8, 10, 7, 9, 11, 12, 13, 14, 16, 17, 18, 19], POS = 'حارس دفاع دفاع دفاع دفاع وسط وسط وسط هجوم هجوم هجوم حارس دفاع دفاع وسط وسط هجوم هجوم'.split(' ');
const KEY = 'koora-edit', load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };
export function saveEdit(id, d) { try { const e = load(); if (d) e[id] = { team: { ...e[id]?.team, ...d.team }, men: { ...e[id]?.men, ...d.men } }; else delete e[id]; localStorage.setItem(KEY, JSON.stringify(e)); return true; } catch { return false; } }
export const allFaces = () => Object.values(load()).flatMap(t => Object.values(t.men || {}).flatMap(m => m.look?.fv >= 2 ? [m.look.face, m.look.hd?.t] : []).filter(Boolean));
export const editOf = id => load()[id] || {};
export const BASE = new Map();
// فرق اللاعب نفسه: بتتحفظ على جهازه
const MKEY = 'koora-mine'; export const MINE = (() => { try { return JSON.parse(localStorage.getItem(MKEY) || '[]').filter(t => t && t.id && t.name); } catch { return []; } })();
export const ICONS = ['star', 'bolt', 'tower', 'sun', 'wave', 'tree', 'moon'], PATS = [['plain', 'سادة'], ['stripes', 'بالطول'], ['hoops', 'بالعرض'], ['band', 'شريط'], ['half', 'نصين'], ['sash', 'وشاح'], ['checks', 'مربعات']];
const keepMine = () => { try { localStorage.setItem(MKEY, JSON.stringify(MINE.map(t => ({ ...t, ...BASE.get(t.id) })))); return true; } catch { return false; } };
export function newTeam(name) { const C = [['#0f8a6d', '#ffd23f'], ['#1f3fae', '#ffffff'], ['#6b2fb3', '#f5e663'], ['#111318', '#ff5a3c'], ['#e0531f', '#111318'], ['#0fa3c4', '#ffffff']][MINE.length % 6], t = { id: 'm' + Date.now().toString(36), mine: true, club: true, name, a: C[0], b: C[1], pat: 'plain', sh: C[0], so: C[0], reg: 'ar', icon: ICONS[MINE.length % 7] }; MINE.push(t); BASE.set(t.id, { name, a: t.a, b: t.b, sh: t.sh, so: t.so, pat: t.pat, icon: t.icon }); keepMine(); return t; }
export function dropTeam(t) { const i = MINE.indexOf(t); if (i >= 0) MINE.splice(i, 1); saveEdit(t.id, null); BASE.delete(t.id); keepMine(); }
export const rate = m => Math.round((m.pos === 'حارس' ? m.aim * .3 + m.def * .3 + m.speed * .4 + .22 : m.pos === 'دفاع' ? m.def * .5 + m.speed * .25 + m.power * .1 + m.aim * .15 : m.pos === 'وسط' ? m.aim * .4 + m.speed * .25 + m.def * .2 + m.power * .15 : m.speed * .3 + m.aim * .35 + m.power * .3 + m.def * .05) * 100);
export const power = sq => Math.round(sq.slice(0, 11).reduce((s, m) => s + rate(m), 0) / 11);
export function applyEdits() { const e = load(); for (const t of [...NATIONS, ...CLUBS, ...LEGENDS, ...MINE]) { if (!BASE.has(t.id)) BASE.set(t.id, { name: t.name, a: t.a, b: t.b, sh: t.sh, so: t.so, pat: t.pat, ...(t.icon ? { icon: t.icon } : {}) }); Object.assign(t, BASE.get(t.id), e[t.id]?.team); } }
// راس وجسم مختلفين شوية من لاعب للتاني
const cl = (x, a, b) => Math.min(b, Math.max(a, x));
export function build(a, m) { const h = m.h || 1, r = k => { const s = Math.sin((m.no * 17.3 + (m.id || 0) * 5.1 + k * 41.7 + m.look.skin * 3.3) * 12.9898) * 43758.5453; return s - Math.floor(s) - .5; }, w = cl(.985 + (m.power - .76) * .16 + r(1) * .03, .955, 1.045), f = m.look.fv >= 2 ? 0 : 1; a.root.scale.set(h * w, h, h * w); a.B.Head?.scale.set((1 + r(2) * .11 * f) / Math.sqrt(w), 1 + r(3) * .09 * f, (1 + r(4) * .07 * f) / Math.sqrt(w)); }
export const MOVES = ['step', 'spin', 'nut', 'elas', 'rain'];
export function squad(t) {
  let s = 7; for (const c of t.id + 'x') s = (s * 31 + c.charCodeAt(0)) % 2147483647; const R = () => (s = (s * 48271) % 2147483647) / 2147483647, F = FIRST[t.reg].split(' '), used = new Set(), big = /^(br|ar|fr|es|gb-eng|de|pt|nl|ma|it|hr|be|uy|eg)$/.test(t.id) ? .05 : 0, ed = load()[t.id]?.men || {};
  return NUMS.map((no, i) => { let k; do k = R() * F.length | 0; while (used.has(k)); used.add(k); const p = POS[i], j = () => (R() - .5) * .16 + big - (i > 10 ? .03 : 0), B = p === 'هجوم' ? [.86, .84, .80, .52] : p === 'وسط' ? [.78, .76, .84, .68] : p === 'دفاع' ? [.76, .72, .70, .84] : [.6, .7, .6, .6];
    const m = { id: i, name: F[k], no, pos: p, speed: B[0] + j(), power: B[1] + j(), aim: B[2] + j(), def: B[3] + j(), h: .955 + R() * .085, energy: 1, look: { skin: SKW[t.reg][R() * 6 | 0], hair: HRW[t.reg][R() * 5 | 0], style: (HS[t.reg] || HS.ar)[R() * 10 | 0], beard: [0, 0, 1, 2, 1][R() * 5 | 0] } }; if (m.look.style === 2 && (i === 9 || i === 7)) m.look.style = [0, 1][s % 2]; if (t.legend) { m.name = t.men[i]; for (const q of ['speed', 'power', 'aim', 'def']) m[q] += .115; } for (const q of ['speed', 'power', 'aim', 'def']) m[q] = Math.min(.98, m[q]); const z = (s * 7 + i * 131) % 97 / 97, lo = p === 'هجوم' ? 3 : p === 'وسط' ? 2 : 1; m.skill = p === 'حارس' ? 1 : Math.min(5, lo + (z * 2.4 | 0) + (big && z > .8 ? 1 : 0) + (t.legend ? 1 : 0)); m.move = MOVES[(s + i * 5) % (m.skill > 3 ? 5 : m.skill > 2 ? 4 : m.skill > 1 ? 3 : 1)]; m.cel = (t.reg === 'ar' || t.reg === 'wa' ? ['sajda', 'win', 'sajda', 'slide', 'arms'] : ['win', 'plane', 'slide', 'arms', 'plane'])[(s + i) % 5]; const e = ed[i]; if (e) { Object.assign(m, e, { look: { ...m.look, ...e.look } }); if (!m.cel) m.cel = 'win'; m.look.style = styleOf(m.look.style); if (m.look.face && !(m.look.fv >= 2)) { delete m.look.face; delete m.look.tone; } } return m; });
}

/* ---------- فرق الأساطير: أسماء وألقاب من تأليفنا ---------- */
const LG = [
  ['أساطير العرب', '#0d5c3a', '#e9c46a', 'sash', '#0d5c3a', '#e9c46a', 'ar', 'star', 'حارس القلعة|رجب السد|منعم الصخرة|عطية الأسد|سلامة الجناح|حسني المايسترو|فتحي البوصلة|راضي الساحر|مرزوق الطيارة|شعبان المدفع|زكي الغزال|نعمان القفاز|طلبة الحيطة|هريدي المقص|عبده الدينامو|سمير النحلة|جابر الإعصار|نصار القناص'],
  ['أساطير العالم', '#12213f', '#d9b64a', 'plain', '#12213f', '#d9b64a', 'la', 'sun', 'أومبرتو الجدار|تيودورو الفهد|بالتازار الصلب|غاستون الظل|رومولو السهم|أليساندرينو المخ|فلورينتو الريشة|نيكانور النجم|زافيرو البرق|باتيستو المطرقة|كورينتو الراقص|إيفاريستو القط|سيزاريو الحارس|أورلاندينو السيف|بيليساريو القلب|توركواتو المايسترو|جينارو الصاروخ|أنسيلمو الثعلب'],
  ['أساطير أوروبا', '#f2f4f8', '#a11d33', 'band', '#a11d33', '#f2f4f8', 'eu', 'tower', 'فيلهلم السور|أوتو الجنرال|ألبريشت الفولاذ|غوستاف البرج|جيروم الخيّال|لودفيغ المهندس|أمبروز الأنيق|ثيو الجراح|فرانسوا الريح|غونتر الدبابة|كاسبر السكين|إرنست الصقر|هنريك الدرع|بنديكت القفل|ياروسلاف العقل|أرتور القلم|زيغموند النار|إدموند الجليد'],
  ['أساطير أفريقيا', '#e8a11c', '#0c4a2f', 'hoops', '#0c4a2f', '#e8a11c', 'af', 'bolt', 'كواكو الشبكة|بوباكار الفيل|مامادو الجبل|أبيولا الدرع|سيدو الفهد|كابينا النهر|لوموالا النجم|ديالو العاصفة|أوبي الرعد|زامو الأسد|تشيكو السهم|إيسوفو اليد|نغوزي السور|كيتيلي الصخر|بامبا الريح|أدومو القلب|بوكو الشرارة|موالي النمر']
];
export const LEGENDS = LG.map(([name, a, b, pat, sh, so, reg, icon, men], i) => ({ id: 'L' + i, club: true, legend: true, name, a, b, pat, sh, so, reg, icon, men: men.split('|') }));

/* شعار النادي */
export function crest(t, W = 72, H = 54) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.translate(W / 2, H / 2); const s = H / 54; g.scale(s, s);
  g.beginPath(); g.moveTo(-20, -23); g.quadraticCurveTo(0, -27, 20, -23); g.lineTo(20, 4); g.quadraticCurveTo(17, 19, 0, 26); g.quadraticCurveTo(-17, 19, -20, 4); g.closePath(); g.fillStyle = t.a; g.fill(); g.lineWidth = 3; g.strokeStyle = t.b; g.stroke();
  g.fillStyle = g.strokeStyle = dist(t.a, t.b) > 90 ? t.b : (lum(t.a) > .5 ? '#111' : '#fff'); g.lineWidth = 4; g.lineCap = g.lineJoin = 'round'; g.beginPath();
  if (t.icon === 'star') { for (let i = 0; i < 10; i++) { const r = i % 2 ? 5.5 : 13, a = -Math.PI / 2 + i * Math.PI / 5; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r - 1); } g.fill(); }
  else if (t.icon === 'bolt') { [[4, -15], [-9, 3], [-1, 3], [-4, 16], [9, -4], [1, -4]].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.fill(); }
  else if (t.icon === 'wave') { for (const y of [-8, 0, 8]) { g.moveTo(-13, y); g.quadraticCurveTo(-6.5, y - 8, 0, y); g.quadraticCurveTo(6.5, y + 8, 13, y); } g.stroke(); }
  else if (t.icon === 'moon') { g.arc(0, -1, 12, .6, 5.7); g.arc(5, -1, 9.5, 5.4, .9, true); g.fill(); }
  else if (t.icon === 'sun') { g.arc(0, -1, 6.5, 0, 7); g.fill(); g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; g.moveTo(Math.cos(a) * 10, Math.sin(a) * 10 - 1); g.lineTo(Math.cos(a) * 14, Math.sin(a) * 14 - 1); } g.lineWidth = 3; g.stroke(); }
  else if (t.icon === 'tree') { [[0, -16], [11, 0], [5, 0], [12, 10], [-12, 10], [-5, 0], [-11, 0]].forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...p)); g.fill(); g.fillRect(-2, 10, 4, 6); }
  else { g.rect(-9, -6, 18, 20); g.rect(-11, -13, 5, 7); g.rect(-2.5, -13, 5, 7); g.rect(6, -13, 5, 7); g.fill(); }
  return c;
}
