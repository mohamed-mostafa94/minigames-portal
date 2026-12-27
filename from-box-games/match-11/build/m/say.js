// دور المعلّق: جملة بتتقال كاملة، والأهم يستنى دوره أو يقطع لو جول. المكتوب على الشاشة هو اللي بيتقال دلوقتي
import { hasVoice, clipMs, sayParts, hushVoice, READY } from './voice.js';
const now = () => performance.now(), RATE = h => h > .85 ? 1.36 : h > .6 ? 1.3 : h > .35 ? 1.24 : 1.18;
let lang = 'ar', quiet = false, cur = null, com = null, next = null, lastEnd = 0, rest = 0, denied = false, held = false, on = true, drawn = false, tag = false, n = 0, per = 74, show = () => { }, make = () => null, sound = () => { }, place = null;
export const setup = o => { show = o.show; make = o.make; sound = o.sound || sound; };
/* الأصوات: مسجّل، كلود، الموبايل نفسه، أو كتابة بس */
// التسجيل العربي جوه اللعبة: مش محتاج صوت التطبيق ولا زراره. بنطلبه بس للغة مالهاش تسجيل
let CT = null, asked = false; const ask = () => { if (asked) return; asked = true; try { window.claude?.use?.('tts').then(async t => { if (!t) return; CT = t; t.onLine(({ id }) => { if (com && id === com.id) { cur = com; com = null; } if (cur && id === cur.id) heard(cur); }); try { const L = await t.languages?.(); tag = !L || L.includes('ar'); } catch { tag = true; } t.onSound?.(e => { drawn = e.drawn; on = !e.drawn || e.on; if (!on) drop(); sound(drawn, on); }); if (place) slot(place); }).catch(() => { }); } catch { } };
const SS = window.speechSynthesis; let voices = []; const scan = () => { try { voices = SS?.getVoices() || []; } catch { } }; scan(); if (SS) SS.onvoiceschanged = scan;
// نسخة الأندرويد: صوت الموبايل عن طريق GameVoice اللي في فولدر android
const NV = window.GameVoice, nvOk = {}, nvAt = {}, nv = () => { if (!NV) return false; if (!nvOk[lang] && now() > (nvAt[lang] || 0)) { nvAt[lang] = now() + 3000; try { nvOk[lang] = !!NV.ready(lang); } catch { } } return !!nvOk[lang]; }; const NC = {}; window.gameVoiceEvent = (id, k) => NC[id]?.(k);
const phone = () => { if (nv()) return NV; const f = p => voices.find(v => v.lang.toLowerCase().replace('_', '-').startsWith(p)); return lang === 'ar' ? f('ar-eg') || f('ar') : f('en-gb') || f('en'); };
const mode = () => quiet ? 'none' : hasVoice(lang) ? 'rec' : READY[lang] ? 'none' : CT ? denied || held || !on ? 'none' : now() > rest ? 'ct' : phone() ? 'ss' : 'none' : phone() ? 'ss' : 'none';
export const voiced = () => mode() !== 'none', recorded = () => hasVoice(lang);
// مكان زرار الصوت اللي كلود بيرسمه على الموبايل
export const slot = e => { place = e; if (!CT) return; const old = () => { if (e && drawn && !on && lang) CT.speak(lang === 'ar' ? 'أهلًا بيكم!' : 'Hello!').catch(() => { }); }; try { CT.soundButton ? CT.soundButton(e, { tone: 'dark' }).catch(old) : old(); } catch { } };
addEventListener('pointerdown', () => { if (held && now() > held) held = false; }, true);

const len = i => i.lines.reduce((s, l) => s + l.text.length / (l.rate || 1), 0);
function build(i, m) { const L = make(i.keys, i.v); if (!L) return false; const R = RATE(i.hot); i.text = L.map(p => p[0]).join(' '); i.ids = L.map(p => p[1]); i.id = 'k' + ++n; i.mode = m; const k = i.shout && L.length > 1 ? i.shout : 0, T = a => a.map(p => p[0]).join(' '); i.lines = k ? [{ text: T(L.slice(0, k)), rate: 1.14, id: i.id }, { text: T(L.slice(k)), rate: R, id: i.id + 'b' }] : [{ text: i.text, rate: R, id: i.id }]; i.dur = m === 'rec' ? clipMs(lang, i.ids) + 120 : m === 'none' ? 900 + i.text.length * 52 : len(i) * per + 200; return true; }
function heard(i) { i.t0 = now(); i.end = i.t0 + i.dur; i.seen = true; show(i.text, lang); }
function done(i, ok) { if (ok && i.t0 && i.mode !== 'rec' && i.mode !== 'none') { const r = (now() - i.t0 - 200) / Math.max(12, len(i)); if (r > 35 && r < 160) per += (r - per) * .15; } if (cur === i) { cur = null; lastEnd = now(); } if (com === i) com = null; }
function fail(i, e) { const c = e?.code, w = e?.reason; if (c === 'rate_limited') rest = now() + Math.min(60000, e.retryAfterMs || 9000); else if (c === 'not_granted' || /disabled|removed|revoked/.test(c)) denied = true; else if (c === 'no_gesture' || w === 'viewer_stopped') held = now() + 6500; else if (c === 'busy' || c === 'unavailable' || c === 'upstream_error') rest = now() + 4000; const mineNow = cur === i || com === i; done(i); if (mineNow && c !== 'stopped' && i.p >= 5 && !next) { i.at = now(); next = i; } }
const opt = () => tag ? { language: lang === 'ar' ? 'ar-EG' : 'en-GB', voice: 'rounded' } : { voice: 'rounded' };
function start(i) {
  const m = mode(); if (!build(i, m)) return false; if (cur?.mode === 'ss' && m !== 'ss') { try { SS?.cancel(); NV?.stop(); } catch { } } if (cur?.mode === 'rec' && m !== 'rec') hushVoice(); com = null; cur = i; i.t0 = 0; i.end = now() + i.dur + 1600;
  if (m === 'ct') { CT.speak(i.lines, opt()).then(() => done(i, true), e => fail(i, e)); i.late = now() + 1500; }
  else if (m === 'ss') { try { const v = phone(), L = i.lines; if (v === NV) { NV.stop(); i.late = now() + 900; L.forEach((l, x) => { const id = i.id + '_' + x; NC[id] = k => { if (k === 'start') { if (!x && cur === i) heard(i); } else { delete NC[id]; if (x === L.length - 1 || k !== 'end') done(i, k === 'end'); } }; NV.speak(l.text, lang, l.rate * .98, 1 + i.hot * .3, id, x > 0); }); return true; } SS.cancel(); L.forEach((l, x) => { const u = new SpeechSynthesisUtterance(l.text); u.voice = v; u.lang = v.lang; u.rate = l.rate * .98; u.pitch = 1 + i.hot * .42; u.volume = 1; if (!x) u.onstart = () => { if (cur === i) heard(i); }; if (x === L.length - 1) u.onend = () => done(i, true); u.onerror = () => done(i); i.u = [...(i.u || []), u]; SS.speak(u); }); i.late = now() + 700; } catch { done(i); } }
  else { heard(i); if (m === 'rec') sayParts(lang, i.ids, i.hot); }
  return true;
}
const life = i => i.p >= 8 ? 9000 : i.p >= 5 ? 4200 : i.p >= 3 ? 3000 : 1700, fresh = i => now() - i.at < life(i);
// p: الأهمية. 9 جول ويقطع أي كلام، 7 نتيجة الشوطة وتقطع الشوطة نفسها، 6 شوطة وتقطع الكلام العادي، و4 يقطع كلام الفراغ
export function offer(keys, p, hot = .5, v = null, shout = 0) {
  if (!lang) return false; const i = { keys, p, hot, v, shout, at: now() }, c = cur || com;
  if (c && p >= 6 && p <= 7 && c.p <= 7 && c.t0 && now() - c.t0 > 1100) { next = null; return start(i); }
  if (c && p > c.p && (p >= 9 || p === 7 && c.p <= 6 || p >= 6 && c.p <= 5 || p >= 4 && c.p <= 1)) { next = null; return start(i); }
  if (!c && (p > 2 || now() > lastEnd + 320)) return start(i);
  if (!next || p >= next.p || !fresh(next)) { next = i; return true; } return false;
}
// كل فريم. fill بيجيب كلام لو المعلّق فضي
export function pump(fill) {
  const t = now(), c = cur; if (c) {
    if (!c.t0 && c.late && t > c.late && !c.seen) { c.seen = true; show(c.text, lang); }
    if ((c.mode === 'rec' || c.mode === 'none') && t > c.end) done(c); else if ((c.mode === 'ct' || c.mode === 'ss') && t > c.end + 7000) done(c);
    // بنسلّم الجملة اللي بعدها قبل ما دي تخلص، فالكلام يفضل ماشي من غير بداية جديدة
    if (c.mode === 'ct' && c.t0 && !com && t > c.end - 950 && mode() === 'ct') { if (next && !fresh(next)) next = null; const i = next || fill?.(); next = null; if (i && build(i.at ? i : Object.assign(i, { at: t }), 'ct')) { com = i; i.lines[0].gapBeforeMs = i.p > 4 ? 60 : i.p > 2 ? 160 : 260 + Math.random() * 420; i.dead = t + 9000; CT.add(i.lines, opt()).then(() => done(i, true), e => fail(i, e)); } }
  } else if (com) { if (t > com.dead) com = null; }
  else { if (next && !fresh(next)) next = null; if (next) { if (next.p > 2 || t > lastEnd + 320) { const i = next; next = null; start(i); } } else if (t > lastEnd + 700) { const i = fill?.(); if (i) { i.at = t; start(i); } } }
}
export function drop() { cur = com = next = null; lastEnd = now(); try { SS?.cancel(); NV?.stop(); } catch { } try { CT?.stop()?.catch?.(() => { }); } catch { } hushVoice(); show('', lang); }
export const setLang = l => { if (l !== lang) drop(); lang = l; if (l && !READY[l]) ask(); }, hush = v => { quiet = v; if (v) drop(); };
export const dbg = () => ({ cur, com, next, mode: mode(), per });
