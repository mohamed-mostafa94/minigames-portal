// Sound for the battle: synthesised hooves and marching keyed to the animation phase,
// recorded sounds for blades, arrows and the approach drums. Everything runs through one
// master gain into a compressor used as a safety limiter, so nothing can clip the mix.

const SFX = 'sfx/';

export function createSound() {
    const AC = window.AudioContext || window.webkitAudioContext;
    const ctx = new AC();
    const master = ctx.createGain();
    const volume = 0.61;
    master.gain.value = volume;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -3; limiter.knee.value = 3; limiter.ratio.value = 12;
    limiter.attack.value = 0.002; limiter.release.value = 0.18;
    master.connect(limiter).connect(ctx.destination);

    let muted = false;
    const setMuted = v => { muted = v; master.gain.value = muted ? 0 : volume; return muted; };

    let nextContact = -1, nextFall = -1;
    let lastClash = -1;
    // Rate limits apply only to audio, not to damage or animation.
    function contactGain(t, strength) {
        if (t < nextContact) return 0;
        nextContact = t + 0.115;
        const swell = 0.70 + 0.30 * Math.cos(t * 0.87);
        return strength * swell;
    }

    // a short noise buffer, reused by every synthesised sound
    const noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.4), ctx.sampleRate);
    const nd = noise.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;

    // ---- synthesised: one hoof landing, and one boot landing
    function hoof(t, gain = 0.5, hard = 0.5) {
        markCue('hoof', t);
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
        markCue('bow-release', t);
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
    function thud(t, gain = 0.4, pitch = 1, paired = false) {
        if (!paired) {
            if (t < nextFall) return;
            nextFall = t + 0.13;
        }
        gain *= 0.47;
        markCue('impact-thud', t);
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

    // a blade going into a man: a short dull crack with no ring in it, and the weight of the
    // body behind it. A shield gets the recorded clash instead; steel on steel is the only
    // thing on this field that rings
    function bite(t, gain = 0.3, pitch = 1, heavy = 0) {
        gain = contactGain(t, gain * 0.55);
        if (!gain) return;
        markCue('impact-bite', t);
        const n = ctx.createBufferSource(); n.buffer = noise;
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass';
        bp.frequency.value = 1500 * pitch; bp.Q.value = 0.9;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, t);
        ng.gain.exponentialRampToValueAtTime(gain * (0.75 + 0.45 * heavy), t + 0.003);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.045 + 0.03 * heavy);
        n.connect(bp).connect(ng).connect(master); n.start(t); n.stop(t + 0.11);
        thud(t + 0.004, gain * (0.85 + 0.45 * heavy), 0.78 * pitch, true);
    }

    // ---- recorded sounds
    const files = {
        attack: [1, 2, 3, 4, 5, 6].map(i => `sword_attack_${i}.ogg`),
        clash: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `clash_${i}.ogg`),
        arrow: [1, 2, 3].map(i => `arrow_flight_0${i}.ogg`)
    };
    const buf = {};
    const ready = Promise.all(Object.entries(files).map(([k, list]) =>
        Promise.all(list.map(f => fetch(SFX + f).then(r => r.arrayBuffer())
            .then(a => ctx.decodeAudioData(a)).catch(() => null)))
            .then(list => { buf[k] = list.filter(Boolean); })
    )).then(() => Object.keys(buf).map(k => `${k}:${buf[k].length}`).join(' '));

    function play(kind, gain = 0.6, rate = 1, at) {
        const list = buf[kind];
        if (!list || !list.length) return null;
        let i = (Math.random() * list.length) | 0;
        if (kind === 'clash') {
            gain = contactGain(at ?? ctx.currentTime, gain * 0.54);
            if (!gain) return null;
            if (i === lastClash && list.length > 1) i = (i + 1) % list.length;
            lastClash = i;
        }
        const s = ctx.createBufferSource();
        s.buffer = list[i];
        s.playbackRate.value = rate * (0.94 + Math.random() * 0.12);
        const g = ctx.createGain(); g.gain.value = gain;
        s.connect(g).connect(master);
        markCue(kind === 'arrow' ? 'arrow-flight' : kind, at ?? ctx.currentTime);
        if (at === undefined) s.start(); else s.start(at);
        return s;
    }

    const recorded = {};
    let roundSources = new Set();
    const loading = {};
    for (const name of ['neigh','hooves','shout','talk']) {
        loading[name] = fetch(`${SFX}recorded-${name}.ogg`).then(r => r.ok ? r.arrayBuffer() : null)
            .then(a => a && ctx.decodeAudioData(a)).then(b => { if (b) recorded[name] = b; }).catch(() => {});
    }
    function recordedCue(name, gain, delay = 0) {
        if (!recorded[name]) {
            const pending = roundSources, until = performance.now() + 1400;
            loading[name]?.then(() => {
                if (pending === roundSources && recorded[name] && performance.now() < until) recordedCue(name, gain, delay);
            });
            return false;
        }
        const source = ctx.createBufferSource(), amp = ctx.createGain();
        source.buffer = recorded[name]; amp.gain.value = gain * 0.66;
        source.connect(amp).connect(master);
        roundSources.add(source);
        source.onended = () => { roundSources.delete(source); source.disconnect(); amp.disconnect(); };
        source.start(ctx.currentTime + delay);
        return true;
    }

    const DRUM_FADE = 0.18;
    let drumOpen = false, drumLocked = true, drum = null, drumRound = 0;
    const drumEvents = [];
    const cues = { approach: {}, battle: {} };
    function markCue(kind, t) {
        const bucket = drumLocked ? cues.battle : cues.approach;
        const rec = bucket[kind] || (bucket[kind] = { n: 0, first: +t.toFixed(3), last: 0 });
        rec.n++; rec.last = +t.toFixed(3);
    }
    function bird(t, gain = 0.031, scale = 1) {
        if (drumLocked) return;
        markCue('distant-bird', t);
        for (const [delay, pitch, length] of [[0, 1, 0.145], [0.182, 0.82, 0.20]]) {
            const a = t + delay, b = a + length;
            const osc = ctx.createOscillator(), amp = ctx.createGain();
            osc.type = 'triangle';
            const hz = 1560 * pitch * scale;
            osc.frequency.setValueAtTime(hz * 0.79, a);
            osc.frequency.exponentialRampToValueAtTime(hz * 1.10, a + length * 0.21);
            osc.frequency.exponentialRampToValueAtTime(hz * 0.64, b);
            amp.gain.setValueAtTime(0.0001, a);
            amp.gain.exponentialRampToValueAtTime(gain, a + length * 0.15);
            amp.gain.exponentialRampToValueAtTime(0.0001, b);
            osc.connect(amp).connect(master); osc.start(a); osc.stop(b + 0.01);
        }
    }
    function horseShift(t, gain) {
        if (drumLocked) return;
        markCue('horse-shift', t);
        hoof(t, gain, 0.32);
        const source = ctx.createBufferSource(), band = ctx.createBiquadFilter(), amp = ctx.createGain();
        source.buffer = noise;
        band.type = 'bandpass'; band.frequency.value = 225; band.Q.value = 0.70;
        amp.gain.setValueAtTime(0.0001, t);
        amp.gain.exponentialRampToValueAtTime(gain * 0.40, t + 0.018);
        amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.23);
        source.connect(band).connect(amp).connect(master);
        source.start(t); source.stop(t + 0.24);
    }
    const cueTimeline = () => JSON.parse(JSON.stringify(cues));
    const drumReady = fetch(SFX + 'drums_horde.ogg').then(r => {
        if (!r.ok) return null;
        return r.arrayBuffer().then(a => ctx.decodeAudioData(a));
    }).catch(() => null);
    function resetDrums() {
        for (const source of roundSources) { try { source.stop(); } catch {} }
        roundSources = new Set();
        nextContact = nextFall = -1; lastClash = -1;
        drumRound++;
        drumOpen = false;
        drumLocked = true;
        drumEvents.length = 0;
        cues.approach = {}; cues.battle = {};
        if (drum) { try { drum.source.stop(); } catch {} drum = null; }
    }
    function startDrums(getSimTime) {
        if (drumOpen) return;
        drumOpen = true;
        drumLocked = false;
        const token = {};
        const round = drumRound;
        drum = token;
        drumReady.then(buffer => {
            if (round !== drumRound || drum !== token || !drumOpen || drumLocked || !buffer) return;
            const source = ctx.createBufferSource(), gain = ctx.createGain();
            const t = ctx.currentTime;
            source.buffer = buffer; source.loop = true;
            gain.gain.setValueAtTime(0, t);
            gain.gain.linearRampToValueAtTime(0.37, t + 0.12);
            source.connect(gain).connect(master);
            token.source = source; token.gain = gain;
            source.onended = () => {
                if (drum === token) drum = null;
                source.disconnect(); gain.disconnect();
            };
            source.start(t);
            drumEvents.push({ event: 'drum-start', audio: t, sim: getSimTime() });
        });
    }
    function cutoffDrums(simTime, reason = 'first-contact') {
        if (drumLocked) return;
        drumLocked = true;
        const t = ctx.currentTime;
        const event = { event: reason, audio: t, sim: simTime, stopAt: null };
        if (drum?.source) {
            const param = drum.gain.gain;
            if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(t);
            else { const level = param.value; param.cancelScheduledValues(t); param.setValueAtTime(level, t); }
            param.linearRampToValueAtTime(0, t + DRUM_FADE);
            drum.source.stop(t + DRUM_FADE);
            event.stopAt = t + DRUM_FADE;
        }
        drumEvents.push(event);
    }
    const drumState = () => ({ locked: drumLocked, playing: !!drum?.source, events: drumEvents.slice() });

    // ---- distance falloff, so the far side of the field is quieter than the near
    const falloff = d => 1 / (1 + Math.max(0, d - 3) / 7);

    function resume() { if (ctx.state === 'suspended') ctx.resume(); return ctx.state; }

    // what the player actually hears, for the record: the master bus as a stream
    function tap() {
        const d = ctx.createMediaStreamDestination();
        master.connect(d);
        return d.stream;
    }

    return { ctx, ready, drumReady, resetDrums, startDrums, cutoffDrums, drumState, bird, horseShift, cueTimeline, recordedCue, resume, hoof, boot, bow, thud, bite, play, tap, setMuted, isMuted: () => muted, falloff };
}
