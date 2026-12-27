// عقل المعلّق: بيفهم الموقف ويختار الكلام، ويحمّى ويهدى مع اللعب
import { BANK, TEAM_EN, scoreText } from './bank.js';
import { NAMED } from './names.js';
import { LATIN } from './latin.js';
import { NATIONS, CLUBS, LEGENDS } from './teams.js';
import { loadVoice, hasClip, nameClip, warm } from './voice.js';
import * as say from './say.js';
let lang = 'ar', el, timer, hist = [], G0 = null, names = true;
export const li = n => n.startsWith('ال') ? 'لل' + n.slice(2) : 'ل' + n;
// الأسماء بتتقال مع الصوت الحي بس
export const setNames = v => { names = !!v; }; const live = () => names && !say.recorded();
export const setLang = l => { lang = l; if (l) loadVoice(l); say.setLang(l); }, getLang = () => lang, hush = say.hush, slot = say.slot;
function show(t, l) { el ??= document.getElementById('cap'); clearTimeout(timer); if (!t) return el.classList.remove('on'); el.textContent = t; el.dir = l === 'ar' ? 'rtl' : 'ltr'; el.classList.add('on'); timer = setTimeout(() => el.classList.remove('on'), 1700 + t.length * 72); }

/* ---------- اختيار الجملة ---------- */
const BASE = Object.fromEntries([...NATIONS, ...CLUBS, ...LEGENDS].map(t => [t.name, t.id]));
// قطعة جاهزة: اسم فريق أو نتيجة. لو الصوت المسجّل شغال والقطعة مش متسجلة، بنستغنى عنها
const team = (t, end = '!') => { const T = t ? G0.op : G0.me, id = BASE[T.name]; return { id: 't:' + id, t: (lang === 'ar' ? T.name : TEAM_EN[id] || T.name) + end }; };
const score = M => { const [a, b] = M.score; return ['sc', { id: 's:' + Math.max(a, b) + '-' + Math.min(a, b), t: scoreText(a, b, lang) + '!' }]; };
const called = v => { if (!v || !live()) return {}; const f = n => !n ? n : lang === 'ar' ? n : LATIN[n] || (/[a-z]/i.test(n) ? n : ''), o = { n: f(v.n), k: f(v.k) }; if (o.k) o.lk = li(o.k); return o; };
function pick(key, v) { const fx = typeof key === 'string' && key.split('.'); if (fx?.[1]) return [BANK[fx[0]][fx[1]][lang === 'ar' ? 0 : 1], key]; if (typeof key !== 'string') return say.recorded() && !hasClip(lang, key.id) ? null : [key.t, key.id]; const k = lang === 'ar' ? 0 : 1, nm = (NAMED[key] || []).filter(l => (l[k].match(/\{\w+\}/g) || []).every(x => v[x.slice(1, -1)])), own = (BANK[key] || []).filter((_, i) => !say.recorded() || hasClip(lang, key + '.' + i)), L = live() && nm.length && (!own.length || Math.random() < .82) ? nm : own; if (!L.length) return null; let o = L.filter(l => !hist.includes(l)); if (!o.length) o = [...L].sort((a, b) => hist.lastIndexOf(a) - hist.lastIndexOf(b)).slice(0, Math.max(1, L.length >> 1)); const l = o[Math.random() * o.length | 0], at = own === L || !L.includes(l) ? (BANK[key] || []).indexOf(l) : L.indexOf(l); hist.push(l); if (hist.length > 60) hist.shift(); return [l[k].replace(/\{(\w+)\}/g, (_, x) => v[x]), key + '.' + at]; }
// الاسم المسجّل بيتقال لوحده قبل الجملة أو بعدها: «ياسر! شوتة صاروخ!» أو «جووول! ياسر!»
const PRE = new Set('fever dance ball pass lob run near box skill spin nutmeg rain tackle shot long head wide over yellow second red penMiss soGoal soMiss tired praise save hold'.split(' ')), POST = new Set('goal concede thru motm intro3 penWait'.split(' '));
function named(k, P, v) { if (!names || !say.recorded() || !v) return P; const id = nameClip(lang, v.n); if (k === 'motm') return id ? [...P, [v.n + '!', id]] : []; if (!id) return P; const N = [v.n + '!', id]; if (POST.has(k)) return [...P, N]; if (!PRE.has(k)) return P; const r = Math.random(); if (k === 'pass') { const q = nameClip(lang, v.k); if (q && r < .34) return [N, [v.k + '!', q]]; } if (k === 'ball' && r < .3) return [N]; if ((k === 'box' || k === 'fever') && r < .5) return r < .22 ? [N, N, N] : [N, N, ...P]; return r < (k === 'save' || k === 'hold' ? .35 : .82) ? [N, ...P] : P; }
// مفاتيح ورا بعض تتقال كجملة واحدة. المصفوفة اللي جوه المصفوفة تتقال كلها أو تتساب كلها
function make(keys, v) { const c = called(v), P = (typeof keys === 'string' ? [keys] : keys).flatMap(k => { const g = (Array.isArray(k) ? k : [k]).map(x => pick(x, c)); return g.every(Boolean) ? Array.isArray(k) ? g : named(k, g, v) : []; }); return P.length ? P : null; }
say.setup({ show, make, sound: (drawn, on) => { const c = document.getElementById('stage').classList; c.toggle('psnd', drawn); c.toggle('nosnd', drawn && !on); dispatchEvent(new CustomEvent('voice', { detail: { drawn, on } })); } });
const tell = (keys, p, hot = .5, v = null, shout = 0) => say.offer(keys, p, hot, v, shout);

/* ---------- المخرج ---------- */
const TIME = [[1, 40, 'h5'], [2, 60, 'm60'], [2, 75, 'm75'], [2, 80, 'm80'], [2, 85, 'm85'], [2, 89, 'm89']];
export const com = {
  heat: 0, last: 0, setup(G) { say.drop(); G0 = G; hist = hist.slice(-20); this.heat = 0; this.calm = 0; this.low = 0; this.solo = null; this.run = 0; this.vsd = false; this.min = 0; this.want = ''; this.rec = []; this.boxAt = 0; if (lang) warm(lang, ['shot', 'long', 'head', 'save', 'hold', 'post', 'wide', 'over', 'block', 'goal', 'concede', 'box'], [...G.sq.slice(0, 11), ...G.osq.slice(0, 11)].map(m => nameClip(lang, m.name))); },
  intro(M, k) { const s = [...M.teams[0].squad.slice(1, 11)].sort((a, b) => b.aim + b.speed + b.power + (b.self ? 3 : 0) - a.aim - a.speed - a.power - (a.self ? 3 : 0))[0], V = [team(0, ''), 'vs', team(1)]; if (k === 0) tell(G0.cup ? 'cr' + G0.cup.round : 'intro', 5, .8); else if (k === 1) { if (tell([V, 'intro2'], 5, .9)) this.vsd = true; } else tell('intro3', 6, .6, { n: s?.name }); },
  ev(k, d, M) {
    if (!M || !lang) return; const pen = this.pen && M.now - this.pen < 4, N = m => ({ n: m?.info?.name });
    if (k === 'touch') { if (!d?.i || d === this.last) return; this.last = d; const X = d.x * d.d; if (live() || Math.random() < (say.recorded() ? .55 : X > 22 ? .45 : .16)) tell(X > 34 && Math.abs(d.z) < 18 ? 'box' : X > 22 ? 'near' : 'ball', X > 22 ? 2 : 1, .4 + this.heat * .5, N(d)); }
    else if (k === 'pass') { const v = { ...N(d.m), k: d.q?.info?.name }; if (d.lob && Math.random() < .5) tell('lob', 2, .5, v); else if (Math.random() < (live() ? .6 : say.recorded() ? .45 : .2)) tell('pass', 2, .45, v); } else if (k === 'thru') tell('thru', 4, .7, N(d.q));
    else if (k === 'skill') { if (d.beat) { this.solo = { m: d.m, at: M.now }; tell(d.id === 'nut' ? 'nutmeg' : d.id === 'rain' ? 'rain' : d.id === 'spin' && Math.random() < .6 ? 'spin' : Math.random() < .4 && !(say.recorded() && !hasClip(lang, 'dance.0')) ? 'dance' : 'skill', 5, .9, N(d.m)); } else if (!d.ok && d.D) setTimeout(() => tell('skillbad', 3, .4), 500); }
    else if (k === 'tackle') { if (live() || Math.random() < .55) tell('tackle', 3, .5, N(d)); } else if (k === 'win') { if (Math.random() < .14) tell('lost', 2, .4); } else if (k === 'block') tell('block', 7, .7); else if (k === 'head') { if (Math.random() < .3) tell('head', 2, .5, N(d)); }
    else if (k === 'shot') this.shot(d, N(d.m)); else if (k === 'save') { tell(pen ? ['penMiss', 'save'] : d.hold ? 'hold' : Math.random() < .45 ? ['save', 'wall'] : 'save', 7, .9, N(d.g)); this.pen = 0; }
    else if (k === 'post') tell(['post', 'agony'], 7, 1); else if (k === 'wide' || k === 'postout') tell(pen ? 'penMiss' : Math.random() < .5 ? ['wide', 'agony'] : 'wide', 7, .9); else if (k === 'over') tell(pen ? 'penMiss' : 'over', 7, .7);
    else if (k === 'goal') this.goal(d, M); else if (k === 'corner') tell('corner', 5, .55); else if (k === 'offside') tell('offside', 6, .5, N(d));
    else if (k === 'foul') { const near = d.o.x * d.o.d > 24, v = { ...N(d.m), k: d.o.info.name }; tell(d.pen ? 'pen' : near ? ['foul', 'danger'] : 'foul', 7, d.pen ? .95 : .5, v); if (d.card) setTimeout(() => tell(d.card, 8, d.card === 'yellow' ? .5 : .9, v), d.pen ? 2600 : 1900); }
    else if (k === 'ready') { if (d.type === 'pen') { this.pen = M.now + 9e9; tell('penWait', 7, .4, N(M.taker)); } else if (d.type === 'throw') { if (Math.random() < .5) tell('throw', 2, .35); } else if (d.type === 'kick' && M.score[0] + M.score[1] > 0 && M.pt < 1 && M.clock > 2) tell(['rekick', score(M)], 3, .55); }
    else if (k === 'kick') { if (M.part === 2) tell('kick2', 6, .7); else tell(this.vsd || M.idle ? 'kick' : [[team(0, ''), 'vs', team(1)], 'kick'], 6, .85); this.vsd = true; }
    else if (k === 'half') { this.want = ''; tell(['half', score(M), M.score[0] === M.score[1] ? 'halfLevel' : 'halfTalk'], 9, .6); } else if (k === 'extra') tell('extra', 9, .9); else if (k === 'added') tell('added', 5, .8); else if (k === 'adv') tell('adv', 4, .7); else if (k === 'gkfoot') { if (Math.random() < .35) tell('gkfoot', 3, .4); } else if (k === 'shootout') tell('soStart', 9, .8); else if (k === 'so') { if (!d.done) tell(d.ok ? 'soGoal' : 'soMiss', 8, d.ok ? .8 : .7, N(d.m)); } else if (k === 'sub') tell('sub', 6, .4);
    if (k === 'shot' && this.pen > 1e9) this.pen = M.now;
  },
  // الكورة بتوصل المرمى في أقل من ثانية: نداء قصير لحظة الشوطة، ونتيجتها ليها جملة لوحدها
  shot(d, v) { if (!say.recorded()) return void tell(d.head ? 'head' : d.dist > 23 ? 'long' : 'shot', 6, .85, v); const id = names && nameClip(lang, v.n), r = Math.random(), S = ['shot.0', 'shot.3', 'shot.1', 'shot.2'], s = S[r * S.length | 0]; if (d.head) tell('head.1', 6, .9); else if (d.dist > 26 && r < .5) tell('long', 6, .85); else tell(id && Math.random() < .6 ? [{ id, t: v.n + '!' }, S[r * 2 | 0]] : s, 6, .9); },
  goal(d, M) {
    const t = d.t, us = M.score[t], th = M.score[1 - t], n = d.m.info.goals || 0, mine = t === 0, K = mine ? ['goal', team(0)] : ['concede']; if (!d.own) setTimeout(() => { if (M.phase === 'goal') tell(mine ? M.minute() >= 85 ? ['gClutch', 'gCry'] : ['gCry', 'praise'] : 'sad', 8, mine ? 1 : .5, { n: d.m.info.name }); }, 4600); if (d.own) { tell(['own', us === th ? 'gLevel' : 'gLead'], 9, .8); return; }
    if (mine) { const sh = d.sh || {}; if (n === 3) K.push('gThree'); else if (n === 2) K.push('gTwo'); else if (n > 3) K.push('gMany'); else if (this.pen && M.now - this.pen < 4) K.push('gPen'); else if (sh.head) K.push('gHead'); else if (sh.dist > 23) K.push('gLong'); else if (d.high) K.push('gTop'); else if (this.solo?.m === d.m && M.now - this.solo.at < 5) K.push('gSolo'); else if (d.assist) K.push('gAssist'); }
    if (us + th === 1) K.push('gFirst'); else if (us === th) K.push('gLevel'); else if (us === th + 1) K.push('gLead'); else if (us > th) K.push('gMore'); else K.push('gLess'); if (M.minute() >= 80 && Math.abs(us - th) < 2) K.push('gLate'); this.pen = 0; tell(K, 9, 1, { n: d.m.info.name, k: d.assist?.info.name }, mine ? 2 : 1);
  },
  replay() { tell('replay', 5, .35); },
  end(kind, M, best) { const W = t => ['winner', team(t)]; tell(kind === 'draw' ? ['full', 'draw', 'motm'] : kind === 'lose' ? ['full', W(1), 'lose'] : ['full', W(0), kind, ...(kind === 'win' ? ['motm'] : [])], 10, .9, { n: best }); },
  // كلام بين الأحداث
  tick(dt, M) {
    if (!M || !lang || M.phase !== 'play') return; const O = M.owner, b = M.ball.p, X = O ? b.x * O.d : 0; this.heat += ((X > 30 ? 1 : X > 14 ? .55 : .15) - this.heat) * Math.min(1, 1.4 * dt); if (O === this.ro && O?.speed > 5.6) { this.run += dt; if (this.run > 1.9 && this.run < 9) { this.run = 10; tell('run', 3, .8, { n: O.info.name }); } } else { this.ro = O; this.run = 0; } if (O?.i && X > 35 && Math.abs(b.z) < 17 && M.now > (this.boxAt || 0)) { this.boxAt = M.now + 7; tell(Math.random() < .55 ? 'fever' : 'box', 4, 1, { n: O.info.name }) || tell('box', 4, .95, { n: O.info.name }); }
    // الوقت الباقي: مرة واحدة، أول ما يفضى
    const m = M.minute(); if (!M.idle) { for (const [p, at, k] of TIME) if (M.part === p && this.min < at && m >= at) { this.want = k; this.wat = at + 4; } this.min = m; if (m > this.wat) this.want = ''; if (this.want && tell(this.want, 5, .8)) this.want = ''; }
  },
  // حالة الماتش: النتيجة والوقت والسيطرة
  state(M) {
    const O = M.owner, X = O ? M.ball.p.x * O.d : 0, m = M.minute(), [a, c] = M.score, s = M.stats, p = s[0].poss / (s[0].poss + s[1].poss || 1); let L = ['quiet', 'poem']; if (m > 78) L.push('late'); if (m > 12) L.push(a === c ? 'level' : 'ahead'); if (a < c && m > 55) L.push('behind'); const w = M.men[0].find(q => q.i && !q.off && q.info.energy < .34); if (m > 60 && w) L.push('tired'); if (m > 15 && Math.abs(p - .5) > .09) L.push('poss'); if (Math.abs(s[0].shots - s[1].shots) > 2) L.push('shots'); if (X < -20) L.push('back');
    L = L.filter(k => !this.rec.includes(k)); if (!L.length) return null; const q = L[Math.random() * L.length | 0]; this.rec.push(q); if (this.rec.length > 5) this.rec.shift(); return { keys: q === 'level' || q === 'ahead' ? [q, score(M)] : q, v: q === 'tired' ? { n: w.info.name } : null };
  },
  // المعلّق فضي: يكمّل كلام على اللي معاه الكورة أو على الماتش
  fill(M) {
    if (!M || M.phase !== 'play' || M.idle) return null; const t = performance.now(); if (t < this.calm) return null; const nm = live() || names && say.recorded(), O = M.owner; this.calm = nm ? 0 : t + 4500 + Math.random() * 4500; this.low++;
    if (!nm || this.low % 4 === 0 || !O?.i) { const q = this.state(M); if (q) return { p: 1, hot: .45, ...q }; } if (!nm) return null; if (this.low % 5 === 2) { const men = M.men[O ? O.t : 0].filter(q => q.i && !q.off), who = men[Math.random() * men.length | 0]; if (who) return { keys: 'praise', p: 1, hot: .55, v: { n: who.info.name } }; } if (!O?.i) return null; const X = M.ball.p.x * O.d; return { keys: X > 34 ? 'box' : X > 22 ? 'near' : 'ball', p: 1, hot: .4 + this.heat * .5, v: { n: O.info.name } };
  },
  stop: say.drop, pump(M) { say.pump(() => this.fill(M)); }
};
