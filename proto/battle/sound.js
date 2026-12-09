// Sound for the battle: synthesised hooves and marching keyed to the animation phase,
// recorded CC0 sounds for blades, ambience and the horn. Everything runs through one
// master gain into a compressor used as a safety limiter, so nothing can clip the mix.

const SFX = 'sfx/';

export function createSound() {
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC();
    const master = ctx.createGain();
    master.gain.value = 0.85;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -3; limiter.knee.value = 3; limiter.ratio.value = 12;
    limiter.attack.value = 0.002; limiter.release.value = 0.18;
    master.connect(limiter).connect(ctx.destination);

    let muted = false;
    const setMuted = v => { muted = v; master.gain.value = muted ? 0 : 0.85; return muted; };

    // a short noise buffer, reused by every synthesised sound
    const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.4), ctx.sampleRate);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    // ---- synthesised: one hoof landing, and one boot landing
    function hoof(t, gain = 0.5, hard = 0.5) {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(120 + 40 * hard, t);
        o.frequency.exponentialRampToValueAtTime(48, t + 0.09);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gain, t + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
        o.connect(g).connect(master);
        o.start(t); o.stop(t + 0.16);

        const n = ctx.createBufferSource(); n.buffer = noise;
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
        bp.frequency.value = 700 + 900 * hard; bp.Q.value = 1.1;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, t);
        ng.gain.exponentialRampToValueAtTime(gain * 0.5, t + 0.004);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
        n.connect(bp).connect(ng).connect(master);
        n.start(t); n.stop(t + 0.12);
    }

    function boot(t, gain = 0.32) {
        const n = ctx.createBufferSource(); n.buffer = noise;
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, t);
        ng.gain.exponentialRampToValueAtTime(gain, t + 0.003);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
        n.connect(lp).connect(ng).connect(master);
        n.start(t); n.stop(t + 0.09);
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(95, t);
        o.frequency.exponentialRampToValueAtTime(55, t + 0.05);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gain * 0.5, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
        o.connect(g).connect(master); o.start(t); o.stop(t + 0.09);
    }

    // a bow release: the snap of the string, a low body thump, and a short twang
    function bow(t, gain = 0.5, pitch = 1) {
        const n = ctx.createBufferSource(); n.buffer = noise;
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
        bp.frequency.value = 1900 * pitch; bp.Q.value = 1.4;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, t);
        ng.gain.exponentialRampToValueAtTime(gain * 0.55, t + 0.003);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
        n.connect(bp).connect(ng).connect(master); n.start(t); n.stop(t + 0.07);
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(330 * pitch, t);
        o.frequency.exponentialRampToValueAtTime(150 * pitch, t + 0.09);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gain * 0.35, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
        o.connect(g).connect(master); o.start(t); o.stop(t + 0.15);
    }
    // an arrow landing: a dull thud with no ring, so a hit does not read as a sword clash
    function thud(t, gain = 0.4, pitch = 1) {
        const n = ctx.createBufferSource(); n.buffer = noise;
        const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700 * pitch;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, t);
        ng.gain.exponentialRampToValueAtTime(gain, t + 0.004);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
        n.connect(lp).connect(ng).connect(master); n.start(t); n.stop(t + 0.11);
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.setValueAtTime(110 * pitch, t);
        o.frequency.exponentialRampToValueAtTime(52 * pitch, t + 0.1);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gain * 0.8, t + 0.005);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
        o.connect(g).connect(master); o.start(t); o.stop(t + 0.14);
    }

    // ---- recorded sounds
    const files = {
        attack: [1, 2, 3, 4, 5, 6].map(i => `sword_attack_${i}.ogg`),
        clash: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `clash_${i}.ogg`),
        // the recorded ambience loop and the horn are both off at his request: no music, and the
        // percussion bed will be his own war drum file when it arrives

        arrow: [1, 2, 3].map(i => `arrow_flight_0${i}.ogg`)
    };
    const buf = {};
    const ready = Promise.all(Object.entries(files).map(([k, list]) =>
        Promise.all(list.map(f => fetch(SFX + f).then(r => r.arrayBuffer())
            .then(a => ctx.decodeAudioData(a)).catch(() => null)))
            .then(list => { buf[k] = list.filter(Boolean); })
    )).then(() => Object.keys(buf).map(k => `${k}:${buf[k].length}`).join(' '));

    function play(kind, gain = 0.6, rate = 1) {
        const list = buf[kind];
        if (!list || !list.length) return null;
        const s = ctx.createBufferSource();
        s.buffer = list[(Math.random() * list.length) | 0];
        s.playbackRate.value = rate * (0.94 + Math.random() * 0.12);
        const g = ctx.createGain(); g.gain.value = gain;
        s.connect(g).connect(master);
        s.start();
        return s;
    }

    // ---- war drums: the bed under the battle. Percussion only, no melody, no score, no
    // recorded loop. A deep membrane hit for the pulse, a tighter hit for the answering beats
    // and a dry wooden tick on the off-beats, scheduled a little ahead of the clock.
    function drumHit(c, dest, t, gain, pitch, tight) {
        const o = c.createOscillator(), g = c.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(150 * pitch, t);
        o.frequency.exponentialRampToValueAtTime(tight ? 62 : 40, t + (tight ? 0.10 : 0.20));
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + (tight ? 0.26 : 0.52));
        o.connect(g).connect(dest);
        o.start(t); o.stop(t + (tight ? 0.3 : 0.6));
        // the skin, not the tone: a short band of noise over the first few milliseconds
        const n = c.createBufferSource(), nb = c.createBuffer(1, Math.floor(c.sampleRate * 0.05), c.sampleRate);
        const d = nb.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
        n.buffer = nb;
        const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = tight ? 1400 : 380; bp.Q.value = 0.9;
        const ng = c.createGain(); ng.gain.value = gain * (tight ? 0.5 : 0.32);
        n.connect(bp).connect(ng).connect(dest);
        n.start(t); n.stop(t + 0.06);
    }
    // one bar is 3.6 s: deep, answer, answer, deep, and two off-beat ticks
    const DRUM_BAR = 3.6;
    const DRUM_STEPS = [
        [0.00, 1.00, 0.78, 0],
        [0.90, 0.55, 1.00, 1],
        [1.80, 0.60, 0.92, 0],
        [2.25, 0.42, 1.05, 1],
        [2.70, 0.86, 0.82, 0],
        [3.15, 0.34, 1.20, 1]
    ];
    function scheduleDrums(c, dest, from, to, level) {
        for (let bar = Math.floor(from / DRUM_BAR); bar * DRUM_BAR < to; bar++) {
            for (const [at, g, pitch, tight] of DRUM_STEPS) {
                const t = bar * DRUM_BAR + at;
                if (t >= from && t < to) drumHit(c, dest, t, g * level, pitch, tight);
            }
        }
    }
    let ambGain = null, drumTimer = null, drumNext = 0;
    // Held: the synthesised bed was rejected as "still musical", so nothing plays under the battle
    // until his war drum file arrives. The synthesis stays for the offline sample renderer only.
    const DRUM_BED_SYNTH = false;
    function ambience(on = true, level = 0.5) {
        if (!DRUM_BED_SYNTH) return false;
        if (!ambGain) {
            ambGain = ctx.createGain(); ambGain.gain.value = 0; ambGain.connect(master);
        }
        if (on && !drumTimer) {
            drumNext = ctx.currentTime + 0.1;
            drumTimer = setInterval(() => {
                const to = ctx.currentTime + 0.35;
                if (to > drumNext) { scheduleDrums(ctx, ambGain, drumNext, to, level); drumNext = to; }
            }, 120);
        }
        if (!on && drumTimer) { clearInterval(drumTimer); drumTimer = null; }
        ambGain.gain.cancelScheduledValues(ctx.currentTime);
        ambGain.gain.setTargetAtTime(on ? level : 0, ctx.currentTime, 0.6);
        return on;
    }

    // ---- distance falloff, so the far side of the field is quieter than the near
    const falloff = d => 1 / (1 + Math.max(0, d - 3) / 7);

    // the horn opens the battle, and the bed ducks under it so the call is not buried
    // no horn: he asked for percussion only, so the battle opens on the drums themselves
    function horn() { return false; }

    // render the drum bed offline so the bed itself can be heard outside the game
    async function renderDrumsWav(seconds = 20, rate = 22050) {
        const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
        const oc = new OAC(1, Math.floor(rate * seconds), rate);
        const out = oc.createGain(); out.gain.value = 1; out.connect(oc.destination);
        scheduleDrums(oc, out, 0, seconds, 0.62);
        const rendered = await oc.startRendering();
        const data = rendered.getChannelData(0);
        const n = data.length, buf = new ArrayBuffer(44 + n * 2), dv = new DataView(buf);
        const ws = (o, str) => { for (let i = 0; i < str.length; i++) dv.setUint8(o + i, str.charCodeAt(i)); };
        ws(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); ws(8, 'WAVE'); ws(12, 'fmt ');
        dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
        dv.setUint32(24, rate, true); dv.setUint32(28, rate * 2, true); dv.setUint16(32, 2, true);
        dv.setUint16(34, 16, true); ws(36, 'data'); dv.setUint32(40, n * 2, true);
        for (let i = 0; i < n; i++) {
            const v = Math.max(-1, Math.min(1, data[i]));
            dv.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true);
        }
        const bytes = new Uint8Array(buf);
        let bin = '';
        for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 8192));
        return btoa(bin);
    }

    function resume() { if (ctx.state === 'suspended') ctx.resume(); return ctx.state; }

    return { ctx, ready, resume, hoof, boot, bow, thud, play, ambience, horn, renderDrumsWav, setMuted, isMuted: () => muted, falloff,
        getAmb: () => (ambGain ? +ambGain.gain.value.toFixed(3) : null) };
}
