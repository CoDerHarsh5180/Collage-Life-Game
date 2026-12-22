import { DIFFICULTY, LOG_LIMIT, MAX_DT_MS, MAX_ENERGY, START_HEARTS } from "./balance";
import { applyCommand } from "./commands";
import { makeCtx, type Ctx } from "./context";
import { buildCustomLevel, normalizeCustom } from "./custom";
import { enterLevel } from "./level";
import { LEVELS, getLevel } from "./levels";
import { REACTORS } from "./reactors";
import { makeRng, newSeed } from "./rng";
import { SYSTEMS } from "./systems";
import type { Command, CustomSettings, GameEvent, GameState } from "./types";

export interface NewGameOptions {
  levelId?: number; // level select: start straight at Finals, etc.
  seed?: number;
  custom?: Partial<CustomSettings>; // a custom game instead of the weeks (levelId is ignored)
}

export function createGame({ levelId = 1, seed = newSeed(), custom: rawCustom }: NewGameOptions = {}): GameState {
  const rng = makeRng(seed);
  // Cleaning drops the ranked flag (custom games must never get it); a ranked run passes it through.
  const settings = rawCustom ? { ...normalizeCustom(rawCustom), ...(rawCustom.ranked ? { ranked: true } : {}) } : null;
  const custom = settings ? { settings, level: buildCustomLevel(settings) } : null;
  if (custom) levelId = 0;
  const hearts = settings ? DIFFICULTY[settings.difficulty].hearts : START_HEARTS;
  const s: GameState = {
    phase: "intro", overReason: null, levelId, custom,
    elapsedMs: 0, timeLeftMs: 0,
    hearts, energy: MAX_ENERGY, coins: 0, aura: 0, combo: 0, bestCombo: 0,
    focus: "attendance", refocusMs: 0, breakDown: false, breakHeldMs: 0, onBreak: false, practice: false,
    panelOrder: [], panels: {}, orders: [], buffs: [],
    enjoy: { stage: "none", kind: null, msLeft: 0, schedule: [] },
    perks: [], content: { phone: [] }, stats: { done: 0, missed: 0, enjoyed: 0, declined: 0, orders: 0, breakMs: 0 },
    rngState: 0, events: [], log: [],
  };
  enterLevel(s, custom?.level ?? getLevel(levelId), rng.next);
  s.rngState = rng.state();
  return s;
}

/** Game over when hearts or energy hit zero; level end when the timer runs out. */
function checkOutcome(s: GameState, ctx: Ctx): void {
  if (s.phase !== "playing") return;
  if (s.hearts <= 0 || s.energy <= 0) {
    s.phase = "over";
    s.overReason = s.hearts <= 0 ? "hearts" : "energy";
    ctx.emit({ type: "gameOver", reason: s.overReason });
  } else if (s.timeLeftMs <= 0) {
    // A custom game is one level: running out the clock is the win.
    const isLast = s.custom !== null || s.levelId === LEVELS[LEVELS.length - 1].id;
    s.phase = isLast ? "won" : "shop";
    ctx.emit({ type: "levelEnd", level: s.levelId });
    if (isLast) ctx.emit({ type: "won" });
  }
}

/** Runs reactors on every queued event (they may queue more), and records the events. */
function drainEvents(s: GameState, queue: GameEvent[], ctx: Ctx): void {
  for (let i = 0; i < queue.length; i++) {
    if (i > 1000) throw new Error("Event loop: a reactor keeps emitting events");
    const e = queue[i];
    const logged = { ...e, atMs: s.elapsedMs, level: s.levelId };
    s.events.push(logged);
    s.log.push(logged);
    for (const react of REACTORS) react(s, e, ctx);
  }
  queue.length = 0;
  if (s.log.length > LOG_LIMIT) s.log = s.log.slice(-LOG_LIMIT);
}

/**
 * The whole game, one frame at a time: commands -> systems -> reactors -> outcome.
 * Pure from the outside: it works on a copy and returns the new state, so the old state can be
 * compared, replayed or tested. Inside, systems mutate the copy to stay simple.
 */
export function step(prev: GameState, dtMs: number, commands: Command[] = []): GameState {
  const s = structuredClone(prev);
  s.events = [];
  const rng = makeRng(s.rngState);
  const queue: GameEvent[] = [];
  const ctx = makeCtx(s, rng.next, queue);

  for (const cmd of commands) applyCommand(s, cmd, ctx);
  drainEvents(s, queue, ctx);

  if (s.phase === "playing") {
    const dt = Math.max(0, Math.min(dtMs, MAX_DT_MS));
    for (const system of SYSTEMS) system(s, dt, ctx);
    drainEvents(s, queue, ctx);
  }

  checkOutcome(s, ctx);
  drainEvents(s, queue, ctx);

  s.rngState = rng.state();
  return s;
}
