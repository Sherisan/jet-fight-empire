// Synthesized sound kit, battle ambience and cinematic score (Web Audio). No audio files needed.
const KEY = 'jetfightempire.v1.muted';
const MUSIC_KEY = 'jetfightempire.v1.music';
const VOL_KEY = 'jetfightempire.v1.volume';

let ctx = null, master = null, sfxBus = null, musicBus = null, noiseBuf = null;
let muted = false, musicOn = true, volume = 0.8;
try {
  muted = localStorage.getItem(KEY) === '1';
  musicOn = localStorage.getItem(MUSIC_KEY) !== '0';
  const v = parseFloat(localStorage.getItem(VOL_KEY));
  if (Number.isFinite(v)) volume = Math.min(1, Math.max(0, v));
} catch {}
const listeners = new Set();
const emit = () => listeners.forEach((l) => l());
const save = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

function ac() {
  if (!ctx) {
    try {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.ratio.value = 4;
      master = ctx.createGain();
      sfxBus = ctx.createGain();
      musicBus = ctx.createGain();
      sfxBus.connect(master);
      musicBus.connect(master);
      master.connect(comp).connect(ctx.destination);
      applyLevels();
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      music._start();
    } catch { ctx = null; return null; }
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function applyLevels() {
  if (!ctx) return;
  const t = ctx.currentTime;
  master.gain.setTargetAtTime(muted ? 0 : volume, t, 0.05);
  musicBus.gain.setTargetAtTime(musicOn ? 0.45 : 0, t, 0.1);
  sfxBus.gain.setTargetAtTime(1, t, 0.05);
}

// Browsers only allow audio after a user gesture: call this from any click.
export function unlockAudio() { ac(); }

const live = () => ctx && ctx.state === 'running' && !muted;
const mtof = (n) => 440 * Math.pow(2, (n - 69) / 12);
const now = () => ctx.currentTime;

// One shaped oscillator note.
function voice(t, { type = 'sine', freq = 440, to = null, dur = 0.15, gain = 0.07, attack = 0.008, filter = null, bus = sfxBus, detune = 0 }) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.detune.value = detune;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let node = o;
  if (filter) {
    const f = ctx.createBiquadFilter();
    f.type = filter.type || 'lowpass';
    f.Q.value = filter.q ?? 0.8;
    f.frequency.setValueAtTime(filter.freq, t);
    if (filter.to) f.frequency.exponentialRampToValueAtTime(filter.to, t + dur);
    node.connect(f);
    node = f;
  }
  node.connect(g).connect(bus);
  o.start(t);
  o.stop(t + dur + 0.05);
}

// A burst of filtered noise.
function hiss(t, { dur = 0.3, gain = 0.1, type = 'lowpass', freq = 900, to = null, q = 0.8, bus = sfxBus, attack = 0.004 }) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.Q.value = q;
  f.frequency.setValueAtTime(freq, t);
  if (to) f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(bus);
  src.start(t, Math.random() * 1.5);
  src.stop(t + dur + 0.05);
}

// Rate-limit busy effects so a big dogfight doesn't turn into noise.
const lastAt = {};
const gate = (name, gap) => {
  const t = now();
  if (lastAt[name] && t - lastAt[name] < gap) return false;
  lastAt[name] = t;
  return true;
};

export const sfx = {
  bet() {
    if (!live()) return;
    const t = now();
    voice(t, { type: 'triangle', freq: 660, dur: 0.06, gain: 0.08 });
    voice(t + 0.05, { type: 'triangle', freq: 990, dur: 0.08, gain: 0.07 });
    hiss(t, { dur: 0.05, gain: 0.05, type: 'highpass', freq: 5000 });
  },
  cancel() {
    if (!live()) return;
    voice(now(), { type: 'triangle', freq: 520, to: 260, dur: 0.16, gain: 0.07 });
  },
  tick() {
    if (!live()) return;
    const t = now();
    // cockpit warning beep
    voice(t, { type: 'square', freq: 1480, dur: 0.07, gain: 0.035, filter: { freq: 3200 } });
    voice(t, { type: 'sine', freq: 740, dur: 0.1, gain: 0.05 });
  },
  launch() {
    if (!live()) return;
    const t = now();
    // catapult slam, then the afterburner roars off the deck
    voice(t, { type: 'sine', freq: 110, to: 40, dur: 0.35, gain: 0.45 });
    hiss(t, { dur: 0.12, gain: 0.25, type: 'bandpass', freq: 1800, q: 1.2 });
    hiss(t + 0.05, { dur: 1.6, gain: 0.32, type: 'bandpass', freq: 300, to: 2800, q: 0.9, attack: 0.08 });
    voice(t + 0.05, { type: 'sawtooth', freq: 70, to: 210, dur: 1.4, gain: 0.07, filter: { freq: 900 } });
  },
  cash() {
    if (!live()) return;
    const t = now();
    hiss(t, { dur: 0.08, gain: 0.12, type: 'bandpass', freq: 3500, q: 2 });
    [1568, 2093, 2637].forEach((f, i) => voice(t + 0.07 + i * 0.05, { type: 'sine', freq: f, dur: 0.6, gain: 0.08 }));
    [3136, 4186].forEach((f, i) => voice(t + 0.1 + i * 0.04, { type: 'triangle', freq: f, dur: 0.35, gain: 0.03 }));
    for (let i = 0; i < 6; i++) voice(t + 0.2 + i * 0.045, { type: 'square', freq: 2400 + Math.random() * 1600, dur: 0.05, gain: 0.015, filter: { freq: 6000 } });
  },
  crash() {
    if (!live()) return;
    const t = now();
    // missile hit: big blast, then the jet spirals down into the sea
    hiss(t, { dur: 1.6, gain: 0.6, freq: 3200, to: 70 });
    voice(t, { type: 'sine', freq: 110, to: 26, dur: 1.2, gain: 0.6 });
    voice(t + 0.1, { type: 'sawtooth', freq: 900, to: 140, dur: 1.4, gain: 0.05, filter: { freq: 1600 } });
    hiss(t + 1.3, { dur: 0.7, gain: 0.25, type: 'bandpass', freq: 900, to: 200, q: 0.6 });
  },
  lose() {
    if (!live()) return;
    const t = now() + 0.25;
    [392, 370, 349, 311].forEach((f, i) => voice(t + i * 0.16, { type: 'triangle', freq: f, dur: 0.22, gain: 0.05 }));
  },
  missile() {
    if (!live() || !gate('missile', 0.12)) return;
    const t = now();
    hiss(t, { dur: 0.45, gain: 0.12, type: 'bandpass', freq: 3500, to: 900, q: 1.4, attack: 0.01 });
    voice(t, { type: 'sawtooth', freq: 520, to: 180, dur: 0.35, gain: 0.025, filter: { freq: 2000 } });
  },
  boom() {
    if (!live() || !gate('boom', 0.08)) return;
    const t = now();
    hiss(t, { dur: 0.7, gain: 0.3, freq: 2200, to: 90 });
    voice(t, { type: 'sine', freq: 90, to: 35, dur: 0.5, gain: 0.35 });
  },
  sink() {
    if (!live()) return;
    const t = now();
    // ship blows up, then hull groans and water rushes in
    hiss(t, { dur: 1.1, gain: 0.4, freq: 1600, to: 60 });
    voice(t, { type: 'sine', freq: 70, to: 24, dur: 1.0, gain: 0.5 });
    voice(t + 0.35, { type: 'sawtooth', freq: 95, to: 55, dur: 1.2, gain: 0.05, filter: { freq: 400 } });
    hiss(t + 0.5, { dur: 1.4, gain: 0.12, type: 'bandpass', freq: 600, to: 250, q: 0.5, attack: 0.2 });
  },
  flares() {
    if (!live() || !gate('flares', 0.3)) return;
    const t = now();
    for (let i = 0; i < 4; i++) {
      hiss(t + i * 0.06, { dur: 0.1, gain: 0.12, type: 'bandpass', freq: 2600, q: 2 });
      voice(t + i * 0.06, { type: 'square', freq: 900 - i * 80, dur: 0.05, gain: 0.025, filter: { freq: 2400 } });
    }
    hiss(t + 0.05, { dur: 0.8, gain: 0.08, type: 'highpass', freq: 3000, to: 1500 });
  },
  thunder() {
    if (!live() || !gate('thunder', 1.2)) return;
    const t = now();
    hiss(t, { dur: 0.25, gain: 0.25, type: 'highpass', freq: 1500 });
    hiss(t + 0.05, { dur: 2.4, gain: 0.35, freq: 420, to: 60, attack: 0.15 });
    voice(t + 0.1, { type: 'sine', freq: 55, to: 30, dur: 1.8, gain: 0.25, attack: 0.2 });
  },
  bombDrop() {
    if (!live() || !gate('bomb', 0.4)) return;
    const t = now();
    // release clunk, then the falling whistle
    voice(t, { type: 'triangle', freq: 180, to: 90, dur: 0.08, gain: 0.08 });
    voice(t + 0.05, { type: 'sine', freq: 1900, to: 520, dur: 1.0, gain: 0.035, attack: 0.1 });
  },
  flak() {
    if (!live() || !gate('flak', 0.18)) return;
    const t = now();
    hiss(t, { dur: 0.22, gain: 0.11, freq: 1400, to: 200 });
    voice(t, { type: 'sine', freq: 160, to: 70, dur: 0.15, gain: 0.08 });
  },
};

/* ───────── Soundtrack ───────── */
// Cinematic war score in D minor, played in a big hall (reverb): string
// ostinato, war drums, a horn theme and a choir that build zone by zone as the
// multiplier climbs. Under the music runs a battle soundscape: sea swell, wind
// that rises in the storm, the carrier deck hum before launch and distant
// artillery rumbling across the water.

const CHORDS = [
  { root: 38, tri: [62, 65, 69] }, // Dm
  { root: 34, tri: [58, 62, 65] }, // Bb
  { root: 41, tri: [60, 65, 69] }, // F
  { root: 36, tri: [60, 64, 67] }, // C
  { root: 38, tri: [62, 65, 69] }, // Dm
  { root: 34, tri: [58, 62, 65] }, // Bb
  { root: 36, tri: [60, 64, 67] }, // C
  { root: 33, tri: [61, 64, 69] }, // A
];
// string ostinato: which chord tone plays on each 16th
const OST = [0, 0, 2, 0, 1, 0, 2, 1, 0, 0, 2, 0, 1, 2, 1, 2];
// heroic horn theme over the 8 bars: [bar, 16th, note, length in 16ths]
const THEME = [
  [0, 0, 62, 8], [0, 8, 69, 8],
  [1, 0, 70, 6], [1, 6, 69, 2], [1, 8, 67, 8],
  [2, 0, 65, 8], [2, 8, 69, 8],
  [3, 0, 67, 12], [3, 12, 64, 4],
  [4, 0, 62, 8], [4, 8, 74, 8],
  [5, 0, 72, 4], [5, 4, 70, 4], [5, 8, 69, 8],
  [6, 0, 67, 8], [6, 8, 64, 8],
  [7, 0, 61, 8], [7, 8, 64, 4], [7, 12, 69, 4],
];
// the carrier's call to launch, while bets are placed
const FANFARE = [[0, 62, 3], [3, 62, 1], [4, 69, 4], [8, 67, 3], [11, 65, 1], [12, 69, 4]];

// A held note with a soft swell and release, optional vibrato (horns, strings, choir).
function sustain(t, { freq, dur, gain, attack = 0.1, release = 0.25, type = 'sawtooth', cutoff = 1400, q = 0.7, detune = 0, vibrato = 0, bus = musicBus, formant = 0 }) {
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = freq;
  o.detune.value = detune;
  let lfo = null;
  if (vibrato) {
    lfo = ctx.createOscillator();
    lfo.frequency.value = 5 + Math.random() * 0.6;
    const depth = ctx.createGain();
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(vibrato, t + Math.min(dur * 0.6, 0.5));
    lfo.connect(depth).connect(o.detune);
  }
  const f = ctx.createBiquadFilter();
  f.type = formant ? 'bandpass' : 'lowpass';
  f.frequency.value = formant || cutoff;
  f.Q.value = formant ? 2.2 : q;
  const g = ctx.createGain();
  const end = t + Math.max(dur, attack + 0.02);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + attack);
  g.gain.setValueAtTime(gain, Math.max(t + attack, end - release));
  g.gain.linearRampToValueAtTime(0, end);
  o.connect(f).connect(g).connect(bus);
  o.start(t);
  o.stop(end + 0.05);
  if (lfo) { lfo.start(t); lfo.stop(end + 0.05); }
}

// Hall reverb: a decaying burst of stereo noise as the impulse response.
function makeHall(seconds) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2);
  }
  return ir;
}

// A looping filtered-noise bed with a slow swell (sea, wind).
function noiseBed({ type, freq, q, gain, lfoRate, lfoDepth }) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.value = gain;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = lfoRate;
  const lg = ctx.createGain();
  lg.gain.value = lfoDepth;
  lfo.connect(lg).connect(g.gain);
  src.connect(f).connect(g).connect(sfxBus);
  src.start(0, Math.random() * 1.5);
  lfo.start();
  return { g, f };
}

export const music = (() => {
  let mode = 'off';
  let mult = 1;
  let step = 0, bar = 0, nextTime = 0, timer = null;
  let engine = null, amb = null, lastLvl = 1, nextBoom = 0, hall = null;

  const level = () => (mult >= 50 ? 5 : mult >= 10 ? 4 : mult >= 5 ? 3 : mult >= 2 ? 2 : 1);
  const bpm = () => (mode === 'running' ? 112 + level() * 6 : 96);

  // instruments
  function strings(t, n, len, g = 0.05) {
    for (const d of [-9, 9]) sustain(t, { freq: mtof(n), dur: len, gain: g, attack: 0.008, release: len * 0.6, cutoff: 2600, q: 0.9, detune: d });
  }
  function lowStrings(t, n, len, g = 0.06) {
    for (const d of [-6, 6]) sustain(t, { freq: mtof(n), dur: len, gain: g, attack: 0.35, release: 0.6, cutoff: 900, detune: d, vibrato: 4 });
  }
  function horn(t, n, len, g = 0.075) {
    sustain(t, { freq: mtof(n), dur: len, gain: g, attack: 0.07, release: 0.18, cutoff: 1300, q: 1.2, vibrato: 9 });
    sustain(t, { freq: mtof(n), dur: len, gain: g * 0.5, attack: 0.07, release: 0.18, type: 'triangle', cutoff: 2000 });
  }
  function choir(t, notes, len, g = 0.03) {
    notes.forEach((n) => {
      for (const [d, fm] of [[-7, 750], [7, 1150]]) sustain(t, { freq: mtof(n), dur: len, gain: g, attack: 0.7, release: 0.9, type: 'sawtooth', detune: d, vibrato: 7, formant: fm });
    });
  }
  function taiko(t, g = 0.8) {
    voice(t, { freq: 96, to: 46, dur: 0.6, gain: g, bus: musicBus });
    hiss(t, { dur: 0.22, gain: g * 0.35, freq: 420, to: 120, bus: musicBus });
  }
  function timpani(t, n, g = 0.55) {
    voice(t, { freq: mtof(n) * 1.02, to: mtof(n), dur: 1.4, gain: g, bus: musicBus });
    hiss(t, { dur: 0.1, gain: g * 0.2, freq: 900, to: 300, bus: musicBus });
  }
  function snare(t, g = 0.12) {
    hiss(t, { dur: 0.12, gain: g, type: 'bandpass', freq: 2100, q: 0.8, bus: musicBus });
    voice(t, { type: 'triangle', freq: 210, to: 160, dur: 0.06, gain: g * 0.4, bus: musicBus });
  }
  function cymbal(t, swell = false) {
    hiss(t, { dur: swell ? 1.6 : 2.2, gain: swell ? 0.09 : 0.11, type: 'highpass', freq: 5200, attack: swell ? 1.2 : 0.005, bus: musicBus });
  }

  function schedule(t) {
    const ch = CHORDS[bar % 8];
    const s16 = 60 / bpm() / 4;
    if (mode === 'betting') {
      // tension on the deck: pulsing low strings, a military snare roll and the launch fanfare
      if (step % 2 === 0) strings(t, ch.root + 12, s16 * 1.5, 0.035);
      if (step === 0) lowStrings(t, ch.root, s16 * 16, 0.05);
      if (step % 2 === 0 || bar % 2 === 1) snare(t, step % 4 === 0 ? 0.09 : 0.045);
      if (step === 0) taiko(t, 0.45);
      if (bar % 2 === 1) for (const [s, n, l] of FANFARE) if (s === step) horn(t, n, s16 * l, 0.06);
    } else if (mode === 'running') {
      const lvl = level();
      if (lvl > lastLvl) { cymbal(t, true); timpani(t + s16 * 4, ch.root + 12, 0.6); }
      lastLvl = lvl;
      // driving string ostinato, doubled an octave up from the fleet onwards
      strings(t, ch.tri[OST[step]] - 12, s16 * 0.9, 0.042);
      if (lvl >= 3) strings(t, ch.tri[OST[step]], s16 * 0.9, 0.026);
      if (step === 0) lowStrings(t, ch.root, s16 * 16, 0.055);
      // war drums
      const hits = lvl >= 3 ? [0, 3, 6, 8, 11, 14] : lvl >= 2 ? [0, 6, 8] : [0, 8];
      if (hits.includes(step)) taiko(t, step === 0 ? 0.85 : 0.6);
      if (lvl >= 2 && (step === 4 || step === 12)) snare(t, 0.1);
      if (lvl >= 4 && bar % 2 === 1 && step >= 12) snare(t, 0.08);
      if (lvl >= 4 && step === 0) timpani(t, ch.root + 12, 0.4);
      if (lvl >= 3 && step === 0 && bar % 4 === 0) cymbal(t);
      // the horn theme from the dogfight, an octave up for the night raid
      if (lvl >= 2) for (const [b, s, n, l] of THEME) if (b === bar % 8 && s === step) horn(t, n + (lvl >= 5 ? 12 : 0), s16 * l);
      // choir over the storm and the night
      if (lvl >= 4 && step === 0) choir(t, lvl >= 5 ? ch.tri.map((n) => n + 12) : ch.tri, s16 * 16, lvl >= 5 ? 0.028 : 0.024);
    }
    step = (step + 1) % 16;
    if (step === 0) bar++;
    return s16;
  }

  // distant artillery rolling across the water
  function rumble() {
    if (!live() || mode === 'off') return;
    const t = now();
    const far = 0.5 + Math.random() * 0.5;
    voice(t, { freq: 52 + Math.random() * 14, to: 28, dur: 1.4, gain: 0.16 * far, attack: 0.04 });
    hiss(t, { dur: 1.6, gain: 0.12 * far, freq: 380, to: 70, attack: 0.05 });
    const lvl = mode === 'running' ? level() : 0;
    nextBoom = t + (mode === 'running' ? (1.6 + Math.random() * 3) / (1 + lvl * 0.25) : 4 + Math.random() * 5);
  }

  function tick() {
    if (!ctx || ctx.state !== 'running' || mode === 'off') return;
    if (now() >= nextBoom) rumble();
    if (mode === 'crashed') return;
    if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.05;
    while (nextTime < ctx.currentTime + 0.12) nextTime += schedule(nextTime);
  }

  function stopLoop(node) {
    if (!node) return;
    const t = ctx.currentTime;
    node.g.gain.setTargetAtTime(0.0001, t, 0.08);
    node.srcs.forEach((s) => { try { s.stop(t + 0.5); } catch {} });
  }

  // Jet engine: a roaring noise band and a turbine whine that rise with the multiplier.
  function startEngine() {
    if (engine || !ctx) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 600;
    f.Q.value = 0.7;
    const rumbleF = ctx.createBiquadFilter();
    rumbleF.type = 'lowpass';
    rumbleF.frequency.value = 160;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = 140;
    const of = ctx.createBiquadFilter();
    of.type = 'lowpass';
    of.frequency.value = 600;
    const g = ctx.createGain();
    g.gain.value = 0.0001;
    g.gain.setTargetAtTime(0.045, ctx.currentTime, 0.3);
    const rg = ctx.createGain();
    rg.gain.value = 0.9;
    src.connect(f).connect(g);
    src.connect(rumbleF).connect(rg).connect(g);
    o.connect(of).connect(g);
    g.connect(sfxBus);
    src.start();
    o.start();
    engine = { g, f, o, srcs: [src, o] };
  }

  // The always-on bed: sea, wind and the carrier's deck hum.
  function startAmbience() {
    if (amb || !ctx) return;
    const sea = noiseBed({ type: 'lowpass', freq: 420, q: 0.6, gain: 0.05, lfoRate: 0.09, lfoDepth: 0.035 });
    const wind = noiseBed({ type: 'bandpass', freq: 900, q: 0.5, gain: 0.012, lfoRate: 0.05, lfoDepth: 0.01 });
    const hum = ctx.createGain();
    hum.gain.value = 0.0001;
    for (const [fq, gg] of [[55, 0.6], [110, 0.25], [165, 0.1]]) {
      const o = ctx.createOscillator();
      o.frequency.value = fq;
      const og = ctx.createGain();
      og.gain.value = gg;
      o.connect(og).connect(hum);
      o.start();
    }
    const hf = ctx.createBiquadFilter();
    hf.type = 'lowpass';
    hf.frequency.value = 220;
    hum.connect(hf).connect(sfxBus);
    amb = { sea, wind, hum };
  }

  // Hall reverb on the music, a touch on the effects too.
  function startHall() {
    if (hall || !ctx) return;
    const conv = ctx.createConvolver();
    conv.buffer = makeHall(2.8);
    const wet = ctx.createGain();
    wet.gain.value = 0.34;
    musicBus.connect(conv);
    const sfxSend = ctx.createGain();
    sfxSend.gain.value = 0.25;
    sfxBus.connect(sfxSend).connect(conv);
    conv.connect(wet).connect(master);
    hall = conv;
  }

  function stinger() {
    const t = ctx.currentTime + 0.05;
    timpani(t, 38, 0.8);
    taiko(t, 0.9);
    cymbal(t);
    [[50, 57, 62], [49, 56, 61]].forEach((c, i) => c.forEach((n) => horn(t + 0.25 + i * 0.45, n, i ? 1.6 : 0.42, 0.06)));
    lowStrings(t + 0.25, 26, 2.4, 0.09);
  }

  function apply(prev) {
    if (!ctx || ctx.state !== 'running') return;
    startHall();
    startAmbience();
    if (amb) amb.hum.gain.setTargetAtTime(mode === 'betting' ? 0.05 : 0.0001, ctx.currentTime, 0.6);
    if (mode === 'running') startEngine(); else { stopLoop(engine); engine = null; }
    if (mode === 'running' && prev !== 'running') { step = 0; bar = 0; lastLvl = 1; nextTime = ctx.currentTime + 0.05; }
    if (mode === 'betting' && prev !== 'betting') { step = 0; bar = 0; nextTime = ctx.currentTime + 0.05; }
    if (mode === 'crashed' && prev === 'running' && musicOn && !muted) stinger();
  }

  return {
    setMode(m) {
      if (m === mode) return;
      const prev = mode;
      mode = m;
      if (m !== 'running') mult = 1;
      apply(prev);
    },
    setMult(m) {
      mult = m;
      if (!ctx) return;
      const k = Math.min(1, Math.log(Math.max(1, m)) / Math.log(20));
      const t = ctx.currentTime;
      if (engine) {
        engine.f.frequency.setTargetAtTime(600 + k * 1500, t, 0.3);
        engine.o.frequency.setTargetAtTime(140 + k * 160, t, 0.3);
      }
      // the wind picks up into the storm front
      if (amb) {
        const storm = m >= 10 ? 1 : m >= 5 ? 0.5 : 0;
        amb.wind.g.gain.setTargetAtTime(0.012 + storm * 0.03, t, 1);
        amb.wind.f.frequency.setTargetAtTime(900 + storm * 500, t, 1);
      }
    },
    _start() {
      if (!timer) timer = setInterval(tick, 25);
      if (ctx) ctx.addEventListener?.('statechange', () => apply(null));
      apply(null);
    },
  };
})();

export const sound = {
  isMuted: () => muted,
  isMusicOn: () => musicOn,
  getVolume: () => volume,
  toggle() {
    muted = !muted;
    save(KEY, muted ? '1' : '0');
    if (!muted) ac();
    applyLevels();
    if (!muted) sfx.bet();
    emit();
  },
  toggleMusic() {
    musicOn = !musicOn;
    save(MUSIC_KEY, musicOn ? '1' : '0');
    ac();
    applyLevels();
    emit();
  },
  setVolume(v) {
    volume = Math.min(1, Math.max(0, v));
    save(VOL_KEY, String(volume));
    applyLevels();
    emit();
  },
  subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
};
