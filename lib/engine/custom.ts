import { CUSTOM, DIFFICULTY, ENDLESS } from "./balance";
import { getLevel } from "./levels";
import type { CustomSettings, Difficulty, GameState, LevelConfig, PanelId } from "./types";

// Custom game: one long level built from the player's settings, plus the endless ramp.

export const ALL_PANELS: PanelId[] = ["attendance", "writing", "math", "phone", "lab", "exam"];
export const DIFFICULTIES: Difficulty[] = ["easy", "medium", "hard"];

export const DEFAULT_CUSTOM: CustomSettings = {
  panels: ["attendance", "writing", "math"],
  minutes: 5,
  difficulty: "easy",
  parties: true,
};

/** The one setup the global leaderboard ranks: every task, Medium, parties on, endless (time survived). */
export const RANKED: CustomSettings = { panels: [...ALL_PANELS], minutes: null, difficulty: "medium", parties: true, ranked: true };

/** Only a run started from "Play ranked" counts. A custom game with the same settings is still just custom. */
export function isRanked(s: CustomSettings): boolean {
  return s.ranked === true && s.minutes === null && s.difficulty === RANKED.difficulty && s.parties === RANKED.parties
    && s.panels.length === ALL_PANELS.length && ALL_PANELS.every((p) => s.panels.includes(p));
}

/** Cleans settings from a URL or storage: known panels only, no duplicates, 2..6 of them, slot order. Never ranked. */
export function normalizeCustom(raw: Partial<CustomSettings>): CustomSettings {
  const picked = new Set((raw.panels ?? []).filter((p) => ALL_PANELS.includes(p)));
  let panels = ALL_PANELS.filter((p) => picked.has(p)).slice(0, CUSTOM.maxPanels);
  if (panels.length < CUSTOM.minPanels) panels = DEFAULT_CUSTOM.panels;
  const minutes = raw.minutes === null ? null
    : (CUSTOM.durations as readonly number[]).includes(raw.minutes ?? -1) ? raw.minutes! : DEFAULT_CUSTOM.minutes;
  const difficulty = DIFFICULTIES.includes(raw.difficulty as Difficulty) ? raw.difficulty! : DEFAULT_CUSTOM.difficulty;
  return { panels, minutes, difficulty, parties: raw.parties ?? DEFAULT_CUSTOM.parties };
}

const DIFF_NAME: Record<Difficulty, string> = { easy: "Easy", medium: "Medium", hard: "Hard" };

export function buildCustomLevel(settings: CustomSettings): LevelConfig {
  const d = DIFFICULTY[settings.difficulty];
  const durationMs = settings.minutes === null ? CUSTOM.endlessMs : settings.minutes * 60_000;
  return {
    id: 0,
    name: `${settings.minutes === null ? "Endless" : `${settings.minutes} min`} · ${DIFF_NAME[settings.difficulty]}`,
    durationMs,
    panels: [...settings.panels],
    speed: d.speed,
    gapScale: (CUSTOM.gapScaleByPanels[settings.panels.length] ?? 2) * d.gapScale,
    energyDrain: CUSTOM.drain * d.drain,
    enjoyEvents: settings.parties ? Math.floor(durationMs / CUSTOM.partyEveryMs) : 0,
    priceScale: d.price,
    items: ["water", "chai", "maggi", "pizza"],
  };
}

/** The level being played: the custom one, or a week from LEVELS. */
export function levelOf(s: GameState): LevelConfig {
  return s.custom?.level ?? getLevel(s.levelId);
}

export const isEndless = (s: GameState) => s.custom !== null && s.custom.settings.minutes === null;

/** Endless only: how much faster deadlines and energy drain are after this long. 1 otherwise. */
export function endlessRamp(s: GameState): { speed: number; drain: number } {
  if (!isEndless(s)) return { speed: 1, drain: 1 };
  const min = s.elapsedMs / 60_000;
  return {
    speed: Math.min(ENDLESS.maxSpeed, 1 + ENDLESS.speedPerMin * min),
    drain: Math.min(ENDLESS.maxDrain, 1 + ENDLESS.drainPerMin * min),
  };
}
