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
        ambience: ['ambience_battle.ogg'],
        horn: ['horn_call.ogg'],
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

    // ---- ambience bed: one loop, faded in, low in the mix
    let amb = null, ambGain = null;
    function ambience(on = true, level = 0.16) {
        if (!buf.ambience || !buf.ambience.length) return false;
        if (!amb) {
            amb = ctx.createBufferSource();
            amb.buffer = buf.ambience[0]; amb.loop = true;
            ambGain = ctx.createGain(); ambGain.gain.value = 0;
            amb.connect(ambGain).connect(master);
            amb.start();
        }
        ambGain.gain.cancelScheduledValues(ctx.currentTime);
        ambGain.gain.setTargetAtTime(on ? level : 0, ctx.currentTime, 0.6);
        return on;
    }

    // ---- distance falloff, so the far side of the field is quieter than the near
    const falloff = d => 1 / (1 + Math.max(0, d - 3) / 7);

    // the horn opens the battle, and the bed ducks under it so the call is not buried
    function horn(level = 0.7) {
        const src = play('horn', level, 1);
        if (!src) return false;
        if (ambGain) {
            const t0 = ctx.currentTime, g = ambGain.gain;
            g.cancelScheduledValues(t0);
            g.setValueAtTime(g.value, t0);
            g.linearRampToValueAtTime(0.04, t0 + 0.15);
            g.setValueAtTime(0.04, t0 + 4.2);
            g.linearRampToValueAtTime(0.16, t0 + 5.2);
        }
        return true;
    }

    function resume() { if (ctx.state === 'suspended') ctx.resume(); return ctx.state; }

    return { ctx, ready, resume, hoof, boot, bow, thud, play, ambience, horn, setMuted, isMuted: () => muted, falloff,
        getAmb: () => (ambGain ? +ambGain.gain.value.toFixed(3) : null) };
}
