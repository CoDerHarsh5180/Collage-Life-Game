import { ENJOY, FIRST_TASK_GAP_MS, FIRST_TASK_STAGGER_MS, LEVEL_START_MIN_ENERGY } from "./balance";
import { newPanelState } from "./panels/runner";
import type { GameState, LevelConfig } from "./types";

/**
 * Invite times for a level. The usable window is split into equal segments, one invite per segment,
 * placed so two invites are always at least ENJOY.minGapMs apart.
 */
export function scheduleEnjoy(level: LevelConfig, rng: () => number): number[] {
  if (level.enjoyEvents === 0) return [];
  const start = ENJOY.noSpawnStartMs;
  const usable = level.durationMs - ENJOY.noSpawnStartMs - ENJOY.noSpawnEndMs;
  const seg = usable / level.enjoyEvents;
  const room = Math.max(0, seg - ENJOY.minGapMs);
  return Array.from({ length: level.enjoyEvents }, (_, i) => Math.round(start + i * seg + rng() * room));
}

/** Resets everything that belongs to one level. Hearts, coins, aura, combo and perks carry over. */
export function enterLevel(s: GameState, level: LevelConfig, rng: () => number): void {
  s.levelId = level.id;
  s.phase = "intro";
  s.elapsedMs = 0;
  s.timeLeftMs = level.durationMs;
  s.energy = Math.max(s.energy, LEVEL_START_MIN_ENERGY);
  s.panelOrder = [...level.panels];
  s.panels = Object.fromEntries(level.panels.map((id, i) => {
    const ps = newPanelState();
    ps.gapMs = FIRST_TASK_GAP_MS + i * FIRST_TASK_STAGGER_MS;
    return [id, ps];
  }));
  s.focus = level.panels[0];
  s.refocusMs = 0;
  s.breakDown = false;
  s.breakHeldMs = 0;
  s.onBreak = false;
  s.orders = [];
  s.buffs = [];
  s.enjoy = { stage: "none", kind: null, msLeft: 0, schedule: scheduleEnjoy(level, rng) };
}
