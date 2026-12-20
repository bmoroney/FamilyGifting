// All sound effects, synthesized with Web Audio (no audio files).
// One shared AudioContext: browsers limit how many can exist at once.

const MUTE_KEY = 'gift_exchange_muted';
let ctx: AudioContext | null = null;
let muted = localStorage.getItem(MUTE_KEY) === '1';

function audio(): AudioContext | null {
    if (muted) return null;
    if (!ctx) {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return null;
        ctx = new Ctor();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
}

export const isMuted = () => muted;

export function setMuted(value: boolean) {
    muted = value;
    localStorage.setItem(MUTE_KEY, value ? '1' : '0');
}

/** Short wooden click as a peg passes the pointer. */
export function tick() {
    const ac = audio();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1400, t);
    osc.frequency.exponentialRampToValueAtTime(200, t + 0.05);
    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.07);
}

/** One bell note: a sine plus a bright overtone, ringing out. */
function bell(ac: AudioContext, freq: number, start: number, length: number) {
    for (const [mult, vol] of [[1, 0.18], [2.76, 0.06], [5.4, 0.03]] as const) {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq * mult;
        gain.gain.setValueAtTime(0, start);
        gain.gain.linearRampToValueAtTime(vol, start + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.001, start + length);
        osc.connect(gain).connect(ac.destination);
        osc.start(start);
        osc.stop(start + length + 0.05);
    }
}

/** "Jingle bells, jingle bells, jingle all the way!" */
export function jingle() {
    const ac = audio();
    if (!ac) return;
    const E = 659.25, G = 783.99, C = 523.25, D = 587.33;
    const beat = 0.22;
    const notes: [number, number][] = [
        [E, 1], [E, 1], [E, 2],
        [E, 1], [E, 1], [E, 2],
        [E, 1], [G, 1], [C, 1.5], [D, 0.5], [E, 4],
    ];
    let t = ac.currentTime + 0.05;
    for (const [freq, beats] of notes) {
        bell(ac, freq, t, Math.max(0.4, beats * beat * 1.5));
        t += beats * beat;
    }
}

/** Rising whoosh while the wheel winds up. */
export function whoosh() {
    const ac = audio();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.exponentialRampToValueAtTime(900, t + 0.5);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.05, t + 0.2);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + 0.65);
}

// ---------------------------------------------------------------------------
// Background music: a music-box "Jingle Bells" chorus (public domain) on loop,
// with a bass line and sleigh-bell shakes. Scheduled a little ahead of time.

const BEAT = 0.3; // seconds per beat
const N = { C3: 130.81, D3: 146.83, F3: 174.61, G3: 196.0, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99 };
const { C5, D5, E5, F5, G5 } = N;

// [frequency, beats]
const MELODY: [number, number][] = [
    [E5, 1], [E5, 1], [E5, 2], [E5, 1], [E5, 1], [E5, 2], [E5, 1], [G5, 1], [C5, 1.5], [D5, 0.5], [E5, 4],
    [F5, 1], [F5, 1], [F5, 1.5], [F5, 0.5], [F5, 1], [E5, 1], [E5, 1], [E5, 0.5], [E5, 0.5],
    [E5, 1], [D5, 1], [D5, 1], [E5, 1], [D5, 2], [G5, 2],
    [E5, 1], [E5, 1], [E5, 2], [E5, 1], [E5, 1], [E5, 2], [E5, 1], [G5, 1], [C5, 1.5], [D5, 0.5], [E5, 4],
    [F5, 1], [F5, 1], [F5, 1], [F5, 1], [F5, 1], [E5, 1], [E5, 1], [E5, 0.5], [E5, 0.5],
    [G5, 1], [G5, 1], [F5, 1], [D5, 1], [C5, 4],
];
// One bass root per bar (4 beats), played on beats 1 and 3.
const BASS = [N.C3, N.C3, N.C3, N.C3, N.F3, N.C3, N.D3, N.G3, N.C3, N.C3, N.C3, N.C3, N.F3, N.C3, N.G3, N.C3];
const LOOP_BEATS = MELODY.reduce((sum, [, b]) => sum + b, 0); // 64

let music: { gain: GainNode; timer: number; nextLoop: number } | null = null;
let noise: AudioBuffer | null = null;

function musicNote(ac: AudioContext, out: AudioNode, freq: number, start: number, length: number, vol: number, type: OscillatorType) {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, start + length);
    osc.connect(gain).connect(out);
    osc.start(start);
    osc.stop(start + length + 0.05);
}

function sleighBells(ac: AudioContext, out: AudioNode, start: number) {
    if (!noise) {
        noise = ac.createBuffer(1, ac.sampleRate * 0.2, ac.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const src = ac.createBufferSource();
    src.buffer = noise;
    const filter = ac.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 7000;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.12, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.15);
    src.connect(filter).connect(gain).connect(out);
    src.start(start);
}

function scheduleLoop(ac: AudioContext, out: AudioNode, t0: number) {
    let t = t0;
    for (const [freq, beats] of MELODY) {
        musicNote(ac, out, freq, t, Math.max(0.35, beats * BEAT * 1.4), 0.12, 'sine');
        musicNote(ac, out, freq * 2, t, 0.25, 0.03, 'triangle'); // music-box sparkle
        t += beats * BEAT;
    }
    BASS.forEach((freq, bar) => {
        for (const beat of [0, 2]) musicNote(ac, out, freq, t0 + (bar * 4 + beat) * BEAT, BEAT * 1.8, 0.1, 'triangle');
    });
    for (let beat = 1; beat < LOOP_BEATS; beat += 2) sleighBells(ac, out, t0 + beat * BEAT);
}

/** Start the background music (no-op if muted or already playing). */
export function startMusic() {
    const ac = audio();
    if (!ac || music) return;
    const gain = ac.createGain();
    gain.gain.value = 0.8;
    gain.connect(ac.destination);
    const state = { gain, timer: 0, nextLoop: ac.currentTime + 0.1 };
    // Keep one loop queued ahead; a timer tops it up.
    const pump = () => {
        if (ac.currentTime > state.nextLoop - 2) {
            scheduleLoop(ac, gain, state.nextLoop);
            state.nextLoop += LOOP_BEATS * BEAT;
        }
    };
    pump();
    state.timer = window.setInterval(pump, 500);
    music = state;
}

/** Fade the background music out. */
export function stopMusic() {
    if (!music || !ctx) return;
    const { gain, timer } = music;
    window.clearInterval(timer);
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
    setTimeout(() => gain.disconnect(), 1500);
    music = null;
}

/** True until the browser lets us play sound (it needs a tap or key press first). */
export const audioLocked = () => !ctx || ctx.state !== 'running';
