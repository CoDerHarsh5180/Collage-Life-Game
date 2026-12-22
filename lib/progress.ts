import type { Difficulty } from "@/lib/engine";

// Saved progress, in this browser only: best score and stars per week, longest endless run per difficulty.
// Safe on the server (returns empty progress) and in private mode (nothing is saved, nothing breaks).

export interface WeekBest { bestAura: number; stars: number }
export interface Progress {
  weeks: Record<number, WeekBest>;
  endless: Partial<Record<Difficulty, number>>; // ms survived
  /** Best ranked run (the global leaderboard setup), ms survived. */
  ranked?: number;
}

/** What one finished week earned. */
export interface WeekRun { cleared: boolean; heartsLost: number; bestCombo: number }

export const STAR_COMBO = 10;

/** ⭐ cleared the week · ⭐ lost no hearts in it · ⭐ reached a 10 combo in it. */
export function weekStars(run: WeekRun): number {
  if (!run.cleared) return 0;
  return 1 + (run.heartsLost === 0 ? 1 : 0) + (run.bestCombo >= STAR_COMBO ? 1 : 0);
}

export const STAR_RULES = ["clear the week", "lose no ❤️", `reach a ${STAR_COMBO} combo`];

const KEY = "omt-progress";
const EMPTY: Progress = { weeks: {}, endless: {} };
const listeners = new Set<() => void>();
let cache: Progress | null = null;

export function loadProgress(): Progress {
  if (cache) return cache;
  if (typeof window === "undefined") return EMPTY;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Progress> | null;
    cache = { weeks: raw?.weeks ?? {}, endless: raw?.endless ?? {}, ranked: raw?.ranked };
  } catch {
    cache = { ...EMPTY };
  }
  return cache;
}

function save(p: Progress): void {
  cache = p;
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* private mode */ }
  listeners.forEach((l) => l());
}

/** For useSyncExternalStore (menu cards update right after a run). */
export function subscribeProgress(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export const serverProgress = () => EMPTY;

export interface SaveResult { newBest: boolean; previous: number | null }

/** Saves a cleared week. Stars only ever go up; the best score is kept separately. */
export function recordWeek(levelId: number, aura: number, stars: number): SaveResult {
  const p = loadProgress();
  const old = p.weeks[levelId];
  const newBest = !old || aura > old.bestAura;
  save({
    ...p,
    weeks: { ...p.weeks, [levelId]: { bestAura: Math.max(aura, old?.bestAura ?? 0), stars: Math.max(stars, old?.stars ?? 0) } },
  });
  return { newBest: newBest && old !== undefined, previous: old?.bestAura ?? null };
}

/** Saves an endless run's survival time. A ranked run is compared with (and saved as) the ranked best. */
export function recordEndless(difficulty: Difficulty, ms: number, ranked = false): SaveResult {
  const p = loadProgress();
  const oldEndless = p.endless[difficulty];
  const old = ranked ? p.ranked : oldEndless;
  const next = { ...p };
  if (oldEndless === undefined || ms > oldEndless) next.endless = { ...p.endless, [difficulty]: ms };
  if (ranked && (p.ranked === undefined || ms > p.ranked)) next.ranked = ms;
  if (next.endless !== p.endless || next.ranked !== p.ranked) save(next);
  return { newBest: old !== undefined && ms > old, previous: old ?? null };
}
