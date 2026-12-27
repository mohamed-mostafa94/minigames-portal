// أصوات متولّدة: جمهور، شوتة، صفارة، شبكة، قايم
let C, out, crowdG, duck, vox, muted = false, base = 0, calm = 0, still = true, asleep = false, beatAt = 0;
// القوايم من غير جمهور: بيبدأ مع دخول الفريقين ويسكت أول ما الماتش يخلص
export function stadium(on) { if (still === !on) return; still = !on; base = on ? .16 : 0; calm = 0; if (!C) return; const g = crowdG.gain, t = C.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.setTargetAtTime(base, t, on ? .6 : .25); }
// اللعبة اتقفلت أو راحت في الخلفية: كل الأصوات تقف، وترجع لما ترجع
export function sleep(v) { if (asleep === v) return; asleep = v; if (C) (v ? C.suspend() : C.resume()).catch?.(() => { }); if (v) dispatchEvent(new Event('gamesleep')); }
export function beat() { beatAt = performance.now(); if (asleep && !document.hidden) sleep(false); }
setInterval(() => { if (beatAt && (document.hidden || performance.now() - beatAt > 4000)) sleep(true); }, 500);
for (const k of ['pagehide', 'freeze']) addEventListener(k, () => sleep(true)); document.addEventListener('visibilitychange', () => { if (document.hidden) sleep(true); });
// الجمهور بيعلى كل ما الهجمة تسخن
export function swell(h) { if (still) return; const b = .15 + .38 * h; if (!C || Math.abs(b - base) < .025) return; base = b; if (C.currentTime > calm) crowdG.gain.setTargetAtTime(b, C.currentTime, .7); }
const noise = (s) => { const n = C.sampleRate * s, b = C.createBuffer(1, n, C.sampleRate), d = b.getChannelData(0); let a = 0, c = 0, e = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; a = .997 * a + w * .029; c = .985 * c + w * .032; e = .95 * e + w * .048; d[i] = (a + c + e + w * .05) * 1.4; } const f = Math.min(8000, n >> 3); for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * k + d[n - f + i] * (1 - k); } return b; };
export function start() {
  if (C) return asleep ? undefined : C.resume(); C = new (window.AudioContext || window.webkitAudioContext)(); out = C.createGain(); out.gain.value = muted ? 0 : level; const lim = C.createDynamicsCompressor(); out.connect(lim).connect(C.destination);
  crowdG = C.createGain(); crowdG.gain.value = base; duck = C.createGain(); crowdG.connect(duck).connect(out); vox = C.createGain(); vox.gain.value = muted ? 0 : level; const vl = C.createDynamicsCompressor(); vl.threshold.value = -14; vl.ratio.value = 5; vl.attack.value = .004; vl.release.value = .16; const vg = C.createGain(); vg.gain.value = .74; vox.connect(vl).connect(vg).connect(C.destination);
  for (const [f, q, g, r] of [[420, .8, .9, 1], [760, 1.1, .7, .93], [1250, 1.4, .28, 1.08], [210, .7, .6, .86]]) { const s = C.createBufferSource(); s.buffer = noise(7 + r); s.loop = true; s.playbackRate.value = r; const b = C.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; const G = C.createGain(); G.gain.value = g; const l = C.createOscillator(), lg = C.createGain(); l.frequency.value = .11 * r + .05; lg.gain.value = g * .28; l.connect(lg).connect(G.gain); l.start(); s.connect(b).connect(G).connect(crowdG); s.start(); }
}
const env = (g, a, pk, d, t = C.currentTime) => { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(pk, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
function burst(type, f, q, pk, a, d) { if (!C) return; const s = C.createBufferSource(); s.buffer = burst.b ??= noise(1.2); const b = C.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; const g = C.createGain(); env(g, a, pk, d); s.connect(b).connect(g).connect(out); s.start(0, Math.random() * .3); s.stop(C.currentTime + a + d + .05); }
function tone(f0, f1, pk, a, d, type = 'sine', at = 0) { if (!C) return; const t = C.currentTime + at, o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + a + d); env(g, a, pk, d, t); o.connect(g).connect(out); o.start(t); o.stop(t + a + d + .05); }
export const sfx = {
  touch: () => { tone(150, 80, .10, .002, .05); burst('bandpass', 900, .8, .05, .001, .03); },
  kick: p => { tone(170, 55, .55 + p * .3, .002, .13); burst('bandpass', 1500, .7, .35 + p * .25, .001, .06); },
  post: () => { tone(1180, 1120, .30, .001, .55, 'triangle'); tone(2690, 2600, .12, .001, .3); burst('highpass', 2500, .5, .2, .001, .03); },
  net: () => burst('highpass', 2600, .5, .22, .01, .28), glove: () => { tone(210, 90, .3, .002, .07); burst('bandpass', 1100, .7, .35, .001, .07); },
  bounce: v => tone(120, 60, Math.min(.18, v * .02), .002, .07),
  whistle: () => { for (const [a, d] of [[0, .32]]) { tone(2350, 2330, .05, .02, d, 'square', a); tone(2480, 2460, .05, .02, d, 'square', a); } },
  crowd(level, up = .15, down = 2.5) { if (!C) return; const t = C.currentTime, g = crowdG.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(level, t + up); g.setTargetAtTime(base, t + up + .5, still ? Math.min(down, .7) : down); calm = t + up + .5 + down * 2; }
};
let level = .8; export function mute(v) { muted = v; if (out) out.gain.value = vox.gain.value = v ? 0 : level; }
export function volume(v) { level = v; if (out && !muted) out.gain.value = vox.gain.value = v; }

// مقاطع المعلّق ورا بعض، والجمهور بيوطّى تحت صوته ويرجع يعلى لما يخلص
let seq = []; const fade = L => { if (!C) return; const t = C.currentTime; for (const [s, g] of L) try { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .012); s.stop(t + .06); } catch { } };
const under = (v, t, k) => { const g = duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, k); };
export function stopSeq() { fade(seq); seq = []; if (duck) under(1, C.currentTime, .2); }
export const decode = b => C ? C.decodeAudioData(b) : Promise.reject();
// الصوت بيعلى ويسرع مع سخونة اللعبة، ويهدى مع الهدوء
export async function playSeq(list, keep, ok, hot = .5) {
  const up = Math.max(0, Math.min(1, (hot - .35) / .6)), rt = .985 + .055 * up, vol = 1.4 + .6 * up;
  if (!C) return; let t = 0; for (let i = 0; i < list.length; i++) {
    let b = list[i]; if (!(b instanceof AudioBuffer)) try { b = await C.decodeAudioData(b); keep(i, b); } catch { continue; } if (!ok()) return;
    if (!t) { fade(seq); seq = []; t = C.currentTime + .02; } else t = Math.max(t, C.currentTime + .01);
    const s = C.createBufferSource(), g = C.createGain(); g.gain.value = vol; s.buffer = b; s.playbackRate.value = rt; s.connect(g).connect(vox); s.start(t); seq.push([s, g]); t += b.duration / rt - .02; under(hot > .85 ? .42 : .28, C.currentTime, .05); duck.gain.setTargetAtTime(1, t, .3);
  }
}
