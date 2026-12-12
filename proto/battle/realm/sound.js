// The sounds of the place, made on the spot with the Web Audio API: no files to load. Each one is
// placed in the world: louder as the camera comes close, panned left or right with the view.
// Kilns and bakeries crackle, the smith's anvil rings, the mill creaks, horses neigh and stamp by
// the keep and the barracks, people talk round the fire, and in a fight men shout.
let ctx = null, noise = null, out = null, windGain = null;
export let bus = null;
let listener = { x: 0, z: 0, yaw: 0, dist: 50 };
export let muted = false;
export function setMuted(m) { muted = m; if (out) out.gain.value = m ? 0 : 1; }
export function start(ac) {
    if (ctx || !ac) return;
    ctx = ac;
    out = ctx.createGain(); out.gain.value = muted ? 0 : 1;
    const soft = ctx.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 2600; soft.Q.value = 0.5;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -26; comp.ratio.value = 6; comp.attack.value = 0.01; comp.release.value = 0.3;
    const level = ctx.createGain(); level.gain.value = 0.55;
    out.connect(soft).connect(comp).connect(level).connect(ctx.destination);
    bus = out;
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // a soft wind under everything
    const src = ctx.createBufferSource(); src.buffer = noise; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
    windGain = ctx.createGain(); windGain.gain.value = 0.01;
    src.connect(lp).connect(windGain).connect(out); src.start();
}
export function listen(x, z, yaw, dist) { listener = { x, z, yaw, dist }; if (windGain && ctx) windGain.gain.setTargetAtTime(0.006 + Math.min(1, dist / 160) * 0.014, ctx.currentTime, 1.5); }
// ---- beds: long soft sounds under everything, each with a level set from what is near the camera
// waves on the shore, leaves in the wind among trees, and the far roar of a battle (no clangs: a murmur)
const beds = {};
function bed(name, make) {
    if (beds[name] || !ctx) return beds[name];
    const g = ctx.createGain(); g.gain.value = 0;
    make(g); g.connect(out);
    return (beds[name] = g);
}
function loopNoise(dest, type, f, q) { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = 0.7 + Math.random() * 0.2; const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b).connect(dest); s.start(0, Math.random() * 1.5); return b; }
function swell(param, base, depth, rate) { const o = ctx.createOscillator(); o.frequency.value = rate; const d = ctx.createGain(); d.gain.value = depth; o.connect(d).connect(param); param.value = base; o.start(); }
export function ambience(water, trees, battle) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const w = bed('waves', g => { const m = ctx.createGain(); swell(m.gain, 0.6, 0.4, 0.11); loopNoise(m, 'lowpass', 520, 0.6); m.connect(g); });
    const l = bed('leaves', g => { const m = ctx.createGain(); swell(m.gain, 0.5, 0.45, 0.07); loopNoise(m, 'bandpass', 2400, 0.4); m.connect(g); });
    const b = bed('battle', g => { const m = ctx.createGain(); swell(m.gain, 0.7, 0.25, 0.23); loopNoise(m, 'lowpass', 340, 0.8); loopNoise(m, 'bandpass', 700, 1.6); m.connect(g); });
    w.gain.setTargetAtTime(0.05 * water, t, 1.2);
    l.gain.setTargetAtTime(0.022 * trees, t, 1.5);
    b.gain.setTargetAtTime(0.09 * battle, t, 1.0);
}

// where a sound sits: its loudness and its pan, or null when it is too far to hear
function place(x, z, reach = 42) {
    if (!ctx || muted) return null;
    const dx = x - listener.x, dz = z - listener.z, d = Math.hypot(dx, dz);
    if (d > reach) return null;
    const zoom = Math.max(0.15, Math.min(1, (150 - listener.dist) / 120));
    const vol = Math.pow(1 - d / reach, 1.8) * zoom * 0.6;
    if (vol < 0.01) return null;
    const pan = Math.max(-1, Math.min(1, (dx * Math.cos(listener.yaw) - dz * Math.sin(listener.yaw)) / 25));
    const g = ctx.createGain(); g.gain.value = vol;
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (p) { p.pan.value = pan; g.connect(p).connect(out); } else g.connect(out);
    return g;
}
function burst(dest, t, dur, type, f, q, gain) {
    const s = ctx.createBufferSource(); s.buffer = noise;
    const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.01, dur / 4)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(b).connect(g).connect(dest);
    s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
    return b;
}
function tone(dest, t, dur, type, f0, f1, gain, attack = 0.005) {
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(dest); o.start(t); o.stop(t + dur + 0.05);
    return o;
}

// ---- the sounds
export function crackle(x, z, n = 6) {        // fire in a kiln, an oven, a hearth
    const g = place(x, z, 30); if (!g) return;
    const t = ctx.currentTime;
    for (let i = 0; i < n; i++) burst(g, t + Math.random() * 0.5, 0.015 + Math.random() * 0.02, 'highpass', 1800 + Math.random() * 2500, 0.7, 0.25 + Math.random() * 0.3);
    burst(g, t, 0.6, 'lowpass', 220, 0.5, 0.08);
}
export function anvil(x, z) {                  // hammer on iron
    const g = place(x, z, 40); if (!g) return;
    const t = ctx.currentTime, k = 0.9 + Math.random() * 0.2;
    for (const [f, a] of [[880, 0.16], [1410, 0.1], [2230, 0.07], [3170, 0.04]]) tone(g, t, 0.9, 'sine', f * k, f * k, a, 0.002);
    burst(g, t, 0.03, 'bandpass', 3000, 1, 0.3);
}
export function knock(x, z, hard = false) {    // an axe in wood, a mallet
    const g = place(x, z, 32); if (!g) return;
    const t = ctx.currentTime;
    tone(g, t, hard ? 0.25 : 0.12, hard ? 'triangle' : 'sine', hard ? 900 : 190, hard ? 500 : 70, 0.35, 0.003);
    burst(g, t, 0.05, 'bandpass', hard ? 2500 : 900, 1.2, 0.2);
}
export function creak(x, z) {                  // the mill's wooden shaft
    const g = place(x, z, 30); if (!g) return;
    const t = ctx.currentTime, dur = 0.5 + Math.random() * 0.4;
    const o = tone(ctx.createGain(), t, dur, 'sawtooth', 90, 60, 0.0001);
    o.disconnect();
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 520; bp.Q.value = 6;
    const e = ctx.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(0.18, t + 0.08); e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const lfo = ctx.createOscillator(); lfo.frequency.value = 23; const lg = ctx.createGain(); lg.gain.value = 18; lfo.connect(lg).connect(o.frequency); lfo.start(t); lfo.stop(t + dur);
    o.connect(bp).connect(e).connect(g);
}
export function splash(x, z) {
    const g = place(x, z, 30); if (!g) return;
    const t = ctx.currentTime;
    const b = burst(g, t, 0.45, 'bandpass', 1400, 0.8, 0.3);
    b.frequency.exponentialRampToValueAtTime(500, t + 0.4);
}
export function swish(x, z) {                  // a sickle in the wheat
    const g = place(x, z, 26); if (!g) return;
    const t = ctx.currentTime;
    const b = burst(g, t, 0.28, 'bandpass', 3200, 1.5, 0.22);
    b.frequency.exponentialRampToValueAtTime(900, t + 0.25);
}
export function thump(x, z) {                  // dough on the baker's board
    const g = place(x, z, 26); if (!g) return;
    const t = ctx.currentTime;
    tone(g, t, 0.16, 'sine', 120, 55, 0.4, 0.003);
    burst(g, t, 0.06, 'lowpass', 600, 0.7, 0.15);
}
export function bird(x, z) {
    const g = place(x, z, 40); if (!g) return;
    const t = ctx.currentTime, base = 2600 + Math.random() * 1600, n = 2 + (Math.random() * 3 | 0);
    for (let i = 0; i < n; i++) tone(g, t + i * 0.13, 0.09, 'sine', base, base * (1.25 + Math.random() * 0.3), 0.06, 0.01);
}
export function hooves(x, z, gallop = false) { // a horse stamping or trotting
    const g = place(x, z, 40); if (!g) return;
    const t = ctx.currentTime, n = gallop ? 8 : 4, step = gallop ? 0.09 : 0.18;
    for (let i = 0; i < n; i++) {
        const at = t + i * step + (i % 2) * 0.04;
        burst(g, at, 0.05, 'bandpass', 500 + Math.random() * 300, 2, 0.45);
        tone(g, at, 0.06, 'sine', 160, 80, 0.2, 0.002);
    }
}
export function neigh(x, z) {                  // a horse's whinny: a falling, shaking voice through two formants
    const g = place(x, z, 50); if (!g) return;
    const t = ctx.currentTime, dur = 1.1 + Math.random() * 0.4;
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    const f0 = 620 + Math.random() * 120;
    o.frequency.setValueAtTime(f0 * 0.8, t); o.frequency.linearRampToValueAtTime(f0, t + 0.12); o.frequency.exponentialRampToValueAtTime(f0 * 0.45, t + dur);
    const vib = ctx.createOscillator(); vib.frequency.setValueAtTime(11, t); vib.frequency.linearRampToValueAtTime(7, t + dur);
    const vg = ctx.createGain(); vg.gain.value = f0 * 0.09; vib.connect(vg).connect(o.frequency);
    const e = ctx.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(0.22, t + 0.06); e.gain.setValueAtTime(0.2, t + dur * 0.6); e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    for (const [f, q, a] of [[1100, 5, 1], [2500, 6, 0.6], [700, 4, 0.5]]) {
        const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q;
        const ga = ctx.createGain(); ga.gain.value = a;
        o.connect(b).connect(ga).connect(e);
    }
    e.connect(g);
    o.start(t); vib.start(t); o.stop(t + dur + 0.05); vib.stop(t + dur + 0.05);
    burst(g, t + dur, 0.25, 'bandpass', 900, 1, 0.15);   // the snort after
}
// a man's voice: a buzz shaped by the mouth's two formants, for shouts and for talk
const VOWELS = [[800, 1200], [400, 2000], [350, 800], [600, 1700], [300, 2300]];
function voice(g, t, dur, pitch, vowel, gain, rise = 1.1) {
    const o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(pitch, t); o.frequency.linearRampToValueAtTime(pitch * rise, t + dur * 0.3); o.frequency.exponentialRampToValueAtTime(pitch * 0.8, t + dur);
    const e = ctx.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(gain, t + 0.04); e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    for (const [f, a] of [[vowel[0], 1], [vowel[1], 0.5]]) {
        const b = ctx.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 7;
        const ga = ctx.createGain(); ga.gain.value = a;
        o.connect(b).connect(ga).connect(e);
    }
    e.connect(g); o.start(t); o.stop(t + dur + 0.05);
}
export function shout(x, z) {                  // a battle cry
    const g = place(x, z, 50); if (!g) return;
    const t = ctx.currentTime + Math.random() * 0.2;
    voice(g, t, 0.45 + Math.random() * 0.35, 150 + Math.random() * 70, VOWELS[Math.random() < 0.6 ? 0 : 3], 0.5, 1.25);
    burst(g, t, 0.3, 'bandpass', 1500, 0.8, 0.05);
}
export function talk(x, z) {                   // people talking: a few syllables, not words
    const g = place(x, z, 24); if (!g) return;
    let t = ctx.currentTime;
    const pitch = 110 + Math.random() * 60, n = 3 + (Math.random() * 4 | 0);
    for (let i = 0; i < n; i++) { const d = 0.08 + Math.random() * 0.1; voice(g, t, d, pitch * (0.9 + Math.random() * 0.25), VOWELS[Math.random() * VOWELS.length | 0], 0.12, 1.05); t += d + 0.02 + Math.random() * 0.05; }
}
export function groan(x, z) {
    const g = place(x, z, 40); if (!g) return;
    voice(g, ctx.currentTime, 0.6, 130 + Math.random() * 40, VOWELS[2], 0.3, 0.9);
}
export function twang(x, z) {                  // a ballista's cord let go
    const g = place(x, z, 50); if (!g) return;
    const t = ctx.currentTime;
    tone(g, t, 0.5, 'triangle', 140, 90, 0.4, 0.002);
    tone(g, t, 0.25, 'sawtooth', 320, 180, 0.12, 0.002);
    burst(g, t + 0.02, 0.35, 'bandpass', 1800, 1, 0.12).frequency.exponentialRampToValueAtTime(600, t + 0.35);
}
export function launch(x, z) {                 // a mangonel's arm swinging up
    const g = place(x, z, 55); if (!g) return;
    const t = ctx.currentTime;
    creak(x, z);
    burst(g, t + 0.15, 0.5, 'bandpass', 700, 0.8, 0.25).frequency.exponentialRampToValueAtTime(250, t + 0.6);
    tone(g, t + 0.45, 0.35, 'sine', 90, 45, 0.5, 0.004);   // the arm hitting the stop beam
    burst(g, t + 0.45, 0.12, 'lowpass', 700, 0.7, 0.3);
}
export function crash(x, z) {                  // a stone landing: a deep thud and a rattle of earth
    const g = place(x, z, 60); if (!g) return;
    const t = ctx.currentTime;
    tone(g, t, 0.6, 'sine', 70, 32, 0.9, 0.003);
    burst(g, t, 0.5, 'lowpass', 900, 0.6, 0.6);
    for (let i = 0; i < 6; i++) burst(g, t + 0.05 + Math.random() * 0.4, 0.05, 'bandpass', 1500 + Math.random() * 2000, 1, 0.15);
}
