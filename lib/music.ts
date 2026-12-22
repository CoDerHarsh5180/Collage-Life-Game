// Background music: looping audio files from public/audio, cross-faded between scenes.
// Browser-only and safe to import anywhere. A missing file is skipped quietly, so the game runs
// (with the synthesized party beat as fallback) before any music is added.

import { isMuted, subscribeMuted } from "@/lib/sfx";

export type Scene = "bg" | "party" | "none";

/** Each scene tries these files in order. Drop the tracks into public/audio with one of these names. */
export const TRACKS: Record<Exclude<Scene, "none">, string[]> = {
  bg: ["/audio/bg.mp3", "/audio/bg.ogg", "/audio/bg.wav"],
  party: ["/audio/party.mp3", "/audio/party.ogg", "/audio/party.wav"],
};

const VOLUME_KEY = "omt-music";
const DEFAULT_VOLUME = 0.5;
const FADE_MS = 600;

type Track = { el: HTMLAudioElement; ok: boolean | null; fade: number | null };

let volume = DEFAULT_VOLUME;
let scene: Scene = "none";
let unlocked = false;
const tracks: Partial<Record<Exclude<Scene, "none">, Track>> = {};
const listeners = new Set<() => void>();

const browser = typeof window !== "undefined";

if (browser) {
  try {
    const v = Number(localStorage.getItem(VOLUME_KEY));
    if (localStorage.getItem(VOLUME_KEY) !== null && Number.isFinite(v)) volume = clamp(v);
  } catch { /* private mode */ }
  // Browsers block play() until a gesture, and only allow it inside the gesture's handler. So every
  // click and key press re-tries the wanted track while it isn't playing (a no-op once it is).
  const unlock = () => { unlocked = true; apply(); };
  window.addEventListener("pointerdown", unlock, { capture: true });
  window.addEventListener("keydown", unlock, { capture: true });
  subscribeMuted(() => apply());
}

function clamp(v: number): number { return Math.min(1, Math.max(0, v)); }

function level(): number { return isMuted() ? 0 : volume; }

function track(name: Exclude<Scene, "none">): Track {
  let t = tracks[name];
  if (t) return t;
  const el = new Audio();
  el.loop = true;
  el.preload = "auto";
  el.volume = 0;
  t = { el, ok: null, fade: null };
  tracks[name] = t;
  const sources = TRACKS[name];
  let i = 0;
  const tryNext = () => {
    if (i >= sources.length) { t!.ok = false; listeners.forEach((l) => l()); return; }
    el.src = sources[i++];
    el.load();
  };
  el.addEventListener("error", tryNext);
  el.addEventListener("canplay", () => { if (!t!.ok) { t!.ok = true; listeners.forEach((l) => l()); apply(); } });
  tryNext();
  return t;
}

function fadeTo(t: Track, target: number): void {
  if (t.fade !== null) window.clearInterval(t.fade);
  const from = t.el.volume;
  const start = performance.now();
  // Not waiting for "canplay": play() on a file still loading starts it as soon as it can.
  if (target > 0 && t.el.paused && unlocked && t.ok !== false) t.el.play().catch(() => { /* locked: next gesture retries */ });
  t.fade = window.setInterval(() => {
    const k = Math.min(1, (performance.now() - start) / FADE_MS);
    t.el.volume = clamp(from + (target - from) * k);
    if (k >= 1) {
      window.clearInterval(t.fade!);
      t.fade = null;
      if (target === 0) t.el.pause();
    }
  }, 40);
}

function apply(): void {
  if (!browser) return;
  // Party falls back to the bg track while the party file is missing or still loading.
  const effective = scene === "party" && track("party").ok !== true ? "bg" : scene;
  for (const name of ["bg", "party"] as const) {
    const want = effective === name && level() > 0;
    if (!want && !tracks[name]) continue;
    const t = track(name);
    if (t.ok === false) continue;
    const target = want ? level() : 0;
    // Already there (e.g. a click while the music plays): leave it alone.
    if (t.fade === null && Math.abs(t.el.volume - target) < 0.01 && t.el.paused === (target === 0)) continue;
    fadeTo(t, target);
  }
}

/** Switches the music. Cheap to call every frame: does nothing when the scene is unchanged. */
export function setScene(next: Scene): void {
  if (!browser || next === scene) return;
  scene = next;
  apply();
}

/** True while a real party track is playing, so the synthesized party beat stays quiet. */
export function hasPartyMusic(): boolean {
  return scene === "party" && tracks.party?.ok === true && level() > 0;
}

export function getMusicVolume(): number { return volume; }

export function setMusicVolume(v: number): void {
  volume = clamp(v);
  try { localStorage.setItem(VOLUME_KEY, String(volume)); } catch { /* private mode */ }
  apply();
  listeners.forEach((l) => l());
}

export function isMusicOn(): boolean { return volume > 0; }

/** The settings on/off button: on plays at the default volume. */
export function setMusicOn(on: boolean): void { setMusicVolume(on ? DEFAULT_VOLUME : 0); }

/** For useSyncExternalStore: volume changes and tracks found or missing. */
export function subscribeMusic(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
