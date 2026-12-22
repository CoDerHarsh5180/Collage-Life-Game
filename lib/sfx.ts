// Chiptune sound effects, synthesized with Web Audio: no audio files to load, license or wait for.
// Browser-only and safe to import anywhere: every function is a no-op on the server or before the
// first user gesture (browsers keep audio locked until then).

type Wave = OscillatorType;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let muted = false;
const listeners = new Set<() => void>();

const MUTE_KEY = "omt-muted";
const VOLUME = 0.22;

if (typeof window !== "undefined") {
  try { muted = localStorage.getItem(MUTE_KEY) === "1"; } catch { /* private mode */ }
  // Audio may only start after a gesture: create (or resume) the context on the first one.
  const unlock = () => {
    if (!ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : VOLUME;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") void ctx.resume();
  };
  window.addEventListener("pointerdown", unlock, { capture: true });
  window.addEventListener("keydown", unlock, { capture: true });
}

export function isMuted(): boolean { return muted; }

export function setMuted(value: boolean): void {
  muted = value;
  try { localStorage.setItem(MUTE_KEY, value ? "1" : "0"); } catch { /* private mode */ }
  if (ctx && master) master.gain.setTargetAtTime(value ? 0 : VOLUME, ctx.currentTime, 0.02);
  listeners.forEach((l) => l());
}

/** For useSyncExternalStore. */
export function subscribeMuted(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function ready(): AudioContext | null {
  return ctx && master && !muted && ctx.state === "running" ? ctx : null;
}

/** One note: a frequency slide from `freq` to `to` with a short attack and exponential release. */
function tone(freq: number, dur: number, { wave = "square" as Wave, to = freq, at = 0, vol = 0.5 } = {}): void {
  const c = ready();
  if (!c) return;
  const t = c.currentTime + at;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(freq, t);
  if (to !== freq) osc.frequency.exponentialRampToValueAtTime(to, t + dur);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(master!);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

let noiseBuffer: AudioBuffer | null = null;

/** A burst of white noise through a filter: hats, munches, thumps. */
function noise(dur: number, { at = 0, vol = 0.3, freq = 4000, type = "highpass" as BiquadFilterType } = {}): void {
  const c = ready();
  if (!c) return;
  if (!noiseBuffer) {
    noiseBuffer = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const t = c.currentTime + at;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer;
  const filter = c.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  const gain = c.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(filter).connect(gain).connect(master!);
  src.start(t);
  src.stop(t + dur + 0.02);
}

/** Notes in a row, `step` seconds apart. */
function seq(freqs: number[], step: number, dur: number, opts: { wave?: Wave; vol?: number } = {}): void {
  freqs.forEach((f, i) => tone(f, dur, { ...opts, at: i * step }));
}

// Note frequencies (Hz), so the jingles read like music.
const N = {
  C4: 261.6, D4: 293.7, E4: 329.6, F4: 349.2, G4: 392.0, A4: 440.0, B4: 493.9,
  C5: 523.3, D5: 587.3, E5: 659.3, F5: 698.5, G5: 784.0, A5: 880.0, B5: 987.8,
  C6: 1046.5, E6: 1318.5, G6: 1568.0,
};

export const sfx = {
  click: () => tone(N.C6, 0.03, { vol: 0.12 }),
  coin: () => { tone(N.B5, 0.06, { vol: 0.3 }); tone(N.E6, 0.16, { at: 0.06, vol: 0.3 }); },
  goodReply: () => seq([N.E5, N.G5, N.C6], 0.05, 0.1, { wave: "triangle", vol: 0.5 }),
  cringe: () => tone(N.E4, 0.3, { wave: "sawtooth", to: N.C4, vol: 0.2 }),
  miss: () => { tone(N.A4, 0.35, { wave: "sawtooth", to: 110, vol: 0.3 }); noise(0.15, { vol: 0.2, freq: 600, type: "lowpass" }); },
  wrong: () => tone(140, 0.12, { wave: "square", vol: 0.25 }),
  blocked: () => noise(0.06, { vol: 0.15, freq: 300, type: "lowpass" }),
  combo: (count: number) => seq([N.C5, N.E5, N.G5, N.C6].map((f) => f * (1 + Math.min(count, 20) * 0.01)), 0.045, 0.09, { vol: 0.3 }),
  comboLost: () => seq([N.G4, N.E4, N.C4], 0.07, 0.12, { wave: "triangle", vol: 0.4 }),
  heartGained: () => seq([N.C5, N.G5], 0.08, 0.2, { wave: "triangle", vol: 0.5 }),
  breakStart: () => tone(N.G4, 0.5, { wave: "sine", to: N.C4, vol: 0.4 }),
  orderPlaced: () => seq([N.G5, N.C6], 0.06, 0.06, { vol: 0.2 }),
  orderArrived: () => {
    [0, 0.12, 0.24].forEach((at) => noise(0.07, { at, vol: 0.25, freq: 1200, type: "bandpass" }));
    tone(N.C6, 0.2, { at: 0.36, wave: "triangle", vol: 0.4 });
  },
  refused: () => { tone(180, 0.08, { vol: 0.2 }); tone(150, 0.12, { at: 0.09, vol: 0.2 }); },
  notify: () => { tone(N.A5, 0.07, { wave: "triangle", vol: 0.4 }); tone(N.E6, 0.12, { at: 0.1, wave: "triangle", vol: 0.4 }); },
  buzz: () => [0, 0.14].forEach((at) => tone(95, 0.1, { at, wave: "sawtooth", vol: 0.15 })),
  declined: () => seq([N.G4, N.F4, N.E4], 0.18, 0.2, { wave: "sawtooth", vol: 0.18 }),
  partyEnd: () => seq([N.C5, N.E5, N.G5, N.C6, N.G5, N.C6], 0.07, 0.12, { vol: 0.3 }),
  perk: () => { noise(0.05, { vol: 0.2 }); seq([N.E5, N.A5, N.E6], 0.06, 0.12, { vol: 0.3 }); },
  levelStart: () => seq([N.C5, N.G5, N.C6], 0.09, 0.14, { vol: 0.3 }),
  levelEnd: () => seq([N.C5, N.E5, N.G5, N.C6, N.E6], 0.08, 0.16, { vol: 0.3 }),
  gameOver: () => seq([N.C5, N.B4, N.A4, N.G4, N.E4, N.C4], 0.14, 0.22, { wave: "triangle", vol: 0.5 }),
  won: () => {
    seq([N.C5, N.E5, N.G5, N.C6], 0.1, 0.12, { vol: 0.3 });
    seq([N.G5, N.C6, N.E6, N.G6], 0.12, 0.3, { wave: "triangle", vol: 0.4 });
  },
  tick: () => tone(N.C6, 0.04, { vol: 0.15 }),
};

// Party beat: four-on-the-floor while an enjoy event runs. Driven by the game loop each frame,
// so it stops by itself on pause, game over or when the party ends.
const BEAT = 60 / 128 / 2; // eighth notes at 128 bpm
const BASS = [N.C4 / 2, N.C4 / 2, N.E4 / 2, N.G4 / 2];
let nextBeat = 0;
let beatIndex = 0;

export function partyBeat(active: boolean): void {
  const c = ready();
  if (!c || !active) { beatIndex = 0; nextBeat = 0; return; }
  if (nextBeat < c.currentTime) nextBeat = c.currentTime + 0.02;
  while (nextBeat < c.currentTime + 0.1) { // schedule a little ahead so frame jitter never drops a beat
    const at = nextBeat - c.currentTime;
    if (beatIndex % 2 === 0) tone(150, 0.12, { at, wave: "sine", to: 45, vol: 0.7 }); // kick
    else noise(0.04, { at, vol: 0.12, freq: 7000 }); // hat
    if (beatIndex % 4 === 0) tone(BASS[(beatIndex / 4) % BASS.length], BEAT * 3, { at, wave: "triangle", vol: 0.35 });
    nextBeat += BEAT;
    beatIndex++;
  }
}
